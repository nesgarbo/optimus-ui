import type { DiagramBounds, DiagramCommand, DiagramModel, DiagramReadonly } from '@openng/optimus-ui/types/diagram';
import { CATALOG, FIXED_POLICY, RACKS, UNIT_COUNT, UNIT_HEIGHT, equipment, moduleBounds, type ModuleKind, type RackId } from '@/doc/diagram/rack-builder/fixture';

export interface Mounted {
    id: string;
    kind: ModuleKind;
    rack: RackId;
    unit: number;
    units: number;
    watts: number;
    name: string;
}
type Snapshot = DiagramReadonly<DiagramModel>;

export function mounted(model: Snapshot): Mounted[] {
    return model.nodes
        .filter((n) => n.type === 'rack-module')
        .flatMap((n) => {
            const item = CATALOG.find((m) => m.kind === n.data?.['kind']),
                rack = n.data?.['rack'],
                unit = n.data?.['unit'];

            return item && (rack === 'a' || rack === 'b') && typeof unit === 'number' ? [{ id: n.id, kind: item.kind, rack, unit, units: item.units, watts: item.watts, name: item.name }] : [];
        });
}

export function occupied(model: Snapshot, rack: RackId, except?: string): Map<number, string> {
    const slots = new Map<number, string>();

    mounted(model)
        .filter((m) => m.rack === rack && m.id !== except)
        .forEach((m) => {
            for (let u = m.unit; u < m.unit + m.units; u++) slots.set(u, m.id);
        });

    return slots;
}

export function totals(model: Snapshot, rack: RackId) {
    const modules = mounted(model).filter((m) => m.rack === rack);

    return { count: modules.length, used: modules.reduce((n, m) => n + m.units, 0), free: 16 - modules.reduce((n, m) => n + m.units, 0), watts: modules.reduce((n, m) => n + m.watts, 0) };
}

export function candidate(model: Snapshot, kind: ModuleKind, rack: RackId, unit: number, except?: string): { ok: boolean; message: string } {
    const item = CATALOG.find((m) => m.kind === kind);

    if (!item || !RACKS.some((r) => r.id === rack) || !Number.isInteger(unit) || unit < 1) return { ok: false, message: 'Choose a numbered starting unit inside a 16U rack.' };

    if (unit + item.units - 1 > UNIT_COUNT) return { ok: false, message: (rack === 'a' ? 'Rack A' : 'Rack B') + ' · U' + unit + '–' + (unit + item.units - 1) + ' extends beyond 16U. Choose a lower starting unit.' };

    const slots = occupied(model, rack, except);

    for (let u = unit; u < unit + item.units; u++) if (slots.has(u)) return { ok: false, message: 'U' + u + ' is occupied by ' + slots.get(u) + '. Choose a free contiguous slot.' };

    return { ok: true, message: (rack === 'a' ? 'Rack A' : 'Rack B') + ' · U' + unit + (item.units > 1 ? '–' + (unit + item.units - 1) : '') + ' is free. ' + (except ? 'Move the device' : 'Place the module') + ' here.' };
}

export function placement(model: Snapshot, id: string, kind: ModuleKind, rack: RackId, unit: number, move = false): { ok: boolean; message: string; commands: DiagramCommand[] } {
    const existing = mounted(model).find((m) => m.id === id);

    if (move && (!existing || existing.kind !== kind)) return { ok: false, message: 'Select a mounted device before moving it.', commands: [] };

    if (!move && model.nodes.some((n) => n.id === id)) return { ok: false, message: 'Device ID already exists.', commands: [] };

    const check = candidate(model, kind, rack, unit, move ? id : undefined);

    if (check.ok === false) return { ...check, commands: [] };

    const record = equipment(id, kind, rack, unit);

    return { ...check, commands: move ? [{ kind: 'update', collection: 'nodes', id, changes: { bounds: record.bounds, data: record.data } }] : [{ kind: 'add', collection: 'nodes', record }] };
}

export function validPlacementDocument(model: Snapshot): boolean {
    const modules = mounted(model);

    if (modules.length !== model.nodes.filter((n) => n.type === 'rack-module').length) return false;

    return modules.every((m) => {
        if (!candidate(model, m.kind, m.rack, m.unit, m.id).ok) return false;

        const n = model.nodes.find((n) => n.id === m.id)!;
        const bounds = moduleBounds(m.rack, m.unit, m.units);

        return n.rotation === 0 && (['x', 'y', 'width', 'height'] as const).every((k) => n.bounds[k] === bounds[k]);
    });
}

export function policy(model: Snapshot) {
    return new Map(model.nodes.map((n) => [n.id, FIXED_POLICY]));
}

export function slotAtWorld(point: { x: number; y: number }): { rack: RackId; unit: number } | null {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y) || point.y < 62 || point.y >= 62 + UNIT_COUNT * UNIT_HEIGHT) return null;

    const rack = RACKS.find((r) => point.x >= r.x && point.x <= r.x + 312);

    return rack ? { rack: rack.id, unit: UNIT_COUNT - Math.floor((point.y - 62) / UNIT_HEIGHT) } : null;
}

export function candidateRevealDelta(box: DiagramBounds, size: { width: number; height: number }) {
    return { x: box.x < 12 ? 12 - box.x : box.x + box.width > size.width - 12 ? size.width - 12 - box.x - box.width : 0, y: box.y < 28 ? 28 - box.y : box.y + box.height > size.height - 12 ? size.height - 12 - box.y - box.height : 0 };
}
