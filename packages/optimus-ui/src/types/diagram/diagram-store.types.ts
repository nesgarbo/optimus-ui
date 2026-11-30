/**
 * The runtime contracts of the diagram core: the store and its transactions, notation modules, the clipboard and persistence controllers.
 * Nothing here depends on Angular or the DOM.
 */
import type { DiagramBounds, DiagramCollection, DiagramCollections, DiagramDiagnostic, DiagramDiagnosticCode, DiagramJsonValue, DiagramModel, DiagramOrigin, DiagramPoint, DiagramReadonly, DiagramRecord, DiagramResult } from './diagram-model.types';
import type { DiagramNodePreview } from './diagram-scene.types';

export type DiagramStoreDiagnosticCode = DiagramDiagnosticCode | 'invalid-command' | 'stale-revision' | 'busy' | 'disposed' | 'ownership-mode' | 'history-unavailable' | 'proposal-rejected';

export interface DiagramStoreDiagnostic {
    code: DiagramStoreDiagnosticCode;
    /** A JSON Pointer. Messages never echo model values. */
    path: string;
    message: string;
}

export type DiagramTransactionStatus = 'committed' | 'pending' | 'rejected' | 'cancelled' | 'stale' | 'duplicate' | 'noop';

export type DiagramCommand =
    | {
          [K in DiagramCollection]:
              | { kind: 'add'; collection: K; record: DiagramCollections[K]; index?: number }
              | { kind: 'replace'; collection: K; record: DiagramCollections[K] }
              | { kind: 'update'; collection: K; id: string; changes: Partial<Omit<DiagramCollections[K], 'id'>> }
              | { kind: 'remove'; collection: K; id: string }
              | { kind: 'reorder'; collection: K; ids: readonly string[] };
      }[DiagramCollection]
    | { kind: 'replace-model'; model: DiagramModel };

export interface DiagramTransaction {
    id: string;
    origin: DiagramOrigin;
    /** When given, it must match the current revision, or the transaction is `stale`. */
    baseRevision?: number;
    commands: readonly DiagramCommand[];
}

export interface DiagramTransactionResult {
    status: DiagramTransactionStatus;
    transactionId: string;
    /** The committed revision at the time of the result. */
    revision: number;
    diagnostics: readonly DiagramStoreDiagnostic[];
}

/** A record, order or metadata change. `before`/`after` are `null` when the record did not exist on that side. */
export type DiagramPatch =
    | {
          [K in DiagramCollection]: { kind: 'record'; collection: K; id: string; before: DiagramReadonly<DiagramCollections[K]> | null; after: DiagramReadonly<DiagramCollections[K]> | null };
      }[DiagramCollection]
    | { kind: 'order'; collection: DiagramCollection; before: readonly string[]; after: readonly string[] }
    | { kind: 'metadata'; before: DiagramReadonly<Omit<DiagramModel, DiagramCollection>>; after: DiagramReadonly<Omit<DiagramModel, DiagramCollection>> };

export interface DiagramCommit {
    revision: number;
    id: string;
    origin: DiagramReadonly<DiagramOrigin>;
    baseRevision: number;
    model: DiagramReadonly<DiagramModel>;
    patches: readonly DiagramPatch[];
}

export interface DiagramProposal {
    id: string;
    origin: DiagramReadonly<DiagramOrigin>;
    baseRevision: number;
    model: DiagramReadonly<DiagramModel>;
    patches: readonly DiagramPatch[];
}

export type DiagramAcknowledgement = { transactionId: string; status: 'accepted'; baseRevision: number; revision: number } | { transactionId: string; status: 'rejected'; baseRevision: number };

export interface DiagramSaveCheckpoint {
    revision: number;
    model: DiagramReadonly<DiagramModel>;
}

export interface DiagramPreviewEvent {
    nodeId: string;
    /** `null` when the preview ended. */
    value: DiagramReadonly<DiagramNodePreview> | null;
}

export type DiagramEntity = DiagramReadonly<DiagramRecord>;

