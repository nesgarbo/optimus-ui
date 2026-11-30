import { createDiagramSymbolNode } from '@openng/optimus-ui/diagram';
import type { DiagramBounds, DiagramEditConstraints, DiagramModel, DiagramNodeRecord, DiagramReadonly } from '@openng/optimus-ui/types/diagram';
import { FURNITURE, type FurnitureKind } from '@/doc/diagram/workspace-planner/symbols';

export const STUDIO_BOUNDS = { x: 0, y: 0, width: 1040, height: 700 };

export const STUDIO_WALLS = [
    [
        [10, 690],
        [10, 10]
    ],
    [
        [10, 10],
        [1030, 10]
    ],
    [
        [1030, 10],
        [1030, 690]
    ],
    [
        [1030, 690],
        [450, 690]
    ],
    [
        [380, 690],
        [10, 690]
    ],
    [
        [10, 440],
        [245, 440]
    ],
    [
        [315, 440],
        [350, 440]
    ],
    [
        [350, 440],
        [350, 690]
    ],
    [
        [650, 10],
        [650, 310]
    ],
    [
        [650, 385],
        [650, 440]
    ],
    [
        [650, 440],
        [1030, 440]
    ]
] as const;
export const STUDIO_DOORS = [
    { id: 'lounge-entrance', hinge: [380, 690], open: [380, 620], closed: [450, 690], radius: 70 },
    { id: 'recording-door', hinge: [245, 440], open: [245, 370], closed: [315, 440], radius: 70 },
    { id: 'meeting-door', hinge: [650, 310], open: [725, 310], closed: [650, 385], radius: 75 }
] as const;
export const STUDIO_WALL_PATH = STUDIO_WALLS.map(([from, to]) => `M${from.join(' ')}L${to.join(' ')}`).join('');
export const STUDIO_DOOR_PATH = STUDIO_DOORS.map((door) => `M${door.hinge.join(' ')}L${door.open.join(' ')}A${door.radius} ${door.radius} 0 0 1 ${door.closed.join(' ')}`).join('');
export const ZONES = [
    { name: 'Editing', bounds: { x: 25, y: 25, width: 595, height: 390 } },
    { name: 'Meeting', bounds: { x: 660, y: 25, width: 355, height: 390 } },
    { name: 'Recording', bounds: { x: 25, y: 460, width: 325, height: 215 } },
    { name: 'Lounge', bounds: { x: 395, y: 460, width: 330, height: 215 } },
    { name: 'Equipment', bounds: { x: 760, y: 460, width: 255, height: 215 } }
] as const;
export const EQUIPMENT_LOCKS = new Set(['console-01', 'rack-01', 'rack-02', 'camera-01']);
const seats: Record<FurnitureKind, number> = { desk: 1, table: 6, round: 4, sofa: 2, console: 1, rack: 0, plant: 0, camera: 0, cart: 0, mic: 0 };

export function furniture(kind: FurnitureKind, id: string, title: string, x: number, y: number): DiagramNodeRecord {
    const definition = FURNITURE[kind];

    return createDiagramSymbolNode(definition, { id, pageId: 'studio', layerId: 'furniture', bounds: { x, y, width: definition.width, height: definition.height }, data: { title, kind, seats: seats[kind] } });
}

export function studioDocument(): DiagramModel {
    return {
        schemaVersion: 1,
        id: 'northlight-studio',
        pages: [{ id: 'studio', name: 'Northlight studio', data: { centimetersPerUnit: 1 } }],
        layers: [
            { id: 'architecture', pageId: 'studio', name: 'Fixed architecture', locked: true },
            { id: 'furniture', pageId: 'studio', name: 'Furniture and equipment', visible: true }
        ],
        nodes: [
            { id: 'floor', type: 'studio-floor', pageId: 'studio', layerId: 'architecture', frame: true, bounds: STUDIO_BOUNDS, rotation: 0, ports: [], labels: [], data: { title: 'Fixed architecture' } },
            furniture('desk', 'desk-01', 'Desk 01', 80, 105),
            furniture('desk', 'desk-02', 'Desk 02', 265, 105),
            furniture('desk', 'desk-03', 'Desk 03', 450, 105),
            furniture('desk', 'desk-04', 'Desk 04', 80, 270),
            furniture('desk', 'desk-05', 'Desk 05', 265, 270),
            furniture('desk', 'desk-06', 'Desk 06', 450, 270),
            furniture('desk', 'producer-01', 'Producer', 205, 560),
            furniture('console', 'console-01', 'Console', 55, 505),
            furniture('table', 'table-01', 'Meeting 6', 710, 90),
            furniture('round', 'table-02', 'Huddle 4', 815, 270),
            furniture('sofa', 'sofa-01', 'Sofa 01', 420, 505),
            furniture('sofa', 'sofa-02', 'Sofa 02', 565, 595),
            furniture('rack', 'rack-01', 'Rack 01', 775, 500),
            furniture('rack', 'rack-02', 'Rack 02', 930, 500),
            furniture('plant', 'plant-01', 'Plant 01', 590, 65),
            furniture('plant', 'plant-02', 'Plant 02', 950, 260),
            furniture('plant', 'plant-03', 'Plant 03', 620, 490),
            furniture('camera', 'camera-01', 'Camera', 850, 510),
            furniture('cart', 'cart-01', 'Cart 01', 760, 625),
            furniture('cart', 'cart-02', 'Cart 02', 875, 625),
            furniture('mic', 'mic-01', 'Mic stand', 50, 615)
        ],
        connectors: []
    };
}

export function studioPolicy(model: DiagramReadonly<DiagramModel>, lockEquipment = false): ReadonlyMap<string, DiagramEditConstraints> {
    return new Map(
        model.nodes.map((node) => [
            node.id,
            node.layerId === 'architecture' || (lockEquipment && EQUIPMENT_LOCKS.has(node.id))
                ? { locked: true }
                : {
                      connect: false,
                      ports: false,
                      labels: false,
                      content: false,
                      resize: node.data?.['kind'] === 'table' || node.data?.['kind'] === 'round',
                      ...(node.data?.['kind'] === 'table' || node.data?.['kind'] === 'round' ? { minWidth: 90, minHeight: 75, maxWidth: 260, maxHeight: 220 } : {})
                  }
        ])
    );
}

export function capacity(model: DiagramReadonly<DiagramModel>) {
    const furniture = model.nodes.filter((node) => node.layerId === 'furniture');
    const sum = (kinds: FurnitureKind[]) => furniture.reduce((total, node) => total + (kinds.includes(node.data?.['kind'] as FurnitureKind) ? Number(node.data?.['seats'] ?? 0) : 0), 0);
    const work = sum(['desk', 'console']),
        meeting = sum(['table', 'round']),
        lounge = sum(['sofa']);

    return { items: furniture.length, work, meeting, lounge, total: work + meeting + lounge };
}

export function zoneAt(bounds: DiagramBounds): string {
    const x = bounds.x + bounds.width / 2,
        y = bounds.y + bounds.height / 2;

    return ZONES.find((zone) => x >= zone.bounds.x && x <= zone.bounds.x + zone.bounds.width && y >= zone.bounds.y && y <= zone.bounds.y + zone.bounds.height)?.name ?? 'Open work area';
}
