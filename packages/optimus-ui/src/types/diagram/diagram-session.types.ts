/**
 * The interaction layer of a diagram: one local session over a store, the editors that plan edits under a policy, and the command
 * registry that buttons and shortcuts go through. Nothing here depends on Angular or the DOM; hosts supply CSS-pixel inputs and
 * forward semantic actions.
 */
import type { DiagramBounds, DiagramConnectorRecord, DiagramContainer, DiagramData, DiagramEndpoint, DiagramLabelRecord, DiagramLayer, DiagramNodeRecord, DiagramPage, DiagramPoint, DiagramPortRecord, DiagramReadonly } from './diagram-model.types';
import type { DiagramAidOptions, DiagramGuide, DiagramSceneCache, DiagramSceneConnector, DiagramSceneNode, DiagramSceneOptions } from './diagram-scene.types';
import type {
    DiagramClipboardController,
    DiagramClipboardTransport,
    DiagramCommand,
    DiagramEditAvailability,
    DiagramEditResult,
    DiagramNotationEnvelope,
    DiagramNotationModule,
    DiagramPatch,
    DiagramStore,
    DiagramStoreDiagnostic,
    DiagramTransactionResult
} from './diagram-store.types';

/** The active tool of a session. `draw` is reserved for hosts that supply their own drawing gesture. */
export type DiagramSessionTool = 'select' | 'pan' | 'connect' | 'draw';

/** How `select` combines the supplied IDs with the current selection. */
export type DiagramSelectionMode = 'replace' | 'add' | 'toggle';

export type DiagramConnectionPathType = 'straight' | 'polyline' | 'orthogonal' | 'bezier';

export type DiagramResizeAnchor = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'center';

/** The camera: `screen = world * zoom + (x, y)`, in viewport-local CSS pixels. */
export interface DiagramViewportState {
    x: number;
    y: number;
    zoom: number;
}

export interface DiagramNavigationOptions {
    /** Defaults to 0.1. */
    minZoom?: number;
    /** Defaults to 4. */
    maxZoom?: number;
    /** A finite positive ceiling for Fit only, clamped to minZoom/maxZoom. Manual zoom is unaffected. */
    fitMaxZoom?: number;
    /** A finite world rectangle. Content smaller than the viewport is centered; larger content clamps its edges. */
    scrollBounds?: DiagramBounds;
}

/** Options of `session.frame`. */
export interface DiagramFrameOptions {
    /** Readable zoom floor; defaults to 0.9. */
    minZoom?: number;
    /** CSS pixels; defaults to 16. */
    padding?: number;
}

/** Editor policy, not an authorization boundary for host-controlled store writes. */
export interface DiagramEditConstraints {
    locked?: boolean;
    labels?: boolean;
    content?: boolean;
    structure?: boolean;
    connect?: boolean;
    reconnect?: boolean;
    path?: boolean;
    ports?: boolean;
    move?: boolean;
    resize?: boolean;
    rotate?: boolean;
    delete?: boolean;
    duplicate?: boolean;
    order?: boolean;
    minWidth?: number;
    minHeight?: number;
    maxWidth?: number;
    maxHeight?: number;
    aspectRatio?: boolean;
}

export type DiagramEditCommand =
    | { kind: 'move'; delta: DiagramPoint }
    | { kind: 'resize'; scaleX: number; scaleY: number; anchor?: DiagramResizeAnchor; preserveAspect?: boolean }
    | { kind: 'rotate'; degrees: number; center?: DiagramPoint }
    | { kind: 'align'; axis: 'x' | 'y'; edge: 'start' | 'center' | 'end' }
    | { kind: 'distribute'; axis: 'x' | 'y' }
    | { kind: 'order'; direction: 'front' | 'back' | 'forward' | 'backward' }
    | { kind: 'duplicate'; offset?: DiagramPoint }
    | { kind: 'delete' };

export type DiagramEditingAction = DiagramEditCommand | { kind: 'undo' } | { kind: 'redo' };

export interface DiagramKeyInput {
    key: string;
    /** Control or Meta. */
    command?: boolean;
    shift?: boolean;
    alt?: boolean;
}

