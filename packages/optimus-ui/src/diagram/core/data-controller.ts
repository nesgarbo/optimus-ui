import type {
    DiagramDataController as DiagramDataControllerContract,
    DiagramDataLoader,
    DiagramDataMapping,
    DiagramDataMutation,
    DiagramDataRequestContext,
    DiagramDataSource,
    DiagramDataState,
    DiagramDataWriter,
    DiagramReadonly,
    DiagramStore,
    DiagramTransactionResult
} from '@openng/optimus-ui/types/diagram';
import { createDiagramAbortController } from './abort';
import { cloneData, createIdentityTable, collectOwned, DIAGRAM_DATA_LIMITS, identityKey, isBusinessId, type DiagramDataIdentityTable, type DiagramDataKind } from './data-identity';
import { planDataRefresh, validateDataMapping } from './data-plan';
import { deepFreeze, isPlainObject } from './utils';

interface ActiveRequest {
    id: string;
    status: 'loading' | 'mutating';
    mutation: boolean;
    abort: () => void;
    settle: (state: DiagramDataState) => void;
    unwatch: () => void;
}

interface RememberedMutation {
    signature: string;
    promise: Promise<DiagramDataState>;
}

const owners = new WeakMap<DiagramStore, Map<string, { supersede(): void }>>();
let sequence = 0;

/** A key-sorted JSON string, so that two payloads with the same content compare equal whatever their key order. */
function stableJson(value: unknown): string {
    if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';

    if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;

    return `{${Object.keys(value)
        .sort()
        .map((key) => `${JSON.stringify(key)}:${stableJson((value as Record<string, unknown>)[key])}`)
        .join(',')}}`;
}

const failure = (error: unknown, fallback: string): string => (error instanceof Error && error.message ? error.message : fallback);

/**
 * Binds business records to one namespace of a store. Every snapshot, supplied directly, by a loader or by a writer, is complete and
 * authoritative: it is validated and applied as one transaction. Providers are application-owned and the controller never fetches by itself.
 */
export class DiagramDataController<N = unknown, E = unknown> implements DiagramDataControllerContract<N, E> {
    private current: DiagramDataState = { status: 'idle' };
    private readonly listeners = new Set<(state: DiagramDataState) => void>();
    private readonly table: DiagramDataIdentityTable = createIdentityTable();
    private readonly mutations = new Map<string, RememberedMutation>();
    private readonly stopStore: () => void;
    private readonly mappingError: string | undefined;
    private request: ActiveRequest | undefined;
    private lastLoader: DiagramDataLoader<N, E> | undefined;
    private awaiting: string | undefined;
    private disposed = false;
    private superseded = false;
    private requests = 0;

    constructor(
        private readonly store: DiagramStore,
        private readonly mapping: DiagramDataMapping<N, E>
    ) {
        this.mappingError = validateDataMapping(mapping);

        if (this.mappingError) this.current = { status: 'error', message: this.mappingError };
        else {
            let registry = owners.get(store);

            if (!registry) owners.set(store, (registry = new Map()));

            // One binding owns a namespace: a newer controller supersedes the previous one.
            registry.get(mapping.namespace)?.supersede();
            registry.set(mapping.namespace, this);

            try {
                collectOwned(store, mapping.namespace, this.table);
            } catch {
                // A conflict is reported by the first refresh.
            }
        }

        this.stopStore = store.subscribeTransactions((result) => this.onTransaction(result));
    }

    get state(): DiagramDataState {
        return this.current;
    }

    subscribe(listener: (state: DiagramDataState) => void): () => void {
        this.listeners.add(listener);

        return () => {
            this.listeners.delete(listener);
        };
    }

    recordId(businessId: string | number, kind: DiagramDataKind = 'node'): string | undefined {
        return isBusinessId(businessId) ? this.table.ids.get(identityKey(kind, businessId)) : undefined;
    }

    refresh(source: DiagramDataSource<N, E>): DiagramDataState {
        const blocked = this.guard();

        if (blocked) return this.set(blocked);

        this.supersedeRequest('A newer snapshot replaced the waiting request.');

        return this.set(this.apply(source));
    }

    load(loader: DiagramDataLoader<N, E>): Promise<DiagramDataState> {
        if (typeof loader !== 'function') return Promise.resolve(this.set({ status: 'error', message: 'The loader must be a function.' }));

        this.lastLoader = loader;

        return this.begin('loading', false, (context) => loader(context)).promise;
    }

