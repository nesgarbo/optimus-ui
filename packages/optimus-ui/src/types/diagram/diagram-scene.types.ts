/**
 * The derived geometry of a diagram: matrices, routes, scene projection, snapping and detached export. Everything here is
 * runtime state computed from the saved model; none of it is serialized.
 */
import type { DiagramBounds, DiagramDiagnostic, DiagramModel, DiagramNodeRecord, DiagramPathKind, DiagramPoint, DiagramReadonly, DiagramShape } from './diagram-model.types';
import type { DiagramDataAbortSignal } from './diagram-store.types';

/** x' = a*x + c*y + e; y' = b*x + d*y + f. Column vectors, CSS/SVG-compatible coefficients. */
export interface DiagramMatrix {
    a: number;
    b: number;
    c: number;
    d: number;
    e: number;
    f: number;
}

export type DiagramPathSegment = { kind: 'line'; start: DiagramPoint; end: DiagramPoint } | { kind: 'cubic'; start: DiagramPoint; control1: DiagramPoint; control2: DiagramPoint; end: DiagramPoint };

export interface DiagramPath {
    segments: readonly DiagramReadonly<DiagramPathSegment>[];
}

export interface DiagramPathOptions {
    kind: DiagramPathKind;
    waypoints?: readonly DiagramPoint[];
    /** Explicit controls require one cubic span (no intermediate waypoints). */
    controls?: { control1: DiagramPoint; control2: DiagramPoint };
}

export type DiagramRouteSide = 'left' | 'right' | 'top' | 'bottom';

/** Connector paint policy within each authored model layer. */
export type DiagramEdgeLayer = 'below' | 'above';

/** `viewport` keeps a connector's width constant in CSS pixels; `world` scales it with the geometry. */
export type DiagramConnectorStrokeScaling = 'viewport' | 'world';

/** Options for shared org chart stems, buses and report drops. Apply through `sceneOptions.routing.bus`. */
export interface DiagramBusRoutingOptions {
    /** World-space flow direction. Defaults to `down`. Share the same value with the layout that arranges the nodes. */
    direction?: 'down' | 'up' | 'right' | 'left';
    /** Preferred position through the gap between parent and reports, from 0 near the parent to 1 near the reports. Defaults to 0.5. Must be finite. */
    alignment?: number;
    /** Connector IDs eligible to join shared buses. Omitted includes every eligible connector; an empty array includes none. Does not hide connectors. */
    connectorIds?: readonly string[];
}

/** Identifies one scheduled batch of deferred routing; a ticket that no longer matches the model, the geometry or the generation is stale. */
export interface DiagramRoutingTicket {
    readonly pageId: string;
    readonly modelRevision: number;
    readonly geometryRevision: number;
    readonly generation: number;
}

export interface DiagramRoutingOptions {
    enabled?: boolean;
    /** Enable shared org chart buses independently of obstacle avoidance. An empty object uses down flow and midpoint alignment. */
    bus?: DiagramBusRoutingOptions;
    /** Host schedules a ticket to settle provisional paths. */
    deferred?: boolean;
    clearance?: number;
    bendCost?: number;
    crossingCost?: number;
    separation?: number;
    bridgeRadius?: number;
    maxObstacles?: number;
    maxStates?: number;
    searchMargin?: number;
    /** Port-local sides rotate with their node, then resolve to a world cardinal direction. */
    portSides?: ReadonlyMap<string, DiagramRouteSide>;
}

export interface DiagramRouteRequest {
    source: DiagramPoint;
    target: DiagramPoint;
    waypoints?: readonly DiagramPoint[];
    obstacles: readonly DiagramBounds[];
    /** Paths with higher priority, used for deterministic congestion scoring. */
    occupied?: readonly DiagramReadonly<DiagramPath>[];
    /** The side of the source/target that the route must leave/enter through. */
    sourceSide?: DiagramRouteSide;
    targetSide?: DiagramRouteSide;
    /** Clip polygon in the space of the route: the search region never grows beyond it. At most 64 points. */
    clip?: readonly DiagramPoint[];
    options?: DiagramRoutingOptions;
    cancelled?: () => boolean;
}