export interface DiagramShortcut extends DiagramKeyInput {
    action: DiagramEditingAction;
}

export interface DiagramEditingOptions {
    readOnly?: boolean;
    constraints?: ReadonlyMap<string, DiagramEditConstraints>;
    /** Replace the default editing shortcuts; an empty array disables them. */
    shortcuts?: readonly DiagramShortcut[];
}

export interface DiagramPointerInput {
    id: number;
    type: 'mouse' | 'touch' | 'pen';
    /** Viewport-local CSS pixels. */
    point: DiagramPoint;
    button?: number;
    /** Shift, Command or Ctrl is held: toggle or extend the selection. */
    additive?: boolean;
    /** Pan instead of selecting. */
    pan?: boolean;
    /** Constrains the gesture: aspect ratio while resizing, 15 degree steps while rotating. */
    shift?: boolean;
    /** Turns snapping off for this gesture. */
    alt?: boolean;
    /** Click count of the press; 2 on a double press. */
    detail?: number;
}

/** A wheel or trackpad scroll in CSS pixels (hosts normalize line and page deltas). */
export interface DiagramWheelInput {
    point: DiagramPoint;
    deltaX: number;
    deltaY: number;
    /** Control or Meta: zoom around the pointer instead of panning. */
    command?: boolean;
}

export interface DiagramEditHandle {
    id: string;
    /** World coordinates. */
    point: DiagramPoint;
    label: string;
    command: DiagramEditCommand;
    available: boolean;
    reason: string;
}

export interface DiagramEditor {
    readonly active: boolean;
    readonly activeIds: readonly string[];
    readonly readOnly: boolean;
    readonly shortcuts: readonly DiagramShortcut[] | undefined;
    configure(options: DiagramEditingOptions): void;
    /** The scene nodes the command would act on, normalized to roots. */
    selectionGeometry(ids?: readonly string[]): readonly DiagramSceneNode[];
    /** Eligibility only: never builds commands or duplicates records. Final planning can still reject changed state. */
    availability(command: DiagramEditCommand, ids?: readonly string[]): DiagramEditAvailability;
    /** Plans, checks and commits the command as one atomic transaction. */
    execute(command: DiagramEditCommand, ids?: readonly string[]): DiagramEditResult;
    /** Starts a transient preview of a geometry command. Nothing is committed. */
    begin(command: DiagramEditCommand, ids?: readonly string[]): DiagramEditResult;
    /** Replaces the previewed command. An invalid frame keeps the last valid preview and reports `rejected`. */
    update(command: DiagramEditCommand): DiagramEditResult;
    /** Commits the previewed command as one transaction. */
    finish(): DiagramEditResult;
    /** Discards the preview; returns `undefined` when none was active. */
    cancel(): DiagramEditResult | undefined;
    historyAvailability(direction: 'undo' | 'redo'): DiagramEditAvailability;
    /** Shared check for connector edits: read-only state, locks and the operation flag. */
    connectionPermission(ids: readonly string[], operation: 'connect' | 'reconnect' | 'path' | 'ports' | 'labels'): DiagramEditAvailability;
    /** Shared policy for new node bodies in a layer. */
    creationAvailability(layerId: string, parentId?: string): DiagramEditAvailability;
    /** A pure policy check of a structural or content operation on records. */
    permission(ids: readonly string[], operation: keyof DiagramEditConstraints): DiagramEditAvailability;
    /** Applies the same policy to a patch list a replay or a host edit would produce. */
    patchAvailability(patches: readonly DiagramPatch[]): DiagramEditAvailability;
    invalidateHistory(): void;
    subscribePolicyChanges(listener: () => void): () => void;
    dispose(): void;
}

// Connections

export interface DiagramConnectionOptions {
    allowDangling?: boolean;
    allowCycles?: boolean;
    allowSelfLoops?: boolean;
    /** Node ID to the maximum incident endpoint attachments, body and port attachments together. */
    nodeCapacities?: ReadonlyMap<string, number>;
    /** Source node type to permitted target types. Missing source entries are unrestricted. */
    nodeTypes?: ReadonlyMap<string, readonly string[]>;
    requireApproval?: boolean;
    onApprovalRequest?: (request: DiagramReadonly<DiagramConnectionRequest>) => void;
}

