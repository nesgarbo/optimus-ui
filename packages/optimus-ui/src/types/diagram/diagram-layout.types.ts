/**
 * The contracts of the diagram layout subsystem: providers, the immutable input they compute from, the result they return, the
 * controller that owns a job and the executors that run it. Nothing here depends on Angular or the DOM.
 */
import type { DiagramBounds, DiagramPoint } from './diagram-model.types';
import type { DiagramTransactionResult } from './diagram-store.types';

export type DiagramLayoutDirection = 'down' | 'up' | 'right' | 'left';

/** Qualitative equal-circle Venn; members/labels name exactly the sets containing their full footprint. */
export interface DiagramVennPlacement {
    sets: readonly string[];
    members: readonly { id: string; sets: readonly string[] }[];
    padding?: number;
}

/** Inert placement data; every visible scope unit must occur exactly once. */
export type DiagramStructuredPlacement =
    | { kind: 'grid'; rows: number; columns: number; slots: readonly { id: string; row: number; column: number }[] }
    | { kind: 'timeline'; origin: number; scale: number; events: readonly { id: string; time: number; lane: number }[] }
    | { kind: 'serpentine'; order: readonly string[]; wrap: number }
    | { kind: 'neural'; layers: readonly (readonly string[])[]; recurrent: 'allow' | 'reject' };

export type DiagramSpecializedPlacement =
    | { kind: 'spiral'; order: readonly string[]; clockwise: boolean }
    | { kind: 'funnel'; order: readonly string[] }
    | { kind: 'fishbone'; tailId: string; effectId: string; branches: readonly { junctionId: string; categoryId: string; causes: readonly { id: string; junctionId: string }[] }[] };

export interface DiagramLayoutOptions {
    /** Venn provider: two or three equal circles and the exclusive region labels. */
    venn?: DiagramVennPlacement;
    /** Specialized provider: spiral, funnel or fishbone with explicit order or relationships. */
    specialized?: DiagramSpecializedPlacement;
    /** Structured provider: slots, a numeric time axis, alternating traversal or explicit layers. */
    structured?: DiagramStructuredPlacement;
    direction?: DiagramLayoutDirection;
    /** Tournament provider: every source participant/bye, in seed-slot order. */
    bracket?: { leafOrder: readonly string[] };
    /** Family provider: explicit union junctions, partners and children; no inferred semantics. */
    family?: { unions: readonly { junctionId: string; partnerIds: readonly string[]; childIds: readonly string[] }[] };
    /** Force-only controls. Seed is an unsigned 32-bit integer; no random global state is used. */
    force?: { seed?: number; iterations?: number; idealLength?: number; convergence?: number };
    rankGap?: number;
    nodeGap?: number;
    componentGap?: number;
    /** Preserve current placement/order according to the selected provider contract. */
    incremental?: boolean;
    pinnedIds?: readonly string[];
    /** Mind-map root-child IDs mapped to the requested direction or its opposite. */
    branchSides?: Readonly<Record<string, 'primary' | 'opposite'>>;
    /** Rigid compounds preserve their contents, ports, authored paths and local frames. */
    parentId?: string;
}

export interface DiagramLayoutCapabilities {
    directions: readonly DiagramLayoutDirection[];
    cycles: boolean;
    disconnected: boolean;
    compounds: 'rigid-scoped';
    measuredBodies: boolean;
    portsAndLabels: boolean;
    pinned: boolean;
    incremental: boolean;
}

export interface DiagramLayoutDiagnostic {
    code: 'unsupported' | 'invalid-input' | 'budget' | 'constraint' | 'stale' | 'cancelled' | 'execution';
    message: string;
    ids?: readonly string[];
}

export interface DiagramLayoutProgress {
    phase: 'cycles' | 'ranks' | 'crossings' | 'coordinates' | 'forces';
    completed: number;
    total: number;
}

