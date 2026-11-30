import type { DiagramModel, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';
import { defaultDrawingStyle, type DrawingShape, type DrawingStyle } from '@/doc/diagram/workshop-board/drawing-board';
export function workshopDocument(): DiagramModel {
    const node = (id: string, type: DrawingShape, title: string, x: number, y: number, width: number, height: number, style: Partial<DrawingStyle> = {}): DiagramNodeRecord => ({
        id,
        type,
        pageId: 'page',
        layerId: 'shapes',
        bounds: { x, y, width, height },
        rotation: 0,
        ports: [],
        labels: [],
        data: { ...defaultDrawingStyle, ...style, title }
    });
    return {
        schemaVersion: 1,
        id: 'workshop-board',
        pages: [{ id: 'page', name: 'A better first day' }],
        layers: [{ id: 'shapes', pageId: 'page', name: 'Workshop objects' }],
        nodes: [
            node('observations-title', 'text', 'What we noticed', 40, 30, 290, 50, { fontSize: 24 }),
            node('ideas-title', 'text', 'What could help', 400, 30, 300, 50, { fontSize: 24 }),
            node('next-title', 'text', 'Try this next', 770, 30, 270, 50, { fontSize: 24 }),
            node('observation', 'note', 'The first screen asks too much before showing anything useful.', 40, 115, 230, 205, { ink: 'amber' }),
            node('observation-two', 'note', 'People want a safe place to try things before inviting their team.', 65, 350, 230, 205, { ink: 'amber' }),
            node('idea-a', 'note', 'Start with a useful sample. Let people explore before setup.', 405, 125, 230, 205, { ink: 'blue' }),
            node('idea-b', 'note', 'Make the next action clear. Keep the rest within reach.', 430, 370, 230, 205, { ink: 'blue' }),
            node('experiment', 'rectangle', 'Prototype a\nsample workspace', 775, 170, 265, 140, { ink: 'green', fill: 'tint', fontSize: 24 }),
            node('question', 'diamond', 'Does it help\npeople begin?', 775, 350, 265, 220, { ink: 'green' })
        ],
        connectors: [
            ['insight-idea', 'observation', 'idea-a'],
            ['idea-test', 'idea-a', 'experiment'],
            ['test-question', 'experiment', 'question']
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