    retryLoad(): Promise<DiagramDataState> {
        if (!this.lastLoader) return Promise.resolve(this.set(this.guard() ?? { status: 'error', message: 'There is no earlier load to retry.' }));

        return this.load(this.lastLoader);
    }

    mutate(mutation: DiagramDataMutation, writer: DiagramDataWriter<N, E>): Promise<DiagramDataState> {
        const invalid = (message: string) => Promise.resolve<DiagramDataState>({ status: 'error', message });

        if (!isPlainObject(mutation) || typeof mutation.id !== 'string' || !mutation.id || mutation.id.length > 256) return invalid('The mutation needs a nonempty string id.');

        if (mutation.kind !== 'create' && mutation.kind !== 'update' && mutation.kind !== 'remove') return invalid('The mutation kind must be create, update or remove.');

        if (typeof writer !== 'function') return invalid('The writer must be a function.');

        let payload: DiagramReadonly<DiagramDataMutation>;

        try {
            payload = deepFreeze({ id: mutation.id, kind: mutation.kind, payload: cloneData(mutation.payload ?? null, 'The mutation payload', { strict: true }) }) as DiagramReadonly<DiagramDataMutation>;
        } catch (error) {
            return invalid(failure(error, 'The mutation payload is not inert JSON.'));
        }

        const signature = stableJson([payload.kind, payload.payload]);
        const remembered = this.mutations.get(payload.id);

        if (remembered) return remembered.signature === signature ? remembered.promise : invalid('This mutation id was used with a different mutation.');

        const { promise, started } = this.begin('mutating', true, (context) => writer(payload, context));

        if (started) {
            this.mutations.set(payload.id, { signature, promise });

            if (this.mutations.size > DIAGRAM_DATA_LIMITS.mutations) this.mutations.delete(this.mutations.keys().next().value as string);
        }

        return promise;
    }

    cancel(): void {
        const request = this.request;

        if (request) this.finish(request, { status: 'cancelled', requestId: request.id, message: 'The request was cancelled.' });
    }

    dispose(): void {
        if (this.disposed) return;

        const request = this.request;

        this.disposed = true;

        if (request) this.finish(request, { status: 'disposed', requestId: request.id, message: 'The controller was disposed.' });
        else this.set({ status: 'disposed' });

        this.stopStore();
        this.listeners.clear();
        this.release();
    }

    /** @internal Called by the controller that takes this namespace over. */
    supersede(): void {
        if (this.disposed || this.superseded) return;

        this.superseded = true;

        const request = this.request;
        const state: DiagramDataState = { status: 'stale', message: 'Another controller now owns this namespace.' };

        if (request) this.finish(request, { ...state, requestId: request.id });
        else this.set(state);
    }

    private release(): void {
        const registry = owners.get(this.store);

        if (registry?.get(this.mapping.namespace) === this) registry.delete(this.mapping.namespace);
    }

    private set(state: DiagramDataState): DiagramDataState {
        this.current = state;

        for (const listener of [...this.listeners]) {
            try {
                listener(state);
            } catch {
                // One failing observer must not stop the others.
            }
        }

        return state;
    }

    /** The state that blocks a new operation, if any. */
    private guard(): DiagramDataState | undefined {
        if (this.disposed) return { status: 'disposed', message: 'The controller was disposed.' };

        if (this.superseded) return { status: 'stale', message: 'Another controller now owns this namespace.' };

        if (this.mappingError) return { status: 'error', message: this.mappingError };

        if (this.store.pendingProposal) return { status: 'error', message: 'A host proposal is pending. Decide it before changing the binding.' };

        if (this.store.activePreviewId !== undefined) return { status: 'error', message: 'An editing preview is active. Finish it before changing the binding.' };

        return undefined;
    }

    /** Validates a snapshot and applies it to the store as one transaction. Returns the resulting state without publishing it. */
    private apply(source: unknown): DiagramDataState {
        const plan = planDataRefresh(this.store, this.mapping as DiagramDataMapping<unknown, unknown>, source, this.table);

        if (plan.ok === false) return { status: 'error', message: plan.message };

        for (const [key, id] of plan.allocations) {
            this.table.ids.set(key, id);
            this.table.reserved.add(id);
        }

        if (!plan.commands.length) return { status: 'noop' };

        const result = this.store.transact({ id: `data:${this.mapping.namespace}:${++sequence}`, origin: { kind: 'api' }, commands: plan.commands });

        return this.fromTransaction(result);
    }

