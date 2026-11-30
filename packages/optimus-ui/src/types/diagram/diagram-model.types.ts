/**
 * The saved model of a diagram: portable JSON records, with no runtime state in them. Selection, focus, viewport,
 * measurements, routes and editing previews belong to the session and are never serialized.
 */

/** A caller-assigned, case-sensitive ID of 1-128 ASCII letters, digits, dots, colons, underscores or hyphens, unique across the model. */
export type DiagramId = string;

/** A value a record can carry in `data` and `extensions`: JSON, with no functions, `undefined`, cycles or non-finite numbers. */
export type DiagramJsonValue = null | boolean | number | string | DiagramJsonValue[] | { [key: string]: DiagramJsonValue };

/** A bag of JSON values. */
export type DiagramData = { [key: string]: DiagramJsonValue };

/** Deeply readonly. Snapshots are this, so nothing is changed by mistake; changes go through a transaction. */
export type DiagramReadonly<T> = T extends readonly (infer V)[] ? readonly DiagramReadonly<V>[] : T extends object ? { readonly [K in keyof T]: DiagramReadonly<T[K]> } : T;

export interface DiagramPoint {
    x: number;
    y: number;
}

export interface DiagramBounds {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface DiagramPage {
    id: DiagramId;
    name: string;
    data?: DiagramData;
    extensions?: DiagramData;
}

export interface DiagramLayer {
    id: DiagramId;
    pageId: DiagramId;
    name: string;
    visible?: boolean;
    locked?: boolean;
    data?: DiagramData;
    extensions?: DiagramData;
}

/** Where a connection can be made on a node. `fixed` ports are in node-local units; `dynamic` ones are fractions (0-1) of the node's width and height. */
export interface DiagramPortRecord {
    id: DiagramId;
    position: DiagramPoint;
    mode?: 'fixed' | 'dynamic';
    /** `input`/`output` are the original spellings of `in`/`out`. */
    direction?: 'in' | 'out' | 'input' | 'output' | 'both';
    connectionType?: string;
    /** Most connectors that may end here. */
    capacity?: number;
    data?: DiagramData;
    extensions?: DiagramData;
}

export interface DiagramLabelRecord {
    id: DiagramId;
    text: string;
    /** Node-local for a node; in the connector's coordinate space for a connector. */
    position: DiagramPoint;
    /** Paint with the owner, or above ordinary entities of the same layer. Connector labels default to `layer`, node labels to `owner`. */
    stacking?: 'owner' | 'layer';
    /** Node only: center in the body and clip to its shape. */
    layout?: 'centered-inside';
    align?: 'start' | 'center' | 'end';
    verticalAlign?: 'baseline' | 'top' | 'middle' | 'bottom';
    rotation?: number;
    font?: { family?: string; size?: number; weight?: number; /** `#RGB` or `#RRGGBB`. */ color?: string };
    /** Connector only: where along the route, as a fraction of its length, and the offsets in world units. */
    path?: { fraction: number; offset?: number; tangentOffset?: number; rotate?: 'none' | 'tangent' | 'upright' };
    data?: DiagramData;
    extensions?: DiagramData;
}

/** The kind of shape a node is drawn as. Others come from the symbol library, referenced in `extensions.primeuiSymbol`. */
export type DiagramShape = 'rectangle' | 'ellipse' | 'diamond' | (string & {});

export interface DiagramContainer {
    /** `children`: the node is as large as its children need; `fixed`: its own bounds. */
    sizing?: 'fixed' | 'children';
    padding?: number;
    /** Lays out its children by itself. */
    layout?: 'none' | 'row' | 'column';
    gap?: number;
    /** The container shows only itself: its descendants stay saved but are not drawn or picked. */
    collapsed?: boolean;
    /** Clips descendant paint and picking to the container body. */
    clip?: boolean;
    /** `inside` rejects authored child bodies outside the padded boundary and clips runtime overflow. */
    containment?: 'none' | 'inside';
    /** Minimum extents of a container sized by its children; at least 0.01. */
    minWidth?: number;
    minHeight?: number;
}

export interface DiagramPageReference {
    pageId: DiagramId;
    nodeId?: DiagramId;
}

export interface DiagramNodeRecord {
    id: DiagramId;
    pageId: DiagramId;
    layerId: DiagramId;
    /** The key of the template or symbol that draws its content. */
    type: string;
    /** Page-world units; local to the parent when there is one. */
    bounds: DiagramBounds;
    /** Degrees. */
    rotation: number;
    ports: DiagramPortRecord[];
    labels: DiagramLabelRecord[];
    parentId?: DiagramId;
    container?: DiagramContainer;
    /** An ordered set of lanes and phases; the lane records are layout-owned container nodes. */
    pool?: import('./diagram-swimlane.types').DiagramPool;
    /** Layout-owned lane node, parented by the pool it names. */
    laneOf?: DiagramId;
    /** Optional phase membership of a direct lane child. */
    phaseId?: DiagramId;
    /** A border attachment to a host node. */
    attachment?: { nodeId: string; side: 'top' | 'right' | 'bottom' | 'left'; offset: number };
    /** A visual frame: no children, no connections, picked by its border only. */
    frame?: true;
    /** Header and text rows drawn inside the node; a row can anchor connectors through its ports. */
    compartments?: import('./diagram-compartments.types').DiagramCompartment[];
    /** Navigation to another page; never a connector across pages. */
    link?: DiagramPageReference;
    data?: DiagramData;
    extensions?: DiagramData;
}

export type DiagramEndpoint = { kind: 'point'; point: DiagramPoint } | { kind: 'node'; nodeId: DiagramId; portId?: DiagramId };

export type DiagramDecoratorKind = 'arrow' | 'diamond' | 'circle' | 'open-arrow' | 'open-diamond' | 'open-circle' | 'slash' | 'hollow-triangle' | 'hollow-diamond' | 'crow-foot';

export interface DiagramDecorator {
    kind: DiagramDecoratorKind;
    size: number;
    cardinality?: string;
}

export interface DiagramMidpointAdornment {
    outline: DiagramPoint[];
    strokes: DiagramPoint[][];
    fill: 'surface' | 'muted';
}

export type DiagramPathKind = 'straight' | 'polyline' | 'orthogonal' | 'bezier';

export interface DiagramConnectorRecord {
    id: DiagramId;
    pageId: DiagramId;
    layerId: DiagramId;
    /** How the route is drawn: `straight`, `polyline`, `orthogonal` or `bezier`; a notation can add its own. */
    type: string;
    source: DiagramEndpoint;
    target: DiagramEndpoint;
    /** Authored bends, in the connector's coordinate space. */
    waypoints: DiagramPoint[];
    parentId?: DiagramId;
    /** Authored controls of a single Bézier span. */
    controls?: { control1: DiagramPoint; control2: DiagramPoint };
    /** 1-8 lengths from 0 to 64, with at least one above zero. */
    strokeDash?: number[];
    lineCap?: 'butt' | 'round' | 'square';
    midpointAdornment?: DiagramMidpointAdornment;
    sourceDecorator?: DiagramDecorator;
    targetDecorator?: DiagramDecorator;
    labels: DiagramLabelRecord[];
    data?: DiagramData;
    extensions?: DiagramData;
}

export interface DiagramModel {
    schemaVersion: 1;
    id: DiagramId;
    pages: DiagramPage[];
    layers: DiagramLayer[];
    nodes: DiagramNodeRecord[];
    connectors: DiagramConnectorRecord[];
    data?: DiagramData;
    extensions?: DiagramData;
}

export interface DiagramCollections {
    pages: DiagramPage;
    layers: DiagramLayer;
    nodes: DiagramNodeRecord;
    connectors: DiagramConnectorRecord;
}

export type DiagramCollection = keyof DiagramCollections;

export type DiagramRecord = DiagramPage | DiagramLayer | DiagramNodeRecord | DiagramConnectorRecord;

export type DiagramDiagnosticCode = 'notation-error' | 'invalid-json' | 'resource-limit' | 'invalid-schema' | 'unsupported-version' | 'invalid-id' | 'duplicate-id' | 'invalid-geometry' | 'invalid-reference' | 'ownership-cycle';

export interface DiagramDiagnostic {
    code: DiagramDiagnosticCode;
    /** A JSON Pointer. Messages never echo model values. */
    path: string;
    message: string;
}

/** The result of an operation that can fail on its input: narrow on `ok`. */
export type DiagramResult<T> = { ok: true; value: T } | { ok: false; diagnostics: readonly DiagramDiagnostic[] };

export interface DiagramOrigin {
    kind: 'user' | 'api' | 'import' | 'remote' | 'undo' | 'redo';
    actorId?: string;
}
