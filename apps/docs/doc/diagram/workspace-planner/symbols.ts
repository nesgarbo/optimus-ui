import type { DiagramSymbolDefinition, DiagramSymbolGraphic } from '@openng/optimus-ui/types/diagram';

const rect = (key: string, x: number, y: number, width: number, height: number, rx = 4): DiagramSymbolGraphic => ({ key, kind: 'rect', x, y, width, height, rx, fill: 'nodeFill', stroke: 'currentColor', strokeWidth: 2 });
const path = (key: string, d: string, opacity = 1): DiagramSymbolGraphic => ({ key, kind: 'path', d, fill: 'none', stroke: 'currentColor', strokeWidth: 2, opacity });
const ellipse = (key: string, cx: number, cy: number, rx: number, ry = rx): DiagramSymbolGraphic => ({ key, kind: 'ellipse', cx, cy, rx, ry, fill: 'nodeFill', stroke: 'currentColor', strokeWidth: 2 });
const symbol = (kind: string, name: string, width: number, height: number, graphics: DiagramSymbolGraphic[]): DiagramSymbolDefinition => ({
    id: 'studio.' + kind,
    name,
    description: 'Original top-down ' + name.toLowerCase() + ' for the fictional studio.',
    category: 'Workspace Planner',
    width,
    height,
    boundary: 'rectangle',
    ports: [],
    graphics
});

export const FURNITURE = {
    desk: symbol('desk', 'Editing desk', 120, 85, [
        rect('desk', 3, 3, 114, 52, 7),
        rect('monitor', 38, 10, 44, 19, 3),
        path('stand', 'M60 29V35M49 35H71', 0.7),
        rect('keyboard', 40, 39, 40, 8, 2),
        rect('chair', 39, 65, 42, 17, 6),
        path('chair-back', 'M44 72H76', 0.5)
    ]),
    table: symbol('table', 'Meeting table', 180, 125, [
        rect('table', 25, 27, 130, 71, 16),
        rect('chair-nw', 43, 3, 33, 17, 5),
        rect('chair-ne', 104, 3, 33, 17, 5),
        rect('chair-sw', 43, 105, 33, 17, 5),
        rect('chair-se', 104, 105, 33, 17, 5),
        rect('chair-w', 3, 47, 16, 31, 5),
        rect('chair-e', 161, 47, 16, 31, 5),
        path('table-seam', 'M90 35V90', 0.25)
    ]),
    round: symbol('round', 'Round table', 125, 125, [
        ellipse('table', 62.5, 62.5, 38),
        rect('chair-n', 47, 3, 31, 15, 5),
        rect('chair-s', 47, 107, 31, 15, 5),
        rect('chair-w', 3, 47, 15, 31, 5),
        rect('chair-e', 107, 47, 15, 31, 5),
        ellipse('center', 62.5, 62.5, 4)
    ]),
    sofa: symbol('sofa', 'Two-seat sofa', 140, 70, [rect('body', 3, 3, 134, 64, 9), rect('seat-a', 17, 22, 50, 35, 5), rect('seat-b', 73, 22, 50, 35, 5), path('back', 'M17 13H123', 0.7), path('arms', 'M10 23V53M130 23V53', 0.5)]),
    console: symbol('console', 'Recording console', 130, 100, [
        rect('body', 3, 3, 124, 65, 8),
        rect('screen', 42, 9, 46, 20, 3),
        path('faders', 'M20 38V56M35 38V56M50 38V56M65 38V56M80 38V56M95 38V56M110 38V56', 0.6),
        path('levels', 'M15 43H25M30 50H40M45 46H55M60 42H70M75 50H85M90 46H100M105 42H115'),
        rect('chair', 44, 80, 42, 17, 6)
    ]),
    rack: symbol('rack', 'Equipment rack', 65, 100, [rect('cabinet', 3, 3, 59, 94, 5), rect('shelf-a', 10, 12, 45, 18, 2), rect('shelf-b', 10, 39, 45, 18, 2), rect('shelf-c', 10, 66, 45, 18, 2), path('vents', 'M18 19H42M18 46H42M18 73H42', 0.6)]),
    plant: symbol('plant', 'Plant', 46, 46, [ellipse('pot', 23, 23, 19), ellipse('leaf-n', 23, 15, 5, 10), ellipse('leaf-e', 31, 23, 10, 5), ellipse('leaf-s', 23, 31, 5, 10), ellipse('leaf-w', 15, 23, 10, 5)]),
    camera: symbol('camera', 'Camera rig', 70, 70, [rect('body', 16, 9, 38, 25, 5), rect('lens', 25, 3, 20, 10, 2), ellipse('pivot', 35, 42, 6), path('legs', 'M35 48L9 66M35 48L61 66M35 48V67', 0.8)]),
    cart: symbol('cart', 'Equipment cart', 80, 65, [rect('body', 9, 8, 62, 45, 6), rect('case', 18, 17, 44, 22, 3), path('handle', 'M20 8V3H60V8'), ellipse('wheel-a', 18, 58, 4), ellipse('wheel-b', 62, 58, 4)]),
    mic: symbol('mic', 'Microphone stand', 55, 65, [ellipse('base', 27.5, 42, 19), ellipse('pivot', 27.5, 42, 4), path('boom', 'M27.5 42L38 15'), rect('microphone', 32, 3, 12, 23, 5)])
} satisfies Record<string, DiagramSymbolDefinition>;

export type FurnitureKind = keyof typeof FURNITURE;
