/**
 * Pools, lanes and phases: the authored pool record, its derived layout, hit results and the swimlane editor.
 */
import type { DiagramBounds, DiagramNodeRecord, DiagramPoint, DiagramReadonly } from './diagram-model.types';
import type { DiagramScene } from './diagram-scene.types';
import type { DiagramEditAvailability, DiagramTransactionResult } from './diagram-store.types';

/** Lane IDs refer to ordinary container nodes whose `laneOf` points back to the pool. */
export interface DiagramLane {
    id: string;
    name: string;
    /** Extent across the pool, at least 32 and at least `minSize`. */
    size: number;
    minSize?: number;
    /** A collapsed lane shows a compact 32-unit strip and keeps its expanded `size`. */
    collapsed?: boolean;
}

export interface DiagramPhase {
    id: string;
    name: string;
    /** Extent along the pool, at least 32 and at least `minSize`. */
    size: number;
    minSize?: number;
}

export interface DiagramPool {
    /** `horizontal` stacks lanes vertically and phases horizontally; `vertical` swaps these axes. */
    orientation: 'horizontal' | 'vertical';
    /** Explicit along-axis content extent when there are no phase partitions. */
    length?: number;
    /** Participant header strip size; defaults to 32, zero hides it. */
    headerSize?: number;
    /** Participant header strip. Omitted retains the original top-header layout. */
    headerPosition?: 'top' | 'left';
    /** Lane header strip size; defaults to 80, zero hides it. */
    laneHeaderSize?: number;
    /** Phase header strip size; defaults to 28 when phases exist, zero hides it. */
    phaseHeaderSize?: number;
    lanes: DiagramLane[];
    phases: DiagramPhase[];
}

/** Deterministic pool-local header, lane and divider geometry; no DOM or authored mutation. */
export interface DiagramPoolLayout {
    bounds: DiagramBounds;
    header: DiagramBounds;
    lanes: { id: string; bounds: DiagramBounds; header: DiagramBounds; content: DiagramBounds; divider: [DiagramPoint, DiagramPoint] }[];
    phases: { id: string; bounds: DiagramBounds; divider: [DiagramPoint, DiagramPoint] }[];
}

export interface DiagramPoolHit {
    poolId: string;
    kind: 'lane-header' | 'lane-content' | 'lane-divider' | 'phase-header' | 'phase-divider' | 'pool-header';
    id: string;
    phaseId?: string;
    point: DiagramPoint;
}

export type DiagramSwimlaneCommand =
    | { kind: 'create'; node: DiagramNodeRecord & { pool: DiagramPool } }
    | { kind: 'update'; poolId: string; changes: Partial<Pick<DiagramPool, 'orientation' | 'headerSize' | 'headerPosition' | 'laneHeaderSize' | 'phaseHeaderSize' | 'length'>> }
    | { kind: 'lane-insert'; poolId: string; lane: DiagramLane; index?: number }
    | { kind: 'phase-insert'; poolId: string; phase: DiagramPhase; index?: number }
    | { kind: 'lane-update'; poolId: string; id: string; changes: Partial<Omit<DiagramLane, 'id'>> }
    | { kind: 'phase-update'; poolId: string; id: string; changes: Partial<Omit<DiagramPhase, 'id'>> }
    | { kind: 'lane-order' | 'phase-order'; poolId: string; ids: readonly string[] }
    | { kind: 'lane-remove'; poolId: string; id: string; relocateTo?: string; cascade?: boolean }
    | { kind: 'phase-remove'; poolId: string; id: string; relocateTo?: string; clearMembership?: boolean }
    | { kind: 'remove'; poolId: string; cascade: true }
    | { kind: 'transfer'; ids: readonly string[]; laneId?: string; parentId?: string | null; pageId?: string; layerId?: string; phaseId?: string; position?: DiagramPoint };

export interface DiagramSwimlaneState {
    status: 'idle' | 'preview' | 'cancelled' | 'committed' | 'pending' | 'rejected';
    command: DiagramReadonly<DiagramSwimlaneCommand> | null;
    /** Portable proposed scene for a transient overlay. Never an authoritative model. */
    scene: DiagramReadonly<DiagramScene> | null;
    affectedIds: readonly string[];
    result: DiagramTransactionResult | null;
}

/** Pool layout is authored atomically; gesture scenes are transient and never stored as models. */
export interface DiagramSwimlaneEditor {
    getSnapshot(): DiagramReadonly<DiagramSwimlaneState>;
    subscribe(listener: () => void): () => boolean;
    /** Eligibility of a command under the current policy and the model rules. */
    commandAvailability(command: DiagramSwimlaneCommand): DiagramEditAvailability;
    historyAvailability(direction: 'undo' | 'redo'): DiagramEditAvailability;
    availability(command: DiagramSwimlaneCommand): DiagramEditAvailability;
    /** The pool part under a world point, or null. */
    hit(point: DiagramPoint, tolerance?: number): DiagramPoolHit | null;
    /** The transfer command that drops `ids` at a world point on a lane, or null. */
    transferAt(ids: readonly string[], point: DiagramPoint): DiagramSwimlaneCommand | null;
    execute(command: DiagramSwimlaneCommand): DiagramTransactionResult;
    /** Starts a gesture. The returned transaction ID is the ownership token of `update`, `finish` and `cancel`. */
    begin(command: DiagramSwimlaneCommand): DiagramTransactionResult;
    update(command: DiagramSwimlaneCommand, ownerId?: string): DiagramTransactionResult;
    finish(ownerId?: string): DiagramTransactionResult;
    cancel(ownerId?: string): void;
    dispose(): void;
}
