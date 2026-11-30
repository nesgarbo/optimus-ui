/**
 * The semantic page query: bounded, model-backed summaries of the records of one page, independent of the rich views a viewport mounts.
 */

/** The phrases the query composes its summaries from. `DiagramTextOverrides` is assignable to it. */
export interface DiagramSemanticText {
    connector: (source: string, target: string, selected: boolean) => string;
    connectorFallback: (id: string, selected: boolean) => string;
    hiddenLayer: (name: string) => string;
    collapsedAncestor: (name: string) => string;
    unavailableInView: string;
    incoming: (count: number, names: readonly string[], more: boolean) => string;
    outgoing: (count: number, names: readonly string[], more: boolean) => string;
    noConnections: string;
}

export interface DiagramSemanticQuery {
    /** A trimmed, case-insensitive substring, capped at 200 characters. */
    search?: string;
    /** Floored and nonnegative; clamped to the last available result page. */
    offset?: number;
    /** Floored and bounded to 1-50; the default is 20. */
    limit?: number;
    /** The active session's visibility is authoritative when available. */
    isVisible?: (id: string) => boolean;
    text?: Partial<DiagramSemanticText>;
}

export interface DiagramSemanticEntry {
    id: string;
    kind: 'node' | 'connector';
    name: string;
    /** The layer and the ancestry. */
    context: string;
    /** Incoming and outgoing summaries; a connection is never a tree child. */
    relationship: string;
    available: boolean;
    unavailableReason?: string;
}

export interface DiagramSemanticPage {
    pageName: string;
    /** Nodes and connectors on the page. */
    total: number;
    /** Records that match the search. */
    matching: number;
    offset: number;
    entries: readonly DiagramSemanticEntry[];
}
