/**
 * Built-in symbol libraries. They are original, illustrative drawings: choosing an electrical or process symbol adds no engineering
 * certification, execution behavior or notation validation. Nothing is registered implicitly; hosts pick the families they need.
 *
 * Artwork uses the `nodeFill` and `currentColor` tokens so it follows the theme, and keeps every stroke inside its viewport.
 *
 * @module diagram/core/libraries
 */
import type { DiagramPaletteModel, DiagramPoint, DiagramReadonly, DiagramSymbolDefinition, DiagramSymbolGraphic, DiagramSymbolLibrary, DiagramSymbolPort } from '@openng/optimus-ui/types/diagram';

type Paint = Pick<DiagramSymbolGraphic, 'fill' | 'stroke' | 'strokeWidth' | 'strokeDash' | 'opacity'>;

/** A filled body, an open line drawing and solid ink. */
const BODY: Paint = { fill: 'nodeFill', stroke: 'currentColor', strokeWidth: 2 };
const LINE: Paint = { fill: 'none', stroke: 'currentColor', strokeWidth: 2 };
const INK: Paint = { fill: 'currentColor', stroke: 'none' };

const path = (key: string, d: string, paint: Paint = BODY): DiagramSymbolGraphic => ({ kind: 'path', key, d, ...paint });
const rect = (key: string, x: number, y: number, width: number, height: number, paint: Paint = BODY, rx?: number): DiagramSymbolGraphic => ({ kind: 'rect', key, x, y, width, height, ...(rx ? { rx } : {}), ...paint });
const ellipse = (key: string, cx: number, cy: number, rx: number, ry: number, paint: Paint = BODY): DiagramSymbolGraphic => ({ kind: 'ellipse', key, cx, cy, rx, ry, ...paint });
const text = (key: string, x: number, y: number, value: string, fontSize: number): DiagramSymbolGraphic => ({ kind: 'text', key, x, y, text: value, fontSize, anchor: 'middle', ...INK });
const port = (key: string, x: number, y: number, direction?: DiagramSymbolPort['direction']): DiagramSymbolPort => ({ key, position: { x, y }, ...(direction ? { direction } : {}) });

/** The four edge midpoints of a viewport. */
const sides = (w: number, h: number, direction?: DiagramSymbolPort['direction']): DiagramSymbolPort[] => [port('top', w / 2, 0, direction), port('right', w, h / 2, direction), port('bottom', w / 2, h, direction), port('left', 0, h / 2, direction)];
/** A left and a right terminal at height `y`. */
const leads = (w: number, y: number): DiagramSymbolPort[] => [port('left', 0, y, 'both'), port('right', w, y, 'both')];

const poly = (points: readonly DiagramPoint[], close = true): string => points.map((p, i) => `${i ? 'L' : 'M'} ${Math.round(p.x * 100) / 100} ${Math.round(p.y * 100) / 100}`).join(' ') + (close ? ' Z' : '');

function star(cx: number, cy: number, outer: number, inner: number): DiagramPoint[] {
    return Array.from({ length: 10 }, (_, i) => {
        const radius = i % 2 === 0 ? outer : inner;
        const angle = -Math.PI / 2 + (i * Math.PI) / 5;

        return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) };
    });
}

interface Spec {
    id: string;
    name: string;
    description: string;
    category: string;
    width: number;
    height: number;
    graphics: DiagramSymbolGraphic[];
    ports?: DiagramSymbolPort[];
    boundary?: DiagramSymbolDefinition['boundary'];
}

function library(id: string, name: string, specs: readonly Spec[]): DiagramSymbolLibrary {
    return {
        id,
        name,
        symbols: specs.map((s) => ({
            id: `${id}.${s.id}`,
            name: s.name,
            description: s.description,
            category: s.category,
            width: s.width,
            height: s.height,
            boundary: s.boundary ?? 'rectangle',
            graphics: s.graphics,
            ports: s.ports ?? sides(s.width, s.height)
        }))
    };
}

const cylinder = (w: number, h: number, cap: number): DiagramSymbolGraphic[] => {
    const cx = w / 2;
    const rx = w / 2 - 1;

    return [
        path(
            'body',
            `M 1 ${cap + 1} L 1 ${h - cap - 1} C 1 ${h - 4} ${w * 0.25} ${h - 1} ${cx} ${h - 1} C ${w * 0.75} ${h - 1} ${w - 1} ${h - 4} ${w - 1} ${h - cap - 1} L ${w - 1} ${cap + 1} C ${w - 1} 4 ${w * 0.75} 1 ${cx} 1 C ${w * 0.25} 1 1 4 1 ${cap + 1} Z`
        ),
        ellipse('top', cx, cap + 1, rx, cap)
    ];
};

