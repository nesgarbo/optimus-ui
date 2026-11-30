/**
 * The BPMN XML import coordinator. It prepares a detached candidate (synchronously or from a cancellable, latest-wins loader) and, only on
 * request, asks the shared Session to replace the model in one `notation` edit. Policy, approval, history and the Store stay authoritative.
 *
 * @module diagram/core/bpmn-xml-import
 */
import type {
    DiagramBpmnXmlDiagnostic,
    DiagramBpmnXmlImportState,
    DiagramBpmnXmlReadOptions,
    DiagramBpmnXmlReadResult,
    DiagramConnectionCommand,
    DiagramConnectionState,
    DiagramDataAbortSignal,
    DiagramModel,
    DiagramReadonly,
    DiagramSession,
    DiagramStore,
    DiagramStoreDiagnostic,
    DiagramTransactionResult
} from '@openng/optimus-ui/types/diagram';
import { createDiagramAbortController } from './abort';
import { BPMN_MODULE_ID } from './bpmn-model';
import { readDiagramBpmnXml } from './bpmn-xml-read';
import { cloneJson } from './utils';

type State = DiagramBpmnXmlImportState;
type Listener = (state: State) => void;
type Candidate = Extract<DiagramBpmnXmlReadResult, { ok: true }>;

const note = (code: string, message: string, severity: DiagramBpmnXmlDiagnostic['severity'] = 'error'): DiagramBpmnXmlDiagnostic => ({ severity, code, path: '', message, representation: 'incomplete' });
const fromStore = (list: readonly DiagramStoreDiagnostic[]): DiagramBpmnXmlDiagnostic[] => list.map((d) => ({ severity: 'error', code: `store-${d.code}`, path: d.path, message: d.message, representation: 'incomplete' }));
const tick = (): Promise<void> => new Promise((resolve) => (typeof setTimeout === 'function' ? setTimeout(resolve, 0) : resolve()));

export class DiagramBpmnXmlImportController {
    private current: State = { status: 'idle', diagnostics: [] };
    private readonly listeners = new Set<Listener>();
    private readonly stops: (() => void)[] = [];
    private generation = 0;
    private abort: ReturnType<typeof createDiagramAbortController> | undefined;
    private settleLoad: ((state: State) => void) | undefined;
    private pendingTransaction: string | undefined;
    private executing = false;
    private disposed = false;

    constructor(
        private readonly store: DiagramStore,
        private readonly session: DiagramSession
    ) {
        this.stops.push(
            store.subscribeCommits((commit) => {
                if (this.executing || this.disposed) return;

                const s = this.current.status;

                if ((s === 'preview' || s === 'loading') && commit.revision !== this.current.revision) this.invalidate('stale', 'The model changed while the candidate was being prepared.');
            }),
            store.subscribeTransactions((result) => this.transaction(result)),
            session.connections.subscribe((state) => this.connection(state)),
            session.editor.subscribePolicyChanges(() => {
                if (this.current.status === 'loading') this.invalidate('stale', 'The editing policy changed while the candidate was being prepared.');
            })
        );
    }

    get state(): State {
        return this.current;
    }

    /** Listens to every state change. Returns the function that stops listening. */
    subscribe(listener: Listener): () => void {
        this.listeners.add(listener);

        return () => {
            this.listeners.delete(listener);
        };
    }

    private set(next: State): State {
        this.current = next;

        for (const l of [...this.listeners]) {
            try {
                l(next);
            } catch {
                // a failing listener cannot break the others or the import
            }
        }

        return next;
    }

    /** Ends any running load: the transport is aborted and its promise settles at once with the given state. */
    private stopLoad(settled: State): void {
        this.generation++;
        this.abort?.abort();
        this.abort = undefined;

        const settle = this.settleLoad;

        this.settleLoad = undefined;
        settle?.(settled);
    }

    private invalidate(status: 'stale' | 'cancelled', message: string): State {
        const state: State = { status, diagnostics: [note(status === 'stale' ? 'stale-revision' : 'cancelled', message, 'warning')], ...(this.current.revision !== undefined ? { revision: this.current.revision } : {}) };

        this.stopLoad(state);

        return this.set(state);
    }

    private ready(result: DiagramBpmnXmlReadResult): State {
        if (result.ok) return this.set({ status: 'preview', candidate: result, revision: this.store.revision, diagnostics: result.diagnostics });

        return this.set({ status: 'error', revision: this.store.revision, diagnostics: result.diagnostics });
    }

    /** Reads XML text (or bytes) now. Replaces any earlier candidate or load. */
    preview(text: unknown, options?: DiagramBpmnXmlReadOptions): State {
        if (this.disposed) return this.current;

        this.cancelPending();
        this.stopLoad({ status: 'cancelled', diagnostics: [] });

        return this.ready(readDiagramBpmnXml(text, options));
    }

    /**
     * Loads text through an application-owned transport and prepares the candidate in steps. The latest call wins; cancellation and disposal
     * settle the returned promise immediately and abort the transport through the signal.
     */
    load(loader: (signal: DiagramDataAbortSignal) => Promise<unknown>, options?: DiagramBpmnXmlReadOptions): Promise<State> {
        if (this.disposed) return Promise.resolve(this.current);

        this.cancelPending();
        this.stopLoad({ status: 'cancelled', diagnostics: [] });

        const generation = this.generation;
        const controller = createDiagramAbortController();
        const revision = this.store.revision;

        this.abort = controller;
        this.set({ status: 'loading', revision, diagnostics: [] });

        return new Promise<State>((resolve) => {
            this.settleLoad = resolve;

            const current = () => generation === this.generation;
            const finish = (state: State) => {
                if (!current()) return;

                this.settleLoad = undefined;
                this.abort = undefined;
                resolve(this.set(state));
            };

            void (async () => {
                try {
                    const text = await loader(controller.signal);

                    if (!current()) return;

                    await tick();

                    if (!current()) return;

                    const result = readDiagramBpmnXml(text, options);

                    if (!current()) return;

                    finish(result.ok ? { status: 'preview', candidate: result, revision: this.store.revision, diagnostics: result.diagnostics } : { status: 'error', revision: this.store.revision, diagnostics: result.diagnostics });
                } catch {
                    finish({ status: 'error', revision: this.store.revision, diagnostics: [note('load-failed', 'The XML could not be loaded.')] });
                }
            })();
        });
    }

