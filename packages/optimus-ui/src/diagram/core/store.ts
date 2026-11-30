import type {
    DiagramAcknowledgement,
    DiagramCollection,
    DiagramCollections,
    DiagramCommand,
    DiagramCommit,
    DiagramDiagnostic,
    DiagramEntity,
    DiagramModel,
    DiagramNodePreview,
    DiagramNotationModule,
    DiagramOrigin,
    DiagramPatch,
    DiagramPreviewEvent,
    DiagramProposal,
    DiagramReadonly,
    DiagramRecord,
    DiagramResult,
    DiagramSaveCheckpoint,
    DiagramStore,
    DiagramStoreDiagnostic,
    DiagramStoreOptions,
    DiagramTransaction,
    DiagramTransactionResult,
    DiagramTransactionStatus
} from '@openng/optimus-ui/types/diagram';
import { DiagramValidationContext, normalizeDiagramModel, normalizeDiagramRecord, pickMetadata, validateDiagramReferences } from './model';
import { deepEqual, deepFreeze, isPlainObject } from './utils';

const COLLECTIONS: readonly DiagramCollection[] = ['pages', 'layers', 'nodes', 'connectors'];
const ORIGIN_KINDS = new Set(['user', 'api', 'import', 'remote', 'undo', 'redo']);
const DEFAULT_HISTORY_LIMIT = 100;
const DEFAULT_RECEIPT_LIMIT = 4096;
const MAX_COMMANDS = 100_000;

type AnyRecord = DiagramRecord;
type Maps = { [K in DiagramCollection]: Map<string, DiagramCollections[K]> };
type Metadata = Omit<DiagramModel, DiagramCollection>;

/** An immutable snapshot of the authored model plus the per-collection indexes built for it. Neither is mutated after it is published. */
interface State {
    model: DiagramModel;
    maps: Maps;
}

interface HistoryEntry {
    patches: readonly DiagramPatch[];
}

type HistoryEffect = { kind: 'push' } | { kind: 'undo'; entry: HistoryEntry } | { kind: 'redo'; entry: HistoryEntry } | { kind: 'none' };

interface Pending {
    proposal: DiagramProposal;
    state: State;
    effect: HistoryEffect;
}

interface Preview {
    id: string;
    nodeId: string;
    value: DiagramReadonly<DiagramNodePreview>;
}

type Evaluation = { ok: true; state: State; patches: DiagramPatch[] } | { ok: false; diagnostics: DiagramStoreDiagnostic[] };

function buildMaps(model: DiagramModel): Maps {
    return {
        pages: new Map(model.pages.map((r) => [r.id, r])),
        layers: new Map(model.layers.map((r) => [r.id, r])),
        nodes: new Map(model.nodes.map((r) => [r.id, r])),
        connectors: new Map(model.connectors.map((r) => [r.id, r]))
    };
}

function stateOf(model: DiagramModel): State {
    return { model, maps: buildMaps(model) };
}

/** The same content, whatever the revision: records shared between snapshots compare by reference, so this is fast after an undo. */
function sameContent(a: DiagramModel, b: DiagramModel): boolean {
    if (a === b) return true;

    if (!deepEqual(pickMetadata(a), pickMetadata(b))) return false;

    for (const collection of COLLECTIONS) {
        const x = a[collection] as readonly unknown[];
        const y = b[collection] as readonly unknown[];

        if (x === y) continue;

        if (x.length !== y.length) return false;

        for (let i = 0; i < x.length; i++) if (!deepEqual(x[i], y[i])) return false;
    }

    return true;
}

function diag(code: DiagramStoreDiagnostic['code'], path: string, message: string): DiagramStoreDiagnostic {
    return { code, path, message };
}

/** The changes a command batch makes, on collections copied on first write so untouched ones stay shared with the previous snapshot. */
class Draft {
    readonly maps: Maps;
    meta: Metadata;
    readonly touched = new Set<DiagramCollection>();

    constructor(
        private readonly base: State,
        meta: Metadata
    ) {
        this.maps = { ...base.maps };
        this.meta = meta;
    }

    own<K extends DiagramCollection>(collection: K): Maps[K] {
        if (!this.touched.has(collection)) {
            this.touched.add(collection);
            (this.maps as Record<string, Map<string, unknown>>)[collection] = new Map(this.maps[collection] as Map<string, unknown>);
        }

        return this.maps[collection];
    }

    replaceAll(model: DiagramModel): void {
        const maps = buildMaps(model);

        for (const collection of COLLECTIONS) {
            (this.maps as Record<string, unknown>)[collection] = maps[collection];
            this.touched.add(collection);
        }

        this.meta = pickMetadata(model);
    }