/** An envelope kept at `extensions.primeuiNotation`, inert for the store. Record IDs inside `data` are semantic IDs. */
export interface DiagramNotationEnvelope {
    module: string;
    version: number;
    data: { [key: string]: DiagramJsonValue };
    /** A copy made without the owning module keeps the opaque data and never live references. */
    unresolved?: boolean;
}

export interface DiagramPasteTarget {
    pageId: string;
    layerId: string;
    parentId?: string;
    /** Translation in destination page world coordinates. Defaults to (24, 24). */
    offset?: DiagramPoint;
}

/** An immutable, bounded view of the pasted graph and of the identities it is about to get. No store writes are allowed. */
export interface DiagramNotationPasteContext {
    source: DiagramReadonly<DiagramModel>;
    model: DiagramReadonly<DiagramModel>;
    ids: readonly (readonly [string, string])[];
    target: DiagramReadonly<DiagramPasteTarget>;
    destinations: readonly (readonly [string, DiagramReadonly<DiagramPasteTarget>])[];
}

export interface DiagramNotationPastePreparation {
    /** The destination page's notation envelope; graph additions and this change commit together. */
    page?: { id: string; notation: DiagramNotationEnvelope };
    /** Derived label text only; label identity and geometry remain owned by the clipboard. */
    labelTexts?: { id: string; text: string }[];
    data?: DiagramJsonValue;
}

export interface DiagramNotationRemapContext {
    /** The `data` of this module's paste preparation, scoped to this paste. */
    preparation?: DiagramReadonly<DiagramJsonValue>;
    ids: ReadonlyMap<string, string>;
    target: DiagramReadonly<DiagramPasteTarget>;
    collection: 'nodes' | 'connectors';
    /** The original record identity during clipboard remapping. */
    sourceId?: string;
    /** The destination snapshot at planning time. Callbacks cannot mutate it. */
    model?: DiagramReadonly<DiagramModel>;
}

/** Runtime-only and immutable for a store's lifetime. Hooks must be pure and synchronous. */
export interface DiagramNotationModule {
    id: string;
    /** Semantic validation of a candidate model. Diagnostics are reported as `notation-error`. */
    validate(model: DiagramReadonly<DiagramModel>): readonly DiagramDiagnostic[];
    /** Extra permission checks for semantic relations replayed through ordinary history. */
    historyPermissions?(patches: readonly DiagramPatch[], model: DiagramReadonly<DiagramModel>): readonly { ids: readonly string[]; permission: 'content' | 'structure' | 'move' }[];
    prepareCut?(model: DiagramReadonly<DiagramModel>, ids: readonly string[]): { id: string; notation: DiagramNotationEnvelope }[];
    preparePaste?(context: DiagramNotationPasteContext): DiagramNotationPastePreparation;
    /** Rewrites the IDs inside this module's envelope when its record is pasted. */
    remap?(envelope: DiagramReadonly<DiagramNotationEnvelope>, context: DiagramNotationRemapContext): DiagramNotationEnvelope;
}

export interface DiagramStoreOptions {
    /** Optional semantic validation and clipboard reference owners; fixed at creation. */
    notationModules?: readonly DiagramNotationModule[];
    mode?: 'managed' | 'controlled';
    /** The initial revision. Defaults to 0. */
    revision?: number;
    /** Nonnegative safe integer; defaults to 100. Zero keeps no undo entries. */
    historyLimit?: number;
    /** Finalized transaction IDs retained in FIFO order; defaults to 4096. A positive safe integer or `'lifetime'`. */
    receiptLimit?: number | 'lifetime';
    /** Return `false` to veto (`cancelled`). Exceptions reject the proposal. Reentrant writes are rejected. */
    beforeTransaction?: (proposal: DiagramProposal) => boolean | void;
    /** Observers cannot abort a completed commit. Exceptions of this handler are isolated too. */
    onObserverError?: (error: unknown) => void;
}

