import type {
    DiagramJsonValue,
    DiagramMigrationProfile,
    DiagramModel,
    DiagramPersistenceCodec as DiagramPersistenceCodecContract,
    DiagramPersistenceController as DiagramPersistenceControllerContract,
    DiagramPersistenceDecodeResult,
    DiagramPersistenceDiagnostic,
    DiagramPersistenceLoader,
    DiagramPersistenceOptions,
    DiagramPersistenceSaver,
    DiagramPersistenceState,
    DiagramSaveCheckpoint,
    DiagramStore,
    DiagramStoreDiagnostic,
    DiagramTransactionResult
} from '@openng/optimus-ui/types/diagram';
import { createDiagramAbortController } from './abort';
import { deserializeDiagramModel, DIAGRAM_MODEL_LIMITS, normalizeDiagramModel, serializeDiagramModel } from './model';
import { cloneJson, deepFreeze, isPlainObject } from './utils';

const FORMAT_PATTERN = /^[A-Za-z][A-Za-z0-9._-]{0,79}$/;
const MAX_PROFILES = 16;
const MAX_STEPS = 32;

type Diagnostic = DiagramPersistenceDiagnostic;

function fail(code: Diagnostic['code'], path: string, message: string): DiagramPersistenceDecodeResult {
    return { ok: false, diagnostics: [{ code, path, message }] };
}

/**
 * The native schema-1 JSON codec. Registered profiles also let it read application envelopes `{ format, version, payload }`, migrating the
 * payload step by step to native content. Saving always writes native JSON; an envelope is only ever an input.
 */
export class DiagramPersistenceCodec implements DiagramPersistenceCodecContract {
    private readonly profiles = new Map<string, DiagramMigrationProfile>();

    constructor(profiles: readonly DiagramMigrationProfile[] = []) {
        if (profiles.length > MAX_PROFILES) throw new Error(`At most ${MAX_PROFILES} migration profiles can be registered.`);

        for (const profile of profiles) {
            if (!isPlainObject(profile) || typeof profile.format !== 'string' || !FORMAT_PATTERN.test(profile.format)) throw new Error('A migration profile needs a valid format name.');

            if (this.profiles.has(profile.format)) throw new Error('A migration format is registered twice.');

            if (!Number.isSafeInteger(profile.currentVersion) || profile.currentVersion < 1) throw new Error('The current version of a profile must be a positive safe integer.');

            if (!Array.isArray(profile.steps) || profile.steps.length > MAX_STEPS) throw new Error(`A profile can have at most ${MAX_STEPS} steps.`);

            const starts = new Set<number>();

            for (const step of profile.steps) {
                if (!Number.isSafeInteger(step.from) || !Number.isSafeInteger(step.to) || step.from < 1 || step.to <= step.from) throw new Error('A migration step must move to a later version.');

                if (step.to > profile.currentVersion) throw new Error('A migration step goes beyond the current version.');

                if (starts.has(step.from)) throw new Error('Two migration steps start at the same version.');

                if (typeof step.migrate !== 'function') throw new Error('A migration step needs a migrate function.');

                starts.add(step.from);
            }

            // Profiles are copied and frozen so a later change by the caller cannot alter a registered chain.
            this.profiles.set(profile.format, Object.freeze({ format: profile.format, currentVersion: profile.currentVersion, steps: Object.freeze(profile.steps.map((s) => Object.freeze({ ...s }))) }));
        }
    }

    decode(text: string): DiagramPersistenceDecodeResult {
        if (typeof text !== 'string') return fail('invalid-json', '', 'The input must be text.');

        if (text.length > DIAGRAM_MODEL_LIMITS.textLength) return fail('resource-limit', '', 'The text is too large.');

        let parsed: unknown;

        try {
            parsed = JSON.parse(text);
        } catch {
            return fail('invalid-json', '', 'The text is not valid JSON.');
        }

        if (isPlainObject(parsed) && Object.prototype.hasOwnProperty.call(parsed, 'format') && !Object.prototype.hasOwnProperty.call(parsed, 'schemaVersion')) return this.decodeEnvelope(parsed);

        const result = deserializeDiagramModel(text);

        return result.ok === true ? { ok: true, model: result.value, migrations: [] } : { ok: false, diagnostics: result.diagnostics };
    }

