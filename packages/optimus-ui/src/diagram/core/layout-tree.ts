/**
 * The rooted-forest providers: the organization tree, the two-sided mind map and the radial tree. Each node has at most one parent and
 * the saved graph has no cycles; a subtree reserves its own envelope so siblings never collide.
 */
import type { DiagramLayoutInput, DiagramLayoutProgress } from '@openng/optimus-ui/types/diagram';
import { assemble, axisUnits, capabilities, checkBudget, connectedComponents, defineProvider, fail, resolveOptions, toReal, type AxisUnit, type LayoutEdge, type Placement, type ResolvedOptions } from './layout-common';

interface Tree {
    root: string;
    ids: string[];
    children: Map<string, string[]>;
    depth: Map<string, number>;
    edgeOf: Map<string, LayoutEdge>;
}

/** The directed forest of the scope: one tree per component. A join, a cycle or a self reference is rejected. */
function buildForest(input: DiagramLayoutInput, resolved: ResolvedOptions, axis: ReadonlyMap<string, AxisUnit>): Tree[] {
    const parents = new Map<string, string>();
    const edgeOf = new Map<string, LayoutEdge>();
    const kids = new Map<string, LayoutEdge[]>();
    const edges = input.edges.filter((e) => axis.has(e.source) && axis.has(e.target));

    for (const e of edges) {
        if (e.source === e.target) fail('invalid-input', 'A tree layout does not accept a connector from a unit to itself.', [e.id]);

        const existing = parents.get(e.target);

        if (existing !== undefined && existing !== e.source) fail('invalid-input', 'A node has more than one parent: a join belongs in the hierarchical layout.', [e.target]);

        if (existing === e.source) continue;

        parents.set(e.target, e.source);
        edgeOf.set(e.target, e);
        (kids.get(e.source) ?? kids.set(e.source, []).get(e.source)!).push(e);
    }

    const order = (list: LayoutEdge[]): string[] => {
        const sorted = list.map((e, i) => ({ e, i }));

        sorted.sort((a, b) => {
            if (resolved.incremental) {
                const d = axis.get(a.e.target)!.c - axis.get(b.e.target)!.c;

                if (d) return d;
            }

            return a.e.sourcePortOrder - b.e.sourcePortOrder || a.i - b.i;
        });

        return sorted.map((x) => x.e.target);
    };
    const trees: Tree[] = [];

    for (const ids of connectedComponents(input.nodes, edges)) {
        const roots = ids.filter((id) => !parents.has(id));

        if (roots.length === 0) fail('invalid-input', 'The saved graph has a directed cycle; a tree layout needs a forest.', ids.slice(0, 5));

        const root = roots[0];
        const children = new Map<string, string[]>();
        const depth = new Map<string, number>([[root, 0]]);
        const queue = [root];

        for (let head = 0; head < queue.length; head++) {
            const v = queue[head];
            const list = order(kids.get(v) ?? []);

            children.set(v, list);

            for (const c of list) {
                depth.set(c, depth.get(v)! + 1);
                queue.push(c);
            }
        }

        if (queue.length !== ids.length) fail('invalid-input', 'The saved graph has a directed cycle; a tree layout needs a forest.', ids.slice(0, 5));

        trees.push({ root, ids: queue, children, depth, edgeOf });
    }

    return trees;
}

/** The width of every subtree: its own extent, or its children plus gaps, whichever is larger. Children come after parents in `ids`. */
function subtreeWidths(tree: Tree, axis: ReadonlyMap<string, AxisUnit>, gap: number): Map<string, number> {
    const width = new Map<string, number>();

    for (let i = tree.ids.length - 1; i >= 0; i--) {
        const id = tree.ids[i];
        const list = tree.children.get(id)!;
        const own = axis.get(id)!.C;
        const span = list.reduce((s, c) => s + width.get(c)!, 0) + gap * Math.max(0, list.length - 1);

        width.set(id, Math.max(own, span));
    }

    return width;
}

/** Cross centres of a subtree placed in `[left, left + width]`. */
function placeSubtree(tree: Tree, rootId: string, left: number, width: Map<string, number>, gap: number, cross: Map<string, number>): void {
    const stack: [string, number][] = [[rootId, left]];

    while (stack.length) {
        const [id, from] = stack.pop()!;
        const list = tree.children.get(id)!;
        const w = width.get(id)!;

        if (!list.length) {
            cross.set(id, from + w / 2);
            continue;
        }

        const span = list.reduce((s, c) => s + width.get(c)!, 0) + gap * (list.length - 1);
        let cursor = from + (w - span) / 2;
        const centres: number[] = [];

        for (const c of list) {
            stack.push([c, cursor]);
            centres.push(cursor + width.get(c)! / 2);
            cursor += width.get(c)! + gap;
        }

        cross.set(id, (centres[0] + centres[centres.length - 1]) / 2);
    }
}