/** A single model authority (managed), or an acknowledged host projection (controlled). */
export interface DiagramStore {
    getSnapshot(): DiagramReadonly<DiagramModel>;
    readonly revision: number;
    /** Whether the current content differs from the last acknowledged saved content. */
    readonly isDirty: boolean;
    readonly acknowledgedSaveRevision: number;
    readonly canUndo: boolean;
    readonly canRedo: boolean;
    /** The patches a replay would apply, for editor-policy inspection. */
    inspectHistory(direction: 'undo' | 'redo'): readonly DiagramPatch[];
    readonly pendingProposal: DiagramProposal | undefined;
    /** The number of undo entries. */
    readonly historySize: number;
    /** Any top-level record by ID, whatever its collection. */
    getEntity(id: string): DiagramEntity | undefined;
    getRecord<K extends DiagramCollection>(collection: K, id: string): DiagramReadonly<DiagramCollections[K]> | undefined;
    getOrder(collection: DiagramCollection): readonly string[];
    /** IDs of the connectors whose target is `nodeId` (any port). */
    getIncoming(nodeId: string): readonly string[];
    /** IDs of the connectors whose source is `nodeId` (any port). */
    getOutgoing(nodeId: string): readonly string[];
    /** The token of the active preview, if any. */
    readonly activePreviewId: string | undefined;
    getPreview(nodeId: string): DiagramReadonly<DiagramNodePreview> | undefined;
    subscribeEntity(id: string, listener: (record: DiagramEntity | undefined) => void): () => void;
    subscribeCommits(listener: (commit: DiagramCommit) => void): () => void;
    subscribeProposals(listener: (proposal: DiagramProposal) => void): () => void;
    subscribePreviews(listener: (event: DiagramPreviewEvent) => void): () => void;
    subscribeTransactions(listener: (result: DiagramTransactionResult) => void): () => void;
    hasNotationModule(id: string): boolean;
    /** The notation modules installed at creation. */
    readonly notationModules?: readonly DiagramNotationModule[];
    /** A dry run: the diagnostics the commands would produce against the current model, with no effect. */
    validateCommands(commands: readonly DiagramCommand[]): readonly DiagramStoreDiagnostic[];
    transact(transaction: DiagramTransaction): DiagramTransactionResult;
    undo(transactionId: string, origin?: DiagramOrigin): DiagramTransactionResult;
    redo(transactionId: string, origin?: DiagramOrigin): DiagramTransactionResult;
    /** Controlled mode: the host decides the pending proposal. */
    acknowledge(acknowledgement: DiagramAcknowledgement): DiagramTransactionResult;
    cancelProposal(proposalId: string): DiagramTransactionResult;
    /** Controlled mode: installs a newer authoritative host snapshot without a proposal. Clears history, previews and the pending proposal. */
    synchronize(model: unknown, revision: number, transactionId: string, origin?: DiagramOrigin): DiagramTransactionResult;
    createSaveCheckpoint(): DiagramSaveCheckpoint;
    acknowledgeSave(checkpoint: DiagramSaveCheckpoint): boolean;
    /**
     * Starts the single transient preview of a node. The token `previewId` owns it; `pending` means the preview is active and nothing is committed.
     */
    beginPreview(previewId: string, nodeId: string, value: DiagramNodePreview): DiagramTransactionResult;
    updatePreview(previewId: string, value: DiagramNodePreview): DiagramResult<DiagramReadonly<DiagramNodePreview>>;
    /** Ends the preview with no edit. The token is optional for administrative use. */
    cancelPreview(previewId?: string): boolean;
    /** Commits the preview as one `update` of the node's bounds and rotation, and ends it. */
    finishPreview(previewId: string, transactionId: string, origin?: DiagramOrigin): DiagramTransactionResult;
    /** An alias of {@link DiagramStore.finishPreview}. */
    commitPreview(previewId: string, transactionId: string, origin?: DiagramOrigin): DiagramTransactionResult;
    dispose(): void;
}

// Clipboard