    /** Fixes the final shape: records equal to the old ones keep the old reference, and the patches describe what really changed. */
    finish(): { state: State; patches: DiagramPatch[] } {
        const patches: DiagramPatch[] = [];
        const orderPatches: DiagramPatch[] = [];
        const changed = new Set<DiagramCollection>();

        for (const collection of COLLECTIONS) {
            if (!this.touched.has(collection)) continue;

            const before = this.base.maps[collection] as Map<string, AnyRecord>;
            const after = this.maps[collection] as Map<string, AnyRecord>;

            for (const [id, record] of after) {
                const old = before.get(id);

                if (old === undefined) {
                    patches.push({ kind: 'record', collection, id, before: null, after: record } as DiagramPatch);
                    changed.add(collection);
                } else if (old !== record) {
                    if (deepEqual(old, record)) after.set(id, old);
                    else {
                        patches.push({ kind: 'record', collection, id, before: old, after: record } as DiagramPatch);
                        changed.add(collection);
                    }
                }
            }

            for (const [id, old] of before) {
                if (!after.has(id)) {
                    patches.push({ kind: 'record', collection, id, before: old, after: null } as DiagramPatch);
                    changed.add(collection);
                }
            }

            const beforeIds = [...before.keys()];
            const afterIds = [...after.keys()];

            if (beforeIds.length !== afterIds.length || beforeIds.some((id, i) => id !== afterIds[i])) {
                orderPatches.push({ kind: 'order', collection, before: beforeIds, after: afterIds });
                changed.add(collection);
            }
        }

        patches.push(...orderPatches);

        const beforeMeta = pickMetadata(this.base.model);

        if (!deepEqual(beforeMeta, this.meta)) patches.push({ kind: 'metadata', before: beforeMeta, after: this.meta } as DiagramPatch);

        if (!patches.length) return { state: this.base, patches };

        const model: DiagramModel = {
            ...this.meta,
            pages: changed.has('pages') ? [...this.maps.pages.values()] : this.base.model.pages,
            layers: changed.has('layers') ? [...this.maps.layers.values()] : this.base.model.layers,
            nodes: changed.has('nodes') ? [...this.maps.nodes.values()] : this.base.model.nodes,
            connectors: changed.has('connectors') ? [...this.maps.connectors.values()] : this.base.model.connectors
        };
        // A collection that was touched but ended up equal keeps its previous Map too, so indexes never disagree with arrays.
        const maps: Maps = { ...this.base.maps };

        for (const collection of changed) (maps as Record<string, unknown>)[collection] = this.maps[collection];

        deepFreeze(model);
        deepFreeze(patches);

        return { state: { model, maps }, patches };
    }
}

function applyPatches(prev: State, patches: readonly DiagramPatch[], side: 'before' | 'after'): State {
    const maps: Maps = { ...prev.maps };
    const owned = new Set<DiagramCollection>();
    const own = (collection: DiagramCollection) => {
        if (!owned.has(collection)) {
            owned.add(collection);
            (maps as Record<string, unknown>)[collection] = new Map(maps[collection] as Map<string, unknown>);
        }

        return maps[collection] as Map<string, unknown>;
    };
    const orders = new Map<DiagramCollection, readonly string[]>();
    let meta = pickMetadata(prev.model);

    for (const patch of patches) {
        if (patch.kind === 'record') {
            const record = patch[side];

            if (record === null) own(patch.collection).delete(patch.id);
            else own(patch.collection).set(patch.id, record);
        } else if (patch.kind === 'order') orders.set(patch.collection, patch[side]);
        else meta = patch[side] as Metadata;
    }

    for (const [collection, ids] of orders) {
        const current = own(collection);
        const next = new Map<string, unknown>();

        for (const id of ids) {
            if (!current.has(id)) throw new Error('The history no longer matches the model.');

            next.set(id, current.get(id));
        }

        if (next.size !== current.size) throw new Error('The history no longer matches the model.');

        (maps as Record<string, unknown>)[collection] = next;
    }

    const arrays = (collection: DiagramCollection) => (owned.has(collection) ? [...(maps[collection] as Map<string, unknown>).values()] : prev.model[collection]);
    const model = deepFreeze({ ...meta, pages: arrays('pages'), layers: arrays('layers'), nodes: arrays('nodes'), connectors: arrays('connectors') } as DiagramModel);

    return { model, maps };
}

function safeCall<T>(fn: () => T): { ok: true; value: T } | { ok: false; error: unknown } {
    try {
        return { ok: true, value: fn() };
    } catch (error) {
        return { ok: false, error };
    }
}

/**
 * Validates the options and the candidate model and, when both are acceptable, creates a store. Managed mode (the default) commits valid
 * transactions at once; controlled mode turns them into proposals that the host accepts or rejects.
 */
export function createDiagramStore(model: unknown, options: DiagramStoreOptions = {}): DiagramResult<DiagramStore> {
    const bad = (path: string, message: string): DiagramResult<DiagramStore> => ({ ok: false, diagnostics: [{ code: 'invalid-schema', path, message }] });

    if (options === null || typeof options !== 'object') return bad('/options', 'The options must be an object.');

    if (options.mode !== undefined && options.mode !== 'managed' && options.mode !== 'controlled') return bad('/options/mode', 'Must be managed or controlled.');

    if (options.revision !== undefined && !(Number.isSafeInteger(options.revision) && options.revision >= 0)) return bad('/options/revision', 'Must be a nonnegative safe integer.');

    if (options.historyLimit !== undefined && !(Number.isSafeInteger(options.historyLimit) && options.historyLimit >= 0)) return bad('/options/historyLimit', 'Must be a nonnegative safe integer.');

    if (options.receiptLimit !== undefined && options.receiptLimit !== 'lifetime' && !(Number.isSafeInteger(options.receiptLimit) && options.receiptLimit > 0)) {
        return bad('/options/receiptLimit', 'Must be a positive safe integer or lifetime.');
    }

    const modules = options.notationModules ?? [];
    const moduleIds = new Set<string>();

    for (let i = 0; i < modules.length; i++) {
        const m = modules[i];

        if (!m || typeof m.id !== 'string' || !m.id || typeof m.validate !== 'function') return bad(`/options/notationModules/${i}`, 'A notation module needs an id and a validate function.');

        if (moduleIds.has(m.id)) return bad(`/options/notationModules/${i}/id`, 'The module ID is already registered.');

        moduleIds.add(m.id);
    }

    const normalized = normalizeDiagramModel(model, { freeze: true });

    if (normalized.ok === false) return { ok: false, diagnostics: normalized.diagnostics };

    const store = new DiagramStoreImpl(stateOf(normalized.value), options, modules);
    const semantic = store.checkNotation(normalized.value);

    if (semantic.length) return { ok: false, diagnostics: semantic.map((d) => ({ code: d.code as DiagramDiagnostic['code'], path: d.path, message: d.message })) };

    return { ok: true, value: store };
}