export interface DiagramRouteDiagnostic {
    code: 'blocked' | 'budget' | 'cancelled' | 'provisional' | 'bridge-clearance' | 'congestion-budget' | 'bus-constraint';
    message: string;
}

export interface DiagramRouteResult {
    path: DiagramReadonly<DiagramPath>;
    status: 'settled' | 'fallback' | 'cancelled' | 'provisional';
    diagnostics: readonly DiagramRouteDiagnostic[];
    visited: number;
    obstacles: number;
    region: DiagramBounds;
}

/** A point on a path with its unit tangent. */
export interface DiagramPathSample {
    point: DiagramPoint;
    tangent: DiagramPoint;
}

/** A decorator drawn at a path end. Closed shapes repeat their first point. */
export interface DiagramDecoratorGeometry {
    shapes: DiagramPoint[][];
    styles: { fill: 'solid' | 'none' | 'surface' }[];
}

export interface DiagramMeasurement {
    width: number;
    height: number;
    /** Port positions in the node's unrotated local coordinate space. */
    ports?: ReadonlyMap<string, DiagramPoint>;
}

export interface DiagramLabelMetrics {
    width: number;
    height: number;
    /** Distance from the text box top to the first line baseline. */
    baseline: number;
}

export interface DiagramNodePreview {
    bounds: DiagramReadonly<DiagramBounds>;
    rotation: number;
}

export interface DiagramSceneOptions {
    routing?: DiagramRoutingOptions;
    /** Keyed by label ID. */
    labelMeasurements?: ReadonlyMap<string, DiagramLabelMetrics>;
    /** Node ID, then port ID, to a node-local point. */
    portMeasurements?: ReadonlyMap<string, ReadonlyMap<string, DiagramPoint>>;
    measurements?: ReadonlyMap<string, DiagramMeasurement>;
    previews?: ReadonlyMap<string, DiagramReadonly<DiagramNodePreview>>;
    /** Node-local origins; omitted entries rotate around the effective size's center. */
    rotationOrigins?: ReadonlyMap<string, DiagramPoint>;
    shapes?: ReadonlyMap<string, DiagramShape>;
    connectorKinds?: ReadonlyMap<string, DiagramPathKind>;
    /** Derived world-space routes must be continuous and agree with resolved endpoints. */
    routes?: ReadonlyMap<string, DiagramReadonly<DiagramPath>>;
}

export interface DiagramScenePort {
    id: string;
    /** Configured node-local position before measurement overrides. */
    layoutPosition: DiagramReadonly<DiagramPoint>;
    /** Effective world anchor, including a measurement when present. */
    position: DiagramPoint;
}

export interface DiagramSceneLabel {
    id: string;
    text: string;
    /** The authored anchor. */
    position: DiagramPoint;
    /** Node labels: owner-local to world, including the label rotation about its anchor. Connector labels: world to world. */
    transform: DiagramMatrix;
    /** The text box, before `transform`, in the owner's local space (world space for a connector). */
    localBounds: DiagramBounds;
    worldBounds: DiagramBounds;
    measured: boolean;
    /** First-line baseline offset from localBounds.y. */
    baseline: number;
    lineHeight: number;
    /** Optional label-local text area: clip display/output to this rectangle. */
    contentBounds?: DiagramBounds;
    contentAlign?: 'start' | 'center';
    layout?: 'centered-inside';
    /** Paint and hit above entities of this layer. */
    overlay?: true;
    /** Authored portable foreground; absent delegates to the consumer theme. */
    color?: string;
    align: 'start' | 'center' | 'end';
    fontSize: number;
    fontFamily?: string;
    fontWeight?: number;
}

export interface DiagramSceneNode {
    id: string;
    pageId: string;
    layerId: string;
    parentId?: string;
    shape: DiagramShape;
    localBounds: DiagramBounds;
    transform: DiagramMatrix;
    worldBounds: DiagramBounds;
    /** World bounds plus the labels outside the body. */
    visualBounds: DiagramBounds;
    rotationOrigin: DiagramPoint;
    sizeSource: 'model' | 'measurement' | 'preview';
    ports: readonly DiagramScenePort[];
    labels: readonly DiagramSceneLabel[];
    container?: boolean;
    frame?: true;
    /** Lane records only: the content area (headers excluded) in lane-local coordinates. */
    laneContent?: DiagramBounds;
    /** Compartment rows, separators and row port anchors of a node that has `compartments`. */
    compartments?: import('./diagram-compartments.types').DiagramSceneCompartments;
    hidden?: boolean;
    hiddenReason?: 'layer' | 'collapse' | 'clip';
    collapsedBy?: string;
    /** World polygon of the nearest container that clips this node. */
    clip?: readonly DiagramPoint[];
}