/** One command of the connection editor: creating, reconnecting, re-pathing and describing connectors, editing ports, inserting composite records, or relaying a notation edit. */
export type DiagramConnectionCommand =
    | { kind: 'notation'; moduleId: string; commands: DiagramCommand[] }
    | { kind: 'composite'; operation: 'paste' | 'duplicate'; nodes: DiagramNodeRecord[]; connectors: DiagramConnectorRecord[]; selectedIds: string[] }
    | { kind: 'create'; connector: DiagramConnectorRecord }
    | { kind: 'reconnect'; id: string; end: 'source' | 'target'; endpoint: DiagramEndpoint }
    | { kind: 'path'; id: string; type?: DiagramConnectionPathType; waypoints?: DiagramPoint[]; controls?: { control1: DiagramPoint; control2: DiagramPoint } | null }
    | { kind: 'adorn'; id: string; adornment: DiagramConnectorRecord['midpointAdornment'] | null; notation?: DiagramNotationEnvelope }
    | {
          kind: 'describe';
          id: string;
          endpoints?: { source: DiagramEndpoint; target: DiagramEndpoint };
          notation?: DiagramNotationEnvelope;
          labels?: DiagramConnectorRecord['labels'];
          appearance?: Pick<DiagramConnectorRecord, 'sourceDecorator' | 'targetDecorator' | 'strokeDash' | 'lineCap'>;
      }
    | { kind: 'decorate'; id: string; end: 'source' | 'target'; decorator: DiagramConnectorRecord['sourceDecorator'] | null }
    | { kind: 'port'; nodeId: string; portId: string; replacement?: DiagramPortRecord; policy?: 'reject' | 'detach' | 'delete' };

export interface DiagramConnectionRequest {
    id: string;
    revision: number;
    command: DiagramReadonly<DiagramConnectionCommand>;
}

export interface DiagramConnectionState {
    status: 'idle' | 'preview' | 'pending-approval' | 'accepted' | 'pending-store' | 'committed' | 'rejected' | 'cancelled' | 'stale';
    request: DiagramReadonly<DiagramConnectionRequest> | null;
    preview: DiagramReadonly<DiagramSceneConnector> | null;
    diagnostics: readonly DiagramStoreDiagnostic[];
    result: DiagramTransactionResult | null;
}

export interface DiagramConnectionHandle {
    id: string;
    label: string;
    /** World coordinates. */
    point: DiagramPoint;
    kind: 'source' | 'target' | 'waypoint' | 'insertion' | 'segment' | 'control1' | 'control2';
    /** Segment movement axis in world space. */
    axis?: 'x' | 'y';
    /** De-emphasize short-leg affordances without removing keyboard access. */
    compact?: boolean;
    index: number;
}

export interface DiagramConnectionPickOptions {
    /** World-unit port acquisition radius; 0 skips ports. */
    radius?: number;
    /** World-unit tolerance for body picking. */
    tolerance?: number;
    /** Only these node IDs expose their ports; omitted means every visible node does. */
    exposedNodeIds?: ReadonlySet<string>;
}