/** Main-axis centre of every depth, given the extent of each depth. */
function depthOffsets(sizes: readonly number[], rankGap: number, labels: readonly number[]): number[] {
    const out: number[] = [0];

    for (let d = 1; d < sizes.length; d++) out.push(out[d - 1] + sizes[d - 1] / 2 + Math.max(rankGap, labels[d - 1] ? labels[d - 1] + 16 : 0) + sizes[d] / 2);

    return out;
}

function depthStats(tree: Tree, axis: ReadonlyMap<string, AxisUnit>, ids: readonly string[] = tree.ids): { sizes: number[]; labels: number[] } {
    const sizes: number[] = [];
    const labels: number[] = [];

    for (const id of ids) {
        const d = tree.depth.get(id)!;

        sizes[d] = Math.max(sizes[d] ?? 0, axis.get(id)!.M);

        const edge = tree.edgeOf.get(id);

        if (edge) labels[d - 1] = Math.max(labels[d - 1] ?? 0, edge.labelMainSize);
    }

    for (let d = 0; d < sizes.length; d++) {
        sizes[d] ??= 0;
        labels[d] ??= 0;
    }

    return { sizes, labels };
}

export const treeDiagramLayout = defineProvider('tree', capabilities({ cycles: false, incremental: true }), function* (input) {
    const resolved = resolveOptions(input, { allow: [] });

    checkBudget(input, 10000, 40000, 'The tree layout');

    const axis = new Map(axisUnits(input.nodes, resolved.frame).map((a) => [a.id, a]));
    const forest = buildForest(input, resolved, axis);
    const placements: Placement[] = [];
    let done = 0;

    for (const tree of forest) {
        const width = subtreeWidths(tree, axis, resolved.nodeGap);
        const cross = new Map<string, number>();

        placeSubtree(tree, tree.root, 0, width, resolved.nodeGap, cross);

        const { sizes, labels } = depthStats(tree, axis);
        const main = depthOffsets(sizes, resolved.rankGap, labels);
        const centers = new Map<string, { x: number; y: number }>();

        for (const id of tree.ids) centers.set(id, toReal(resolved.frame, main[tree.depth.get(id)!], cross.get(id)!));

        placements.push({ ids: tree.ids, centers });
        yield { phase: 'coordinates', completed: ++done, total: forest.length } as DiagramLayoutProgress;
    }

    return { positions: assemble(input, placements, { resolved }) };
});

export const mindMapDiagramLayout = defineProvider('mind-map', capabilities({ cycles: false, incremental: true }), function* (input) {
    const resolved = resolveOptions(input, { allow: ['branchSides'] });

    checkBudget(input, 10000, 40000, 'The mind-map layout');

    const axis = new Map(axisUnits(input.nodes, resolved.frame).map((a) => [a.id, a]));
    const forest = buildForest(input, resolved, axis);
    const sides = input.options.branchSides ?? {};
    const rootChildren = new Set(forest.flatMap((t) => t.children.get(t.root)!));

    for (const [id, side] of Object.entries(sides)) {
        if (!rootChildren.has(id)) fail('invalid-input', 'branchSides keys must name immediate children of a forest root.', [id]);

        if (side !== 'primary' && side !== 'opposite') fail('invalid-input', 'branchSides values must be "primary" or "opposite".', [id]);
    }

    const placements: Placement[] = [];
    let done = 0;

    for (const tree of forest) {
        const gap = resolved.nodeGap;
        const width = subtreeWidths(tree, axis, gap);
        const first = tree.children.get(tree.root)!;
        const assigned = new Map<string, 'primary' | 'opposite'>();
        const extent = { primary: 0, opposite: 0 };

        for (const id of first) {
            const side = sides[id];

            if (side) {
                assigned.set(id, side);
                extent[side] += width.get(id)! + gap;
            }
        }

        for (const id of first) {
            if (assigned.has(id)) continue;

            const side = extent.primary <= extent.opposite ? 'primary' : 'opposite';

            assigned.set(id, side);
            extent[side] += width.get(id)! + gap;
        }

        const cross = new Map<string, number>([[tree.root, 0]]);
        const mainOf = new Map<string, number>([[tree.root, 0]]);
        const rootM = axis.get(tree.root)!.M;

        for (const side of ['primary', 'opposite'] as const) {
            const group = first.filter((id) => assigned.get(id) === side);

            if (!group.length) continue;

            const members: string[] = [];
            const stack = [...group];

            while (stack.length) {
                const v = stack.shift()!;

                members.push(v);
                stack.push(...tree.children.get(v)!);
            }

            const total = group.reduce((s, id) => s + width.get(id)!, 0) + gap * (group.length - 1);
            let cursor = -total / 2;

            for (const id of group) {
                placeSubtree(tree, id, cursor, width, gap, cross);
                cursor += width.get(id)! + gap;
            }

            const { sizes, labels } = depthStats(tree, axis, members);
            const offsets: number[] = [];
            let reach = rootM / 2;

            for (let d = 1; d < sizes.length; d++) {
                reach += Math.max(resolved.rankGap, labels[d - 1] ? labels[d - 1] + 16 : 0) + sizes[d] / 2;
                offsets[d] = reach;
                reach += sizes[d] / 2;
            }

            const sign = side === 'primary' ? 1 : -1;

            for (const id of members) mainOf.set(id, sign * offsets[tree.depth.get(id)!]);
        }

        const centers = new Map<string, { x: number; y: number }>();

        for (const id of tree.ids) centers.set(id, toReal(resolved.frame, mainOf.get(id)!, cross.get(id)!));

        placements.push({ ids: tree.ids, centers });
        yield { phase: 'coordinates', completed: ++done, total: forest.length } as DiagramLayoutProgress;
    }

    return { positions: assemble(input, placements, { resolved }) };
});

