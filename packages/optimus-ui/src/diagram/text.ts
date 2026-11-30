/**
 * The wording of the generated accessibility and feedback text of a diagram. A root resolves its own copy from `ENGLISH_DIAGRAM_TEXT` and
 * the overrides the application supplies.
 */
import type { DiagramConnectionState, DiagramSessionState, DiagramStoreDiagnostic } from '@openng/optimus-ui/types/diagram';

/** Application-owned wording for the generated text of a diagram. */
export interface DiagramText {
    /** The accessible name of the viewport when it has no label. */
    viewportLabel: string;
    /** Described by the viewport: how to use the keyboard. */
    viewportInstructions: string;
    /** The text of the polite live region. */
    viewportAnnouncement: (state: {
        connectionStatus: DiagramConnectionState['status'];
        connectionDiagnostic?: DiagramStoreDiagnostic;
        selectedCount: number;
        activeTool: DiagramSessionState['activeTool'];
        editDiagnostic?: DiagramStoreDiagnostic;
    }) => string;
    connectPort: (portName: string, nodeName: string) => string;
    port: (nodeName: string, portName: string) => string;
    freePoint: string;
    node: (name: string, selected: boolean) => string;
    connector: (source: string, target: string, selected: boolean) => string;
    connectorFallback: (id: string, selected: boolean) => string;
    hiddenLayer: (name: string) => string;
    collapsedAncestor: (name: string) => string;
    unavailableInView: string;
    incoming: (count: number, names: readonly string[], more: boolean) => string;
    outgoing: (count: number, names: readonly string[], more: boolean) => string;
    noConnections: string;
    cannotSelect: string;
    cannotReveal: string;
    selected: (name: string) => string;
    revealed: (name: string) => string;
    itemChanged: string;
    /** The name of a connector handle: `kind` is `source`, `target`, `waypoint`, `insertion`, `segment`, `control1` or `control2`. */
    connectionHandle: (kind: string) => string;
    /** The name of the action that edits a label. */
    editLabel: (text: string) => string;
    /** The name of the text area that edits a label. */
    labelEditor: string;
    /** The name of the context menu. */
    contextMenu: string;
    /** The placeholder of a node whose content cannot be resolved. */
    unavailableNode: (type: string) => string;
}

/** Override only the phrases an application needs. */
export type DiagramTextOverrides = Partial<DiagramText>;

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

export const ENGLISH_DIAGRAM_TEXT: Readonly<DiagramText> = Object.freeze({
    viewportLabel: 'Diagram',
    viewportInstructions:
        'Press Enter to focus the first item. Arrow keys move between items, Space selects the focused item, Shift+Space toggles it. Plus and minus zoom, Home fits the diagram, C connects. Alt with an arrow key moves the selection.',
    viewportAnnouncement: ({ connectionStatus, connectionDiagnostic, selectedCount, activeTool, editDiagnostic }) => {
        if (connectionStatus === 'rejected' && connectionDiagnostic) return `Connection not made: ${connectionDiagnostic.message}`;
        if (connectionStatus === 'committed') return 'Connection made.';
        if (connectionStatus === 'preview') return 'Choose where the connection ends. Escape cancels.';
        if (editDiagnostic) return `Change not made: ${editDiagnostic.message}`;
        if (activeTool === 'connect') return 'Connect tool active.';

        return selectedCount ? `${selectedCount} ${plural(selectedCount, 'item', 'items')} selected.` : '';
    },
    connectPort: (portName, nodeName) => `Connect from ${portName} of ${nodeName}`,
    port: (nodeName, portName) => `${portName} port of ${nodeName}`,
    freePoint: 'Free point',
    node: (name, selected) => (selected ? `${name}, selected` : name),
    connector: (source, target, selected) => `Connection from ${source} to ${target}${selected ? ', selected' : ''}`,
    connectorFallback: (id, selected) => `Connection ${id}${selected ? ', selected' : ''}`,
    hiddenLayer: (name) => `Hidden by the layer ${name}`,
    collapsedAncestor: (name) => `Collapsed inside ${name}`,
    unavailableInView: 'Not available in the current view',
    incoming: (count, names, more) => `${count} incoming ${plural(count, 'connection', 'connections')}: ${names.join(', ')}${more ? ' and more' : ''}`,
    outgoing: (count, names, more) => `${count} outgoing ${plural(count, 'connection', 'connections')}: ${names.join(', ')}${more ? ' and more' : ''}`,
    noConnections: 'No connections',
    cannotSelect: 'This item cannot be selected',
    cannotReveal: 'This item cannot be revealed',
    selected: (name) => `${name} selected`,
    revealed: (name) => `${name} revealed`,
    itemChanged: 'The item changed',
    connectionHandle: (kind) => {
        switch (kind) {
            case 'source':
                return 'Move the start of the connection';
            case 'target':
                return 'Move the end of the connection';
            case 'waypoint':
                return 'Move the bend';
            case 'insertion':
                return 'Add a bend';
            case 'segment':
                return 'Move the segment';
            default:
                return 'Move the curve control';
        }
    },
    editLabel: (text) => `Edit label ${text}`,
    labelEditor: 'Label text',
    contextMenu: 'Diagram commands',
    unavailableNode: (type) => `Content for ${type} is not available`
});

/** The wording of one root: the English default with the application's overrides on top. A missing or non-function override keeps the default. */
export function resolveDiagramText(overrides?: DiagramTextOverrides | null): DiagramText {
    const out: Record<string, unknown> = { ...ENGLISH_DIAGRAM_TEXT };

    for (const [key, value] of Object.entries(overrides ?? {})) {
        if (value === undefined || !(key in ENGLISH_DIAGRAM_TEXT)) continue;
        if (typeof value !== typeof (ENGLISH_DIAGRAM_TEXT as unknown as Record<string, unknown>)[key]) continue;

        out[key] = value;
    }

    return out as unknown as DiagramText;
}
