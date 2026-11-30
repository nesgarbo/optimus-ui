/**
 * The force provider: a cooled spring embedder with spatially bounded repulsion, followed by an exact footprint separation. Seeded,
 * so the same captured input always gives the same arrangement; cyclic graphs and disconnected components are supported.
 */
import type { DiagramBounds, DiagramLayoutInput, DiagramLayoutProgress } from '@openng/optimus-ui/types/diagram';
import { assemble, capabilities, checkBudget, connectedComponents, createRandom, defineProvider, fail, findOverlap, rectsOverlap, resolveOptions, type LayoutUnit, type Placement } from './layout-common';

const WORK_BUDGET = 80_000_000;
const SEPARATION_ROUNDS = 400;

function forceParameters(input: DiagramLayoutInput): { seed: number; iterations: number; idealLength: number; convergence: number } {
    const f = input.options.force ?? {};
    const seed = f.seed ?? 1;
    const iterations = f.iterations ?? 150;
    const idealLength = f.idealLength ?? 120;
    const convergence = f.convergence ?? 0.1;

    if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) fail('invalid-input', 'force.seed must be an unsigned 32-bit integer.');

    if (!Number.isInteger(iterations) || iterations < 1 || iterations > 500) fail('invalid-input', 'force.iterations must be an integer from 1 to 500.');

    if (!Number.isFinite(idealLength) || idealLength < 1 || idealLength > 10000) fail('invalid-input', 'force.idealLength must be a number from 1 to 10,000.');

    if (!Number.isFinite(convergence) || convergence < 0 || convergence > 10) fail('invalid-input', 'force.convergence must be a number from 0 to 10.');

    return { seed, iterations, idealLength, convergence };
}

/** Pushes overlapping footprints apart along the axis of least penetration; pinned units stay. Returns false when overlaps remain. */
function separate(units: readonly LayoutUnit[], pos: Float64Array, fixed: readonly boolean[], gap: number): boolean {
    const half = gap / 2;

    for (let round = 0; round < SEPARATION_ROUNDS; round++) {
        const rects = units.map((u, i) => ({ id: String(i), rect: { x: pos[2 * i] - u.footprint.width / 2 - half, y: pos[2 * i + 1] - u.footprint.height / 2 - half, width: u.footprint.width + gap, height: u.footprint.height + gap } }));
        const sorted = [...rects].sort((a, b) => a.rect.x - b.rect.x);
        let moved = false;

        for (let a = 0; a < sorted.length; a++) {
            for (let b = a + 1; b < sorted.length; b++) {
                const p = sorted[a];
                const q = sorted[b];

                if (q.rect.x >= p.rect.x + p.rect.width) break;

                if (!rectsOverlap(p.rect, q.rect, 1e-6)) continue;

                const i = Number(p.id);
                const j = Number(q.id);
                const px = Math.min(p.rect.x + p.rect.width, q.rect.x + q.rect.width) - Math.max(p.rect.x, q.rect.x);
                const py = Math.min(p.rect.y + p.rect.height, q.rect.y + q.rect.height) - Math.max(p.rect.y, q.rect.y);
                const axis = px < py ? 0 : 1;
                const pc = p.rect.x + p.rect.width / 2 - (q.rect.x + q.rect.width / 2);
                const qc = p.rect.y + p.rect.height / 2 - (q.rect.y + q.rect.height / 2);
                const dir = axis === 0 ? (pc === 0 ? (i < j ? -1 : 1) : Math.sign(pc)) : qc === 0 ? (i < j ? -1 : 1) : Math.sign(qc);
                const amount = (axis === 0 ? px : py) + 0.01;
                const share = fixed[i] && fixed[j] ? 0 : fixed[i] || fixed[j] ? 1 : 0.5;

                if (!share) continue;

                if (!fixed[i]) pos[2 * i + axis] += dir * amount * share;

                if (!fixed[j]) pos[2 * j + axis] -= dir * amount * share;

                moved = true;
            }
        }

        if (!moved) return true;
    }

    return false;
}