/** Eight and more reusable geometric primitives. */
export function createDiagramBasicLibrary(): DiagramSymbolLibrary {
    return library('basic', 'Basic shapes', [
        { id: 'rectangle', name: 'Rectangle', description: 'A plain rectangle.', category: 'Shapes', width: 120, height: 80, graphics: [rect('body', 1, 1, 118, 78)] },
        { id: 'rounded-rectangle', name: 'Rounded rectangle', description: 'A rectangle with rounded corners.', category: 'Shapes', width: 120, height: 80, graphics: [rect('body', 1, 1, 118, 78, BODY, 16)] },
        { id: 'ellipse', name: 'Ellipse', description: 'An ellipse.', category: 'Shapes', width: 120, height: 80, boundary: 'ellipse', graphics: [ellipse('body', 60, 40, 59, 39)] },
        { id: 'circle', name: 'Circle', description: 'A circle.', category: 'Shapes', width: 80, height: 80, boundary: 'ellipse', graphics: [ellipse('body', 40, 40, 39, 39)] },
        { id: 'diamond', name: 'Diamond', description: 'A diamond.', category: 'Shapes', width: 120, height: 80, boundary: 'diamond', graphics: [path('body', 'M 60 1 L 119 40 L 60 79 L 1 40 Z')] },
        {
            id: 'triangle',
            name: 'Triangle',
            description: 'An upward triangle.',
            category: 'Shapes',
            width: 120,
            height: 100,
            graphics: [path('body', 'M 60 1 L 119 99 L 1 99 Z')],
            ports: [port('top', 60, 1), port('right', 90, 50), port('bottom', 60, 99), port('left', 30, 50)]
        },
        { id: 'hexagon', name: 'Hexagon', description: 'A flat-topped hexagon.', category: 'Shapes', width: 120, height: 80, graphics: [path('body', 'M 30 1 L 90 1 L 119 40 L 90 79 L 30 79 L 1 40 Z')] },
        { id: 'parallelogram', name: 'Parallelogram', description: 'A slanted rectangle.', category: 'Shapes', width: 120, height: 80, graphics: [path('body', 'M 25 1 L 119 1 L 95 79 L 1 79 Z')] },
        { id: 'cylinder', name: 'Cylinder', description: 'A can with an elliptical top.', category: 'Shapes', width: 100, height: 120, graphics: cylinder(100, 120, 15) },
        { id: 'star', name: 'Star', description: 'A five-point star.', category: 'Shapes', width: 100, height: 96, graphics: [path('body', poly(star(50, 52, 47, 20)))] },
        { id: 'cross', name: 'Cross', description: 'A plus sign.', category: 'Shapes', width: 80, height: 80, graphics: [path('body', 'M 27 1 L 53 1 L 53 27 L 79 27 L 79 53 L 53 53 L 53 79 L 27 79 L 27 53 L 1 53 L 1 27 L 27 27 Z')] },
        { id: 'arrow-right', name: 'Arrow', description: 'A block arrow pointing right.', category: 'Arrows', width: 120, height: 80, graphics: [path('body', 'M 1 25 L 70 25 L 70 1 L 119 40 L 70 79 L 70 55 L 1 55 Z')] }
    ]);
}

