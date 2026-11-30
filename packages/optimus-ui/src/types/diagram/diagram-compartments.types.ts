/**
 * Portable compartment content of a node: a titled header and ordered text rows that notations such as UML Class and ER draw inside one
 * node. Rows can name physical ports, so a connector can anchor to a single row.
 */
import type { DiagramBounds, DiagramPoint } from './diagram-model.types';

/** Neutral portable content. IDs share the model's global identity namespace. */
export interface DiagramCompartmentRow {
    id: string;
    text: string;
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
    /** References to ordinary physical ports; the shared clipboard remaps both. */
    leftPortId?: string;
    rightPortId?: string;
}

export interface DiagramCompartment {
    id: string;
    title: string;
    subtitle?: string;
    emphasis?: boolean;
    collapsed?: boolean;
    rows: DiagramCompartmentRow[];
}

export interface DiagramSceneCompartmentRow {
    id: string;
    compartmentId: string;
    /** The text as drawn: shortened with an ellipsis when it does not fit. */
    text: string;
    fullText: string;
    /** Mandatory node-local clipping rectangle for renderers and future export consumers. */
    bounds: DiagramBounds;
    baseline: DiagramPoint;
    fontSize: number;
    align: 'start' | 'center';
    bold: boolean;
    italic: boolean;
    underline: boolean;
}

export interface DiagramSceneCompartments {
    rows: DiagramSceneCompartmentRow[];
    /** Node-local y of the lines between compartments. */
    separators: number[];
    /** Node-local anchors of the row ports. */
    anchors: { portId: string; position: DiagramPoint }[];
}