export interface DiagramClipboardFragment {
    format: 'primeui.diagram.fragment';
    version: 1;
    document: DiagramModel;
    selectedIds: string[];
}

export type DiagramClipboardLimits = Readonly<{ textLength: 8000000; nodes: 1000; connectors: 4000 }>;

export type DiagramClipboardStatus = 'idle' | 'reading' | 'writing' | 'copied' | 'cut' | 'pending' | 'committed' | 'rejected' | 'cancelled' | 'stale' | 'disposed';

export interface DiagramEditResult extends DiagramTransactionResult {
    createdIds?: readonly string[];
}

export interface DiagramEditAvailability {
    available: boolean;
    diagnostics: readonly DiagramStoreDiagnostic[];
}

export interface DiagramClipboardState {
    status: DiagramClipboardStatus;
    diagnostics: readonly DiagramStoreDiagnostic[];
    result?: DiagramEditResult;
}

export type DiagramClipboardCapture = { ok: true; fragment: DiagramReadonly<DiagramClipboardFragment>; text: string; diagnostics: readonly DiagramStoreDiagnostic[] } | { ok: false; diagnostics: readonly DiagramStoreDiagnostic[] };

/** A portable, DOM-free stand-in for `AbortSignal`. It is advisory: providers decide how to stop their transport. */
export interface DiagramDataAbortSignal {
    readonly aborted: boolean;
    addEventListener(type: 'abort', listener: () => void): void;
    removeEventListener(type: 'abort', listener: () => void): void;
}

export interface DiagramDataRequestContext {
    requestId: string;
    revision: number;
    signal: DiagramDataAbortSignal;
}

/** Owned by the application. Resolution acknowledges the actual write. */
export interface DiagramClipboardTransport {
    write(text: string, context: DiagramDataRequestContext): Promise<void>;
    read(context: DiagramDataRequestContext): Promise<string>;
}

/** What to do with a connector that has a free-point end when it is pasted. */
export type DiagramDanglingPolicy = 'reject' | 'allow' | 'drop';

export interface DiagramPasteOptions {
    /** Defaults to `'reject'`: the whole paste fails, so no partial graph is left behind. */
    dangling?: DiagramDanglingPolicy;
    /** Per source root ID, an own target (used by duplicate to keep each root's parent and layer). */
    rootTargets?: ReadonlyMap<string, DiagramPasteTarget>;
    notationModules?: readonly DiagramNotationModule[];
}

export type DiagramPastePlan =
    | {
          ok: true;
          commands: DiagramCommand[];
          /** The new IDs of the pasted nodes and connectors. */
          createdIds: string[];
          /** The new IDs of the pasted roots, in source order: what a session selects after the paste. */
          selectedIds: string[];
          /** Source ID to new ID, for every node, connector, port and label. */
          idMap: ReadonlyMap<string, string>;
          diagnostics: readonly DiagramStoreDiagnostic[];
      }
    | { ok: false; diagnostics: readonly DiagramStoreDiagnostic[] };

export interface DiagramClipboardOptions {
    store: DiagramStore;
    /** The page this controller pastes onto by default. */
    pageId: string;
    /** The current selection; the default IDs of `capture`, `duplicate` and `run`. */
    getSelection?: () => readonly string[];
    transport?: DiagramClipboardTransport;
    dangling?: DiagramDanglingPolicy;
    /** Read at every paste and duplicate; wins over `dangling`, so a host policy change applies without a new controller. */
    getDangling?: () => DiagramDanglingPolicy | undefined;
    notationModules?: readonly DiagramNotationModule[];
    origin?: DiagramOrigin;
    /** Allocates request and transaction IDs. */
    createRequestId?: () => string;
    /** Writes the planned transaction; defaults to `store.transact`. A session routes notation graphs through its approval lane. */
    transact?: (transaction: DiagramTransaction) => DiagramTransactionResult;
}