/** Portable connector authoring. A transient preview reserves the session's gesture owner. */
export interface DiagramConnectionEditor {
    getSnapshot(): DiagramReadonly<DiagramConnectionState>;
    readonly command: DiagramReadonly<DiagramConnectionCommand> | null;
    readonly active: boolean;
    subscribe(listener: (state: DiagramReadonly<DiagramConnectionState>) => void): () => void;
    configure(options: DiagramConnectionOptions, connectionType?: DiagramConnectionPathType): void;
    /** Full-model port picking, including measured ports outside their shape, then the node body, then a free point. */
    pick(world: DiagramPoint, options?: DiagramConnectionPickOptions): DiagramEndpoint;
    /** Builds a connector record with a fresh ID, the preferred path type and no authored geometry. A string is the connector `type`. */
    create(source: DiagramEndpoint, target: DiagramEndpoint, partial?: Partial<DiagramConnectorRecord> | DiagramConnectorRecord['type']): DiagramConnectorRecord;
    availability(command: DiagramConnectionCommand): DiagramEditAvailability;
    /** Starts a new connection from `source`. The preview follows `update`. */
    begin(source: DiagramEndpoint, pointer?: DiagramPoint): DiagramReadonly<DiagramConnectionState>;
    /** Starts moving one end of an existing connector. */
    beginReconnect(connectorId: string, end: 'source' | 'target', pointer?: DiagramPoint): DiagramReadonly<DiagramConnectionState>;
    /** Moves the free end of the preview to `target`; `pointer` is the exact world point for free endpoints. */
    update(target: DiagramEndpoint, pointer?: DiagramPoint): DiagramReadonly<DiagramConnectionState>;
    execute(command: DiagramConnectionCommand): DiagramReadonly<DiagramConnectionState>;
    /** Validates and commits (or requests approval for) the previewed connection. */
    finish(target?: DiagramEndpoint, pointer?: DiagramPoint): DiagramReadonly<DiagramConnectionState>;
    /** Accepts or rejects the pending request with its exact ID. */
    resolve(requestId: string, accepted: boolean): DiagramReadonly<DiagramConnectionState>;
    cancel(): DiagramReadonly<DiagramConnectionState>;
    handles(connectorId: string): DiagramConnectionHandle[];
    /** Portable construction of the path command a handle moved to `point` (world coordinates) produces. */
    handleCommand(handleId: string, point: DiagramPoint): DiagramConnectionCommand | null;
    beginHandleEdit(handleId: string): DiagramReadonly<DiagramConnectionState>;
    updateHandleEdit(point: DiagramPoint): DiagramReadonly<DiagramConnectionState>;
    finishHandleEdit(): DiagramReadonly<DiagramConnectionState>;
    executeHandle(handleId: string, point: DiagramPoint): DiagramReadonly<DiagramConnectionState>;
    removeHandleCommand(handleId: string): DiagramConnectionCommand | null;
    removeHandle(handleId: string): DiagramReadonly<DiagramConnectionState>;
    commandAvailability(command: DiagramConnectionCommand): DiagramEditAvailability;
    historyAvailability(direction: 'undo' | 'redo'): DiagramEditAvailability;
    dispose(): void;
}

// Structure

export type DiagramStructureCommand =
    | { kind: 'group'; ids: readonly string[]; group: DiagramNodeRecord }
    | { kind: 'ungroup'; id: string }
    | { kind: 'reparent'; ids: readonly string[]; parentId: string | null; layerId?: string; pageId?: string }
    | { kind: 'container'; id: string; value: DiagramContainer }
    | { kind: 'page-add'; page: DiagramPage; layer: DiagramLayer }
    | { kind: 'page-update'; id: string; name: string }
    | { kind: 'page-remove'; id: string; cascade?: boolean }
    | { kind: 'layer-add'; layer: DiagramLayer }
    | { kind: 'layer-update'; id: string; changes: Partial<Pick<DiagramLayer, 'name' | 'visible' | 'locked'>> }
    | { kind: 'layer-order'; pageId: string; ids: readonly string[] }
    | { kind: 'layer-remove'; id: string; relocateTo?: string };

/** Atomic ownership changes. World frames are rebased; IDs and authored endpoint identity are retained. */
export interface DiagramStructureEditor {
    commandAvailability(command: DiagramStructureCommand): DiagramEditAvailability;
    additionalCheck?: (commands: readonly DiagramCommand[]) => DiagramEditAvailability;
    availability(command: DiagramStructureCommand): DiagramEditAvailability;
    execute(command: DiagramStructureCommand): DiagramEditResult;
    historyAvailability(direction: 'undo' | 'redo'): DiagramEditAvailability;
    cancel(): void;
    dispose(): void;
}

// Content

