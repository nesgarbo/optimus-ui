/**
 * The structured provider: explicit grid slots, a numeric time axis, an alternating serpentine traversal and explicit neural layers.
 * Every visible scope unit must occur exactly once in the placement data; the provider never infers membership.
 */
import type { DiagramLayoutInput, DiagramLayoutProgress, DiagramStructuredPlacement } from '@openng/optimus-ui/types/diagram';
import { assemble, axisUnits, capabilities, checkBudget, defineProvider, fail, resolveOptions, toReal, type AxisUnit, type Placement, type ResolvedOptions } from './layout-common';

const MAX_ENTRIES = 2000;

/** Every scope unit exactly once in `ids`; unknown, missing and duplicate IDs fail. */
export function checkMembership(input: DiagramLayoutInput, ids: readonly string[], label: string): void {
    if (ids.length > MAX_ENTRIES) fail('budget', `${label} accepts at most ${MAX_ENTRIES} entries.`);

    const known = new Set(input.nodes.map((n) => n.id));
    const seen = new Set<string>();

    for (const id of ids) {
        if (typeof id !== 'string' || !known.has(id)) fail('invalid-input', `${label} names an ID that is not a unit of the layout scope.`, [String(id)]);

        if (seen.has(id)) fail('invalid-input', `${label} names a unit more than once.`, [id]);

        seen.add(id);
    }

    const missing = input.nodes.filter((n) => !seen.has(n.id)).map((n) => n.id);

    if (missing.length) fail('invalid-input', `${label} must include every visible unit of the scope.`, missing);
}

const integerIn = (value: unknown, min: number, max: number): boolean => typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;

/** Cell pitch of a uniform grid: the largest extents plus the gaps. */
function cellPitch(units: readonly AxisUnit[], resolved: ResolvedOptions): { main: number; cross: number } {
    return { main: Math.max(...units.map((u) => u.M)) + resolved.rankGap, cross: Math.max(...units.map((u) => u.C)) + resolved.nodeGap };
}

function placeGrid(axis: ReadonlyMap<string, AxisUnit>, resolved: ResolvedOptions, cells: readonly { id: string; row: number; column: number }[]): Placement {
    const pitch = cellPitch([...axis.values()], resolved);
    const centers = new Map<string, { x: number; y: number }>();

    for (const cell of cells) centers.set(cell.id, toReal(resolved.frame, cell.row * pitch.main, cell.column * pitch.cross));

    return { ids: cells.map((c) => c.id), centers };
}

function gridPlacement(input: DiagramLayoutInput, resolved: ResolvedOptions, axis: ReadonlyMap<string, AxisUnit>, placement: Extract<DiagramStructuredPlacement, { kind: 'grid' }>): Placement {
    if (!integerIn(placement.rows, 1, MAX_ENTRIES) || !integerIn(placement.columns, 1, MAX_ENTRIES)) fail('invalid-input', 'Grid rows and columns must be integers from 1 to 2,000.');

    checkMembership(
        input,
        placement.slots.map((s) => s.id),
        'The grid'
    );

    const cells = new Set<string>();

    for (const slot of placement.slots) {
        if (!integerIn(slot.row, 0, placement.rows - 1) || !integerIn(slot.column, 0, placement.columns - 1)) fail('invalid-input', 'A grid slot lies outside the declared rows and columns.', [slot.id]);

        const key = slot.row + ':' + slot.column;

        if (cells.has(key)) fail('invalid-input', 'Two units claim the same grid cell.', [slot.id]);

        cells.add(key);
    }

    return placeGrid(axis, resolved, placement.slots);
}

function serpentinePlacement(input: DiagramLayoutInput, resolved: ResolvedOptions, axis: ReadonlyMap<string, AxisUnit>, placement: Extract<DiagramStructuredPlacement, { kind: 'serpentine' }>): Placement {
    if (!integerIn(placement.wrap, 1, MAX_ENTRIES)) fail('invalid-input', 'The serpentine wrap must be an integer from 1 to 2,000.');

    checkMembership(input, placement.order, 'The serpentine order');

    const cells = placement.order.map((id, index) => {
        const row = Math.floor(index / placement.wrap);
        const column = index % placement.wrap;

        return { id, row, column: row % 2 === 0 ? column : placement.wrap - 1 - column };
    });

    return placeGrid(axis, resolved, cells);
}

