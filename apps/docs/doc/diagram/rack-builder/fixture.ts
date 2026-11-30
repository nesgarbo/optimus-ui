import { createDiagramSymbolNode } from '@openng/optimus-ui/diagram';
import type { DiagramBounds, DiagramEditConstraints, DiagramModel, DiagramSymbolDefinition } from '@openng/optimus-ui/types/diagram';

export type RackId = 'a' | 'b';
export type ModuleKind = 'link' | 'compute' | 'storage' | 'power';
export const UNIT_COUNT = 16;
export const UNIT_HEIGHT = 32;
export const RACKS = [
    { id: 'a' as RackId, name: 'Rack A', detail: 'Edge', x: 0 },
    { id: 'b' as RackId, name: 'Rack B', detail: 'Archive', x: 364 }
];
export const CATALOG = [
    { kind: 'link' as ModuleKind, name: 'Link panel', units: 1, watts: 45, code: 'LP' },
    { kind: 'compute' as ModuleKind, name: 'Compute sled', units: 2, watts: 320, code: 'CS' },
    { kind: 'storage' as ModuleKind, name: 'Vault shelf', units: 4, watts: 280, code: 'VS' },
    { kind: 'power' as ModuleKind, name: 'Power shelf', units: 1, watts: 70, code: 'PS' }
];
export const UNITS = Array.from({ length: 16 }, (_, i) => ({ value: 16 - i, label: 'U' + (16 - i) }));
export const CAPACITIES = [
    { value: 1200, label: '1200 W / rack' },
    { value: 600, label: '600 W / rack' }
];
export const FIXED_POLICY: DiagramEditConstraints = { move: false, resize: false, rotate: false, delete: false, duplicate: false, connect: false, ports: false, labels: false, content: false, structure: false };

export function moduleBounds(rack: RackId, unit: number, units: number): DiagramBounds {
    return { x: (rack === 'a' ? 0 : 364) + 34, y: 62 + (16 - unit - units + 1) * 32 + 1, width: 244, height: units * 32 - 2 };
}

export const SYMBOLS: DiagramSymbolDefinition[] = CATALOG.map((m) => {
    const height = m.units * 32 - 2;
    const graphics: DiagramSymbolDefinition['graphics'][number][] = [
        { key: 'face', kind: 'rect', x: 0, y: 0, width: 244, height, rx: 3, fill: 'nodeFill', stroke: 'currentColor', strokeWidth: 1 },
        { key: 'screws', kind: 'path', d: 'M5 5H9M7 3V7M235 5H239M237 3V7', fill: 'none', stroke: 'currentColor', strokeWidth: 1 }
    ];

    if (m.kind === 'link') for (let i = 0; i < 8; i++) graphics.push({ key: 'port' + i, kind: 'rect', x: 125 + i * 13, y: 10, width: 9, height: 10, rx: 1, fill: 'none', stroke: 'currentColor', strokeWidth: 1 });

    if (m.kind === 'power') for (let i = 0; i < 4; i++) graphics.push({ key: 'socket' + i, kind: 'rect', x: 144 + i * 20, y: 8, width: 14, height: 14, rx: 3, fill: 'none', stroke: 'currentColor', strokeWidth: 1 });

    if (m.kind === 'compute') for (let i = 0; i < 12; i++) graphics.push({ key: 'vent' + i, kind: 'path', d: `M${14 + i * 18} 39V52`, fill: 'none', stroke: 'currentColor', strokeWidth: 1 });

    if (m.kind === 'storage') for (let i = 0; i < 8; i++) graphics.push({ key: 'drive' + i, kind: 'rect', x: 14 + (i % 4) * 55, y: 40 + Math.floor(i / 4) * 39, width: 48, height: 30, rx: 2, fill: 'none', stroke: 'currentColor', strokeWidth: 1 });

    return { id: 'rack.' + m.kind, name: m.name, description: 'Original front-facing fictional ' + m.units + 'U hardware.', category: 'Rack Builder', width: 244, height, boundary: 'rectangle', ports: [], graphics };
});

export function equipment(id: string, kind: ModuleKind, rack: RackId, unit: number) {
    const item = CATALOG.find((m) => m.kind === kind)!;

    return {
        ...createDiagramSymbolNode(
            SYMBOLS.find((s) => s.id === 'rack.' + kind)!,
            { id, pageId: 'racks', layerId: 'equipment', bounds: moduleBounds(rack, unit, item.units), data: { kind, rack, unit } }
        ),
        type: 'rack-module'
    };
}

export function rackDocument(): DiagramModel {
    return {
        schemaVersion: 1,
        id: 'rack-builder',
        pages: [{ id: 'racks', name: 'Two fictional 16U racks' }],
        layers: [
            { id: 'cabinets', pageId: 'racks', name: 'Fixed cabinets', locked: true },
            { id: 'equipment', pageId: 'racks', name: 'Mounted equipment' }
        ],
        nodes: [
            ...RACKS.map((r) => ({ id: 'rack-' + r.id, type: 'rack-cabinet', pageId: 'racks', layerId: 'cabinets', frame: true as const, bounds: { x: r.x, y: 0, width: 312, height: 624 }, rotation: 0, ports: [], labels: [], data: { rack: r.id } })),
            equipment('M01', 'link', 'a', 16),
            equipment('M02', 'compute', 'a', 12),
            equipment('M03', 'storage', 'a', 1),
            equipment('M04', 'compute', 'b', 8),
            equipment('M05', 'power', 'b', 1)
        ],
        connectors: []
    };
}