/** Classic flowchart steps, data and connectors. */
export function createDiagramFlowchartLibrary(): DiagramSymbolLibrary {
    return library('flowchart', 'Flowchart', [
        { id: 'process', name: 'Process', description: 'A step or action.', category: 'Flow', width: 120, height: 80, graphics: [rect('body', 1, 1, 118, 78)] },
        { id: 'decision', name: 'Decision', description: 'A question with branching answers.', category: 'Flow', width: 120, height: 80, boundary: 'diamond', graphics: [path('body', 'M 60 1 L 119 40 L 60 79 L 1 40 Z')] },
        { id: 'terminator', name: 'Terminator', description: 'The start or end of a flow.', category: 'Flow', width: 120, height: 60, graphics: [rect('body', 1, 1, 118, 58, BODY, 29)] },
        { id: 'data', name: 'Data', description: 'Input or output.', category: 'Data', width: 120, height: 80, graphics: [path('body', 'M 25 1 L 119 1 L 95 79 L 1 79 Z')] },
        { id: 'document', name: 'Document', description: 'A single document.', category: 'Data', width: 120, height: 80, graphics: [path('body', 'M 1 1 L 119 1 L 119 66 C 100 58 80 58 60 66 C 40 74 20 74 1 66 Z')] },
        {
            id: 'predefined-process',
            name: 'Predefined process',
            description: 'A step defined elsewhere.',
            category: 'Flow',
            width: 120,
            height: 80,
            graphics: [rect('body', 1, 1, 118, 78), path('left', 'M 14 1 L 14 79', LINE), path('right', 'M 106 1 L 106 79', LINE)]
        },
        { id: 'manual-input', name: 'Manual input', description: 'Input typed by a person.', category: 'Data', width: 120, height: 80, graphics: [path('body', 'M 1 20 L 119 1 L 119 79 L 1 79 Z')] },
        { id: 'manual-operation', name: 'Manual operation', description: 'A step done by hand.', category: 'Flow', width: 120, height: 80, graphics: [path('body', 'M 1 1 L 119 1 L 99 79 L 21 79 Z')] },
        { id: 'preparation', name: 'Preparation', description: 'Set-up before a step.', category: 'Flow', width: 120, height: 80, graphics: [path('body', 'M 30 1 L 90 1 L 119 40 L 90 79 L 30 79 L 1 40 Z')] },
        { id: 'delay', name: 'Delay', description: 'A wait.', category: 'Flow', width: 120, height: 80, graphics: [path('body', 'M 1 1 L 70 1 C 100 1 119 18 119 40 C 119 62 100 79 70 79 L 1 79 Z')] },
        { id: 'display', name: 'Display', description: 'Information shown to a person.', category: 'Data', width: 120, height: 80, graphics: [path('body', 'M 20 1 L 99 1 C 112 10 119 25 119 40 C 119 55 112 70 99 79 L 20 79 L 1 40 Z')] },
        { id: 'database', name: 'Database', description: 'Stored data.', category: 'Data', width: 90, height: 100, graphics: cylinder(90, 100, 13) },
        { id: 'connector', name: 'Connector', description: 'A jump point in a flow.', category: 'Connectors', width: 50, height: 50, boundary: 'ellipse', graphics: [ellipse('body', 25, 25, 24, 24)] },
        { id: 'off-page-connector', name: 'Off-page connector', description: 'A jump to another page.', category: 'Connectors', width: 60, height: 70, graphics: [path('body', 'M 1 1 L 59 1 L 59 45 L 30 69 L 1 45 Z')] },
        {
            id: 'or',
            name: 'Or',
            description: 'A logical branch.',
            category: 'Connectors',
            width: 60,
            height: 60,
            boundary: 'ellipse',
            graphics: [ellipse('body', 30, 30, 29, 29), path('vertical', 'M 30 1 L 30 59', LINE), path('horizontal', 'M 1 30 L 59 30', LINE)]
        },
        { id: 'annotation', name: 'Annotation', description: 'A bracketed note.', category: 'Notes', width: 40, height: 80, graphics: [path('bracket', 'M 38 1 L 2 1 L 2 79 L 38 79', LINE)], ports: [port('left', 2, 40)] }
    ]);
}