export interface DiagramSceneConnector {
    id: string;
    pageId: string;
    layerId: string;
    source: DiagramPoint;
    target: DiagramPoint;
    /** The nodes at each end, when the endpoint is attached to one. */
    sourceNodeId?: string;
    targetNodeId?: string;
    /** Authored points transformed to world space, independently of derived route geometry. */
    authoredWaypoints: readonly DiagramPoint[];
    /** World-space endpoint polylines and polygons. Closed shapes repeat their first point. */
    decorations: readonly DiagramPoint[][];
    decorationStyles?: readonly { fill: 'solid' | 'none' | 'surface' }[];
    strokeDash?: readonly number[];
    lineCap?: 'butt' | 'round' | 'square';
    midpointAdornment?: DiagramReadonly<import('./diagram-model.types').DiagramMidpointAdornment> & { position: DiagramPoint; worldBounds: DiagramBounds; fillRule: 'evenodd' };
    path: DiagramPath;
    /** Unbridged derived path used by segment authoring. */
    routingPath?: DiagramPath;
    routing?: Pick<DiagramRouteResult, 'status' | 'diagnostics' | 'visited' | 'obstacles'>;
    worldBounds: DiagramBounds;
    labels: readonly DiagramSceneLabel[];
    hidden?: boolean;
    clip?: readonly DiagramPoint[];
}

export interface DiagramScene {
    pageId: string;
    layerIds: readonly string[];
    /** Authored order within each surface. Render connectors before nodes per layer unless the edge layer says otherwise. */
    nodes: readonly DiagramSceneNode[];
    connectors: readonly DiagramSceneConnector[];
    worldBounds: DiagramBounds | null;
}

/** Which scene entities a commit touched. */
export interface DiagramSceneChange {
    revision: number;
    nodeIds: readonly string[];
    connectorIds: readonly string[];
}

/** A paint-order entry: connectors and nodes per layer, labels with their owner or above the layer. */
export type DiagramPaintItem = { kind: 'node'; id: string; layerId: string } | { kind: 'connector'; id: string; layerId: string } | { kind: 'label'; id: string; ownerId: string; ownerKind: 'node' | 'connector'; layerId: string };

export type DiagramHit =
    { kind: 'port'; id: string; ownerId: string; distance: number } | { kind: 'label'; id: string; ownerId: string; distance: number } | { kind: 'connector'; id: string; distance: number } | { kind: 'node'; id: string; distance: number };

export interface DiagramHitOptions {
    /** World units. */
    tolerance?: number;
    edgeLayer?: DiagramEdgeLayer;
    /** Port acquisition radius in world units; 0 disables port hits. */
    portRadius?: number;
}

