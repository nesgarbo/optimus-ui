import type { DiagramDrawingSpec, DiagramModel, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';
export const drawingShapes = [
    { type: 'rectangle', label: 'Rectangle', path: 'M4 5h16v14H4Z' },
    { type: 'ellipse', label: 'Ellipse', path: 'M22 12a10 7 0 1 1-20 0 10 7 0 1 1 20 0' },
    { type: 'diamond', label: 'Diamond', path: 'm12 2 10 10-10 10L2 12Z' },
    { type: 'text', label: 'Text', path: 'M4 6V3h16v3 M12 3v18 M8 21h8' },
    { type: 'note', label: 'Note', path: 'M4 3h16v12l-6 6H4Z M14 21v-6h6' }
] as const;
export type DrawingShape = (typeof drawingShapes)[number]['type'];
export type DrawingStyle = { ink: string; fill: string; weight: number; fontSize: number };
export const defaultDrawingStyle: DrawingStyle = { ink: 'neutral', fill: 'none', weight: 2, fontSize: 18 };
export const drawingInks = [
    { value: 'neutral', label: 'Graphite' },
    { value: 'blue', label: 'Blue' },
    { value: 'green', label: 'Green' },
    { value: 'amber', label: 'Amber' }
] as const;
export function drawingRecipe(type: DrawingShape, style: DrawingStyle): DiagramDrawingSpec {
    return { type, layerId: 'shapes', data: { ...style, title: type === 'text' ? 'Write something' : type === 'note' ? 'A new thought' : '' } };
}
export function drawingBoardDocument(): DiagramModel {
    const node = (id: string, type: DrawingShape, title: string, x: number, y: number, width: number, height: number, style: Partial<DrawingStyle> = {}, rotation = 0): DiagramNodeRecord => ({
        id,
        type,
        pageId: 'page',
        layerId: 'shapes',
        bounds: { x, y, width, height },
        rotation,
        ports: [],
        labels: [],
        data: { ...defaultDrawingStyle, ...style, title }
    });
    return {
        schemaVersion: 1,
        id: 'overview-drawing-board',
        pages: [{ id: 'page', name: 'Drawing board' }],
        layers: [{ id: 'shapes', pageId: 'page', name: 'Shapes, notes and connections' }],
        nodes: [
            node('note', 'note', 'Start with a thought.\nSee where it goes.', 60, 150, 190, 190, { ink: 'amber', fill: 'tint', fontSize: 18 }, -3),
            node('heading', 'text', 'A little room to think.', 60, 35, 580, 60, { fontSize: 32 }),
            node('idea', 'rectangle', 'Make something\nworth sharing', 330, 140, 220, 120, { ink: 'blue', fill: 'tint', fontSize: 24 }),
            node('angle', 'ellipse', 'Try another\nangle', 345, 330, 190, 100, { ink: 'green', fontSize: 18 }),
            node('question', 'diamond', 'What if?', 650, 175, 160, 150, { fontSize: 18 }),
            node('caption', 'text', 'Move things around. Leave yourself a note.', 590, 370, 250, 70, { fontSize: 18 })
        ],
        connectors: [
            ['note-idea', 'note', 'idea'],
            ['idea-question', 'idea', 'question']
        ].map(([id, source, target]) => ({
            id,
            type: 'straight',
            pageId: 'page',
            layerId: 'shapes',
            source: { kind: 'node' as const, nodeId: source },
            target: { kind: 'node' as const, nodeId: target },
            waypoints: [],
            labels: [],
            targetDecorator: { kind: 'arrow' as const, size: 10 }
        }))
    };
}