export const forceDiagramLayout = defineProvider('force', capabilities({ cycles: true, incremental: true }), function* (input) {
    const resolved = resolveOptions(input, { allow: ['force'], reject: ['direction', 'rankGap'] });
    const params = forceParameters(input);

    checkBudget(input, 2000, 10000, 'The force layout');

    const placements: Placement[] = [];
    const pinnedIds = new Set<string>(resolved.pinned);

    for (const u of input.nodes) if (u.fixed) pinnedIds.add(u.id);

    const components = connectedComponents(input.nodes, input.edges);
    const byId = new Map(input.nodes.map((u) => [u.id, u]));
    let work = 0;
    let step = 0;
    const totalSteps = components.length * params.iterations;

    for (let ci = 0; ci < components.length; ci++) {
        const ids = components[ci];
        const units = ids.map((id) => byId.get(id)!);
        const n = units.length;
        const index = new Map(ids.map((id, i) => [id, i]));
        const members = new Set(ids);
        const edges = input.edges.filter((e) => e.source !== e.target && members.has(e.source) && members.has(e.target)).map((e) => [index.get(e.source)!, index.get(e.target)!] as const);
        const pos = new Float64Array(2 * n);
        const fixed = units.map((u) => pinnedIds.has(u.id));
        const diag = units.map((u) => Math.hypot(u.footprint.width, u.footprint.height));
        const rest = (a: number, b: number): number => Math.max(params.idealLength, (diag[a] + diag[b]) / 2 + resolved.nodeGap);
        const random = createRandom((params.seed + Math.imul(ci + 1, 0x9e3779b1)) >>> 0);

        if (resolved.incremental || fixed.some(Boolean) || n === 1) {
            units.forEach((u, i) => {
                pos[2 * i] = u.footprint.x + u.footprint.width / 2;
                pos[2 * i + 1] = u.footprint.y + u.footprint.height / 2;
            });
        }

        if (!resolved.incremental && n > 1) {
            const free = units.map((_, i) => i).filter((i) => !fixed[i]);
            const anchor = fixed.some(Boolean) ? units.flatMap((u, i) => (fixed[i] ? [{ x: pos[2 * i], y: pos[2 * i + 1] }] : [])) : [{ x: 0, y: 0 }];
            const cx = anchor.reduce((s, p) => s + p.x, 0) / anchor.length;
            const cy = anchor.reduce((s, p) => s + p.y, 0) / anchor.length;
            const radius = params.idealLength * Math.sqrt(n) * 0.75 + 20;

            free.forEach((i, k) => {
                const a = (2 * Math.PI * k) / free.length + random() * 0.6;
                const r = radius * (0.6 + 0.4 * random());

                pos[2 * i] = cx + r * Math.cos(a);
                pos[2 * i + 1] = cy + r * Math.sin(a);
            });
        }

        const maxRest = Math.max(params.idealLength, ...diag) * 1.5 + resolved.nodeGap;
        const cutoff = maxRest * 3;
        const temp0 = params.idealLength * 1.5;

        if (n > 1) {
            for (let it = 0; it < params.iterations; it++) {
                const disp = new Float64Array(2 * n);
                const grid = new Map<number, number[]>();
                const key = (gx: number, gy: number): number => gx * 73856093 + gy * 19349663;

                for (let i = 0; i < n; i++) {
                    const gx = Math.floor(pos[2 * i] / cutoff);
                    const gy = Math.floor(pos[2 * i + 1] / cutoff);
                    const k = key(gx, gy);
                    const list = grid.get(k);

                    if (list) list.push(i);
                    else grid.set(k, [i]);
                }

                for (let i = 0; i < n; i++) {
                    const gx = Math.floor(pos[2 * i] / cutoff);
                    const gy = Math.floor(pos[2 * i + 1] / cutoff);

                    for (let ox = -1; ox <= 1; ox++) {
                        for (let oy = -1; oy <= 1; oy++) {
                            const list = grid.get(key(gx + ox, gy + oy));

                            if (!list) continue;

                            for (const j of list) {
                                if (j <= i) continue;

                                work++;

                                let dx = pos[2 * i] - pos[2 * j];
                                let dy = pos[2 * i + 1] - pos[2 * j + 1];
                                let d = Math.hypot(dx, dy);

                                if (d > cutoff) continue;

                                if (d < 0.01) {
                                    dx = (random() - 0.5) * 0.1;
                                    dy = (random() - 0.5) * 0.1;
                                    d = Math.hypot(dx, dy) || 0.01;
                                }

                                const k = rest(i, j);
                                const push = (k * k) / d;

                                disp[2 * i] += (dx / d) * push;
                                disp[2 * i + 1] += (dy / d) * push;
                                disp[2 * j] -= (dx / d) * push;
                                disp[2 * j + 1] -= (dy / d) * push;
                            }
                        }
                    }
                }

                for (const [a, b] of edges) {
                    work++;

                    const dx = pos[2 * a] - pos[2 * b];
                    const dy = pos[2 * a + 1] - pos[2 * b + 1];
                    const d = Math.max(Math.hypot(dx, dy), 0.01);
                    const k = rest(a, b);
                    const pull = (d * d) / k;

                    disp[2 * a] -= (dx / d) * pull;
                    disp[2 * a + 1] -= (dy / d) * pull;
                    disp[2 * b] += (dx / d) * pull;
                    disp[2 * b + 1] += (dy / d) * pull;
                }

                if (work > WORK_BUDGET) fail('budget', 'The force layout exceeded its work budget; reduce the node count, density or iterations.');

                const temp = temp0 * (1 - it / params.iterations) + 1;
                let largest = 0;

                for (let i = 0; i < n; i++) {
                    if (fixed[i]) continue;

                    const dx = disp[2 * i];
                    const dy = disp[2 * i + 1];
                    const d = Math.hypot(dx, dy);

                    if (d < 1e-9) continue;

                    const move = Math.min(d, temp);

                    pos[2 * i] += (dx / d) * move;
                    pos[2 * i + 1] += (dy / d) * move;
                    largest = Math.max(largest, move);
                }

                step++;
                yield { phase: 'forces', completed: step, total: totalSteps } as DiagramLayoutProgress;

                if (largest < params.convergence) {
                    step += params.iterations - it - 1;
                    break;
                }
            }
        }

        if (!separate(units, pos, fixed, resolved.nodeGap)) {
            const rects = units.map((u, i) => ({ id: u.id, rect: { x: pos[2 * i] - u.footprint.width / 2, y: pos[2 * i + 1] - u.footprint.height / 2, width: u.footprint.width, height: u.footprint.height } as DiagramBounds }));
            const clash = findOverlap(rects);

            fail('constraint', 'Overlapping footprints could not be separated around the pinned units.', clash ?? undefined);
        }

        const centers = new Map<string, { x: number; y: number }>();

        units.forEach((u, i) => centers.set(u.id, { x: pos[2 * i], y: pos[2 * i + 1] }));
        placements.push({ ids, centers });
        yield { phase: 'forces', completed: step, total: totalSteps } as DiagramLayoutProgress;
    }

    return { positions: assemble(input, placements, { resolved }) };
});