    private command(model: DiagramReadonly<DiagramModel>): DiagramConnectionCommand {
        return { kind: 'notation', moduleId: BPMN_MODULE_ID, commands: [{ kind: 'replace-model', model: cloneJson(model) as DiagramModel }] };
    }

    /** Maps the outcome of the Session's connection lane onto the import state. */
    private map(state: DiagramReadonly<DiagramConnectionState>, candidate: Candidate | undefined, revision: number): State {
        const keep = { ...(candidate ? { candidate } : {}), revision };
        const read = candidate?.diagnostics ?? [];
        const result = state.result as DiagramTransactionResult | null;

        switch (state.status) {
            case 'pending-approval':
                return { status: 'pending-approval', requestId: state.request?.id, ...keep, diagnostics: read };

            case 'pending-store':
                this.pendingTransaction = result?.transactionId;

                return { status: 'pending-store', ...keep, diagnostics: read, ...(result ? { transaction: result } : {}) };

            case 'committed':
                return { status: 'committed', revision: result?.revision ?? revision, diagnostics: read, ...(result ? { transaction: result } : {}) };

            case 'stale':
                return { status: 'stale', revision, diagnostics: [...read, ...fromStore(state.diagnostics)] };

            case 'cancelled':
                return { status: 'cancelled', revision, diagnostics: read };

            default:
                return { status: 'error', ...keep, diagnostics: [...read, ...(state.diagnostics.length ? fromStore(state.diagnostics) : [note('import-rejected', 'The session rejected the import.')])] };
        }
    }

    /** Asks the Session to replace the model with the candidate. Approval, locks, policy and validation stay with the Session. */
    accept(): State {
        const { status, candidate, revision } = this.current;

        if (this.disposed || status !== 'preview' || !candidate || revision === undefined) return this.current;

        if (revision !== this.store.revision) return this.invalidate('stale', 'The model changed after the candidate was prepared.');

        const command = this.command(candidate.model);
        const availability = this.session.connections.availability(command);

        if (!availability.available)
            return this.set({
                status: 'error',
                candidate,
                revision,
                diagnostics: [...candidate.diagnostics, ...fromStore(availability.diagnostics), ...(availability.diagnostics.length ? [] : [note('edit-denied', 'The editing policy does not allow replacing the model.')])]
            });

        this.executing = true;

        try {
            return this.set(this.map(this.session.connections.execute(command), candidate, revision));
        } finally {
            this.executing = false;
        }
    }

    /** Settles an approval request with its exact ID. */
    resolve(requestId: string, accepted: boolean): State {
        const { status, candidate, revision } = this.current;

        if (this.disposed || status !== 'pending-approval' || this.current.requestId !== requestId || revision === undefined) return this.current;

        this.executing = true;

        try {
            const outcome = this.session.connections.resolve(requestId, accepted);

            if (!accepted) return this.set({ status: 'cancelled', revision, diagnostics: [note('rejected', 'The import was rejected.', 'info')] });

            return this.set(this.map(outcome, candidate, revision));
        } finally {
            this.executing = false;
        }
    }

    private cancelPending(): void {
        if (this.current.status !== 'pending-approval') return;

        this.executing = true;

        try {
            this.session.connections.cancel();
        } finally {
            this.executing = false;
        }
    }

    /** Drops the candidate, the running load or the pending approval. Nothing is committed. */
    cancel(): void {
        if (this.disposed) return;

        const s = this.current.status;

        if (s !== 'loading' && s !== 'preview' && s !== 'pending-approval') return;

        this.cancelPending();
        this.invalidate('cancelled', 'The import was cancelled.');
    }

    private connection(state: DiagramReadonly<DiagramConnectionState>): void {
        const { status, requestId, candidate, revision } = this.current;

        if (this.executing || this.disposed || status !== 'pending-approval' || revision === undefined) return;

        if (state.request?.id !== requestId || state.status === 'pending-approval') return;

        this.set(this.map(state, candidate, revision));
    }

    private transaction(result: DiagramTransactionResult): void {
        if (this.disposed || this.current.status !== 'pending-store' || result.transactionId !== this.pendingTransaction || result.status === 'pending') return;

        this.pendingTransaction = undefined;

        if (result.status === 'committed' || result.status === 'noop') this.set({ status: 'committed', revision: result.revision, diagnostics: this.current.diagnostics, transaction: result });
        else
            this.set({
                status: result.status === 'stale' ? 'stale' : result.status === 'cancelled' ? 'cancelled' : 'error',
                revision: this.current.revision ?? result.revision,
                diagnostics: [...this.current.diagnostics, ...fromStore(result.diagnostics)],
                transaction: result
            });
    }

    /** Stops everything and releases the subscriptions. The controller never acts again. */
    dispose(): void {
        if (this.disposed) return;

        this.cancelPending();
        this.disposed = true;

        const state: State = { status: 'disposed', diagnostics: [] };

        this.stopLoad(state);

        for (const stop of this.stops) stop();

        this.stops.length = 0;
        this.set(state);
        this.listeners.clear();
    }
}
