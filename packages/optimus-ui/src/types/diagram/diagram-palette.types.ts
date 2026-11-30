/**
 * Symbols, symbol libraries and palettes: reusable drawings and the catalog that inserts them. Everything here is inert
 * data or framework-free runtime state; nothing depends on Angular or the DOM.
 */
import type { DiagramBounds, DiagramData, DiagramId, DiagramNodeRecord, DiagramPoint, DiagramReadonly, DiagramShape } from './diagram-model.types';
import type { DiagramMatrix, DiagramScene } from './diagram-scene.types';
import type { DiagramClipboardFragment, DiagramStoreDiagnostic, DiagramTransaction, DiagramTransactionResult } from './diagram-store.types';

// Symbols

/** Inert SVG-compatible drawing instructions, clipped to the symbol's intrinsic viewport. Paints are `nodeFill` (the theme interior), `currentColor` (the node stroke), `none`, `transparent` or `#RGB`, `#RRGGBB`, `#RRGGBBAA`. */
export type DiagramSymbolGraphic = (
    | { kind: 'path'; d: string }
    | { kind: 'rect'; x: number; y: number; width: number; height: number; rx?: number }
    | { kind: 'ellipse'; cx: number; cy: number; rx: number; ry: number }
    | { kind: 'text'; x: number; y: number; text: string; fontSize: number; anchor?: 'start' | 'middle' | 'end' }
    | { kind: 'image'; x: number; y: number; width: number; height: number; source: string }
) & { key: string; fill?: string; stroke?: string; strokeWidth?: number; strokeDash?: number[]; opacity?: number; transform?: DiagramMatrix };

export interface DiagramSymbolPort {
    /** Unique within the symbol; becomes part of the node's port ID. */
    key: string;
    /** Intrinsic coordinates, scaled to the node's size. */
    position: DiagramPoint;
    direction?: 'input' | 'output' | 'both';
}

export interface DiagramSymbolDefinition {
    id: DiagramId;
    name: string;
    description: string;
    category: string;
    /** The intrinsic viewport, 1 to 4096 each. */
    width: number;
    height: number;
    /** Explicit conservative body used for picking and docking; arbitrary outlines use `rectangle`. */
    boundary: DiagramShape;
    graphics: DiagramSymbolGraphic[];
    ports: DiagramSymbolPort[];
}

export interface DiagramSymbolLibrary {
    id: string;
    name: string;
    symbols: DiagramSymbolDefinition[];
}

/** Saved in `node.extensions.primeuiSymbol`. Unknown safe configuration survives a reload. */
export interface DiagramSymbolReference {
    id: DiagramId;
    config?: DiagramData;
}

export interface DiagramSymbolCreation {
    id: DiagramId;
    pageId: DiagramId;
    layerId: DiagramId;
    parentId?: DiagramId;
    bounds: DiagramBounds;
    rotation?: number;
    /** `fill`, `stroke` (hex paints) and `text` are understood; other JSON keys stay application-owned. */
    config?: DiagramData;
    data?: DiagramNodeRecord['data'];
}

export interface DiagramResolvedSymbolPort {
    /** The node port ID: `${nodeId}:${key}`. */
    id: string;
    key: string;
    /** Intrinsic coordinates. */
    position: DiagramReadonly<DiagramPoint>;
    direction?: 'input' | 'output' | 'both';
}

/** A definition with the node's configuration applied. `nodeFill` and `currentColor` stay as tokens for the renderer's theme. */
export interface DiagramResolvedSymbol {
    id: DiagramId;
    name: string;
    description: string;
    category: string;
    width: number;
    height: number;
    boundary: DiagramShape;
    boundaryPolicy: 'conservative';
    clip: true;
    graphics: readonly DiagramReadonly<DiagramSymbolGraphic>[];
    ports: readonly DiagramResolvedSymbolPort[];
    /** Node size over intrinsic size: the factor the artwork is scaled by. */
    scale: { x: number; y: number };
    config: DiagramReadonly<DiagramData>;
}

/** Detached immutable registrations. Replacement and removal publish once; a stale removal cannot remove a replacement. */
export interface DiagramSymbolRegistry {
    readonly isDisposed: boolean;
    get(id: string): DiagramReadonly<DiagramSymbolDefinition> | undefined;
    has(id: string): boolean;
    list(): readonly DiagramReadonly<DiagramSymbolDefinition>[];
    /** A new map after every change, so identity changes signal a change. Feed it to a symbol-aware scene. */
    readonly snapshot: ReadonlyMap<string, DiagramReadonly<DiagramSymbolDefinition>>;
    /** Registers a validated copy. Returns its removal function. Throws on an invalid definition or at the limit. */
    register(definition: unknown): () => void;
    /** Removes whatever is registered under the ID. */
    unregister(id: string): boolean;
    subscribe(listener: () => void): () => void;
    dispose(): void;
}

