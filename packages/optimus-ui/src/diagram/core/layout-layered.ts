/**
 * The layered provider: cycle removal, longest-path ranking with source compaction, dummy nodes for long edges, barycentre crossing
 * reduction and least-squares coordinate assignment. Directed graphs with joins, several roots and cycles are supported.
 */
import type { DiagramLayoutInput, DiagramLayoutProvider } from '@openng/optimus-ui/types/diagram';
import { assemble, axisUnits, capabilities, checkBudget, connectedComponents, defineProvider, fail, resolveOptions, spreadRow, toReal, type AxisUnit, type LayoutEdge, type Placement, type ResolvedOptions } from './layout-common';

const MAX_DUMMIES = 200000;

interface RankedNode {
    unit?: AxisUnit;
    rank: number;
    M: number;
    C: number;
    /** The current cross centre, for incremental ordering. */
    c: number;
}

/** Edges of the component with the cycles broken: `[edge, from, to, reversed]`. */
function removeCycles(ids: readonly string[], edges: readonly LayoutEdge[], index: ReadonlyMap<string, number>): { arcs: { edge: LayoutEdge; from: number; to: number; reversed: boolean }[] } {
    const n = ids.length;
    const out: number[][] = Array.from({ length: n }, () => []);
    const inDegree = new Array<number>(n).fill(0);

    edges.forEach((edge, e) => {
        const s = index.get(edge.source)!;
        const t = index.get(edge.target)!;

        out[s].push(e);
        inDegree[t]++;
    });

    const state = new Uint8Array(n);
    const reversed = new Set<number>();
    const start = [...Array(n).keys()].sort((a, b) => (inDegree[a] === 0 ? 0 : 1) - (inDegree[b] === 0 ? 0 : 1) || a - b);

    for (const root of start) {
        if (state[root]) continue;

        const stack: { v: number; i: number }[] = [{ v: root, i: 0 }];

        state[root] = 1;

        while (stack.length) {
            const top = stack[stack.length - 1];

            if (top.i >= out[top.v].length) {
                state[top.v] = 2;
                stack.pop();
                continue;
            }

            const e = out[top.v][top.i++];
            const t = index.get(edges[e].target)!;

            if (state[t] === 1) reversed.add(e);
            else if (state[t] === 0) {
                state[t] = 1;
                stack.push({ v: t, i: 0 });
            }
        }
    }

    return {
        arcs: edges.map((edge, e) => {
            const s = index.get(edge.source)!;
            const t = index.get(edge.target)!;

            return reversed.has(e) ? { edge, from: t, to: s, reversed: true } : { edge, from: s, to: t, reversed: false };
        })
    };
}

function countCrossings(layers: readonly number[][], below: readonly number[][], position: Int32Array): number {
    let total = 0;

    for (let r = 0; r + 1 < layers.length; r++) {
        const pairs: [number, number][] = [];

        for (const v of layers[r]) for (const w of below[v]) pairs.push([position[v], position[w]]);

        pairs.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

        // Count inversions of the second coordinate with a Fenwick tree.
        const size = layers[r + 1].length + 1;
        const tree = new Int32Array(size + 1);
        let seen = 0;

        for (const [, q] of pairs) {
            let sum = 0;

            for (let i = q + 1; i > 0; i -= i & -i) sum += tree[i];

            total += seen - sum;

            for (let i = q + 1; i <= size; i += i & -i) tree[i]++;

            seen++;
        }
    }

    return total;
}