/** Workflow events, activities and gateways. Illustrative artwork; it carries no notation semantics. */
export function createDiagramWorkflowLibrary(): DiagramSymbolLibrary {
    const diamond = [path('body', 'M 30 1 L 59 30 L 30 59 L 1 30 Z')];
    const circle = (key = 'body', paint: Paint = BODY) => ellipse(key, 24, 24, 22, 22, paint);

    return library('workflow', 'Workflow', [
        { id: 'start', name: 'Start', description: 'Where a workflow begins.', category: 'Events', width: 48, height: 48, boundary: 'ellipse', graphics: [circle()], ports: sides(48, 48, 'output') },
        { id: 'end', name: 'End', description: 'Where a workflow finishes.', category: 'Events', width: 48, height: 48, boundary: 'ellipse', graphics: [circle('body', { ...BODY, strokeWidth: 4 })], ports: sides(48, 48, 'input') },
        {
            id: 'timer',
            name: 'Timer',
            description: 'Waits for a time or a date.',
            category: 'Events',
            width: 48,
            height: 48,
            boundary: 'ellipse',
            graphics: [circle(), path('hands', 'M 24 10 L 24 24 L 33 30', LINE), path('tick-top', 'M 24 4 L 24 7', LINE), path('tick-bottom', 'M 24 41 L 24 44', LINE)]
        },
        {
            id: 'message',
            name: 'Message',
            description: 'A message sent or received.',
            category: 'Events',
            width: 60,
            height: 44,
            graphics: [rect('body', 1, 1, 58, 42), path('flap', 'M 1 1 L 30 25 L 59 1', LINE)]
        },
        { id: 'task', name: 'Task', description: 'A unit of work.', category: 'Activities', width: 140, height: 80, graphics: [rect('body', 1, 1, 138, 78, BODY, 12)] },
        {
            id: 'approval',
            name: 'Approval',
            description: 'A task that a person approves.',
            category: 'Activities',
            width: 140,
            height: 80,
            graphics: [rect('body', 1, 1, 138, 78, BODY, 12), ellipse('head', 20, 20, 5, 5, LINE), path('shoulders', 'M 10 38 C 10 26 30 26 30 38', LINE)]
        },
        {
            id: 'subprocess',
            name: 'Subprocess',
            description: 'A task made of further steps.',
            category: 'Activities',
            width: 140,
            height: 80,
            graphics: [rect('body', 1, 1, 138, 78, BODY, 12), rect('marker', 60, 58, 20, 16, LINE), path('plus', 'M 70 61 L 70 71 M 65 66 L 75 66', LINE)]
        },
        { id: 'gateway', name: 'Gateway', description: 'A point where the flow splits or joins.', category: 'Gateways', width: 60, height: 60, boundary: 'diamond', graphics: diamond },
        {
            id: 'exclusive-gateway',
            name: 'Exclusive gateway',
            description: 'One outgoing path is taken.',
            category: 'Gateways',
            width: 60,
            height: 60,
            boundary: 'diamond',
            graphics: [...diamond, path('mark', 'M 19 19 L 41 41 M 41 19 L 19 41', { ...LINE, strokeWidth: 3 })]
        },
        {
            id: 'parallel-gateway',
            name: 'Parallel gateway',
            description: 'All outgoing paths are taken.',
            category: 'Gateways',
            width: 60,
            height: 60,
            boundary: 'diamond',
            graphics: [...diamond, path('mark', 'M 30 14 L 30 46 M 14 30 L 46 30', { ...LINE, strokeWidth: 3 })]
        },
        {
            id: 'document',
            name: 'Document',
            description: 'A document used by a step.',
            category: 'Data',
            width: 80,
            height: 100,
            graphics: [path('body', 'M 1 1 L 58 1 L 79 22 L 79 99 L 1 99 Z'), path('fold', 'M 58 1 L 58 22 L 79 22', LINE)]
        },
        { id: 'data-store', name: 'Data store', description: 'Data kept between steps.', category: 'Data', width: 70, height: 80, graphics: cylinder(70, 80, 11) },
        { id: 'note', name: 'Note', description: 'A free-form comment.', category: 'Notes', width: 40, height: 80, graphics: [path('bracket', 'M 38 1 L 2 1 L 2 79 L 38 79', LINE)], ports: [port('left', 2, 40)] }
    ]);
}