export type DiagramSymbolLimits = Readonly<{ graphics: 256; ports: 64; pathLength: 32768; pathCommands: 1024; dimension: 4096; coordinate: 65536; pngBytes: 1048576; svgLength: 131072; registrations: 512 }>;

/** What a node's symbol resolved to. Unavailable nodes stay inert and keep their saved payload. */
export type DiagramNodeSymbol = { status: 'ready'; source: 'registered' | 'embedded'; symbol: DiagramReadonly<DiagramResolvedSymbol> } | { status: 'unavailable'; id: string; reason: 'unregistered' | 'invalid-definition' | 'invalid-config' };

/** A symbol node ready to draw: the intrinsic-to-world matrix includes the node's rotation and the artwork scale. */
export interface DiagramSymbolPlacement {
    nodeId: string;
    layerId: string;
    /** Intrinsic symbol coordinates to world coordinates. */
    matrix: DiagramMatrix;
    resolution: DiagramNodeSymbol;
}

// Palette

export type DiagramPaletteItem = {
    id: DiagramId;
    name: string;
    description: string;
    category: string;
    keywords: string[];
} & ({ kind: 'symbol'; symbolId: DiagramId; config?: DiagramData; width?: number; height?: number } | { kind: 'fragment'; fragment: DiagramClipboardFragment });

/** Inert portable palette. Definitions travel with their references; storage stays with the application. */
export interface DiagramPaletteModel {
    format: 'primeui.diagram.palette';
    version: 1;
    id: string;
    name: string;
    items: DiagramPaletteItem[];
    symbols: DiagramSymbolDefinition[];
}

/** Application-owned collection; every replacement validates an immutable private snapshot. */
export interface DiagramPaletteCollection {
    readonly snapshot: DiagramReadonly<DiagramPaletteModel>;
    readonly isDisposed: boolean;
    /** Validates the whole model first: an invalid one throws and leaves the collection as it was. */
    replace(model: unknown): void;
    remove(itemId: string): boolean;
    subscribe(listener: () => void): () => void;
    dispose(): void;
}

export type DiagramPaletteLimits = Readonly<{ textLength: 8000000; items: 512; definitions: 256; graphNodes: 64; graphConnectors: 128; pageSize: 64; queryLength: 256 }>;

export interface DiagramPaletteCategoryOption {
    name: string;
    count: number;
}

export interface DiagramPaletteCategoryChoice {
    label: string;
    /** Empty for "all categories". */
    value: string;
}

export interface DiagramPalettePagination {
    page: number;
    pageCount: number;
    /** 1-based index of the first shown item; 0 when nothing matches. */
    start: number;
    /** 1-based index of the last shown item. */
    end: number;
    total: number;
    canPrevious: boolean;
    canNext: boolean;
}

export interface DiagramPaletteQueryResult {
    /** The normalized query that was applied. */
    query: string;
    category: string | null;
    /** Offset of the first item of this page after clamping. */
    offset: number;
    /** This page, in stable input order. */
    items: readonly DiagramReadonly<DiagramPaletteItem>[];
    groups: readonly { name: string; items: readonly DiagramReadonly<DiagramPaletteItem>[] }[];
    /** Categories of the items that match the query, ignoring the category filter. */
    categories: readonly DiagramPaletteCategoryOption[];
    /** Items matching query and category, before pagination. */
    total: number;
    pagination: DiagramPalettePagination;
}

export interface DiagramPaletteInsertOptions {
    /** Defaults to a counter-based `palette-N`. */
    transactionId?: string;
    origin?: DiagramTransaction['origin'];
    /** Snap the top-left of the inserted graph to this grid before placement. */
    gridSize?: number;
    /** The revision the plan was made against; a store that moved on answers `stale`. */
    baseRevision?: number;
}

export type DiagramPaletteInsertPlan =
    | {
          ok: true;
          /** One atomic transaction: a rejected insertion leaves no partial graph, an accepted one is one Undo step. */
          transaction: DiagramTransaction;
          /** New node and connector IDs. */
          createdIds: readonly string[];
          /** The new roots, in source order: what an editor selects afterwards. */
          selectedIds: readonly string[];
          /** The snapped top-left the graph was placed at, in page-world coordinates. */
          position: DiagramPoint;
          diagnostics: readonly DiagramStoreDiagnostic[];
      }
    | { ok: false; diagnostics: readonly DiagramStoreDiagnostic[] };