export type DiagramContentCommand = { kind: 'label'; ownerId: string; label: DiagramLabelRecord } | { kind: 'remove-label'; ownerId: string; labelId: string } | { kind: 'data'; ownerId: string; changes: DiagramData };

export interface DiagramContentState {
    status: 'idle' | 'editing' | 'pending' | 'committed' | 'cancelled' | 'stale' | 'rejected';
    command: DiagramReadonly<DiagramContentCommand> | null;
    diagnostics: readonly DiagramStoreDiagnostic[];
    result: DiagramTransactionResult | null;
}

/** One model-ID-owned content draft per session; committed content is persistent model data. */
export interface DiagramContentEditor {
    readonly draftId: string | null;
    readonly active: boolean;
    readonly ownerId: string | null;
    getSnapshot(): DiagramReadonly<DiagramContentState>;
    subscribe(listener: (state: DiagramReadonly<DiagramContentState>) => void): () => void;
    availability(command: DiagramContentCommand): DiagramEditAvailability;
    begin(command: DiagramContentCommand): DiagramReadonly<DiagramContentState>;
    update(command: DiagramContentCommand): DiagramReadonly<DiagramContentState>;
    finish(): DiagramReadonly<DiagramContentState>;
    execute(command: DiagramContentCommand): DiagramReadonly<DiagramContentState>;
    cancel(): DiagramReadonly<DiagramContentState>;
    historyAvailability(direction: 'undo' | 'redo'): DiagramEditAvailability;
    dispose(): void;
}

// Commands

export interface DiagramCommandContext {
    readonly pageId: string;
    readonly selectedIds: readonly string[];
    readonly focusedId: string | null;
}

/** Every action routes through an existing policy-aware editor. No raw store commands. */
export type DiagramAuthoringAction =
    | { editor: 'clipboard'; command: 'copy' | 'cut' | 'paste' }
    | { editor: 'node'; command: DiagramEditCommand; ids?: readonly string[] }
    | { editor: 'structure'; command: DiagramStructureCommand }
    | { editor: 'connection'; command: DiagramConnectionCommand }
    | { editor: 'content'; command: DiagramContentCommand }
    | { editor: 'history'; direction: 'undo' | 'redo' }
    | { editor: 'view'; command: 'fit' | 'fit-selection' | 'zoom-in' | 'zoom-out' | 'select-all' | 'select' | 'pan' | 'connect' };

export interface DiagramCommandDefinition {
    id: string;
    label: string;
    description?: string;
    shortcut?: DiagramKeyInput;
    resolve(context: DiagramCommandContext): DiagramAuthoringAction | null;
    /** Additional domain restriction; cannot override editor policy. */
    availability?(context: DiagramCommandContext): DiagramEditAvailability;
}

export interface DiagramCommandState {
    id: string;
    label: string;
    description: string;
    shortcut?: DiagramKeyInput;
    reason: string;
    available: boolean;
    diagnostics: readonly DiagramStoreDiagnostic[];
}

export interface DiagramCommandExecutionResult extends DiagramEditResult {
    commandId?: string;
}

export interface DiagramCommandRegistry {
    readonly context: DiagramCommandContext;
    /** Registers an application definition. A duplicate ID is rejected unless `replace` is true, which stacks over the earlier definition. */
    register(definition: DiagramCommandDefinition, replace?: boolean): () => void;
    /** Replaces the whole registry shortcut mapping. An empty list disables it; `undefined` restores the defaults. */
    configureShortcuts(shortcuts: readonly (DiagramKeyInput & { id: string })[] | undefined): void;
    readonly hasCustomShortcuts: boolean;
    state(id: string): DiagramCommandState;
    list(ids?: readonly string[]): DiagramCommandState[];
    availability(id: string): DiagramEditAvailability;
    execute(id: string): DiagramCommandExecutionResult;
    executeAction(action: DiagramAuthoringAction): DiagramCommandExecutionResult;
    /** Runs the command a key resolves to; false when none matches. */
    runShortcut(input: DiagramKeyInput): boolean;
    dispose(): void;
}

// Session

