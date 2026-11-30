/**
 * Original vector artwork of the Activity profile. The symbols follow the shared symbol contract: bounded primitives in an intrinsic viewport,
 * scaled to the node, with the `nodeFill` and `currentColor` tokens so the artwork follows the theme.
 *
 * @module diagram/core/activity-art
 */
import type { DiagramActivityNode, DiagramSymbolDefinition, DiagramSymbolGraphic } from '@openng/optimus-ui/types/diagram';

type Paint = Pick<DiagramSymbolGraphic, 'fill' | 'stroke' | 'strokeWidth' | 'strokeDash' | 'opacity'>;

const BODY: Paint = { fill: 'nodeFill', stroke: 'currentColor', strokeWidth: 2 };
const OPEN: Paint = { fill: 'none', stroke: 'currentColor', strokeWidth: 2 };
const LINE: Paint = { fill: 'none', stroke: 'currentColor', strokeWidth: 2 };
const INK: Paint = { fill: 'currentColor', stroke: 'none' };

const path = (key: string, d: string, paint: Paint = BODY): DiagramSymbolGraphic => ({ kind: 'path', key, d, ...paint });
const rect = (key: string, x: number, y: number, width: number, height: number, paint: Paint = BODY, rx?: number): DiagramSymbolGraphic => ({ kind: 'rect', key, x, y, width, height, ...(rx ? { rx } : {}), ...paint });
const ellipse = (key: string, cx: number, cy: number, rx: number, ry: number, paint: Paint = BODY): DiagramSymbolGraphic => ({ kind: 'ellipse', key, cx, cy, rx, ry, ...paint });

export type DiagramActivitySymbolKind = DiagramActivityNode['kind'] | 'acceptTime' | 'partitionHorizontal' | 'partitionVertical';

interface Spec {
    name: string;
    description: string;
    category: string;
    width: number;
    height: number;
    boundary?: DiagramSymbolDefinition['boundary'];
    graphics: DiagramSymbolGraphic[];
}

