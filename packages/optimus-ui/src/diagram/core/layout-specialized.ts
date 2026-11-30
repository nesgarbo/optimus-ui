/**
 * The specialized provider: an expanding spiral, funnel stages stacked along the main axis and a fishbone with category branches. The
 * placement data is explicit; the provider positions saved units and never infers causes or conversions.
 */
import type { DiagramLayoutInput, DiagramLayoutProgress, DiagramSpecializedPlacement } from '@openng/optimus-ui/types/diagram';
import { assemble, axisUnits, capabilities, checkBudget, defineProvider, fail, resolveOptions, toReal, type AxisUnit, type Placement, type ResolvedOptions } from './layout-common';
import { checkMembership } from './layout-structured';

const SPIRAL_WORK_BUDGET = 25_000_000;
const MAX_BRANCHES = 128;
const MAX_CAUSES = 32;

function* spiralPlacement(input: DiagramLayoutInput, resolved: ResolvedOptions, axis: ReadonlyMap<string, AxisUnit>, placement: Extract<DiagramSpecializedPlacement, { kind: 'spiral' }>): Generator<DiagramLayoutProgress, Placement, void> {
    if (input.options.rankGap !== undefined) fail('unsupported', 'The spiral does not use rankGap.');

    if (typeof placement.clockwise !== 'boolean') fail('invalid-input', 'The spiral needs a boolean clockwise flag.');

    checkMembership(input, placement.order, 'The spiral order');

    const radii = placement.order.map((id) => Math.hypot(input.nodes.find((n) => n.id === id)!.footprint.width, input.nodes.find((n) => n.id === id)!.footprint.height) / 2);
    const gap = resolved.nodeGap;
    const pitch = Math.max(...radii) * 2 + gap + 8;
    const ray = ({ right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 } as const)[resolved.frame.direction];
    const turn = placement.clockwise ? 1 : -1;
    const points: { x: number; y: number }[] = [];
    let theta = 0;
    let work = 0;

    for (let i = 0; i < placement.order.length; i++) {
        for (;;) {
            const r = (pitch * theta) / (2 * Math.PI);
            const a = ray + turn * theta;
            const p = { x: r * Math.cos(a), y: r * Math.sin(a) };
            let free = true;

            for (let j = 0; j < i; j++) {
                work++;

                if (Math.hypot(p.x - points[j].x, p.y - points[j].y) < radii[i] + radii[j] + gap) {
                    free = false;
                    break;
                }
            }

            if (work > SPIRAL_WORK_BUDGET) fail('budget', 'The spiral search exceeded its candidate budget; reduce the node count or the footprints.');

            if (free) {
                points.push(p);
                break;
            }

            theta += Math.max(0.01, 4 / Math.max(r, 8));
        }

        if (i % 25 === 24) yield { phase: 'coordinates', completed: i + 1, total: placement.order.length };
    }

    const centers = new Map<string, { x: number; y: number }>();

    placement.order.forEach((id, i) => centers.set(id, points[i]));

    return { ids: placement.order, centers };
}

function funnelPlacement(input: DiagramLayoutInput, resolved: ResolvedOptions, axis: ReadonlyMap<string, AxisUnit>, placement: Extract<DiagramSpecializedPlacement, { kind: 'funnel' }>): Placement {
    checkMembership(input, placement.order, 'The funnel order');

    const centers = new Map<string, { x: number; y: number }>();
    let main = 0;
    let previous = 0;

    placement.order.forEach((id, i) => {
        const u = axis.get(id)!;

        if (i > 0) main += previous / 2 + resolved.rankGap + u.M / 2;

        centers.set(id, toReal(resolved.frame, main, 0));
        previous = u.M;
    });

    return { ids: placement.order, centers };
}