function timelinePlacement(input: DiagramLayoutInput, resolved: ResolvedOptions, axis: ReadonlyMap<string, AxisUnit>, placement: Extract<DiagramStructuredPlacement, { kind: 'timeline' }>): Placement {
    if (input.options.rankGap !== undefined) fail('unsupported', 'The timeline scale owns the main-axis spacing; rankGap is not supported.');

    if (!Number.isFinite(placement.origin)) fail('invalid-input', 'The timeline origin must be a finite number.');

    if (!Number.isFinite(placement.scale) || placement.scale <= 0 || placement.scale > 1_000_000) fail('invalid-input', 'The timeline scale must be a finite number from 0 (exclusive) to 1,000,000.');

    checkMembership(
        input,
        placement.events.map((e) => e.id),
        'The timeline'
    );

    for (const e of placement.events) {
        if (!Number.isFinite(e.time)) fail('invalid-input', 'A timeline event needs a finite time.', [e.id]);

        if (!integerIn(e.lane, 0, MAX_ENTRIES - 1)) fail('invalid-input', 'A timeline lane must be an integer from 0 to 1,999.', [e.id]);
    }

    const lanes = new Map<number, (typeof placement.events)[number][]>();

    for (const e of placement.events) (lanes.get(e.lane) ?? lanes.set(e.lane, []).get(e.lane)!).push(e);

    const maxLane = Math.max(...placement.events.map((e) => e.lane));
    const globalC = Math.max(...placement.events.map((e) => axis.get(e.id)!.C));
    const gap = resolved.nodeGap;
    const centers = new Map<string, { x: number; y: number }>();
    let laneStart = 0;

    for (let lane = 0; lane <= maxLane; lane++) {
        const events = [...(lanes.get(lane) ?? [])].sort((a, b) => a.time - b.time || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
        const laneC = events.length ? Math.max(...events.map((e) => axis.get(e.id)!.C)) : globalC;
        const tracks: number[] = [];

        for (const e of events) {
            const unit = axis.get(e.id)!;
            const m = (e.time - placement.origin) * placement.scale;
            let track = tracks.findIndex((end) => m - unit.M / 2 >= end);

            if (track < 0) {
                track = tracks.length;
                tracks.push(-Infinity);
            }

            tracks[track] = m + unit.M / 2 + gap;
            centers.set(e.id, toReal(resolved.frame, m, laneStart + track * (laneC + gap) + laneC / 2));
        }

        laneStart += Math.max(1, tracks.length) * (laneC + gap) - gap + gap * 2;
    }

    return { ids: placement.events.map((e) => e.id), centers };
}

function neuralPlacement(input: DiagramLayoutInput, resolved: ResolvedOptions, axis: ReadonlyMap<string, AxisUnit>, placement: Extract<DiagramStructuredPlacement, { kind: 'neural' }>): Placement {
    if (placement.recurrent !== 'allow' && placement.recurrent !== 'reject') fail('invalid-input', 'The neural placement needs an explicit recurrent policy: "allow" or "reject".');

    if (placement.layers.length > MAX_ENTRIES) fail('budget', 'A neural placement has at most 2,000 layers.');

    const flat = placement.layers.flat();

    checkMembership(input, flat, 'The neural layers');

    const layerOf = new Map<string, number>();

    placement.layers.forEach((layer, i) => layer.forEach((id) => layerOf.set(id, i)));

    if (placement.recurrent === 'reject') {
        const backward = input.edges.filter((e) => layerOf.has(e.source) && layerOf.has(e.target) && layerOf.get(e.target)! <= layerOf.get(e.source)!);

        if (backward.length)
            fail(
                'constraint',
                'The saved graph has backward, same-layer or self edges and the recurrent policy is "reject".',
                backward.map((e) => e.id)
            );
    }

    const overall = Math.max(...[...axis.values()].map((u) => u.M));
    const sizes = placement.layers.map((layer) => (layer.length ? Math.max(...layer.map((id) => axis.get(id)!.M)) : overall));
    const centers = new Map<string, { x: number; y: number }>();
    let main = 0;

    placement.layers.forEach((layer, i) => {
        if (i > 0) main += sizes[i - 1] / 2 + resolved.rankGap + sizes[i] / 2;

        const total = layer.reduce((s, id) => s + axis.get(id)!.C, 0) + resolved.nodeGap * Math.max(0, layer.length - 1);
        let cursor = -total / 2;

        for (const id of layer) {
            const u = axis.get(id)!;

            centers.set(id, toReal(resolved.frame, main, cursor + u.C / 2));
            cursor += u.C + resolved.nodeGap;
        }
    });

    return { ids: flat, centers };
}

export const structuredDiagramLayout = defineProvider('structured', capabilities({ cycles: true, incremental: false }), function* (input) {
    const resolved = resolveOptions(input, { allow: ['structured'], reject: ['componentGap'], rejectTrue: ['incremental'] });
    const placement = input.options.structured;

    if (!placement) fail('invalid-input', 'The structured layout needs an explicit structured placement.');

    checkBudget(input, 2000, 10000, 'The structured layout');

    const axis = new Map(axisUnits(input.nodes, resolved.frame).map((a) => [a.id, a]));

    yield { phase: 'coordinates', completed: 0, total: 1 } as DiagramLayoutProgress;

    let result: Placement;

    switch (placement.kind) {
        case 'grid':
            result = gridPlacement(input, resolved, axis, placement);
            break;
        case 'timeline':
            result = timelinePlacement(input, resolved, axis, placement);
            break;
        case 'serpentine':
            result = serpentinePlacement(input, resolved, axis, placement);
            break;
        case 'neural':
            result = neuralPlacement(input, resolved, axis, placement);
            break;
        default:
            fail('invalid-input', 'The structured placement kind must be grid, timeline, serpentine or neural.');
    }

    yield { phase: 'coordinates', completed: 1, total: 1 } as DiagramLayoutProgress;

    return { positions: assemble(input, [result], { resolved, lockMain: placement.kind === 'timeline' }) };
});