    private decodeEnvelope(envelope: Record<string, unknown>): DiagramPersistenceDecodeResult {
        const keys = Object.keys(envelope).sort().join(',');

        if (keys !== 'format,payload,version') return fail('invalid-schema', '', 'An envelope has exactly format, version and payload.');

        const format = envelope['format'];
        const version = envelope['version'];
        const profile = typeof format === 'string' ? this.profiles.get(format) : undefined;

        if (!profile) return fail('unknown-format', '/format', 'No profile is registered for this format.');

        if (!Number.isSafeInteger(version) || (version as number) < 1) return fail('invalid-schema', '/version', 'The version must be a positive safe integer.');

        if ((version as number) > profile.currentVersion) return fail('unsupported-version', '/version', 'The version is newer than this application understands.');

        let payload: DiagramJsonValue = deepFreeze(cloneJson(envelope['payload'] as DiagramJsonValue));
        let current = version as number;
        const migrations: { from: number; to: number }[] = [];

        while (current < profile.currentVersion) {
            const step = profile.steps.find((s) => s.from === current);

            if (!step) return fail('migration-gap', '/version', 'No migration step leaves this version.');

            try {
                payload = deepFreeze(cloneJson(step.migrate(payload) as DiagramJsonValue));
            } catch {
                return fail('migration-failed', '/payload', 'A migration step failed.');
            }

            migrations.push({ from: step.from, to: step.to });
            current = step.to;
        }

        const model = normalizeDiagramModel(payload);

        return model.ok === true ? { ok: true, model: model.value, migrations } : { ok: false, diagnostics: model.diagnostics.map((d) => ({ ...d, path: `/payload${d.path}` })) };
    }
}

/** Creates the native JSON codec, optionally with application envelope profiles. */
export function createDiagramPersistenceCodec(profiles: readonly DiagramMigrationProfile[] = []): DiagramPersistenceCodecContract {
    return new DiagramPersistenceCodec(profiles);
}

/** The previous name of {@link DiagramPersistenceCodec}. */
export { DiagramPersistenceCodec as DiagramJsonCodec };

function fromStore(diagnostics: readonly DiagramStoreDiagnostic[]): Diagnostic[] {
    return diagnostics.map((d) => {
        const code: Diagnostic['code'] =
            d.code === 'stale-revision'
                ? 'stale'
                : d.code === 'busy'
                  ? 'busy'
                  : d.code === 'invalid-command' || d.code === 'proposal-rejected' || d.code === 'ownership-mode' || d.code === 'history-unavailable' || d.code === 'disposed'
                    ? 'invalid-schema'
                    : d.code;

        return { code, path: d.path, message: d.message };
    });
}

type Operation = { kind: 'load'; loader: DiagramPersistenceLoader } | { kind: 'save'; saver: DiagramPersistenceSaver; checkpoint: DiagramSaveCheckpoint; text: string };

/**
 * A framework-free persistence controller over a store. One operation runs at a time (latest wins); the application owns storage, so a save is
 * acknowledged on the store only when the provider resolves, and only for the checkpoint it captured, never for edits made while it ran.
 */