class DiagramStoreImpl implements DiagramStore {
    private current: State;
    private saved: DiagramModel;
    private _revision: number;
    private _acknowledgedSaveRevision: number;
    private readonly mode: 'managed' | 'controlled';
    private readonly historyLimit: number;
    private readonly receiptLimit: number;
    private readonly receipts = new Map<string, DiagramTransactionStatus>();
    private readonly undoStack: HistoryEntry[] = [];
    private readonly redoStack: HistoryEntry[] = [];
    private pending: Pending | undefined;
    private preview: Preview | undefined;
    private disposed = false;
    private inHook = false;
    private readonly checkpoints = new WeakSet<object>();
    private dirtyCache: { model: DiagramModel; saved: DiagramModel; value: boolean } | undefined;
    private adjacency: { connectors: readonly unknown[]; incoming: Map<string, string[]>; outgoing: Map<string, string[]> } | undefined;
    private readonly orderCache = new WeakMap<object, readonly string[]>();

    private readonly entityListeners = new Map<string, Set<(record: DiagramEntity | undefined) => void>>();
    private readonly commitListeners = new Set<(commit: DiagramCommit) => void>();
    private readonly proposalListeners = new Set<(proposal: DiagramProposal) => void>();
    private readonly previewListeners = new Set<(event: DiagramPreviewEvent) => void>();
    private readonly transactionListeners = new Set<(result: DiagramTransactionResult) => void>();

    constructor(
        state: State,
        private readonly options: DiagramStoreOptions,
        private readonly modules: readonly DiagramNotationModule[]
    ) {
        this.current = state;
        this.saved = state.model;
        this._revision = options.revision ?? 0;
        this._acknowledgedSaveRevision = this._revision;
        this.mode = options.mode ?? 'managed';
        this.historyLimit = options.historyLimit ?? DEFAULT_HISTORY_LIMIT;
        this.receiptLimit = options.receiptLimit === 'lifetime' ? Infinity : (options.receiptLimit ?? DEFAULT_RECEIPT_LIMIT);
    }

    // Reads

    getSnapshot(): DiagramReadonly<DiagramModel> {
        return this.current.model;
    }

    get revision(): number {
        return this._revision;
    }

    get isDirty(): boolean {
        const cache = this.dirtyCache;

        if (cache && cache.model === this.current.model && cache.saved === this.saved) return cache.value;

        const value = !sameContent(this.current.model, this.saved);

        this.dirtyCache = { model: this.current.model, saved: this.saved, value };

        return value;
    }

    get acknowledgedSaveRevision(): number {
        return this._acknowledgedSaveRevision;
    }

    get canUndo(): boolean {
        return !this.disposed && !this.pending && this.undoStack.length > 0;
    }

    get canRedo(): boolean {
        return !this.disposed && !this.pending && this.redoStack.length > 0;
    }

    get historySize(): number {
        return this.undoStack.length;
    }

    get pendingProposal(): DiagramProposal | undefined {
        return this.pending?.proposal;
    }

    get activePreviewId(): string | undefined {
        return this.preview?.id;
    }

    inspectHistory(direction: 'undo' | 'redo'): readonly DiagramPatch[] {
        const stack = direction === 'undo' ? this.undoStack : this.redoStack;
        const entry = stack[stack.length - 1];

        if (!entry) return [];

        return direction === 'undo' ? invert(entry.patches) : entry.patches;
    }

    getEntity(id: string): DiagramEntity | undefined {
        const maps = this.current.maps;

        return (maps.pages.get(id) ?? maps.layers.get(id) ?? maps.nodes.get(id) ?? maps.connectors.get(id)) as DiagramEntity | undefined;
    }

    getRecord<K extends DiagramCollection>(collection: K, id: string): DiagramReadonly<DiagramCollections[K]> | undefined {
        return this.current.maps[collection].get(id) as DiagramReadonly<DiagramCollections[K]> | undefined;
    }

    getOrder(collection: DiagramCollection): readonly string[] {
        const records = this.current.model[collection];
        let order = this.orderCache.get(records);

        if (!order) {
            order = Object.freeze(records.map((r) => r.id));
            this.orderCache.set(records, order);
        }

        return order;
    }

    getIncoming(nodeId: string): readonly string[] {
        return this.index().incoming.get(nodeId) ?? [];
    }

    getOutgoing(nodeId: string): readonly string[] {
        return this.index().outgoing.get(nodeId) ?? [];
    }