/** Network devices and clouds. */
export function createDiagramNetworkLibrary(): DiagramSymbolLibrary {
    const arrows = (cx: number, cy: number, reach: number) =>
        path(
            'arrows',
            `M ${cx - reach} ${cy} L ${cx + reach} ${cy} M ${cx} ${cy - reach} L ${cx} ${cy + reach} M ${cx - reach + 6} ${cy - 6} L ${cx - reach} ${cy} L ${cx - reach + 6} ${cy + 6} M ${cx + reach - 6} ${cy - 6} L ${cx + reach} ${cy} L ${cx + reach - 6} ${cy + 6} M ${cx - 6} ${cy - reach + 6} L ${cx} ${cy - reach} L ${cx + 6} ${cy - reach + 6} M ${cx - 6} ${cy + reach - 6} L ${cx} ${cy + reach} L ${cx + 6} ${cy + reach - 6}`,
            LINE
        );
    const unit = (y: number) => [rect(`unit-${y}`, 1, y, 78, 28, BODY, 3), ellipse(`led-${y}`, 13, y + 14, 3, 3, INK), path(`slot-${y}`, `M 30 ${y + 14} L 68 ${y + 14}`, LINE)];

    return library('network', 'Network', [
        { id: 'server', name: 'Server', description: 'A rack server.', category: 'Devices', width: 80, height: 100, graphics: [...unit(1), ...unit(35), ...unit(69)] },
        { id: 'database', name: 'Database', description: 'A database server.', category: 'Devices', width: 80, height: 100, graphics: cylinder(80, 100, 12) },
        { id: 'router', name: 'Router', description: 'Forwards traffic between networks.', category: 'Devices', width: 100, height: 60, boundary: 'ellipse', graphics: [ellipse('body', 50, 30, 49, 29), arrows(50, 30, 22)] },
        {
            id: 'switch',
            name: 'Switch',
            description: 'Connects devices on one network.',
            category: 'Devices',
            width: 100,
            height: 50,
            graphics: [rect('body', 1, 1, 98, 48, BODY, 4), ...[0, 1, 2, 3, 4].map((i) => rect(`jack-${i}`, 10 + i * 17, 18, 10, 14, LINE))]
        },
        {
            id: 'firewall',
            name: 'Firewall',
            description: 'Filters traffic between networks.',
            category: 'Security',
            width: 100,
            height: 80,
            graphics: [rect('body', 1, 1, 98, 78), path('courses', 'M 1 27 L 99 27 M 1 53 L 99 53', LINE), path('joints', 'M 34 1 L 34 27 M 66 27 L 66 53 M 34 53 L 34 79', LINE)]
        },
        {
            id: 'cloud',
            name: 'Cloud',
            description: 'A cloud service or the internet.',
            category: 'Services',
            width: 120,
            height: 80,
            graphics: [path('body', 'M 32 76 C 14 76 4 62 12 50 C 6 36 20 24 34 28 C 40 10 66 6 78 22 C 92 12 114 24 108 42 C 120 52 114 76 94 76 Z')]
        },
        {
            id: 'laptop',
            name: 'Laptop',
            description: 'A portable computer.',
            category: 'Clients',
            width: 100,
            height: 70,
            graphics: [rect('screen', 14, 1, 72, 48, BODY, 3), rect('base', 1, 54, 98, 14, BODY, 3)]
        },
        {
            id: 'desktop',
            name: 'Desktop',
            description: 'A desktop computer with a monitor.',
            category: 'Clients',
            width: 80,
            height: 80,
            graphics: [rect('screen', 1, 1, 78, 52, BODY, 3), path('stand', 'M 40 53 L 40 72 M 24 79 L 56 79', LINE)]
        },
        {
            id: 'mobile',
            name: 'Mobile',
            description: 'A phone or tablet.',
            category: 'Clients',
            width: 40,
            height: 70,
            graphics: [rect('body', 1, 1, 38, 68, BODY, 6), rect('screen', 6, 8, 28, 46, LINE), ellipse('button', 20, 62, 3, 3, INK)]
        },
        {
            id: 'load-balancer',
            name: 'Load balancer',
            description: 'Spreads requests across servers.',
            category: 'Services',
            width: 100,
            height: 60,
            graphics: [rect('body', 1, 1, 98, 58, BODY, 6), path('fan', 'M 14 30 L 44 30 L 74 12 M 44 30 L 86 30 M 44 30 L 74 48', LINE), ellipse('hub', 44, 30, 4, 4, INK)]
        },
        {
            id: 'access-point',
            name: 'Access point',
            description: 'A wireless access point.',
            category: 'Devices',
            width: 80,
            height: 60,
            graphics: [rect('base', 10, 38, 60, 20, BODY, 4), path('waves', 'M 26 28 C 34 18 46 18 54 28 M 18 20 C 30 6 50 6 62 20', LINE), ellipse('dot', 40, 48, 3, 3, INK)]
        },
        {
            id: 'internet',
            name: 'Internet',
            description: 'The public internet.',
            category: 'Services',
            width: 80,
            height: 80,
            boundary: 'ellipse',
            graphics: [ellipse('body', 40, 40, 39, 39), ellipse('meridian', 40, 40, 17, 39, LINE), path('parallels', 'M 6 24 L 74 24 M 1 40 L 79 40 M 6 56 L 74 56', LINE)]
        }
    ]);
}