function fishbonePlacement(input: DiagramLayoutInput, resolved: ResolvedOptions, axis: ReadonlyMap<string, AxisUnit>, placement: Extract<DiagramSpecializedPlacement, { kind: 'fishbone' }>): Placement {
    const { tailId, effectId, branches } = placement;

    if (!Array.isArray(branches)) fail('invalid-input', 'A fishbone needs a branches list.');

    if (branches.length > MAX_BRANCHES) fail('budget', `A fishbone has at most ${MAX_BRANCHES} branches.`);

    for (const b of branches) if (!Array.isArray(b.causes)) fail('invalid-input', 'Each fishbone branch needs a causes list.', [b.categoryId]);

    for (const b of branches) if (b.causes.length > MAX_CAUSES) fail('budget', `A fishbone branch has at most ${MAX_CAUSES} direct causes.`, [b.categoryId]);

    const all = [tailId, effectId, ...branches.flatMap((b) => [b.junctionId, b.categoryId, ...b.causes.flatMap((c) => [c.id, c.junctionId])])];

    checkMembership(input, all, 'The fishbone');

    // The saved connectors must be exactly the declared relationships.
    const expected = new Set<string>();
    const spine = [tailId, ...branches.map((b) => b.junctionId), effectId];

    for (let i = 0; i + 1 < spine.length; i++) expected.add(spine[i] + '>' + spine[i + 1]);

    for (const b of branches) {
        const chain = [b.categoryId, ...b.causes.map((c) => c.junctionId), b.junctionId];

        for (let i = 0; i + 1 < chain.length; i++) expected.add(chain[i] + '>' + chain[i + 1]);

        for (const c of b.causes) expected.add(c.id + '>' + c.junctionId);
    }

    const actual = new Map<string, string>();

    for (const e of input.edges) {
        const key = e.source + '>' + e.target;

        if (actual.has(key)) fail('invalid-input', 'The fishbone has a duplicate connector.', [e.id]);

        actual.set(key, e.id);
    }

    const extra = [...actual].filter(([key]) => !expected.has(key)).map(([, id]) => id);
    const missing = [...expected].filter((key) => !actual.has(key));

    if (extra.length) fail('invalid-input', 'The fishbone has a connector that is not a declared relationship (or is reversed).', extra);

    if (missing.length) fail('invalid-input', `The fishbone is missing the connector ${missing[0].replace('>', ' to ')}.`, missing[0].split('>'));

    const gap = resolved.nodeGap;
    const spineHalf = Math.max(...spine.map((id) => axis.get(id)!.C)) / 2;
    const centers = new Map<string, { x: number; y: number }>();
    const junction = (id: string): number => axis.get(id)!.M;

    interface Block {
        left: number;
        offsets: { id: string; m: number; c: number }[];
    }

    const blocks: Block[] = branches.map((b, index) => {
        const side = index % 2 === 0 ? -1 : 1;
        const category = axis.get(b.categoryId)!;
        const causeC = Math.max(0, ...b.causes.map((c) => axis.get(c.id)!.C));
        const level = (j: number): number => spineHalf + gap + (j - 0.5) * (causeC + gap);
        const rise = spineHalf + gap + b.causes.length * (causeC + gap) + category.C / 2 + gap / 2;
        const offsets: Block['offsets'] = [{ id: b.categoryId, m: -rise, c: side * rise }];
        let left = -rise - category.M / 2;

        b.causes.forEach((cause, j) => {
            const l = level(j + 1);
            const jointM = -l;
            const causeUnit = axis.get(cause.id)!;
            const causeM = jointM - (axis.get(cause.junctionId)!.M / 2 + causeUnit.M / 2 + gap);

            offsets.push({ id: cause.junctionId, m: jointM, c: side * l });
            offsets.push({ id: cause.id, m: causeM, c: side * l });
            left = Math.min(left, causeM - causeUnit.M / 2);
        });

        return { left: left - gap, offsets };
    });

    const mains: number[] = [];
    const tail = axis.get(tailId)!;
    let previousRight = tail.M / 2;

    branches.forEach((b, i) => {
        const half = junction(b.junctionId) / 2;
        const block = blocks[i];
        let m = previousRight + resolved.rankGap + half;

        m = Math.max(m, tail.M / 2 - block.left * 0.5);

        if (i >= 2) m = Math.max(m, mains[i - 2] + gap - block.left);

        mains.push(m);
        previousRight = m + half;
    });

    centers.set(tailId, toReal(resolved.frame, 0, 0));

    branches.forEach((b, i) => {
        centers.set(b.junctionId, toReal(resolved.frame, mains[i], 0));

        for (const o of blocks[i].offsets) centers.set(o.id, toReal(resolved.frame, mains[i] + o.m, o.c));
    });

    const effect = axis.get(effectId)!;

    centers.set(effectId, toReal(resolved.frame, previousRight + resolved.rankGap + effect.M / 2, 0));

    return { ids: all, centers };
}

export const specializedDiagramLayout = defineProvider('specialized', capabilities({ cycles: true, incremental: false }), function* (input) {
    const resolved = resolveOptions(input, { allow: ['specialized'], reject: ['componentGap'], rejectTrue: ['incremental'] });
    const placement = input.options.specialized;

    if (!placement) fail('invalid-input', 'The specialized layout needs an explicit specialized placement.');

    checkBudget(input, 500, 2000, 'The specialized layout');

    const axis = new Map(axisUnits(input.nodes, resolved.frame).map((a) => [a.id, a]));
    let result: Placement;

    yield { phase: 'coordinates', completed: 0, total: 1 } as DiagramLayoutProgress;

    switch (placement.kind) {
        case 'spiral':
            result = yield* spiralPlacement(input, resolved, axis, placement);
            break;
        case 'funnel':
            result = funnelPlacement(input, resolved, axis, placement);
            break;
        case 'fishbone':
            result = fishbonePlacement(input, resolved, axis, placement);
            break;
        default:
            fail('invalid-input', 'The specialized placement kind must be spiral, funnel or fishbone.');
    }

    yield { phase: 'coordinates', completed: 1, total: 1 } as DiagramLayoutProgress;

    return { positions: assemble(input, [result], { resolved }) };
});