    private index() {
        const connectors = this.current.model.connectors;

        let adjacency = this.adjacency;

        if (adjacency?.connectors !== connectors) {
            const incoming = new Map<string, string[]>();
            const outgoing = new Map<string, string[]>();
            const push = (map: Map<string, string[]>, key: string, value: string) => (map.has(key) ? map.get(key)!.push(value) : map.set(key, [value]));

            for (const c of connectors) {
                if (c.source.kind === 'node') push(outgoing, c.source.nodeId, c.id);
                if (c.target.kind === 'node') push(incoming, c.target.nodeId, c.id);
            }

            adjacency = this.adjacency = { connectors, incoming, outgoing };
        }

        return adjacency;
    }

    getPreview(nodeId: string): DiagramReadonly<DiagramNodePreview> | undefined {
        return this.preview?.nodeId === nodeId ? this.preview.value : undefined;
    }

    hasNotationModule(id: string): boolean {
        return this.modules.some((m) => m.id === id);
    }

    /** The notation modules installed at creation. */
    get notationModules(): readonly DiagramNotationModule[] {
        return this.modules;
    }

    // Subscriptions

    private subscribe<T>(set: Set<T>, listener: T): () => void {
        if (this.disposed) return () => undefined;

        set.add(listener);

        return () => {
            set.delete(listener);
        };
    }

    subscribeEntity(id: string, listener: (record: DiagramEntity | undefined) => void): () => void {
        if (this.disposed) return () => undefined;

        let set = this.entityListeners.get(id);

        if (!set) this.entityListeners.set(id, (set = new Set()));

        set.add(listener);

        return () => {
            const current = this.entityListeners.get(id);

            current?.delete(listener);

            if (current && !current.size) this.entityListeners.delete(id);
        };
    }

    subscribeCommits(listener: (commit: DiagramCommit) => void): () => void {
        return this.subscribe(this.commitListeners, listener);
    }

    subscribeProposals(listener: (proposal: DiagramProposal) => void): () => void {
        return this.subscribe(this.proposalListeners, listener);
    }

    subscribePreviews(listener: (event: DiagramPreviewEvent) => void): () => void {
        return this.subscribe(this.previewListeners, listener);
    }

    subscribeTransactions(listener: (result: DiagramTransactionResult) => void): () => void {
        return this.subscribe(this.transactionListeners, listener);
    }

    /** Observers run after the state is final, and a failing one neither aborts the commit nor stops the others. */
    private emit<T>(listeners: Iterable<(value: T) => void>, value: T): void {
        for (const listener of [...listeners]) {
            const outcome = safeCall(() => listener(value));

            if (outcome.ok === false) this.reportObserverError(outcome.error);
        }
    }

    private reportObserverError(error: unknown): void {
        const handler = this.options.onObserverError;

        if (handler) safeCall(() => handler(error));
    }

    // Results and receipts

    private result(status: DiagramTransactionStatus, transactionId: string, diagnostics: readonly DiagramStoreDiagnostic[] = []): DiagramTransactionResult {
        const result: DiagramTransactionResult = { status, transactionId, revision: this._revision, diagnostics };

        this.emit(this.transactionListeners, result);

        return result;
    }

    /** Remembers that this ID was decided. The oldest receipts expire first; reading one does not renew it. */
    private finalize(id: string, status: DiagramTransactionStatus): void {
        this.receipts.delete(id);
        this.receipts.set(id, status);

        while (this.receipts.size > this.receiptLimit) this.receipts.delete(this.receipts.keys().next().value as string);
    }

    private reject(transactionId: string, diagnostics: DiagramStoreDiagnostic[], finalize = true): DiagramTransactionResult {
        if (finalize) this.finalize(transactionId, 'rejected');

        return this.result('rejected', transactionId, diagnostics);
    }

    // Evaluation

    /** Applies commands to a draft of the current state and validates the outcome as a whole. Nothing is committed here. */
    private evaluate(commands: readonly DiagramCommand[], base: State = this.current): Evaluation {
        const diagnostics: DiagramStoreDiagnostic[] = [];
        const draft = new Draft(base, pickMetadata(base.model));

        if (!Array.isArray(commands)) return { ok: false, diagnostics: [diag('invalid-command', '/commands', 'The commands must be an array.')] };

        if (commands.length > MAX_COMMANDS) return { ok: false, diagnostics: [diag('resource-limit', '/commands', 'There are too many commands.')] };

        commands.forEach((command, i) => this.applyCommand(draft, command, `/commands/${i}`, diagnostics));

        if (diagnostics.length) return { ok: false, diagnostics };

        const { state, patches } = draft.finish();

        if (!patches.length) return { ok: true, state, patches };

        const ctx = new DiagramValidationContext();

        validateDiagramReferences(state.model, ctx);

        if (!ctx.ok) return { ok: false, diagnostics: ctx.diagnostics };

        const semantic = this.checkNotation(state.model);

        if (semantic.length) return { ok: false, diagnostics: semantic };

        return { ok: true, state, patches };
    }

    /** @internal Runs the semantic hooks of the notation modules; a throwing module is reported, never propagated. */
    checkNotation(model: DiagramModel): DiagramStoreDiagnostic[] {
        const out: DiagramStoreDiagnostic[] = [];

        for (const module of this.modules) {
            const outcome = safeCall(() => module.validate(model));

            if (outcome.ok === false) out.push(diag('notation-error', '', `The notation module "${module.id}" failed to validate.`));
            else if (Array.isArray(outcome.value)) for (const d of outcome.value) out.push(diag(d.code, d.path, d.message));
        }

        return out;
    }