/** Process and instrumentation drawings. Illustrative: no engineering notation or standard is implied. */
export function createDiagramProcessLibrary(): DiagramSymbolLibrary {
    const bowtie = (x: number, y: number, w: number, h: number) => path('body', `M ${x} ${y} L ${x + w} ${y + h} L ${x + w} ${y} L ${x} ${y + h} Z`);
    const flow = (w: number, y: number) => [port('in', 0, y, 'input'), port('out', w, y, 'output')];
    const bubble = (id: string, name: string, description: string, label: string): Spec => ({
        id,
        name,
        description,
        category: 'Instruments',
        width: 60,
        height: 60,
        boundary: 'ellipse',
        graphics: [ellipse('body', 30, 30, 29, 29), path('divider', 'M 1 30 L 59 30', LINE), text('tag', 30, 25, label, 16)]
    });

    return library('process', 'Process', [
        {
            id: 'vessel',
            name: 'Vertical vessel',
            description: 'A pressure vessel with domed ends.',
            category: 'Equipment',
            width: 60,
            height: 120,
            graphics: [path('body', 'M 1 20 C 1 8 14 1 30 1 C 46 1 59 8 59 20 L 59 100 C 59 112 46 119 30 119 C 14 119 1 112 1 100 Z')]
        },
        {
            id: 'horizontal-vessel',
            name: 'Horizontal vessel',
            description: 'A drum or horizontal vessel.',
            category: 'Equipment',
            width: 120,
            height: 60,
            graphics: [path('body', 'M 20 1 L 100 1 C 112 1 119 14 119 30 C 119 46 112 59 100 59 L 20 59 C 8 59 1 46 1 30 C 1 14 8 1 20 1 Z')]
        },
        { id: 'tank', name: 'Open tank', description: 'An open-top storage tank.', category: 'Equipment', width: 80, height: 100, graphics: [path('body', 'M 1 1 L 1 99 L 79 99 L 79 1')] },
        {
            id: 'pump',
            name: 'Pump',
            description: 'A centrifugal pump.',
            category: 'Equipment',
            width: 70,
            height: 70,
            boundary: 'ellipse',
            graphics: [ellipse('body', 35, 35, 33, 33), path('impeller', 'M 25 20 L 55 35 L 25 50 Z', LINE)],
            ports: [port('in', 0, 35, 'input'), port('out', 70, 35, 'output'), port('top', 35, 2)]
        },
        {
            id: 'compressor',
            name: 'Compressor',
            description: 'A gas compressor.',
            category: 'Equipment',
            width: 80,
            height: 70,
            boundary: 'ellipse',
            graphics: [ellipse('body', 40, 35, 38, 33), path('stage', 'M 14 14 L 66 24 L 66 46 L 14 56 Z', LINE)],
            ports: [port('in', 2, 35, 'input'), port('out', 78, 35, 'output')]
        },
        {
            id: 'heat-exchanger',
            name: 'Heat exchanger',
            description: 'A shell with a heating or cooling coil.',
            category: 'Equipment',
            width: 100,
            height: 70,
            boundary: 'ellipse',
            graphics: [ellipse('shell', 50, 35, 48, 33), path('coil', 'M 2 35 L 24 35 L 32 15 L 44 55 L 56 15 L 68 55 L 76 35 L 98 35', LINE)]
        },
        { id: 'filter', name: 'Filter', description: 'A filter or strainer.', category: 'Equipment', width: 60, height: 80, graphics: [rect('body', 1, 1, 58, 78), path('mesh', 'M 1 79 L 59 1', { ...LINE, strokeDash: [6, 4] })] },
        {
            id: 'motor',
            name: 'Motor',
            description: 'An electric motor driver.',
            category: 'Equipment',
            width: 60,
            height: 60,
            boundary: 'ellipse',
            graphics: [ellipse('body', 30, 30, 29, 29), text('tag', 30, 39, 'M', 26)]
        },
        { id: 'valve', name: 'Valve', description: 'A manual valve.', category: 'Valves', width: 60, height: 40, boundary: 'rectangle', graphics: [bowtie(1, 1, 58, 38)], ports: flow(60, 20) },
        {
            id: 'control-valve',
            name: 'Control valve',
            description: 'A valve with a diaphragm actuator.',
            category: 'Valves',
            width: 60,
            height: 60,
            graphics: [bowtie(1, 21, 58, 38), path('stem', 'M 30 40 L 30 18', LINE), path('actuator', 'M 10 18 C 10 4 50 4 50 18 Z')],
            ports: flow(60, 40)
        },
        {
            id: 'check-valve',
            name: 'Check valve',
            description: 'Allows flow in one direction.',
            category: 'Valves',
            width: 60,
            height: 40,
            graphics: [path('line', 'M 1 20 L 59 20', LINE), path('flap', 'M 20 6 L 40 20 L 20 34 Z'), path('seat', 'M 40 6 L 40 34', LINE)],
            ports: flow(60, 20)
        },
        bubble('instrument', 'Instrument', 'A field-mounted instrument.', 'I'),
        bubble('flow-indicator', 'Flow indicator', 'A flow reading.', 'FI'),
        bubble('pressure-indicator', 'Pressure indicator', 'A pressure reading.', 'PI')
    ]);
}