export interface DiagramClipboardController {
    getSnapshot(): DiagramReadonly<DiagramClipboardState>;
    subscribe(listener: (state: DiagramReadonly<DiagramClipboardState>) => void): () => boolean;
    configure(transport?: DiagramClipboardTransport): void;
    availability(kind: 'copy' | 'cut' | 'paste' | 'duplicate', ids?: readonly string[], requireTransport?: boolean): DiagramEditAvailability;
    capture(ids?: readonly string[]): DiagramClipboardCapture;
    pasteText(text: string, target?: DiagramPasteTarget): DiagramEditResult;
    duplicate(ids?: readonly string[], offset?: DiagramPoint): DiagramEditResult;
    run(kind: 'copy' | 'cut' | 'paste', transport?: DiagramClipboardTransport, target?: DiagramPasteTarget): Promise<DiagramReadonly<DiagramClipboardState>>;
    cancel(status?: 'cancelled' | 'stale'): void;
    dispose(): void;
}

// Persistence

export type DiagramPersistenceStatus = 'idle' | 'loading' | 'saving' | 'saved' | 'committed' | 'pending' | 'noop' | 'error' | 'cancelled' | 'stale' | 'disposed';

export interface DiagramPersistenceDiagnostic {
    code: DiagramDiagnosticCode | 'migration-gap' | 'migration-failed' | 'unknown-format' | 'unavailable-symbol' | 'unavailable-node' | 'unavailable-extension' | 'provider-error' | 'busy' | 'stale';
    path: string;
    message: string;
}

export interface DiagramPersistenceState {
    status: DiagramPersistenceStatus;
    requestId?: string;
    checkpointRevision?: number;
    /** The provider succeeded. It is separate from the local acknowledgement of the checkpoint. */
    remoteAcknowledged?: boolean;
    transaction?: DiagramTransactionResult;
    diagnostics: readonly DiagramPersistenceDiagnostic[];
}

export type DiagramPersistenceDecodeResult = { ok: true; model: DiagramModel; migrations: readonly { from: number; to: number }[] } | { ok: false; diagnostics: readonly DiagramPersistenceDiagnostic[] };

/** The native schema-1 JSON codec, plus the application envelopes registered as migration profiles. */
export interface DiagramPersistenceCodec {
    decode(text: string): DiagramPersistenceDecodeResult;
}

export interface DiagramMigrationStep {
    from: number;
    to: number;
    /** Pure, synchronous and bounded. Receives detached frozen inert JSON and returns the payload of the next version. */
    migrate(payload: DiagramReadonly<DiagramJsonValue>): unknown;
}

export interface DiagramMigrationProfile {
    /** `[A-Za-z][A-Za-z0-9._-]{0,79}` */
    format: string;
    currentVersion: number;
    steps: readonly DiagramMigrationStep[];
}

/** Resolution acknowledges that the application stored exactly this JSON text. */
export type DiagramPersistenceSaver = (text: string, context: DiagramDataRequestContext) => Promise<void>;

export type DiagramPersistenceLoader = (context: DiagramDataRequestContext) => Promise<string>;

export interface DiagramPersistenceOptions {
    store: DiagramStore;
    codec?: DiagramPersistenceCodec;
}

/** One latest-wins operation lane. Saves acknowledge only the immutable checkpoint they captured. */
export interface DiagramPersistenceController {
    readonly state: DiagramPersistenceState;
    subscribe(listener: (state: DiagramPersistenceState) => void): () => void;
    cancel(): void;
    dispose(): void;
    /** Synchronous decode plus one atomic replacement transaction with `import` origin. */
    import(text: string): DiagramPersistenceState;
    load(loader: DiagramPersistenceLoader): Promise<DiagramPersistenceState>;
    save(saver: DiagramPersistenceSaver): Promise<DiagramPersistenceState>;
    /** Repeats the last operation; a failed save retries its original exact checkpoint, never newer edits. */
    retry(): Promise<DiagramPersistenceState>;
}

/** The ceilings the validator enforces on a model. */
export interface DiagramModelLimits {
    textLength: number;
    depth: number;
    values: number;
    records: number;
}