    private applyCommand(draft: Draft, command: DiagramCommand, path: string, diagnostics: DiagramStoreDiagnostic[]): void {
        if (!isPlainObject(command) || typeof command.kind !== 'string') {
            diagnostics.push(diag('invalid-command', path, 'The command must be an object with a kind.'));

            return;
        }

        if (command.kind === 'replace-model') {
            const result = normalizeDiagramModel(command.model);

            if (result.ok === true) draft.replaceAll(result.value);
            else for (const d of result.diagnostics) diagnostics.push(diag(d.code, `${path}/model${d.path}`, d.message));

            return;
        }

        const collection = (command as { collection?: unknown }).collection;

        if (!COLLECTIONS.includes(collection as DiagramCollection)) {
            diagnostics.push(diag('invalid-command', `${path}/collection`, 'Must be pages, layers, nodes or connectors.'));

            return;
        }

        const c = collection as DiagramCollection;
        const records = draft.maps[c] as Map<string, AnyRecord>;
        const normalize = (input: unknown, at: string): AnyRecord | undefined => {
            const ctx = new DiagramValidationContext();
            const record = normalizeDiagramRecord(c, input, at, ctx);

            for (const d of ctx.diagnostics) diagnostics.push(diag(d.code, d.path, d.message));

            return ctx.ok ? record : undefined;
        };

        switch (command.kind) {
            case 'add': {
                const record = normalize(command.record, `${path}/record`);
                const index = command.index;

                if (!record) return;

                if (records.has(record.id)) {
                    diagnostics.push(diag('duplicate-id', `${path}/record/id`, 'A record with this ID already exists.'));

                    return;
                }

                if (index !== undefined && !(Number.isInteger(index) && index >= 0 && index <= records.size)) {
                    diagnostics.push(diag('invalid-command', `${path}/index`, 'Must be an integer from 0 to the size of the collection.'));

                    return;
                }

                const target = draft.own(c) as Map<string, AnyRecord>;

                if (index === undefined || index === target.size) target.set(record.id, record);
                else {
                    const entries = [...target];

                    entries.splice(index, 0, [record.id, record]);
                    target.clear();
                    for (const [k, v] of entries) target.set(k, v);
                }

                return;
            }
            case 'replace': {
                const record = normalize(command.record, `${path}/record`);

                if (!record) return;

                if (!records.has(record.id)) {
                    diagnostics.push(diag('invalid-command', `${path}/record/id`, 'The record does not exist.'));

                    return;
                }

                (draft.own(c) as Map<string, AnyRecord>).set(record.id, record);

                return;
            }
            case 'update': {
                const existing = typeof command.id === 'string' ? records.get(command.id) : undefined;

                if (!existing) {
                    diagnostics.push(diag('invalid-command', `${path}/id`, 'The record does not exist.'));

                    return;
                }

                if (!isPlainObject(command.changes)) {
                    diagnostics.push(diag('invalid-command', `${path}/changes`, 'The changes must be an object.'));

                    return;
                }

                if (Object.prototype.hasOwnProperty.call(command.changes, 'id')) {
                    diagnostics.push(diag('invalid-command', `${path}/changes/id`, 'The ID of a record cannot change.'));

                    return;
                }

                const merged: Record<string, unknown> = { ...existing };

                for (const key of Object.keys(command.changes)) {
                    const value = (command.changes as Record<string, unknown>)[key];

                    if (value === undefined) delete merged[key];
                    else merged[key] = value;
                }

                const record = normalize(merged, `${path}/changes`);

                if (record) (draft.own(c) as Map<string, AnyRecord>).set(record.id, record);

                return;
            }
            case 'remove': {
                if (typeof command.id !== 'string' || !records.has(command.id)) {
                    diagnostics.push(diag('invalid-command', `${path}/id`, 'The record does not exist.'));

                    return;
                }

                (draft.own(c) as Map<string, AnyRecord>).delete(command.id);

                return;
            }
            case 'reorder': {
                const ids = command.ids;

                if (!Array.isArray(ids) || ids.length !== records.size || new Set(ids).size !== ids.length || ids.some((id) => typeof id !== 'string' || !records.has(id))) {
                    diagnostics.push(diag('invalid-command', `${path}/ids`, 'Must list every ID of the collection exactly once.'));

                    return;
                }

                const target = draft.own(c) as Map<string, AnyRecord>;
                const entries = ids.map((id) => [id, target.get(id)!] as const);

                target.clear();
                for (const [k, v] of entries) target.set(k, v);

                return;
            }
            default:
                diagnostics.push(diag('invalid-command', `${path}/kind`, 'Must be add, replace, update, remove, reorder or replace-model.'));
        }
    }

    validateCommands(commands: readonly DiagramCommand[]): readonly DiagramStoreDiagnostic[] {
        if (this.disposed) return [diag('disposed', '', 'The store is disposed.')];

        const evaluation = this.evaluate(commands);

        return evaluation.ok === true ? [] : evaluation.diagnostics;
    }

    // Writes