export interface DiagramPalettePreparedItem {
    fragment: DiagramReadonly<DiagramClipboardFragment>;
    /** Inert scene for thumbnails and drag previews; never instantiates application templates. */
    scene: DiagramReadonly<DiagramScene>;
}

export interface DiagramPaletteCapture {
    item: DiagramReadonly<DiagramPaletteItem>;
    /** The definitions the captured graph references, available in the registry or embedded in its nodes. */
    symbols: readonly DiagramReadonly<DiagramSymbolDefinition>[];
}

export interface DiagramPaletteTarget {
    pageId: string;
    layerId: string;
    parentId?: string;
}

export type DiagramPalettePlacementStatus = 'idle' | 'preview' | 'cancelled' | 'rejected' | 'pending' | 'committed';

export interface DiagramPalettePlacementState {
    status: DiagramPalettePlacementStatus;
    reason: string;
    point?: DiagramPoint;
    itemId?: string;
    scene?: DiagramReadonly<DiagramScene>;
}

export interface DiagramPaletteRow {
    item: DiagramReadonly<DiagramPaletteItem>;
    disabled: boolean;
    /** Why the item cannot be inserted; empty when it can. */
    reason: string;
    /** Thumbnail scene; null while unavailable. */
    scene: DiagramReadonly<DiagramScene> | null;
}

export interface DiagramPaletteFeedback {
    /** Each distinct current unavailable reason once. */
    reasons: readonly string[];
    /** The reason of the last insertion result, empty on success. */
    resultReason: string;
    state: DiagramReadonly<DiagramPalettePlacementState>;
    total: number;
    message: string;
}

/** Immutable view of the palette's presentation state. A new object after every change, the same one otherwise. */
export interface DiagramPaletteSnapshot {
    query: string;
    category: string | null;
    offset: number;
    selectedItemId: string | null;
    /** Expanded group names; `null` means the default (everything expanded unless `collapsedByDefault`). */
    expanded: readonly string[] | null;
    categories: readonly DiagramPaletteCategoryOption[];
    categoryChoices: readonly DiagramPaletteCategoryChoice[];
    pagination: DiagramPalettePagination;
    rows: readonly DiagramPaletteRow[];
    groups: readonly { name: string; expanded: boolean; rows: readonly DiagramPaletteRow[] }[];
    placement: DiagramPalettePlacementState;
    feedback: DiagramPaletteFeedback;
}

export interface DiagramPaletteControllerOptions {
    collection: DiagramPaletteCollection;
    registry: DiagramSymbolRegistry;
    /** The diagram that receives insertions. Without one every item reports it is unavailable. */
    store?: Pick<import('./diagram-store.types').DiagramStore, 'getSnapshot' | 'transact' | 'revision'>;
    /** Destination of insertions; read at each insertion. */
    target?: () => DiagramPaletteTarget;
    /** Where an insertion with no explicit point goes (page-world, top-left of the graph). Defaults to the origin. */
    center?: () => DiagramPoint;
    gridSize?: number;
    pageSize?: number;
    collapsedByDefault?: boolean;
    /** Called with each editor-facing result so the host can select the new roots. */
    onInserted?: (plan: Extract<DiagramPaletteInsertPlan, { ok: true }>, result: DiagramTransactionResult) => void;
    /** Writes the planned transaction; defaults to `store.transact`. A session routes notation graphs through its approval lane. */
    transact?: (transaction: DiagramTransaction) => DiagramTransactionResult;
}

/** Framework-free palette state: search, category, paging, expansion, placement and feedback. Signals-free; use `subscribe` and `getSnapshot`. */
export interface DiagramPaletteController {
    getSnapshot(): DiagramReadonly<DiagramPaletteSnapshot>;
    subscribe(listener: () => void): () => void;
    setQuery(value: string): void;
    setCategory(value: string | null): void;
    /** Moves by pages, bounded to the result. */
    page(delta: number): void;
    isExpanded(name: string): boolean;
    toggle(name: string): void;
    select(itemId: string | null): void;
    /** Starts an owned placement preview; no model change. */
    beginPlacement(itemId: string, point?: DiagramPoint): DiagramPalettePlacementState;
    updatePlacement(point: DiagramPoint): void;
    /** Plans and commits one atomic insertion at the previewed or given point. */
    finishPlacement(point?: DiagramPoint): DiagramPalettePlacementState;
    /** Begin and finish in one step, at `point` or the configured center. */
    insert(itemId: string, point?: DiagramPoint): DiagramPalettePlacementState;
    cancel(reason?: string): void;
    /** Re-reads availability after the store changed (a layer locked, a container removed). */
    refresh(): void;
    dispose(): void;
}