    private fromTransaction(result: DiagramTransactionResult): DiagramDataState {
        const message = result.diagnostics[0]?.message;

        switch (result.status) {
            case 'committed':
                return { status: 'committed', transaction: result };
            case 'noop':
                return { status: 'noop', transaction: result };
            case 'pending':
                this.awaiting = result.transactionId;

                return { status: 'pending', transaction: result, message: 'Host decision required.' };
            case 'stale':
                return { status: 'stale', transaction: result, ...(message ? { message } : {}) };
            case 'cancelled':
                return { status: 'cancelled', transaction: result, ...(message ? { message } : {}) };
            default:
                return { status: 'error', transaction: result, message: message ?? 'The store rejected the snapshot.' };
        }
    }

    /** A controlled host decides the pending proposal later: the state follows its answer. */
    private onTransaction(result: DiagramTransactionResult): void {
        if (this.disposed || this.awaiting === undefined || result.transactionId !== this.awaiting || result.status === 'pending' || result.status === 'duplicate') return;

        this.awaiting = undefined;

        const base = { ...this.current, transaction: result };

        if (result.status === 'committed') this.set({ ...base, status: 'committed', message: 'The host accepted the snapshot.' });
        else if (result.status === 'cancelled') this.set({ ...base, status: 'cancelled', message: 'The host proposal was cancelled.' });
        else this.set({ ...base, status: 'error', message: result.diagnostics[0]?.message ?? 'The host rejected the snapshot.' });
    }

    private supersedeRequest(message: string): void {
        const request = this.request;

        if (request) this.finish(request, { status: 'stale', requestId: request.id, message });
    }

    private finish(request: ActiveRequest, state: DiagramDataState): void {
        if (this.request !== request) return;

        this.request = undefined;
        request.unwatch();

        // A provider that ignores the signal still gets it, and its late result is dropped.
        if (state.status !== 'committed' && state.status !== 'noop' && state.status !== 'pending') request.abort();

        this.set(state);
        request.settle(state);
    }

    private begin(status: 'loading' | 'mutating', mutation: boolean, invoke: (context: DiagramDataRequestContext) => Promise<DiagramDataSource<N, E>>): { promise: Promise<DiagramDataState>; started: boolean } {
        const blocked = this.guard();

        if (blocked) return { promise: Promise.resolve(this.set(blocked)), started: false };

        this.supersedeRequest('A newer request replaced this one.');

        const id = `${this.mapping.namespace}-request-${++this.requests}`;
        const controller = createDiagramAbortController();
        const baseRevision = this.store.revision;
        let settle!: (state: DiagramDataState) => void;
        const promise = new Promise<DiagramDataState>((resolve) => (settle = resolve));
        const invalidate = () => {
            const active = this.request;

            if (active === request) this.finish(request, { status: 'stale', requestId: id, message: 'The model changed while the request was waiting, so its result was dropped.' });
        };
        const stops = [this.store.subscribeCommits(invalidate), this.store.subscribePreviews(invalidate), this.store.subscribeProposals(invalidate)];
        const request: ActiveRequest = {
            id,
            status,
            mutation,
            abort: controller.abort,
            settle,
            unwatch: () => stops.forEach((stop) => stop())
        };

        this.request = request;
        this.set({ status, requestId: id });

        let pending: Promise<DiagramDataSource<N, E>>;

        try {
            pending = Promise.resolve(invoke({ requestId: id, revision: baseRevision, signal: controller.signal }));
        } catch (error) {
            pending = Promise.reject(error);
        }

        pending.then(
            (source) => {
                if (this.request !== request) return;

                // The application owns the commit from here: our own transaction must not invalidate itself.
                request.unwatch();

                const applied = this.apply(source);

                this.finish(request, { ...applied, requestId: id, ...(mutation ? { remoteAcknowledged: true } : {}) });
            },
            (error: unknown) => {
                if (this.request !== request) return;

                this.finish(request, { status: 'error', requestId: id, message: failure(error, 'The provider failed.') });
            }
        );

        return { promise, started: true };
    }
}