    /** Checks that apply to every write before it is evaluated. Returns the result to hand back when one fails. */
    private preflight(id: unknown, origin: unknown): DiagramTransactionResult | undefined {
        const transactionId = typeof id === 'string' ? id : '';

        if (this.disposed) return this.result('rejected', transactionId, [diag('disposed', '', 'The store is disposed.')]);

        if (typeof id !== 'string' || !id || id.length > 256) return this.result('rejected', transactionId, [diag('invalid-command', '/id', 'The transaction ID must be a non-empty string.')]);

        if (!isPlainObject(origin) || !ORIGIN_KINDS.has(origin['kind'] as string)) return this.result('rejected', id, [diag('invalid-command', '/origin/kind', 'Must be user, api, import, remote, undo or redo.')]);

        if (this.inHook) return this.result('rejected', id, [diag('busy', '', 'Writes are not allowed from beforeTransaction.')]);

        if (this.receipts.has(id) || this.pending?.proposal.id === id) return this.result('duplicate', id);

        if (this.pending) return this.result('rejected', id, [diag('busy', '', 'A proposal is pending.')]);

        return undefined;
    }

    transact(transaction: DiagramTransaction): DiagramTransactionResult {
        const failed = this.preflight(transaction?.id, transaction?.origin);

        if (failed) return failed;

        const { id, origin, baseRevision, commands } = transaction;

        if (baseRevision !== undefined && baseRevision !== this._revision) return this.result('stale', id, [diag('stale-revision', '/baseRevision', 'The base revision is not the current revision.')]);

        const evaluation = this.evaluate(commands);

        if (evaluation.ok === false) return this.reject(id, evaluation.diagnostics);

        if (!evaluation.patches.length) {
            this.finalize(id, 'noop');

            return this.result('noop', id);
        }

        return this.submit(id, origin, evaluation.state, evaluation.patches, { kind: 'push' });
    }

    private snapshotOrigin(origin: DiagramOrigin): DiagramReadonly<DiagramOrigin> {
        return deepFreeze({ ...origin });
    }

    /** The shared tail of an edit, undo and redo: veto, then commit at once (managed) or hold as a proposal (controlled). */
    private submit(id: string, origin: DiagramOrigin, state: State, patches: DiagramPatch[], effect: HistoryEffect): DiagramTransactionResult {
        const proposal: DiagramProposal = deepFreeze({ id, origin: this.snapshotOrigin(origin), baseRevision: this._revision, model: state.model, patches });
        const hook = this.options.beforeTransaction;

        if (hook) {
            this.inHook = true;

            const outcome = safeCall(() => hook(proposal));

            this.inHook = false;

            if (outcome.ok === false) return this.reject(id, [diag('proposal-rejected', '', 'beforeTransaction threw an error.')]);

            if (outcome.value === false) {
                this.finalize(id, 'cancelled');

                return this.result('cancelled', id, [diag('proposal-rejected', '', 'beforeTransaction vetoed the transaction.')]);
            }
        }

        if (this.mode === 'controlled') {
            this.pending = { proposal, state, effect };
            this.emit(this.proposalListeners, proposal);

            return this.result('pending', id);
        }

        this.install(proposal, state, effect);
        this.finalize(id, 'committed');

        return this.result('committed', id);
    }

    /** Publishes an accepted proposal: state, revision, history, then the observers. */
    private install(proposal: DiagramProposal, state: State, effect: HistoryEffect): void {
        this.current = state;
        this._revision = proposal.baseRevision + 1;

        if (effect.kind === 'push') {
            if (this.historyLimit > 0) {
                this.undoStack.push({ patches: proposal.patches });

                if (this.undoStack.length > this.historyLimit) this.undoStack.shift();
            }

            this.redoStack.length = 0;
        } else if (effect.kind === 'undo') {
            this.undoStack.pop();
            this.redoStack.push(effect.entry);
        } else if (effect.kind === 'redo') {
            this.redoStack.pop();
            this.undoStack.push(effect.entry);
        }

        this.afterChange(state, proposal.patches, { revision: this._revision, id: proposal.id, origin: proposal.origin, baseRevision: proposal.baseRevision, model: state.model, patches: proposal.patches });
    }

    private afterChange(state: State, patches: readonly DiagramPatch[], commit: DiagramCommit): void {
        if (this.preview && !state.maps.nodes.has(this.preview.nodeId)) this.endPreview();

        const notified = new Set<string>();

        for (const patch of patches) {
            if (patch.kind !== 'record' || notified.has(patch.id)) continue;

            notified.add(patch.id);

            const listeners = this.entityListeners.get(patch.id);

            if (listeners) this.emit(listeners, this.getEntity(patch.id));
        }

        this.emit(this.commitListeners, deepFreeze(commit));
    }

    undo(transactionId: string, origin: DiagramOrigin = { kind: 'undo' }): DiagramTransactionResult {
        return this.replay('undo', transactionId, origin);
    }

    redo(transactionId: string, origin: DiagramOrigin = { kind: 'redo' }): DiagramTransactionResult {
        return this.replay('redo', transactionId, origin);
    }

    private replay(direction: 'undo' | 'redo', id: string, origin: DiagramOrigin): DiagramTransactionResult {
        const failed = this.preflight(id, origin);

        if (failed) return failed;

        const stack = direction === 'undo' ? this.undoStack : this.redoStack;
        const entry = stack[stack.length - 1];

        if (!entry) return this.result('rejected', id, [diag('history-unavailable', '', direction === 'undo' ? 'There is nothing to undo.' : 'There is nothing to redo.')]);

        const patches = direction === 'undo' ? invert(entry.patches) : [...entry.patches];
        let state: State;

        try {
            state = applyPatches(this.current, entry.patches, direction === 'undo' ? 'before' : 'after');
        } catch {
            return this.reject(id, [diag('history-unavailable', '', 'The history no longer matches the model.')]);
        }

        deepFreeze(patches);

        return this.submit(id, origin, state, patches, { kind: direction, entry });
    }