/** Incremental projection of one page over an already validated model. */
export interface DiagramSceneCache {
    readonly pageId: string;
    readonly revision: number;
    readonly layerIds: readonly string[];
    readonly diagnostics: readonly DiagramDiagnostic[];
    readonly worldBounds: DiagramBounds | null;
    readonly nodes: ReadonlyMap<string, DiagramSceneNode>;
    readonly connectors: ReadonlyMap<string, DiagramSceneConnector>;
    /** Paint order of node and connector IDs. */
    readonly orderedIds: readonly string[];
    /** True while routes are provisional and wait for `settleRouting`. */
    readonly routingPending: boolean;
    /** Routes and bridges still waiting for `settleRouting`. */
    readonly routingWork: { routes: number; bridges: number };
    /** Complete `settleRouting` calls, including scene change observers; excludes browser paint. */
    readonly routingMetrics: Readonly<{ batches: number; lastMs: number; maxMs: number; totalMs: number }>;
    readonly counters: { nodes: number; connectors: number; nodeIndex: { entries: number; branches: number; references: number; height: number }; connectorIndex: { entries: number; branches: number; references: number; height: number } };
    /** Project a new model snapshot. Without `ids` every entity is compared by reference; with them only those and their dependents are recomputed. */
    update: (model: DiagramReadonly<import('./diagram-model.types').DiagramModel>, ids?: readonly string[]) => DiagramSceneChange;
    /** Replace the presentation options; everything is recomputed. */
    configure: (options: DiagramSceneOptions) => DiagramSceneChange;
    /** Recompute these entities (and what depends on them) even if their records did not change. */
    invalidate: (ids: readonly string[]) => DiagramSceneChange;
    /** Records a size measurement for a node (a synthetic measurement for tests and demos); returns false for an unknown node or a nonpositive size. */
    measure: (id: string, size: { width: number; height: number }) => boolean;
    /** Computes the routes that were left provisional. Returns true when routes were settled; false when nothing was pending or the ticket is stale. */
    settleRouting: (ticket?: DiagramRoutingTicket) => boolean;
    /** Starts a new generation and returns its ticket; any earlier ticket becomes stale. */
    prepareRouting: () => DiagramRoutingTicket;
    /** Makes the ticket (or every outstanding ticket) stale. Pending routes stay provisional. */
    cancelRouting: (ticket?: DiagramRoutingTicket) => void;
    /** Descendants of a node, nearest first. */
    descendantIds: (id: string) => readonly string[];
    /** Connectors with an endpoint on the node or on any of its descendants. */
    affectedConnectorIds: (nodeIds: readonly string[]) => readonly string[];
    isVisible: (id: string) => boolean;
    /** Topmost node or connector under a world point. */
    pick: (point: DiagramPoint, tolerance?: number) => { kind: 'node' | 'connector'; id: string } | null;
    pickLabel: (point: DiagramPoint) => { ownerId: string; labelId: string } | null;
    query: (bounds: DiagramBounds) => { nodes: readonly DiagramSceneNode[]; connectors: readonly DiagramSceneConnector[] };
    /** Bounded authoring query for snapping. */
    querySnapNodes: (bounds: DiagramBounds, limit?: number, excluded?: ReadonlySet<string>) => readonly DiagramSceneNode[];
    snapshot: () => DiagramReadonly<DiagramScene>;
    subscribe: (listener: (change: DiagramSceneChange) => void) => () => void;
    dispose: () => void;
}

/** Local authoring preferences, separate from the saved graph. */
export interface DiagramAidOptions {
    grid?: boolean;
    rulers?: boolean;
    snap?: boolean;
    gridSize?: number;
    /** CSS-pixel tolerance, converted through the current viewport zoom. */
    tolerance?: number;
    geometry?: boolean;
    ports?: boolean;
    maxCandidates?: number;
}

export interface DiagramGuide {
    axis: 'x' | 'y';
    position: number;
    from: number;
    to: number;
    targetId?: string;
    kind: 'grid' | 'geometry' | 'port';
}

export interface DiagramSnapResult {
    delta: DiagramPoint;
    guides: readonly DiagramGuide[];
    candidates: number;
}

/** Something a moving body can snap to: world bounds and world port anchors. */
export interface DiagramSnapTarget {
    id: string;
    bounds: DiagramBounds;
    ports?: readonly DiagramPoint[];
}

/** Dynamic spatial index of bounds, keyed by ID. */
export interface DiagramSpatialIndex {
    readonly size: number;
    readonly bounds: DiagramBounds | null;
    readonly lastQueryTruncated: boolean;
    readonly lastQueryVisits: number;
    set: (id: string, bounds: DiagramBounds) => void;
    delete: (id: string) => boolean;
    /** IDs whose bounds intersect `bounds`, in insertion order. */
    query: (bounds: DiagramBounds, limit?: number) => string[];
    queryPoint: (point: DiagramPoint, tolerance?: number) => string[];
    clear: () => void;
    stats: () => { entries: number; branches: number; references: number; height: number };
}