export const radialDiagramLayout = defineProvider('radial', capabilities({ cycles: false, incremental: true }), function* (input) {
    const resolved = resolveOptions(input, { allow: [] });

    checkBudget(input, 10000, 40000, 'The radial layout');

    const axis = new Map(axisUnits(input.nodes, resolved.frame).map((a) => [a.id, a]));
    const forest = buildForest(input, resolved, axis);
    const diagonals = new Map(input.nodes.map((n) => [n.id, Math.hypot(n.footprint.width, n.footprint.height)]));
    const diagonal = (id: string): number => diagonals.get(id)!;
    const ray = ({ right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 } as const)[resolved.frame.direction];
    const placements: Placement[] = [];
    let done = 0;

    for (const tree of forest) {
        const D = new Map(tree.ids.map((id) => [id, diagonal(id)]));
        const weight = new Map<string, number>();

        for (let i = tree.ids.length - 1; i >= 0; i--) {
            const id = tree.ids[i];
            const list = tree.children.get(id)!;
            const own = D.get(id)! + resolved.nodeGap;

            weight.set(
                id,
                list.length
                    ? Math.max(
                          own,
                          list.reduce((s, c) => s + weight.get(c)!, 0)
                      )
                    : own
            );
        }

        // Sectors: each node splits its own sector among its children by weight; the first branch is centred on the principal ray.
        const sector = new Map<string, { from: number; span: number }>([[tree.root, { from: 0, span: 2 * Math.PI }]]);
        const angle = new Map<string, number>([[tree.root, 0]]);
        const rootKids = tree.children.get(tree.root)!;
        const firstShare = rootKids.length ? (2 * Math.PI * weight.get(rootKids[0])!) / rootKids.reduce((s, c) => s + weight.get(c)!, 0) : 0;
        const startAngle = ray - firstShare / 2;

        for (const id of tree.ids) {
            const list = tree.children.get(id)!;

            if (!list.length) continue;

            const own = sector.get(id)!;
            const total = list.reduce((s, c) => s + weight.get(c)!, 0);
            let from = id === tree.root ? startAngle : own.from;

            for (const c of list) {
                const span = (own.span * weight.get(c)!) / total;

                sector.set(c, { from, span });
                angle.set(c, from + span / 2);
                from += span;
            }
        }

        const depths = Math.max(...tree.ids.map((id) => tree.depth.get(id)!)) + 1;
        const maxD: number[] = new Array(depths).fill(0);
        const required: number[] = new Array(depths).fill(0);
        const label: number[] = new Array(depths).fill(0);

        for (const id of tree.ids) {
            const d = tree.depth.get(id)!;
            const span = sector.get(id)!.span;

            maxD[d] = Math.max(maxD[d], D.get(id)!);

            if (d > 0 && span < 2 * Math.PI - 1e-9) required[d] = Math.max(required[d], ((Math.PI / 2) * (D.get(id)! + resolved.nodeGap)) / span);

            const edge = tree.edgeOf.get(id);

            if (edge) label[d] = Math.max(label[d], edge.labelMainSize);
        }

        const radius: number[] = [0];

        for (let d = 1; d < depths; d++) radius[d] = Math.max(required[d], radius[d - 1] + (maxD[d - 1] + maxD[d]) / 2 + Math.max(resolved.rankGap, label[d] ? label[d] + 16 : 0));

        const centers = new Map<string, { x: number; y: number }>();

        for (const id of tree.ids) {
            const r = radius[tree.depth.get(id)!];
            const a = angle.get(id)!;

            centers.set(id, { x: r * Math.cos(a), y: r * Math.sin(a) });
        }

        placements.push({ ids: tree.ids, centers });
        yield { phase: 'coordinates', completed: ++done, total: forest.length } as DiagramLayoutProgress;
    }

    return { positions: assemble(input, placements, { resolved }) };
});