    acknowledge(acknowledgement: DiagramAcknowledgement): DiagramTransactionResult {
        const id = typeof acknowledgement?.transactionId === 'string' ? acknowledgement.transactionId : '';

        if (this.disposed) return this.result('rejected', id, [diag('disposed', '', 'The store is disposed.')]);

        if (this.mode !== 'controlled') return this.result('rejected', id, [diag('ownership-mode', '', 'Only a controlled store takes acknowledgements.')]);

        if (!id) return this.result('rejected', id, [diag('invalid-command', '/transactionId', 'The transaction ID must be a non-empty string.')]);

        // A decided ID answers duplicate before its base is even looked at, so a retried acknowledgement cannot apply twice.
        if (this.receipts.has(id)) return this.result('duplicate', id);

        const pending = this.pending;

        if (!pending || pending.proposal.id !== id || pending.proposal.baseRevision !== acknowledgement.baseRevision || pending.proposal.baseRevision !== this._revision) {
            return this.result('stale', id, [diag('stale-revision', '', 'The acknowledgement does not match the pending proposal.')]);
        }

        if (acknowledgement.status === 'rejected') {
            this.pending = undefined;
            this.finalize(id, 'rejected');

            return this.result('rejected', id, [diag('proposal-rejected', '', 'The host rejected the proposal.')]);
        }

        if (acknowledgement.status !== 'accepted' || acknowledgement.revision !== pending.proposal.baseRevision + 1) {
            return this.result('stale', id, [diag('stale-revision', '/revision', 'The accepted revision must follow the base revision.')]);
        }

        this.pending = undefined;
        this.install(pending.proposal, pending.state, pending.effect);
        this.finalize(id, 'committed');

        return this.result('committed', id);
    }

    cancelProposal(proposalId: string): DiagramTransactionResult {
        const id = typeof proposalId === 'string' ? proposalId : '';

        if (this.disposed) return this.result('rejected', id, [diag('disposed', '', 'The store is disposed.')]);

        if (this.receipts.has(id)) return this.result('duplicate', id);

        if (!this.pending || this.pending.proposal.id !== id) return this.result('stale', id, [diag('stale-revision', '', 'No pending proposal has this ID.')]);

        this.pending = undefined;
        this.finalize(id, 'cancelled');

        return this.result('cancelled', id);
    }

    synchronize(model: unknown, revision: number, transactionId: string, origin: DiagramOrigin = { kind: 'remote' }): DiagramTransactionResult {
        const id = typeof transactionId === 'string' ? transactionId : '';

        if (this.disposed) return this.result('rejected', id, [diag('disposed', '', 'The store is disposed.')]);

        if (this.mode !== 'controlled') return this.result('rejected', id, [diag('ownership-mode', '', 'Only a controlled store can synchronize.')]);

        if (!id || id.length > 256) return this.result('rejected', id, [diag('invalid-command', '/transactionId', 'The transaction ID must be a non-empty string.')]);

        if (!isPlainObject(origin) || !ORIGIN_KINDS.has(origin['kind'] as string)) return this.result('rejected', id, [diag('invalid-command', '/origin/kind', 'Must be user, api, import, remote, undo or redo.')]);

        if (this.receipts.has(id)) return this.result('duplicate', id);

        if (this.pending?.proposal.id === id) return this.result('rejected', id, [diag('invalid-command', '/transactionId', 'Resolve the pending proposal with acknowledge, not synchronize.')]);

        if (!Number.isSafeInteger(revision) || revision < 0) return this.result('rejected', id, [diag('invalid-command', '/revision', 'Must be a nonnegative safe integer.')]);

        const normalized = normalizeDiagramModel(model, { freeze: true });

        if (normalized.ok === false)
            return this.reject(
                id,
                normalized.diagnostics.map((d) => diag(d.code, `/model${d.path}`, d.message))
            );

        const semantic = this.checkNotation(normalized.value);

        if (semantic.length) return this.reject(id, semantic);

        if (revision < this._revision) return this.result('stale', id, [diag('stale-revision', '/revision', 'The snapshot is older than the current revision.')]);

        const same = sameContent(normalized.value, this.current.model);

        if (revision === this._revision) {
            // An echo of what the store already holds is not an event, so it does not use up a receipt.
            if (same) return this.result('noop', id);

            return this.result('stale', id, [diag('stale-revision', '/revision', 'A different snapshot cannot take the current revision.')]);
        }

        const before = this.current;
        // The diff reuses the records that are equal, so entity observers only hear about real changes.
        const draft = new Draft(before, pickMetadata(before.model));

        draft.replaceAll(normalized.value);

        const { state, patches } = draft.finish();
        const baseRevision = this._revision;

        if (this.pending) {
            this.finalize(this.pending.proposal.id, 'stale');
            this.pending = undefined;
        }

        this.undoStack.length = 0;
        this.redoStack.length = 0;
        this.endPreview();
        this.current = state;
        this._revision = revision;
        this.afterChange(state, patches, { revision, id, origin: this.snapshotOrigin(origin), baseRevision, model: state.model, patches });
        this.finalize(id, 'committed');

        return this.result('committed', id);
    }

    // Saving

    createSaveCheckpoint(): DiagramSaveCheckpoint {
        const checkpoint = Object.freeze({ revision: this._revision, model: this.current.model });

        this.checkpoints.add(checkpoint);

        return checkpoint;
    }