/** Structured-cloneable immutable data. Bounds include measured rotated bodies, labels and ports in the scope frame. */
export interface DiagramLayoutInput {
    version: 1;
    requestId: string;
    modelRevision: number;
    geometryRevision: number;
    pageId: string;
    options: DiagramLayoutOptions;
    nodes: readonly {
        id: string;
        position: DiagramPoint;
        footprint: DiagramBounds;
        fixed: boolean;
        /** Captured by preparation only for Venn. Plain, unrotated leaf body in the scope frame. */
        vennBody?: { shape: 'circle' | 'rectangle'; bounds: DiagramBounds };
    }[];
    edges: readonly {
        id: string;
        source: string;
        target: string;
        /** Endpoint offsets in the scope frame, normalized across each owning unit's footprint. */
        sourcePortOrder: number;
        targetPortOrder: number;
        /** Maximum measured connector-label extent in the requested main/cross axes. */
        labelMainSize: number;
        labelCrossSize: number;
    }[];
    containment?: DiagramBounds;
}

export interface DiagramLayoutResult {
    version: 1;
    requestId: string;
    positions: readonly { id: string; x: number; y: number }[];
    diagnostics: readonly DiagramLayoutDiagnostic[];
    reversedEdges: readonly string[];
}

/** A pull-based execution contract: adapters own scheduling, worker loading and cancellation. */
export interface DiagramLayoutProvider {
    id: string;
    capabilities: DiagramLayoutCapabilities;
    create(input: DiagramLayoutInput): Generator<DiagramLayoutProgress, DiagramLayoutResult, void>;
}

export interface DiagramLayoutExecution {
    result: Promise<DiagramLayoutResult>;
    cancel(): void;
}

export type DiagramLayoutExecutor = (provider: DiagramLayoutProvider, input: DiagramLayoutInput, progress: (value: DiagramLayoutProgress) => void) => DiagramLayoutExecution;

export interface DiagramLayoutState {
    status: 'idle' | 'running' | 'cancelled' | 'failed' | 'committed' | 'pending' | 'noop';
    requestId?: string;
    progress?: DiagramLayoutProgress;
    diagnostics: readonly DiagramLayoutDiagnostic[];
    transaction?: DiagramTransactionResult;
}

export interface DiagramLayoutWorkerOptions {
    /** Consumer-owned URL keeps bundler output, CSP and asset deployment explicit. A new dedicated worker is required per job. */
    createWorker: () => Worker;
    fallback?: DiagramLayoutExecutor;
    timeoutMs?: number;
    metrics?: (metrics: { computeMs: number; maxStepMs: number; transportMs: number; mode: 'worker' | 'fallback' }) => void;
}

export interface DiagramLayoutWorkerRequest {
    version: 1;
    providerId: 'layered' | 'tree' | 'mind-map' | 'radial' | 'force' | 'bracket' | 'family' | 'structured' | 'specialized' | 'venn';
    input: DiagramLayoutInput;
}

export type DiagramLayoutWorkerResponse = { version: 1; requestId: string } & (
    { kind: 'progress'; progress: DiagramLayoutProgress } | { kind: 'result'; result: DiagramLayoutResult; computeMs: number; maxStepMs: number } | { kind: 'error'; message: string }
);

export interface DiagramFunnelStage {
    id: string;
    value: number;
    bounds: DiagramBounds;
    /** Local unrotated polygon vertices and a conservative interior text box. */
    polygon: readonly DiagramPoint[];
    labelBounds: DiagramBounds;
    entry: DiagramPoint;
    exit: DiagramPoint;
}

export interface DiagramFunnelOptions {
    stages: readonly { id: string; value: number }[];
    maxWidth: number;
    minWidth: number;
    stageHeight: number;
    gap?: number;
    padding?: number;
    direction?: DiagramLayoutDirection;
}

export type DiagramFunnelGeometryResult = { ok: true; stages: readonly DiagramFunnelStage[] } | { ok: false; message: string };