/** Electrical schematic parts. */
export function createDiagramElectricalLibrary(): DiagramSymbolLibrary {
    const diode = (mid: number): DiagramSymbolGraphic[] => [
        path('lead-in', `M 1 ${mid} L 20 ${mid}`, LINE),
        path('body', `M 20 ${mid - 16} L 20 ${mid + 16} L 50 ${mid} Z`),
        path('bar', `M 50 ${mid - 16} L 50 ${mid + 16}`, LINE),
        path('lead-out', `M 50 ${mid} L 69 ${mid}`, LINE)
    ];
    const source = (key: string, ...marks: DiagramSymbolGraphic[]) => [ellipse(key, 30, 30, 29, 29), ...marks];

    return library('electrical', 'Electrical', [
        {
            id: 'resistor',
            name: 'Resistor',
            description: 'Limits current.',
            category: 'Passive',
            width: 80,
            height: 30,
            graphics: [path('body', 'M 1 15 L 16 15 L 20 4 L 28 26 L 36 4 L 44 26 L 52 4 L 60 26 L 64 15 L 79 15', LINE)],
            ports: leads(80, 15)
        },
        {
            id: 'capacitor',
            name: 'Capacitor',
            description: 'Stores charge.',
            category: 'Passive',
            width: 60,
            height: 50,
            graphics: [path('leads', 'M 1 25 L 24 25 M 36 25 L 59 25', LINE), path('plates', 'M 24 6 L 24 44 M 36 6 L 36 44', { ...LINE, strokeWidth: 3 })],
            ports: leads(60, 25)
        },
        {
            id: 'inductor',
            name: 'Inductor',
            description: 'Stores energy in a magnetic field.',
            category: 'Passive',
            width: 90,
            height: 30,
            graphics: [path('coil', 'M 1 22 L 10 22 C 10 2 30 2 30 22 C 30 2 50 2 50 22 C 50 2 70 2 70 22 L 89 22', LINE)],
            ports: leads(90, 22)
        },
        { id: 'diode', name: 'Diode', description: 'Conducts in one direction.', category: 'Semiconductors', width: 70, height: 40, graphics: diode(20), ports: leads(70, 20) },
        {
            id: 'led',
            name: 'LED',
            description: 'A light-emitting diode.',
            category: 'Semiconductors',
            width: 70,
            height: 50,
            graphics: [...diode(32), path('rays', 'M 52 16 L 62 6 M 58 22 L 68 12', LINE)],
            ports: leads(70, 32)
        },
        {
            id: 'npn-transistor',
            name: 'NPN transistor',
            description: 'A bipolar transistor.',
            category: 'Semiconductors',
            width: 70,
            height: 80,
            graphics: [
                ellipse('case', 34, 40, 33, 33, LINE),
                path('base', 'M 1 40 L 26 40 M 26 20 L 26 60', LINE),
                path('collector', 'M 26 30 L 56 10 L 56 1', LINE),
                path('emitter', 'M 26 50 L 56 70 L 56 79', LINE),
                path('arrow', 'M 52 67 L 41.5 64.8 L 45.9 58.2 Z', INK)
            ],
            ports: [port('base', 0, 40, 'input'), port('collector', 56, 0), port('emitter', 56, 80)]
        },
        {
            id: 'battery',
            name: 'Battery',
            description: 'A direct-current cell.',
            category: 'Sources',
            width: 60,
            height: 50,
            graphics: [path('leads', 'M 1 25 L 22 25 M 32 25 L 59 25', LINE), path('plates', 'M 22 8 L 22 42', { ...LINE, strokeWidth: 3 }), path('short', 'M 32 15 L 32 35', { ...LINE, strokeWidth: 3 })],
            ports: leads(60, 25)
        },
        {
            id: 'ac-source',
            name: 'AC source',
            description: 'An alternating-current source.',
            category: 'Sources',
            width: 60,
            height: 60,
            boundary: 'ellipse',
            graphics: source('body', path('wave', 'M 12 30 C 18 14 24 14 30 30 C 36 46 42 46 48 30', LINE)),
            ports: leads(60, 30)
        },
        {
            id: 'dc-source',
            name: 'DC source',
            description: 'A direct-current source.',
            category: 'Sources',
            width: 60,
            height: 60,
            boundary: 'ellipse',
            graphics: source('body', path('plus', 'M 16 30 L 28 30 M 22 24 L 22 36', LINE), path('minus', 'M 38 30 L 50 30', LINE)),
            ports: leads(60, 30)
        },
        {
            id: 'ground',
            name: 'Ground',
            description: 'A reference to ground.',
            category: 'Connections',
            width: 40,
            height: 50,
            graphics: [path('stem', 'M 20 1 L 20 22', LINE), path('bars', 'M 4 22 L 36 22 M 10 32 L 30 32 M 16 42 L 24 42', LINE)],
            ports: [port('top', 20, 0, 'both')]
        },
        {
            id: 'switch',
            name: 'Switch',
            description: 'Opens or closes a circuit.',
            category: 'Control',
            width: 80,
            height: 40,
            graphics: [path('leads', 'M 1 30 L 22 30 M 58 30 L 79 30', LINE), path('blade', 'M 22 30 L 54 10', LINE), ellipse('pole-a', 22, 30, 3, 3), ellipse('pole-b', 58, 30, 3, 3)],
            ports: leads(80, 30)
        },
        {
            id: 'lamp',
            name: 'Lamp',
            description: 'An indicator or incandescent lamp.',
            category: 'Loads',
            width: 60,
            height: 60,
            boundary: 'ellipse',
            graphics: source('body', path('filament', 'M 10 10 L 50 50 M 50 10 L 10 50', LINE)),
            ports: leads(60, 30)
        },
        { id: 'fuse', name: 'Fuse', description: 'Opens the circuit on overcurrent.', category: 'Protection', width: 80, height: 30, graphics: [path('link', 'M 1 15 L 79 15', LINE), rect('body', 20, 5, 40, 20)], ports: leads(80, 15) },
        {
            id: 'transformer',
            name: 'Transformer',
            description: 'Two coupled windings.',
            category: 'Passive',
            width: 80,
            height: 80,
            graphics: [
                path('primary', 'M 1 10 L 24 10 C 8 10 8 30 24 30 C 8 30 8 50 24 50 C 8 50 8 70 24 70 L 1 70', LINE),
                path('secondary', 'M 79 10 L 56 10 C 72 10 72 30 56 30 C 72 30 72 50 56 50 C 72 50 72 70 56 70 L 79 70', LINE),
                path('core', 'M 36 10 L 36 70 M 44 10 L 44 70', LINE)
            ],
            ports: [port('primary-a', 0, 10, 'both'), port('primary-b', 0, 70, 'both'), port('secondary-a', 80, 10, 'both'), port('secondary-b', 80, 70, 'both')]
        }
    ]);
}

