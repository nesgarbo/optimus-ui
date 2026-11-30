/**
 * The drawing tool of a diagram: what it creates, the transient state of one gesture and the editor behind it.
 */
import type { DiagramBounds, DiagramNodeRecord, DiagramPoint, DiagramReadonly } from './diagram-model.types';
import type { DiagramEditAvailability, DiagramEditResult } from './diagram-store.types';

/** What the Draw tool creates: the node type that is previewed and committed through the drawing flow. */
export interface DiagramDrawingSpec {
    /** An unused identity for the new node; otherwise the editor creates one. */
    id?: string;
    /** The node type. Rectangle, ellipse and diamond draw as primitives; other types use a registered template. */
    type: string;
    /** A visible, unlocked layer of the current page. */
    layerId: string;
    /** An expanded container (or lane) on that layer that owns the new node. */
    parentId?: string;
    /** A phase of the owner, when the owner is a pool lane. */
    phaseId?: string;
    /** Plain JSON data copied onto the node. */
    data?: DiagramNodeRecord['data'];
}

/** A shape the drawing control offers. */
export interface DiagramDrawingOption {
    label: string;
    spec: DiagramDrawingSpec;
}

/** The state of the drawing editor. It is transient and never a saved node list. */
export interface DiagramDrawingState {
    status: 'idle' | 'preview' | 'pending' | 'committed' | 'cancelled' | 'rejected';
    /** The node being previewed, or the one the last gesture created. */
    node: DiagramNodeRecord | null;
    /** Why the last request was rejected; an empty string otherwise. */
    reason: string;
}

/** Creation of one node by a pointer gesture or an explicit request. A gesture owns its preview through the transaction ID `begin` returns. */
export interface DiagramDrawingEditor {
    getSnapshot(): DiagramReadonly<DiagramDrawingState>;
    /** True while a pointer preview is running. */
    readonly active: boolean;
    subscribe(listener: () => void): () => boolean;
    /** Eligibility of creating `spec` with node bounds in the owner's local space (page space without an owner). */
    availability(spec: DiagramDrawingSpec, bounds?: DiagramBounds): DiagramEditAvailability;
    /** Creates the node at once, as one history step. */
    execute(spec: DiagramDrawingSpec, bounds: DiagramBounds): DiagramEditResult;
    /** Starts a preview at a world point. Nothing is stored. */
    begin(spec: DiagramDrawingSpec, start: DiagramPoint): DiagramEditResult;
    /** Resizes the preview to the rectangle between the start and a world point. An invalid frame reports `rejected` and keeps the last valid one. */
    update(point: DiagramPoint): DiagramEditResult;
    /** Validates the preview again and commits it as one transaction. */
    finish(point?: DiagramPoint): DiagramEditResult;
    /** Discards a running preview. A pending proposal is kept when `preservePending` is true. */
    cancel(ownerId?: string, preservePending?: boolean): void;
    dispose(): void;
}