/** Ephemeral, immutable snapshot, never written into model history or codecs. */
export interface DiagramSessionState {
    pageId: string;
    selectedIds: readonly string[];
    /** Exact label selected on the single selected owner; cleared when the owner or label becomes unavailable or selection changes. */
    selectedLabel: { ownerId: string; labelId: string } | null;
    focusedId: string | null;
    activeEditorId: string | null;
    viewport: DiagramViewportState;
    size: { width: number; height: number };
    activeTool: DiagramSessionTool;
    /** Local preference for new connectors; never serialized or applied to existing connectors. */
    connectionType: DiagramConnectionPathType;
    guides: readonly DiagramGuide[];
    marquee: DiagramBounds | null;
    interacting: boolean;
    editResult: DiagramEditResult | null;
    editingVersion: number;
    connectionVersion: number;
}

export interface DiagramSessionOptions {
    navigationOptions?: DiagramNavigationOptions;
    editingOptions?: DiagramEditingOptions;
    aidOptions?: DiagramAidOptions;
    connectionOptions?: DiagramConnectionOptions;
    connectionType?: DiagramConnectionPathType;
    /** Application commands, registered at creation. */
    commands?: readonly DiagramCommandDefinition[];
    /** Replaces the registry shortcut mapping; an empty array disables it. */
    commandShortcuts?: readonly (DiagramKeyInput & { id: string })[];
    clipboardTransport?: DiagramClipboardTransport;
    notationModules?: readonly DiagramNotationModule[];
    /** Presentation inputs of the scene (measurements, routing). Previews are owned by the session and ignored here. */
    scene?: DiagramSceneOptions;
    /** Viewport size in CSS pixels. */
    size?: { width: number; height: number };
    /** Port acquisition radius in CSS pixels; defaults to 22. */
    portHitRadius?: number;
    /** Pixels a press must travel before it becomes a drag; defaults to 4. */
    dragThreshold?: number;
    /** Origin of the transactions the session submits. */
    actorId?: string;
}

/** One local session authority. Browser adapters supply CSS pixels and forward semantic actions. */
export interface DiagramSession {
    readonly pageId: string;
    readonly store: DiagramStore;
    readonly geometry: DiagramSceneCache;
    readonly editor: DiagramEditor;
    readonly clipboard: DiagramClipboardController;
    readonly connections: DiagramConnectionEditor;
    readonly content: DiagramContentEditor;
    readonly structure: DiagramStructureEditor;
    readonly swimlanes: import('./diagram-swimlane.types').DiagramSwimlaneEditor;
    /** Creation of nodes by the Draw tool or an explicit request. */
    readonly drawing: import('./diagram-drawing.types').DiagramDrawingEditor;
    /** What the Draw tool creates, or null. */
    readonly drawingSpec: import('./diagram-drawing.types').DiagramDrawingSpec | null;
    readonly commands: DiagramCommandRegistry;
    /** True only while a pointer-owned rotation preview is active. */
    readonly rotating: boolean;
    readonly aidOptions: Required<DiagramAidOptions>;
    readonly pinnedIds: readonly string[];
    readonly modelRevision: number;
    /** The page reference saved on a node (`link`), or null when the node is missing or has none. Pure read: it never navigates. */
    navigationTarget(sourceId: string): { pageId: string; nodeId?: string } | null;
    /** A link activated by a gesture (double press), waiting for the host to consume it. The root turns it into `navigatePage`. */
    navigationRequest: { pageId: string; nodeId?: string } | null;
    configure(options: DiagramSessionOptions): void;
    getSnapshot(): DiagramReadonly<DiagramSessionState>;
    subscribe(listener: (state: DiagramReadonly<DiagramSessionState>) => void): () => void;
    /** Replaces the presentation options of the scene (measurements, routing). Session previews are kept. */
    configureScene(options: DiagramSceneOptions): void;
    /** Rebinds the session to another page: gestures are cancelled, selection and focus are cleared, the camera resets. */
    setPage(pageId: string): boolean;
    setActiveEditor(id: string | null): void;
    pin(ids: readonly string[]): void;
    unpin(ids?: readonly string[]): void;