    acknowledgeSave(checkpoint: DiagramSaveCheckpoint): boolean {
        if (this.disposed || !checkpoint || !this.checkpoints.has(checkpoint) || checkpoint.revision < this._acknowledgedSaveRevision) return false;

        this.saved = checkpoint.model as DiagramModel;
        this._acknowledgedSaveRevision = checkpoint.revision;

        return true;
    }

    // Previews

    private validPreview(value: unknown): DiagramResult<DiagramReadonly<DiagramNodePreview>> {
        const diagnostics: DiagramDiagnostic[] = [];
        const b = (value as DiagramNodePreview | undefined)?.bounds;
        const num = (n: unknown) => typeof n === 'number' && Number.isFinite(n);

        if (!isPlainObject(value) || !isPlainObject(b)) return { ok: false, diagnostics: [{ code: 'invalid-schema', path: '', message: 'The preview needs bounds and a rotation.' }] };

        if (!num(b['x']) || !num(b['y'])) diagnostics.push({ code: 'invalid-geometry', path: '/bounds', message: 'The position must be finite.' });

        if (!num(b['width']) || !num(b['height']) || (b['width'] as number) <= 0 || (b['height'] as number) <= 0) diagnostics.push({ code: 'invalid-geometry', path: '/bounds', message: 'The size must be positive and finite.' });

        if (!num(value['rotation'])) diagnostics.push({ code: 'invalid-geometry', path: '/rotation', message: 'The rotation must be finite.' });

        if (diagnostics.length) return { ok: false, diagnostics };

        const bounds = b as unknown as DiagramNodePreview['bounds'];

        return { ok: true, value: deepFreeze({ bounds: { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height }, rotation: value['rotation'] as number }) };
    }

    beginPreview(previewId: string, nodeId: string, value: DiagramNodePreview): DiagramTransactionResult {
        const id = typeof previewId === 'string' ? previewId : '';
        const refuse = (diagnostics: DiagramStoreDiagnostic[]) => ({ status: 'rejected' as const, transactionId: id, revision: this._revision, diagnostics });

        if (this.disposed) return refuse([diag('disposed', '', 'The store is disposed.')]);

        if (!id) return refuse([diag('invalid-command', '/previewId', 'The preview token must be a non-empty string.')]);

        if (this.pending) return refuse([diag('busy', '', 'A proposal is pending.')]);

        if (this.preview) return refuse([diag('busy', '', 'Another preview is active.')]);

        if (!this.current.maps.nodes.has(nodeId)) return refuse([diag('invalid-reference', '/nodeId', 'The node does not exist.')]);

        const checked = this.validPreview(value);

        if (checked.ok === false) return refuse(checked.diagnostics.map((d) => diag(d.code, `/value${d.path}`, d.message)));

        this.preview = { id, nodeId, value: checked.value };
        this.emit(this.previewListeners, { nodeId, value: checked.value });

        return { status: 'pending', transactionId: id, revision: this._revision, diagnostics: [] };
    }

    updatePreview(previewId: string, value: DiagramNodePreview): DiagramResult<DiagramReadonly<DiagramNodePreview>> {
        if (this.disposed || !this.preview || this.preview.id !== previewId) return { ok: false, diagnostics: [{ code: 'invalid-reference', path: '/previewId', message: 'No active preview has this token.' }] };

        const checked = this.validPreview(value);

        if (checked.ok === false) return checked;

        this.preview = { ...this.preview, value: checked.value };
        this.emit(this.previewListeners, { nodeId: this.preview.nodeId, value: checked.value });

        return checked;
    }

    cancelPreview(previewId?: string): boolean {
        if (!this.preview || (previewId !== undefined && this.preview.id !== previewId)) return false;

        this.endPreview();

        return true;
    }

    private endPreview(): void {
        const preview = this.preview;

        if (!preview) return;

        this.preview = undefined;
        this.emit(this.previewListeners, { nodeId: preview.nodeId, value: null });
    }

    finishPreview(previewId: string, transactionId: string, origin: DiagramOrigin = { kind: 'user' }): DiagramTransactionResult {
        const preview = this.preview;

        if (this.disposed || !preview || preview.id !== previewId) {
            return this.result('rejected', typeof transactionId === 'string' ? transactionId : '', [diag(this.disposed ? 'disposed' : 'invalid-command', '/previewId', 'No active preview has this token.')]);
        }

        this.endPreview();

        const { bounds, rotation } = preview.value;

        return this.transact({
            id: transactionId,
            origin,
            commands: [{ kind: 'update', collection: 'nodes', id: preview.nodeId, changes: { bounds: { ...bounds }, rotation } }]
        });
    }

    commitPreview(previewId: string, transactionId: string, origin?: DiagramOrigin): DiagramTransactionResult {
        return this.finishPreview(previewId, transactionId, origin);
    }

    dispose(): void {
        if (this.disposed) return;

        this.endPreview();
        this.disposed = true;
        this.pending = undefined;
        this.undoStack.length = 0;
        this.redoStack.length = 0;
        this.entityListeners.clear();
        this.commitListeners.clear();
        this.proposalListeners.clear();
        this.previewListeners.clear();
        this.transactionListeners.clear();
    }
}

/** The patches that undo `patches`: swapped sides, in reverse order. */
function invert(patches: readonly DiagramPatch[]): DiagramPatch[] {
    return [...patches].reverse().map((p) => ({ ...p, before: p.after, after: p.before }) as DiagramPatch);
}