/**
 * A palette model with one item per symbol, in library order. Item IDs are the symbol IDs, keywords come from the name, category and library,
 * and the definitions travel with the model.
 *
 * @throws Error when two libraries define the same symbol ID differently.
 */
export function createDiagramLibraryPalette(libraries: readonly DiagramSymbolLibrary[], identity = 'library'): DiagramReadonly<DiagramPaletteModel> {
    const symbols = new Map<string, DiagramSymbolDefinition>();
    const items: DiagramPaletteModel['items'] = [];

    for (const lib of libraries) {
        for (const symbol of lib.symbols) {
            if (symbols.has(symbol.id)) {
                if (JSON.stringify(symbols.get(symbol.id)) !== JSON.stringify(symbol)) throw new Error('Two libraries define the same symbol ID differently.');

                continue;
            }

            symbols.set(symbol.id, symbol);
            items.push({
                kind: 'symbol',
                symbolId: symbol.id,
                id: symbol.id,
                name: symbol.name,
                description: symbol.description,
                category: symbol.category,
                keywords: [...new Set([...symbol.name.toLowerCase().split(/[\s-]+/), symbol.category.toLowerCase(), lib.name.toLowerCase()].filter(Boolean))]
            });
        }
    }

    return { format: 'primeui.diagram.palette', version: 1, id: identity, name: libraries.length === 1 ? libraries[0].name : 'Symbol libraries', items, symbols: [...symbols.values()] } as DiagramReadonly<DiagramPaletteModel>;
}