function* layoutComponent(
    input: DiagramLayoutInput,
    resolved: ResolvedOptions,
    ids: readonly string[],
    edges: readonly LayoutEdge[],
    axis: ReadonlyMap<string, AxisUnit>
): Generator<{ phase: 'cycles' | 'ranks' | 'crossings' | 'coordinates'; completed: number; total: number }, { placement: Placement; reversed: string[] }, void> {
    const n = ids.length;
    const index = new Map(ids.map((id, i) => [id, i]));

    yield { phase: 'cycles', completed: 0, total: 1 };

    const { arcs } = removeCycles(ids, edges, index);
    const reversed = arcs.filter((a) => a.reversed).map((a) => a.edge.id);

    yield { phase: 'cycles', completed: 1, total: 1 };

    // Longest-path ranking over the acyclic arcs (Kahn), then pull sources towards their nearest successor.
    const out: number[][] = Array.from({ length: n }, () => []);
    const indeg = new Array<number>(n).fill(0);

    arcs.forEach((a, k) => {
        out[a.from].push(k);
        indeg[a.to]++;
    });

    const rank = new Array<number>(n).fill(0);
    const topo: number[] = [];
    const remaining = [...indeg];
    const queue = [...Array(n).keys()].filter((v) => remaining[v] === 0);

    for (let head = 0; head < queue.length; head++) {
        const v = queue[head];

        topo.push(v);

        for (const k of out[v]) {
            const w = arcs[k].to;

            rank[w] = Math.max(rank[w], rank[v] + 1);

            if (--remaining[w] === 0) queue.push(w);
        }
    }

    for (let i = topo.length - 1; i >= 0; i--) {
        const v = topo[i];

        if (indeg[v] === 0 && out[v].length) rank[v] = Math.min(...out[v].map((k) => rank[arcs[k].to])) - 1;
    }

    yield { phase: 'ranks', completed: 1, total: 1 };

    const nodes: RankedNode[] = ids.map((id, i) => {
        const a = axis.get(id)!;

        return { unit: a, rank: rank[i], M: a.M, C: a.C, c: a.c };
    });
    const arcsList: { from: number; to: number; edge: LayoutEdge; reversed: boolean }[] = [];
    let dummies = 0;

    for (const arc of arcs) {
        let prev = arc.from;
        const span = rank[arc.to] - rank[arc.from];

        if (span <= 0) continue;

        for (let r = rank[arc.from] + 1; r < rank[arc.to]; r++) {
            if (++dummies > MAX_DUMMIES) fail('budget', 'The graph needs too many long-edge segments for the layered layout.');

            const from = nodes[arc.from];
            const to = nodes[arc.to];

            nodes.push({ rank: r, M: 0, C: 2, c: from.c + ((to.c - from.c) * (r - rank[arc.from])) / span });
            arcsList.push({ from: prev, to: nodes.length - 1, edge: arc.edge, reversed: arc.reversed });
            prev = nodes.length - 1;
        }

        arcsList.push({ from: prev, to: arc.to, edge: arc.edge, reversed: arc.reversed });
    }

    const total = nodes.length;
    const minRank = Math.min(...nodes.map((x) => x.rank));
    const layers: number[][] = [];

    nodes.forEach((x, v) => {
        x.rank -= minRank;

        (layers[x.rank] ??= []).push(v);
    });

    const above: number[][] = Array.from({ length: total }, () => []);
    const below: number[][] = Array.from({ length: total }, () => []);

    for (const a of arcsList) {
        below[a.from].push(a.to);
        above[a.to].push(a.from);
    }

    // Initial order: depth-first discovery from the sources, or the current cross order when incremental.
    const position = new Int32Array(total);
    const setPositions = (): void => layers.forEach((layer) => layer.forEach((v, i) => (position[v] = i)));

    if (resolved.incremental) layers.forEach((layer) => layer.sort((a, b) => nodes[a].c - nodes[b].c || a - b));
    else {
        const seen = new Uint8Array(total);
        const discovery = new Int32Array(total);
        let counter = 0;
        const sources = [...Array(total).keys()].filter((v) => above[v].length === 0);

        for (const root of sources) {
            const stack = [root];

            while (stack.length) {
                const v = stack.pop()!;

                if (seen[v]) continue;

                seen[v] = 1;
                discovery[v] = counter++;

                for (let i = below[v].length - 1; i >= 0; i--) stack.push(below[v][i]);
            }
        }

        layers.forEach((layer) => layer.sort((a, b) => discovery[a] - discovery[b]));
    }

    setPositions();

    if (!resolved.incremental && total <= 4000) {
        let best = countCrossings(layers, below, position);
        let bestOrder = layers.map((l) => [...l]);

        for (let sweep = 0; sweep < 8 && best > 0; sweep++) {
            const down = sweep % 2 === 0;
            const sequence = down ? [...layers.keys()].slice(1) : [...layers.keys()].slice(0, -1).reverse();

            for (const r of sequence) {
                const neighbours = down ? above : below;
                const key = new Map<number, number>();

                for (const v of layers[r]) {
                    const list = neighbours[v];

                    key.set(v, list.length ? list.reduce((s, w) => s + position[w], 0) / list.length : position[v]);
                }

                layers[r].sort((a, b) => key.get(a)! - key.get(b)! || position[a] - position[b]);
                layers[r].forEach((v, i) => (position[v] = i));
            }

            const crossings = countCrossings(layers, below, position);

            if (crossings < best) {
                best = crossings;
                bestOrder = layers.map((l) => [...l]);
            }

            yield { phase: 'crossings', completed: sweep + 1, total: 8 };
        }

        layers.forEach((l, r) => l.splice(0, l.length, ...bestOrder[r]));
        setPositions();
    }

    // Main axis: layers stacked by their largest extent plus the gap (grown by measured connector labels).
    let labelMain = new Array<number>(layers.length).fill(0);

    for (const a of arcsList) labelMain[nodes[a.from].rank] = Math.max(labelMain[nodes[a.from].rank], a.edge.labelMainSize);

    labelMain = labelMain.map((v) => (v > 0 ? v + 16 : 0));

    const layerMain = new Array<number>(layers.length).fill(0);
    const layerSize = layers.map((layer) => Math.max(0, ...layer.map((v) => nodes[v].M)));

    for (let r = 1; r < layers.length; r++) layerMain[r] = layerMain[r - 1] + layerSize[r - 1] / 2 + Math.max(resolved.rankGap, labelMain[r - 1]) + layerSize[r] / 2;

    // Cross axis: least-squares placement per layer, swept down and up.
    const gapFor = (a: number, b: number): number => {
        const dummy = !nodes[a].unit || !nodes[b].unit;

        return (nodes[a].C + nodes[b].C) / 2 + (dummy ? resolved.nodeGap / 2 : resolved.nodeGap);
    };
    const cross = new Float64Array(total);

    for (const layer of layers) {
        const spread = spreadRow(
            layer.map(() => 0),
            layer.slice(1).map((v, i) => gapFor(layer[i], v))
        );

        layer.forEach((v, i) => (cross[v] = spread[i]));
    }

    const adjust = (r: number, neighbours: readonly number[][]): void => {
        const layer = layers[r];
        const desired = layer.map((v) => {
            const list = neighbours[v];

            return list.length ? list.reduce((s, w) => s + cross[w], 0) / list.length : cross[v];
        });
        const spread = spreadRow(
            desired,
            layer.slice(1).map((v, i) => gapFor(layer[i], v))
        );

        layer.forEach((v, i) => (cross[v] = spread[i]));
    };

    for (let pass = 0; pass < 4; pass++) {
        for (let r = 1; r < layers.length; r++) adjust(r, above);

        for (let r = layers.length - 2; r >= 0; r--) adjust(r, below);

        yield { phase: 'coordinates', completed: pass + 1, total: 5 };
    }

    for (let r = 1; r < layers.length; r++) adjust(r, above);

    yield { phase: 'coordinates', completed: 5, total: 5 };

    const centers = new Map<string, { x: number; y: number }>();

    for (let v = 0; v < n; v++) centers.set(ids[v], toReal(resolved.frame, layerMain[nodes[v].rank], cross[v]));

    return { placement: { ids, centers }, reversed };
}

export const layeredDiagramLayout: DiagramLayoutProvider = defineProvider('layered', capabilities({ cycles: true, incremental: true }), function* (input) {
    const resolved = resolveOptions(input, { allow: [] });

    checkBudget(input, 10000, 40000, 'The layered layout');

    const axis = new Map(axisUnits(input.nodes, resolved.frame).map((a) => [a.id, a]));
    const placements: Placement[] = [];
    const reversedEdges: string[] = [];
    const components = connectedComponents(input.nodes, input.edges);
    const unitIds = new Set(input.nodes.map((u) => u.id));
    let done = 0;

    for (const ids of components) {
        const members = new Set(ids);
        const edges = input.edges.filter((e) => e.source !== e.target && members.has(e.source) && members.has(e.target) && unitIds.has(e.source));
        const { placement, reversed } = yield* layoutComponent(input, resolved, ids, edges, axis);

        placements.push(placement);
        reversedEdges.push(...reversed);
        done++;
        yield { phase: 'coordinates', completed: done, total: components.length };
    }

    return { positions: assemble(input, placements, { resolved }), reversedEdges };
});