/** Portable paint and typography fields for detached export. */
export interface DiagramExportTheme {
    /** Color behind elevated labels. Defaults to `surface`; `none` omits it. */
    labelSurface?: string;
    nodeFill: string;
    nodeStroke: string;
    connector: string;
    text: string;
    surface: string;
    muted: string;
    fontFamily: string;
    fontSize: number;
}

export interface DiagramExportPaint {
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    /** Viewport keeps the width in output CSS pixels; world scales it with output geometry. */
    strokeScaling?: DiagramConnectorStrokeScaling;
    strokeDash?: number[];
    opacity?: number;
    fillRule?: 'nonzero' | 'evenodd';
    lineJoin?: 'miter' | 'round' | 'bevel';
    lineCap?: 'butt' | 'round' | 'square';
}

export type DiagramExportGraphic = (
    | { kind: 'path'; d: string }
    | { kind: 'rect'; bounds: DiagramBounds; radius?: number }
    | { kind: 'ellipse'; bounds: DiagramBounds }
    | {
          kind: 'text';
          text: string;
          x: number;
          y: number;
          fontFamily: string;
          fontSize: number;
          fontWeight?: number;
          italic?: boolean;
          underline?: boolean;
          anchor?: 'start' | 'middle' | 'end';
          direction?: 'ltr' | 'rtl';
          bidi?: 'normal' | 'plaintext';
          lineHeight?: number;
          measuredBounds?: DiagramBounds;
      }
    | { kind: 'image'; bounds: DiagramBounds; resource: string }
    /** Captured rendered template content: a serialized XHTML subtree with its styles and resources inlined. Produced by rendered capture only. */
    | { kind: 'html'; bounds: DiagramBounds; html: string }
) &
    DiagramExportPaint & { transform?: DiagramMatrix; clip?: DiagramBounds; link?: string };

/** Compiled graphic with its transform and world-coordinate clips. */
export interface DiagramExportPrimitive {
    ownerId: string;
    layerId: string;
    graphic: DiagramExportGraphic;
    transform: DiagramMatrix;
    /** Intersect these world-coordinate polygons at the output scale. */
    clips: DiagramPoint[][];
    bounds: DiagramBounds;
}

export interface DiagramExportPage {
    id: string;
    name: string;
    /** World-space output frame and surrounding whitespace. */
    bounds: DiagramBounds;
    /** Explicit intentional crop; content export omits it. */
    clipBounds?: DiagramBounds;
    scale: number;
    background: string;
    primitives: DiagramExportPrimitive[];
}

export interface DiagramExportResource {
    id: string;
    kind: 'image' | 'font';
    mime: 'image/png' | 'font/woff2';
    data: string;
}

export interface DiagramExportFont {
    family: string;
    resource: string;
    weight?: number;
    italic?: boolean;
}

export interface DiagramExportScene {
    pages: DiagramExportPage[];
    resources: DiagramExportResource[];
    fonts: DiagramExportFont[];
    diagnostics: DiagramExportDiagnostic[];
    embeddedFontsOnly: boolean;
}

export interface DiagramExportDiagnostic {
    severity: 'warning' | 'error';
    code: string;
    message: string;
    elementId?: string;
    pageId?: string;
    occurrences?: number;
}

export interface DiagramExportLimits {
    records?: number;
    primitives?: number;
    textUnits?: number;
    resourceBytes?: number;
    resources?: number;
    outputBytes?: number;
    timeoutMs?: number;
}

/** Detached inputs captured with the same model snapshot; never a second graph or transient preview. */
export interface DiagramExportGeometry {
    modelId: string;
    measurements?: Readonly<Record<string, { width: number; height: number }>>;
    portMeasurements?: Readonly<Record<string, Readonly<Record<string, DiagramPoint>>>>;
    labelMeasurements?: Readonly<Record<string, DiagramLabelMetrics>>;
    rotationOrigins?: Readonly<Record<string, DiagramPoint>>;
    shapes?: Readonly<Record<string, DiagramShape>>;
    connectorKinds?: Readonly<Record<string, DiagramPathKind>>;
    routes?: Readonly<Record<string, DiagramPath>>;
    routing?: Omit<DiagramRoutingOptions, 'portSides' | 'deferred'> & { portSides?: Readonly<Record<string, DiagramRouteSide>> };
}