export function createDiagramPersistenceController(options: DiagramPersistenceOptions): DiagramPersistenceControllerContract {
    const store = options.store;
    const codec = options.codec ?? new DiagramPersistenceCodec();
    const listeners = new Set<(state: DiagramPersistenceState) => void>();
    let state: DiagramPersistenceState = deepFreeze({ status: 'idle', diagnostics: [] });
    let token = 0;
    let abort: ReturnType<typeof createDiagramAbortController> | undefined;
    let last: Operation | undefined;
    let sequence = 0;
    let disposed = false;

    const set = (next: DiagramPersistenceState): DiagramPersistenceState => {
        state = deepFreeze(next);

        for (const listener of [...listeners]) {
            try {
                listener(state);
            } catch {
                // A listener cannot break the controller.
            }
        }

        return state;
    };

    const busy = (): Diagnostic[] => {
        if (store.pendingProposal) return [{ code: 'busy', path: '', message: 'A proposal is pending.' }];

        if (store.activePreviewId !== undefined) return [{ code: 'busy', path: '', message: 'A preview is active.' }];

        return [];
    };

    const requestId = () => `persistence-${++sequence}`;

    /** Decodes and installs a model as one replacement transaction with import origin. */
    const install = (text: string, id: string): DiagramPersistenceState => {
        const decoded = codec.decode(text);

        if (decoded.ok === false) return set({ status: 'error', requestId: id, diagnostics: decoded.diagnostics });

        const result: DiagramTransactionResult = store.transact({ id: `${id}-import`, origin: { kind: 'import' }, commands: [{ kind: 'replace-model', model: decoded.model as DiagramModel }] });

        switch (result.status) {
            case 'committed':
                return set({ status: 'committed', requestId: id, transaction: result, diagnostics: [] });
            case 'pending':
                return set({ status: 'pending', requestId: id, transaction: result, diagnostics: [] });
            case 'noop':
                return set({ status: 'noop', requestId: id, transaction: result, diagnostics: [] });
            case 'stale':
                return set({ status: 'stale', requestId: id, transaction: result, diagnostics: fromStore(result.diagnostics) });
            default:
                return set({ status: 'error', requestId: id, transaction: result, diagnostics: fromStore(result.diagnostics) });
        }
    };

    const start = (): { mine: number; context: { requestId: string; revision: number; signal: ReturnType<typeof createDiagramAbortController>['signal'] } } => {
        abort?.abort();

        const mine = ++token;
        const current = (abort = createDiagramAbortController());

        return { mine, context: { requestId: requestId(), revision: store.revision, signal: current.signal } };
    };

    const providerError = (id: string, extra: Partial<DiagramPersistenceState> = {}) => set({ status: 'error', requestId: id, ...extra, diagnostics: [{ code: 'provider-error', path: '', message: 'The storage provider failed.' }] });

    const runLoad = async (loader: DiagramPersistenceLoader): Promise<DiagramPersistenceState> => {
        const blocked = busy();

        if (blocked.length) return set({ status: 'error', diagnostics: blocked });

        last = { kind: 'load', loader };

        const { mine, context } = start();

        set({ status: 'loading', requestId: context.requestId, diagnostics: [] });

        let text: string;

        try {
            text = await loader(context);
        } catch {
            return mine === token ? providerError(context.requestId) : state;
        }

        // A cancelled or superseded job has already settled locally, so a late provider answer changes nothing.
        if (mine !== token) return state;

        if (store.revision !== context.revision || busy().length) return set({ status: 'stale', requestId: context.requestId, diagnostics: [{ code: 'stale', path: '', message: 'The model changed while loading.' }] });

        return install(text, context.requestId);
    };

    const runSave = async (saver: DiagramPersistenceSaver, checkpoint: DiagramSaveCheckpoint, text: string): Promise<DiagramPersistenceState> => {
        last = { kind: 'save', saver, checkpoint, text };

        const { mine, context } = start();
        const id = context.requestId;

        // The provider is told which revision this exact text is, not the store's current one.
        set({ status: 'saving', requestId: id, checkpointRevision: checkpoint.revision, diagnostics: [] });

        try {
            await saver(text, { ...context, revision: checkpoint.revision });
        } catch {
            return mine === token ? providerError(id, { checkpointRevision: checkpoint.revision, remoteAcknowledged: false }) : state;
        }

        if (mine !== token) return state;

        // The provider succeeded either way; only the local acknowledgement can be withheld.
        if (busy().length || !store.acknowledgeSave(checkpoint)) {
            return set({ status: 'stale', requestId: id, checkpointRevision: checkpoint.revision, remoteAcknowledged: true, diagnostics: [{ code: 'stale', path: '', message: 'The save was stored but could not be acknowledged locally.' }] });
        }

        return set({ status: 'saved', requestId: id, checkpointRevision: checkpoint.revision, remoteAcknowledged: true, diagnostics: [] });
    };

    return {
        get state() {
            return state;
        },

        subscribe(listener) {
            listeners.add(listener);

            return () => {
                listeners.delete(listener);
            };
        },

        cancel() {
            if (disposed || (state.status !== 'loading' && state.status !== 'saving')) return;

            token++;
            abort?.abort();
            abort = undefined;
            set({ status: 'cancelled', requestId: state.requestId, checkpointRevision: state.checkpointRevision, diagnostics: [] });
        },

        dispose() {
            if (disposed) return;

            token++;
            abort?.abort();
            set({ status: 'disposed', diagnostics: [] });
            disposed = true;
            listeners.clear();
        },

        import(text) {
            if (disposed) return state;

            const blocked = busy();

            if (blocked.length) return set({ status: 'error', diagnostics: blocked });

            // A synchronous import supersedes any provider job still in flight.
            token++;
            abort?.abort();
            abort = undefined;

            return install(text, requestId());
        },

        load(loader) {
            if (disposed) return Promise.resolve(state);

            return runLoad(loader);
        },

        save(saver) {
            if (disposed) return Promise.resolve(state);

            const blocked = busy();

            if (blocked.length) return Promise.resolve(set({ status: 'error', diagnostics: blocked }));

            const checkpoint = store.createSaveCheckpoint();
            const serialized = serializeDiagramModel(checkpoint.model);

            if (serialized.ok === false) return Promise.resolve(set({ status: 'error', checkpointRevision: checkpoint.revision, diagnostics: serialized.diagnostics }));

            return runSave(saver, checkpoint, serialized.value);
        },

        retry() {
            if (disposed) return Promise.resolve(state);

            if (!last) return Promise.resolve(set({ status: 'error', diagnostics: [{ code: 'provider-error', path: '', message: 'There is no operation to retry.' }] }));

            if (last.kind === 'load') return runLoad(last.loader);

            const blocked = busy();

            if (blocked.length) return Promise.resolve(set({ status: 'error', diagnostics: blocked }));

            // A save retry repeats the original bytes and checkpoint, never newer edits.
            return runSave(last.saver, last.checkpoint, last.text);
        }
    };
}

