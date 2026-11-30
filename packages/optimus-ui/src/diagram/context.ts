/**
 * The contexts the parts of a diagram share: the root provides `DIAGRAM_CONTEXT`, a mounted node provides `DIAGRAM_NODE_CONTEXT`.
 * Everything a part reads is a signal, and everything it changes goes through the session's editors, so a part never writes the model by hand.
 */
import { InjectionToken, type Signal } from '@angular/core';
import type {
    DiagramBounds,
    DiagramConnectionPathType,
    DiagramDiagnostic,
    DiagramEditAvailability,
    DiagramModel,
    DiagramNodeRecord,
    DiagramPoint,
    DiagramReadonly,
    DiagramScene,
    DiagramSceneNode,
    DiagramSession,
    DiagramSessionState,
    DiagramStore,
    DiagramSymbolDefinition,
    DiagramTransactionResult
} from '@openng/optimus-ui/types/diagram';
import type { DiagramText } from './text';

/** What the application says is available at run time. A category that is left out is not assessed. */
export interface DiagramContentAvailability {
    nodeTypes?: readonly string[];
    symbols?: readonly string[];
    extensions?: readonly string[];
}

/** One measurement of a node's content: its natural size and, optionally, where its ports are, in unrotated node-local units. */
export interface DiagramMeasurement {
    width: number;
    height: number;
    ports?: ReadonlyMap<string, DiagramPoint>;
}

/** Root-shared DOM reads, written back to the session as one portable geometry change. */
export interface DiagramMeasurements {
    readonly pausedIds: Set<string>;
    readonly convergenceLimit: 8;
    /** Binds the measurements to the session that owns the geometry. */
    bind(session: DiagramSession | null): void;
    /** Call after a theme or font change whose effect does not resize the registered content. With IDs only those nodes and labels are read again. */
    invalidate(ids?: readonly string[]): void;
    /** Tells the measurements which element the canvas is, so port anchors can be converted from client pixels. Returns what detaches it. */
    attachViewport(element: HTMLElement | null): () => void;
    /** Observes a node's content element. Returns what stops the observation. */
    registerNode(nodeId: string, element: HTMLElement, options?: { ports?: () => ReadonlyMap<string, HTMLElement>; /** Set false to read only the ports, not the size. */ size?: boolean }): () => void;
    /** Observes the text of a label. Returns what stops the observation. */
    registerLabel(ownerId: string, labelId: string, element: HTMLElement): () => void;
    dispose(): void;
}

export interface DiagramContext {
    readonly text: Signal<Readonly<Record<string, unknown>>>;
    readonly contentAvailability: Signal<DiagramContentAvailability | null>;
    readonly store: Signal<DiagramStore>;
    readonly model: Signal<DiagramReadonly<DiagramModel>>;
    readonly session: Signal<DiagramSession>;
    readonly interaction: Signal<DiagramReadonly<DiagramSessionState>>;
    readonly scene: Signal<DiagramReadonly<DiagramScene> | null>;
    /** Changes when geometry is recalculated, so a part can react to a move that did not change the model. */
    readonly geometryVersion: Signal<number>;
    readonly measurements: DiagramMeasurements;
    /** The generated wording of this root, resolved from its `text` overrides. */
    readonly wording: Signal<DiagramText>;
    /** The symbol definitions nodes are drawn with, by ID. It is a new map whenever the registry changes. */
    readonly symbols: Signal<ReadonlyMap<string, DiagramReadonly<DiagramSymbolDefinition>>>;
    /** What the scene could not draw as asked. */
    readonly diagnostics: Signal<readonly DiagramReadonly<DiagramDiagnostic>[]>;
    /** Whether `editingOptions.readOnly` is set. */
    readonly readOnly: Signal<boolean>;
    /** Sets the root's preference for new connectors and the live session together. */
    setConnectionType(type: DiagramConnectionPathType): void;
}

export const DIAGRAM_CONTEXT = new InjectionToken<DiagramContext>('DIAGRAM_CONTEXT');

/** What a node's content can do to its own record. */
export interface DiagramNodeActions {
    setData(changes: Readonly<Record<string, unknown>>): unknown;
    content(command: unknown): unknown;
    rotate(degrees: number): DiagramTransactionResult;
    edit(command: unknown): DiagramTransactionResult;
    availability(command: unknown): DiagramEditAvailability;
}

export interface DiagramNodeSlotProps {
    node: DiagramReadonly<DiagramNodeRecord>;
    geometry: DiagramReadonly<DiagramSceneNode>;
    actions: DiagramNodeActions;
}

/** The context of a template definition: the fields are already unwrapped, and also come as `$implicit` and `context`. */
export interface DiagramNodeTemplateContext extends DiagramNodeSlotProps {
    $implicit: DiagramNodeSlotProps;
    context: DiagramNodeSlotProps;
}

export interface DiagramNodeContext {
    readonly node: Signal<DiagramReadonly<DiagramNodeRecord>>;
    readonly geometry: Signal<DiagramReadonly<DiagramSceneNode>>;
    readonly actions: DiagramNodeActions;
}

export const DIAGRAM_NODE_CONTEXT = new InjectionToken<DiagramNodeContext>('DIAGRAM_NODE_CONTEXT');

/** A rectangle in viewport-local CSS pixels, for the parts that place themselves over the canvas. */
export type DiagramScreenBounds = DiagramBounds;