export interface DiagramExportOptions {
    geometry?: DiagramExportGeometry;
    pageIds?: readonly string[];
    layerIds?: readonly string[];
    /** Default content. Page bounds must be supplied explicitly; empty content uses a 1x1 canvas. */
    bounds?: 'content' | 'page';
    pageBounds?: Readonly<Record<string, DiagramBounds>>;
    selection?: { ids: readonly string[]; descendants?: boolean; edges?: 'selected' | 'between-selected' };
    padding?: number;
    scale?: number;
    connectorStrokeScaling?: DiagramConnectorStrokeScaling;
    /** Detached output defaults to below and accepts either policy. */
    edgeLayer?: DiagramEdgeLayer;
    background?: string;
    theme?: Partial<DiagramExportTheme>;
    /** Authored presentation overrides keyed by entity or label ID. */
    styles?: Readonly<Record<string, DiagramExportPaint>>;
    /** Rendered CSS mode. Omit to follow the selected source. Only light and dark are accepted; a detached explicit mode fails with render-source-required. */
    colorScheme?: 'light' | 'dark';
    /** Types rendered by custom templates or components must be declared, even if their names match a builtin. */
    customTypes?: readonly string[];
    /** Each adapter replaces a node's body and content; ordinary authored labels still follow their owner. */
    adapters?: Readonly<
        Record<
            string,
            (context: {
                model: DiagramReadonly<DiagramModel>;
                node: DiagramReadonly<DiagramNodeRecord>;
                geometry: DiagramReadonly<DiagramSceneNode>;
                theme: DiagramReadonly<DiagramExportTheme>;
                signal: DiagramDataAbortSignal;
            }) => readonly DiagramExportGraphic[] | Promise<readonly DiagramExportGraphic[]>
        >
    >;
    /** Keyed resource lookup for explicit image and font entries. Explicit entries take precedence; broken entries never fall back. */
    resourceProvider?: (request: { key: string; kind: 'image' | 'font'; signal: DiagramDataAbortSignal; maxBytes: number }) => Promise<{ mime: 'image/png' | 'font/woff2'; data: string }>;
    fonts?: readonly DiagramExportFont[];
    /** Links default to omission; safe includes validated HTTP(S) and mailto destinations. */
    links?: 'omit' | 'safe';
    /** Resolve text metrics before projection. */
    measureText?: (request: { text: string; family: string; size: number; weight: number; signal?: DiagramDataAbortSignal }) => Promise<{ width: number; height: number; baseline: number }>;
    /** Physical ports are opt-in. */
    ports?: boolean;
    limits?: DiagramExportLimits;
    signal?: { readonly aborted: boolean };
}

export type DiagramExportResult<T> = { ok: true; value: DiagramReadonly<T>; diagnostics: readonly DiagramExportDiagnostic[] } | { ok: false; diagnostics: readonly DiagramExportDiagnostic[] };

export interface DiagramSvgDocument {
    pageId: string;
    svg: string;
    bytes: number;
    width: number;
    height: number;
}

/** What a geometry update touched. `orderChanged` is true when the paint order of the page is not the one it had before. */
export interface DiagramGeometryInvalidation {
    nodeIds: readonly string[];
    connectorIds: readonly string[];
    orderChanged: boolean;
}

/** Reuse between commits: a preview invalidation traverses the affected descendants and incident edges only. */
export interface DiagramGeometryIndex {
    /** Recomputes these entities, their descendants and the connectors attached to them. */
    invalidate(ids: readonly string[]): DiagramGeometryInvalidation;
    /** The same for a transient preview; the saved records are untouched. */
    invalidatePreview(ids: readonly string[]): DiagramGeometryInvalidation;
    /** Consumes commits in order, including removed and newly dependent geometry. Dependency maps are rebuilt once. */
    update(commits: readonly { model: DiagramReadonly<import('./diagram-model.types').DiagramModel>; patches: readonly import('./diagram-store.types').DiagramPatch[] }[]): DiagramGeometryInvalidation;
}

/** Invalid or overflowing geometry is never returned as NaN or Infinity: it is reported with this error. */
export interface DiagramGeometryError extends Error {
    diagnostic: DiagramDiagnostic;
}