/** The intrinsic size of each symbol; the editors use it as the default size of a new node. */
const SPECS: Record<DiagramActivitySymbolKind, Spec> = {
    action: { name: 'Action', description: 'An action with ordered pins.', category: 'Actions', width: 150, height: 85, graphics: [rect('body', 1, 1, 148, 83, BODY, 18)] },
    object: { name: 'Object', description: 'An object node with an optional datatype and state.', category: 'Objects', width: 150, height: 85, graphics: [rect('body', 1, 1, 148, 83)] },
    pin: { name: 'Pin', description: 'An input or output pin owned by an action.', category: 'Actions', width: 16, height: 16, graphics: [rect('body', 1, 1, 14, 14), ellipse('dot', 8, 8, 2.5, 2.5, INK)] },
    initial: { name: 'Initial node', description: 'Where the control flow of an activity starts.', category: 'Control', width: 40, height: 40, boundary: 'ellipse', graphics: [ellipse('body', 20, 20, 17, 17, { ...INK })] },
    activityFinal: {
        name: 'Activity final',
        description: 'Ends the whole activity.',
        category: 'Control',
        width: 40,
        height: 40,
        boundary: 'ellipse',
        graphics: [ellipse('ring', 20, 20, 18, 18), ellipse('core', 20, 20, 10, 10, INK)]
    },
    flowFinal: {
        name: 'Flow final',
        description: 'Ends one flow without ending the activity.',
        category: 'Control',
        width: 40,
        height: 40,
        boundary: 'ellipse',
        graphics: [ellipse('ring', 20, 20, 18, 18), path('cross', 'M 11 11 L 29 29 M 29 11 L 11 29', LINE)]
    },
    decision: { name: 'Decision', description: 'Chooses one outgoing flow by its guards.', category: 'Control', width: 48, height: 48, boundary: 'diamond', graphics: [path('body', 'M 24 1 L 47 24 L 24 47 L 1 24 Z')] },
    merge: { name: 'Merge', description: 'Joins alternative flows into one.', category: 'Control', width: 48, height: 48, boundary: 'diamond', graphics: [path('body', 'M 24 1 L 47 24 L 24 47 L 1 24 Z')] },
    fork: { name: 'Fork', description: 'Splits one flow into concurrent flows.', category: 'Control', width: 100, height: 10, graphics: [rect('bar', 0, 0, 100, 10, { ...INK, stroke: 'currentColor', strokeWidth: 1 })] },
    join: { name: 'Join', description: 'Waits for every concurrent flow.', category: 'Control', width: 100, height: 10, graphics: [rect('bar', 0, 0, 100, 10, { ...INK, stroke: 'currentColor', strokeWidth: 1 })] },
    sendSignal: { name: 'Send signal', description: 'Sends a signal; its input pins are the arguments.', category: 'Events', width: 150, height: 85, graphics: [path('body', 'M 1 1 L 122 1 L 149 42.5 L 122 84 L 1 84 Z')] },
    acceptEvent: { name: 'Accept event', description: 'Waits for a signal or a change; its output pin is the result.', category: 'Events', width: 190, height: 85, graphics: [path('body', 'M 1 1 L 189 1 L 189 84 L 1 84 L 32 42.5 Z')] },
    acceptTime: { name: 'Accept time event', description: 'Waits for a moment in time.', category: 'Events', width: 70, height: 70, graphics: [path('glass', 'M 1 1 L 69 1 L 1 69 L 69 69 Z')] },
    structured: { name: 'Structured activity', description: 'An action that owns the actions and flows inside its frame.', category: 'Actions', width: 480, height: 360, graphics: [rect('frame', 1, 1, 478, 358, { ...OPEN, strokeDash: [9, 6] }, 18)] },
    partitionHorizontal: {
        name: 'Partition (horizontal)',
        description: 'A visual partition with a header across the top.',
        category: 'Partitions',
        width: 675,
        height: 260,
        graphics: [rect('body', 1, 1, 673, 258, OPEN), rect('header', 1, 1, 673, 26, BODY)]
    },
    partitionVertical: {
        name: 'Partition (vertical)',
        description: 'A visual partition with a header down the left side.',
        category: 'Partitions',
        width: 675,
        height: 260,
        graphics: [rect('body', 1, 1, 673, 258, OPEN), rect('header', 1, 1, 26, 258, BODY)]
    },
    note: {
        name: 'Note',
        description: 'A free comment, linked to an element by an annotation.',
        category: 'Notes',
        width: 245,
        height: 90,
        graphics: [path('body', 'M 1 1 L 215 1 L 244 30 L 244 89 L 1 89 Z'), path('fold', 'M 215 1 L 215 30 L 244 30', LINE)]
    },
    partition: { name: 'Partition', description: 'A visual partition.', category: 'Partitions', width: 675, height: 260, graphics: [rect('body', 1, 1, 673, 258, OPEN), rect('header', 1, 1, 673, 26, BODY)] }
};

/** The default size of a node of this kind. */
export function activityDefaultSize(kind: DiagramActivitySymbolKind): { width: number; height: number } {
    const { width, height } = SPECS[kind];

    return { width, height };
}

/** The symbol of one kind. */
export function createDiagramActivitySymbol(kind: DiagramActivitySymbolKind): DiagramSymbolDefinition {
    const spec = SPECS[kind];

    return {
        id: `activity.${kind}`,
        name: spec.name,
        description: spec.description,
        category: spec.category,
        width: spec.width,
        height: spec.height,
        boundary: spec.boundary ?? 'rectangle',
        graphics: spec.graphics.map((g) => ({ ...g })),
        ports: []
    };
}

/** Every symbol the profile draws with. Register them in the symbol registry of the root. */
export function createDiagramActivitySymbols(): DiagramSymbolDefinition[] {
    return (['action', 'object', 'pin', 'initial', 'activityFinal', 'flowFinal', 'decision', 'merge', 'fork', 'join', 'sendSignal', 'acceptEvent', 'acceptTime', 'structured', 'partitionHorizontal', 'partitionVertical', 'note'] as const).map(
        createDiagramActivitySymbol
    );
}
