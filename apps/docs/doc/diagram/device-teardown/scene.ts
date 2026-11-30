import { createDiagramScene } from '@openng/optimus-ui/diagram';
import type { DiagramEditConstraints, DiagramModel, DiagramSymbolDefinition } from '@openng/optimus-ui/types/diagram';
import { PARTS, type PartId, type DevicePart } from '@/doc/diagram/device-teardown/fixture';

export interface TeardownState {
    amounts: Record<PartId, number>;
    mode: 'assembled' | 'exploded' | 'assembly';
    step: number;
    selected: PartId | null;
    isolated: boolean;
    front: boolean;
    rear: boolean;
}
export const allAmounts = (amount: number): Record<PartId, number> => Object.fromEntries(PARTS.map((p) => [p.id, amount])) as Record<PartId, number>;
export const initialState = (): TeardownState => ({ amounts: allAmounts(0), mode: 'assembled', step: 0, selected: null, isolated: false, front: true, rear: true });
export const visiblePart = (s: TeardownState, id: PartId) => (id !== 'front' || s.front) && (id !== 'rear' || s.rear) && (!s.isolated || s.selected === id);

export const inspectPart = (s: TeardownState, id: PartId | null): TeardownState => ({ ...s, selected: s.selected === id ? null : id, isolated: false });

export const isolatePart = (s: TeardownState, isolated: boolean): TeardownState => ({ ...s, isolated: isolated && s.selected !== null && (s.selected !== 'front' || s.front) && (s.selected !== 'rear' || s.rear) });
export const assemblyState = (s: TeardownState, step: number): TeardownState => ({
    ...s,
    mode: 'assembly',
    step: Math.max(0, Math.min(PARTS.length, step)),
    amounts: Object.fromEntries(PARTS.map((p, i) => [p.id, i < step ? 0 : 1])) as Record<PartId, number>
});
export const FIXED: DiagramEditConstraints = { move: false, resize: false, rotate: false, delete: false, duplicate: false, connect: false, ports: false, labels: false, content: false, structure: false };

const PART_BODY = {
    id: 'tablet-part-body',
    name: 'Tablet part',
    description: 'Original physical component bounds',
    category: 'Device',
    width: 1,
    height: 1,
    boundary: 'rectangle',
    graphics: [{ key: 'body', kind: 'rect', x: 0, y: 0, width: 1, height: 1, fill: 'nodeFill', stroke: 'none' }],
    ports: []
} satisfies DiagramSymbolDefinition;
const BASE = { pageId: 'device', rotation: 0, ports: [], labels: [] };

export function partBounds(s: TeardownState, p: DevicePart) {
    const a = s.amounts[p.id];

    return {
        x: p.assembled.x + (p.exploded.x - p.assembled.x) * a,
        y: p.assembled.y + (p.exploded.y - p.assembled.y) * a,
        width: p.assembled.width + (p.exploded.width - p.assembled.width) * a,
        height: p.assembled.height + (p.exploded.height - p.assembled.height) * a
    };
}

export function deviceDocument(s: TeardownState): DiagramModel {
    return {
        schemaVersion: 1,
        id: 'fictional-tablet',
        pages: [{ id: 'device', name: 'Original tablet' }],
        layers: [{ id: 'framing', pageId: 'device', name: 'Framing' }, ...PARTS.map((p) => ({ id: 'layer-' + p.id, pageId: 'device', name: p.name, visible: visiblePart(s, p.id) }))],
        nodes: [
            { ...BASE, layerId: 'framing', id: 'parts-frame', type: 'device-frame', frame: true, bounds: { x: 30, y: 20, width: 950, height: 620 } },
            { ...BASE, layerId: 'framing', id: 'device-frame', type: 'device-frame', frame: true, bounds: { x: 340, y: 60, width: 350, height: 500 } },
            ...PARTS.flatMap((p) => {
                const bounds = partBounds(s, p);

                return [
                    { ...BASE, layerId: 'layer-' + p.id, id: 'group-' + p.id, type: 'device-group', container: { sizing: 'fixed' as const, clip: false, containment: 'none' as const }, bounds },
                    {
                        ...BASE,
                        layerId: 'layer-' + p.id,
                        parentId: 'group-' + p.id,
                        id: p.id,
                        type: 'device-part',
                        extensions: { primeuiSymbol: { id: PART_BODY.id }, primeuiEmbeddedSymbol: PART_BODY },
                        bounds: { x: 0, y: 0, width: bounds.width, height: bounds.height },
                        ports: [{ id: 'port-' + p.id, position: { x: 0.5, y: 1 }, mode: 'dynamic' as const }],
                        data: { part: p.id }
                    }
                ];
            })
        ],
        connectors: PARTS.map((p) => ({
            pageId: 'device',
            labels: [],
            layerId: 'layer-' + p.id,
            parentId: 'group-' + p.id,
            id: 'callout-' + p.id,
            type: 'straight',
            source: { kind: 'node' as const, nodeId: p.id, portId: 'port-' + p.id },
            target: { kind: 'point' as const, point: { x: partBounds(s, p).width / 2, y: partBounds(s, p).height + 16 } },
            waypoints: []
        }))
    };
}

export function callouts(s: TeardownState) {
    const made = createDiagramScene(deviceDocument(s), 'device');

    if (made.ok === false) throw Error('Invalid device geometry: ' + JSON.stringify(made.diagnostics));

    return made.value.connectors.filter((c) => !c.hidden && s.amounts[c.layerId.slice(6) as PartId] >= 0.99).map((c) => ({ id: c.id, name: PARTS.find((p) => p.id === c.layerId.slice(6))!.short, start: c.source, end: c.target }));
}