    // Selection and focus
    select(ids: readonly string[], mode?: DiagramSelectionMode): void;
    selectAll(): void;
    selectLabel(ownerId: string, labelId: string): void;
    focus(id: string | null): void;
    /** Moves focus without selecting it: `next`/`previous` in paint order, arrows spatially, `source`/`target` along a connector. */
    navigate(direction: 'next' | 'previous' | 'up' | 'down' | 'left' | 'right' | 'source' | 'target'): string | null;

    // Tools and aids
    setTool(tool: DiagramSessionTool): void;
    /** Activates the Draw tool for `spec`, or returns to Select with `null`. The destination layer must exist on the current page. */
    setDrawingTool(spec: import('./diagram-drawing.types').DiagramDrawingSpec | null): void;
    /** Changing the creation preference cancels any current connection preview. */
    setConnectionType(type: DiagramConnectionPathType): void;
    configureAids(options: DiagramAidOptions): void;
    configureEditing(options: DiagramEditingOptions): void;

    // Viewport
    worldToScreen(point: DiagramPoint): DiagramPoint;
    screenToWorld(point: DiagramPoint): DiagramPoint;
    resize(width: number, height: number): void;
    panBy(x: number, y: number): void;
    /** Absolute zoom factor, keeping the world point under `anchor` (default the viewport center). */
    zoomAt(zoom: number, anchor?: DiagramPoint): void;
    /** Frames the visible scene, or the visible `ids`, with `padding` CSS pixels (default 32). Returns false when there is nothing to frame. */
    fit(ids?: readonly string[], padding?: number): boolean;
    /** Frames one visible node or connector with a readable zoom floor. Does not select or change the model. */
    frame(id: string, options?: DiagramFrameOptions): boolean;
    /** Centers visible geometry at the current zoom. */
    reveal(id: string): boolean;
    wheel(input: DiagramWheelInput): void;

    // Pointer and keyboard
    readonly editHandles: readonly DiagramEditHandle[];
    /** Starts the gesture of a transform handle (`resize-<anchor>`, `rotate-<corner>`) at a pointer. */
    beginHandle(handleId: string, input: DiagramPointerInput): boolean;
    beginPointer(input: DiagramPointerInput): boolean;
    movePointer(input: DiagramPointerInput): void;
    endPointer(input: DiagramPointerInput): void;
    cancelPointer(id?: number): void;
    /** Starts connection creation or an endpoint edit at a viewport-local point. `acquired` overrides core acquisition; `null` skips ports. */
    beginConnectionPointer(input: DiagramPointerInput, acquired?: DiagramEndpoint | null): boolean;
    moveConnectionPointer(input: DiagramPointerInput, acquired?: DiagramEndpoint | null): void;
    /** Updates a click-started connection between clicks. */
    hoverConnectionPointer(input: DiagramPointerInput, acquired?: DiagramEndpoint | null): void;
    endConnectionPointer(input: DiagramPointerInput, acquired?: DiagramEndpoint | null): void;
    /** Starts a click-style connection from an endpoint (a port button or the focused node), the same lifecycle as dragging. */
    activateConnection(endpoint: DiagramEndpoint): void;
    /** Runs a command shortcut, then the graph keys (navigation, nudge, zoom, escape). True when the key was consumed. */
    runShortcut(input: DiagramKeyInput): boolean;

    // Editing
    edit(command: DiagramEditCommand, ids?: readonly string[]): DiagramEditResult;
    availability(command: DiagramEditCommand, ids?: readonly string[]): DiagramEditAvailability;
    beginEdit(command: DiagramEditCommand, ids?: readonly string[]): DiagramEditResult;
    updateEdit(command: DiagramEditCommand): DiagramEditResult;
    finishEdit(): DiagramEditResult;
    deleteSelection(): DiagramTransactionResult;
    undo(): DiagramTransactionResult;
    redo(): DiagramTransactionResult;
    /** Always disposes the editors before the session's own subscriptions; the store stays the caller's. */
    dispose(): void;
}
