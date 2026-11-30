import type { DiagramEditConstraints, DiagramModel, DiagramNodeRecord, DiagramReadonly } from '@openng/optimus-ui/types/diagram';

export type Level = { name: string; goal: string; hint: string; nodes: DiagramNodeRecord[] };

export function object(id: string, type: string, x: number, y: number, width: number, height: number, rotation = 0): DiagramNodeRecord {
    return { id, type, pageId: 'bench', layerId: 'objects', bounds: { x: x - width / 2, y: y - height / 2, width, height }, rotation, ports: [], labels: [], data: { title: id } };
}

export const PROTOTYPE: Level = {
    name: 'First reflection',
    goal: 'Turn A to send the beam upward to the receiver.',
    hint: 'A diagonal surface turns a horizontal beam through a right angle.',
    nodes: [object('Emitter', 'emitter', 100, 320, 64, 64), object('A', 'mirror', 320, 320, 104, 104, 90), object('Receiver', 'receiver', 320, 90, 60, 60)]
};
export const LEVELS: readonly Level[] = [
    {
        name: 'Two turns',
        goal: 'Pass gates 1 and 2, then reach the receiver.',
        hint: 'Turn A to send the beam up to gate 1. Turn B to send it right through gate 2.',
        nodes: [
            object('Emitter', 'emitter', 100, 320, 64, 64),
            object('A', 'mirror', 300, 320, 104, 104, 90),
            object('B', 'mirror', 300, 120, 104, 104, 90),
            object('1', 'checkpoint', 300, 220, 48, 48),
            object('2', 'checkpoint', 490, 120, 48, 48),
            object('Receiver', 'receiver', 690, 120, 60, 60)
        ]
    },
    {
        name: 'Around the blocker',
        goal: 'Pass three gates and steer around the blocker.',
        hint: 'A sends the beam down. B sends it right. C sends it up to the receiver.',
        nodes: [
            object('Emitter', 'emitter', 100, 120, 64, 64),
            object('A', 'mirror', 280, 120, 104, 104, 90),
            object('B', 'mirror', 280, 330, 104, 104, 90),
            object('C', 'mirror', 620, 330, 104, 104, 90),
            object('1', 'checkpoint', 280, 225, 48, 48),
            object('2', 'checkpoint', 450, 330, 48, 48),
            object('3', 'checkpoint', 620, 210, 48, 48),
            object('Receiver', 'receiver', 620, 70, 60, 60),
            object('Blocker', 'obstacle', 445, 120, 86, 110)
        ]
    },
    {
        name: 'Break the loop',
        goal: 'Pass four gates, then turn D to release the beam.',
        hint: 'Travel up at A, left at B, down at C, then left at D. Sending D right creates a loop.',
        nodes: [
            object('Emitter', 'emitter', 400, 340, 64, 64),
            object('A', 'mirror', 560, 340, 104, 104, 90),
            object('B', 'mirror', 560, 100, 104, 104, 90),
            object('C', 'mirror', 260, 100, 104, 104, 90),
            object('D', 'mirror', 260, 340, 104, 104, 0),
            object('1', 'checkpoint', 560, 220, 48, 48),
            object('2', 'checkpoint', 410, 100, 48, 48),
            object('3', 'checkpoint', 260, 220, 48, 48),
            object('4', 'checkpoint', 170, 340, 48, 48),
            object('Receiver', 'receiver', 75, 340, 60, 60),
            object('Blocker', 'obstacle', 410, 220, 90, 76)
        ]
    }
];

export function levelDocument(index: number, level = LEVELS[index]): DiagramModel {
    return {
        schemaVersion: 1,
        id: 'laser-lab-' + index,
        pages: [{ id: 'bench', name: level.name }],
        layers: [{ id: 'objects', pageId: 'bench', name: 'Optical bench' }],
        nodes: [object('Bench', 'bench', 400, 220, 800, 440), ...structuredClone(level.nodes)],
        connectors: []
    };
}

export function levelPolicy(model: DiagramReadonly<DiagramModel>): ReadonlyMap<string, DiagramEditConstraints> {
    return new Map(model.nodes.map((n) => [n.id, n.type === 'mirror' ? { move: false, resize: false, delete: false, duplicate: false, connect: false, ports: false, labels: false, content: false, structure: false, order: false } : { locked: true }]));
}