/**
 * Coordinates an application loader and saver with an existing store. One operation runs at a time (latest wins), and the application owns
 * storage, authentication and durability: a save is acknowledged on the store only when the provider resolves, and only for the checkpoint it
 * captured. The default codec reads native JSON; pass a {@link DiagramPersistenceCodec} to accept registered application envelopes.
 */
export class DiagramPersistenceController implements DiagramPersistenceControllerContract {
    private readonly controller: DiagramPersistenceControllerContract;

    constructor(store: DiagramStore, codec?: DiagramPersistenceCodecContract) {
        this.controller = createDiagramPersistenceController({ store, codec });
    }

    get state(): DiagramPersistenceState {
        return this.controller.state;
    }

    subscribe(listener: (state: DiagramPersistenceState) => void): () => void {
        return this.controller.subscribe(listener);
    }

    cancel(): void {
        this.controller.cancel();
    }

    dispose(): void {
        this.controller.dispose();
    }

    import(text: string): DiagramPersistenceState {
        return this.controller.import(text);
    }

    load(loader: DiagramPersistenceLoader): Promise<DiagramPersistenceState> {
        return this.controller.load(loader);
    }

    save(saver: DiagramPersistenceSaver): Promise<DiagramPersistenceState> {
        return this.controller.save(saver);
    }

    retry(): Promise<DiagramPersistenceState> {
        return this.controller.retry();
    }
}
