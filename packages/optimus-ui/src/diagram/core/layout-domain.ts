/**
 * The domain providers: the single-elimination bracket and the explicit family graph. Both accept only the relationships they are
 * given: nothing is inferred from names, containers or proximity.
 */
import type { DiagramLayoutInput, DiagramLayoutProgress } from '@openng/optimus-ui/types/diagram';
import { assemble, axisUnits, capabilities, checkBudget, connectedComponents, defineProvider, fail, resolveOptions, spreadRow, toReal, type AxisUnit, type LayoutEdge, type Placement, type ResolvedOptions } from './layout-common';

// ---- bracket ---------------------------------------------------------------------------------------------------------------

interface BracketTree {
    ids: string[];
    sink: string;
    inputs: Map<string, LayoutEdge[]>;
}

function bracketTrees(input: DiagramLayoutInput): BracketTree[] {
    const known = new Set(input.nodes.map((n) => n.id));
    const edges = input.edges.filter((e) => known.has(e.source) && known.has(e.target));
    const outTarget = new Map<string, string>();
    const inputs = new Map<string, LayoutEdge[]>();

    for (const e of edges) {
        if (e.source === e.target) fail('invalid-input', 'A bracket does not accept a connector from a unit to itself.', [e.id]);

        const existing = outTarget.get(e.source);

        if (existing !== undefined && existing !== e.target) fail('invalid-input', 'A participant or match advances to at most one next match.', [e.source]);

        if (existing === e.target) fail('invalid-input', 'Two connectors advance the same source to the same match.', [e.id]);

        outTarget.set(e.source, e.target);
        (inputs.get(e.target) ?? inputs.set(e.target, []).get(e.target)!).push(e);
    }

    for (const [id, list] of inputs) if (list.length > 2) fail('invalid-input', 'A match has one or two inputs.', [id]);

    const trees: BracketTree[] = [];

    for (const ids of connectedComponents(input.nodes, edges)) {
        const sinks = ids.filter((id) => !outTarget.has(id));

        if (sinks.length !== 1) fail('invalid-input', 'The saved advancement graph has a cycle.', ids.slice(0, 4));

        const order: string[] = [];
        const stack = [sinks[0]];

        while (stack.length) {
            const v = stack.pop()!;

            order.push(v);

            for (const e of inputs.get(v) ?? []) stack.push(e.source);
        }

        if (order.length !== ids.length) fail('invalid-input', 'The saved advancement graph has a cycle.', ids.slice(0, 4));

        trees.push({ ids: order, sink: sinks[0], inputs });
    }

    return trees;
}

export const bracketDiagramLayout = defineProvider('bracket', capabilities({ cycles: false, incremental: true }), function* (input) {
    const resolved = resolveOptions(input, { allow: ['bracket'] });

    checkBudget(input, 2000, 10000, 'The bracket layout');

    const leafOrder = input.options.bracket?.leafOrder;

    if (leafOrder && resolved.incremental) fail('constraint', 'An explicit bracket seed order cannot be combined with incremental placement.');

    const axis = new Map(axisUnits(input.nodes, resolved.frame).map((a) => [a.id, a]));
    const trees = bracketTrees(input);
    const leaves = new Set(input.nodes.filter((n) => !input.edges.some((e) => e.target === n.id && axis.has(e.source))).map((n) => n.id));
    let seeds: Map<string, number> | undefined;

    if (leafOrder) {
        if (!Array.isArray(leafOrder)) fail('invalid-input', 'bracket.leafOrder must be a list of IDs.');

        const seen = new Set<string>();

        for (const id of leafOrder) {
            if (!leaves.has(id)) fail('invalid-input', 'bracket.leafOrder names a unit that is not a source participant.', [String(id)]);

            if (seen.has(id)) fail('invalid-input', 'bracket.leafOrder names a participant more than once.', [id]);

            seen.add(id);
        }

        const missing = [...leaves].filter((id) => !seen.has(id));

        if (missing.length) fail('invalid-input', 'bracket.leafOrder must list every source participant.', missing);

        seeds = new Map(leafOrder.map((id, i) => [id, i]));
    }

    const placements: Placement[] = [];

    for (const tree of trees) {
        const rank = new Map<string, number>();
        const byRank = [...tree.ids].reverse();

        // Matches rank above their highest input match; participants join one round before their match.
        const rankOf = (id: string): number => {
            if (rank.has(id)) return rank.get(id)!;

            const ins = tree.inputs.get(id) ?? [];
            const matches = ins.filter((e) => (tree.inputs.get(e.source) ?? []).length > 0);
            const r = ins.length ? (matches.length ? Math.max(...matches.map((e) => rankOf(e.source))) + 1 : 1) : -1;

            rank.set(id, r);

            return r;
        };

        for (const id of byRank) rankOf(id);

        const leafRank = new Map<string, number>();

        for (const id of tree.ids) {
            const ins = tree.inputs.get(id) ?? [];

            for (const e of ins) if (!(tree.inputs.get(e.source) ?? []).length) leafRank.set(e.source, rank.get(id)! - 1);
        }

        if (tree.ids.length === 1) leafRank.set(tree.sink, 0);

        const rankFinal = (id: string): number => (leafRank.has(id) ? leafRank.get(id)! : rank.get(id)!);

        // Left-to-right leaf order of this bracket.
        const order: string[] = [];
        const visit = (id: string): void => {
            const ins = [...(tree.inputs.get(id) ?? [])];

            if (!ins.length) {
                order.push(id);
                return;
            }

            ins.sort((a, b) => (resolved.incremental ? axis.get(a.source)!.c - axis.get(b.source)!.c : seeds ? Math.min(...leavesUnder(a.source)) - Math.min(...leavesUnder(b.source)) : a.targetPortOrder - b.targetPortOrder));

            for (const e of ins) visit(e.source);
        };
        const leavesUnder = (id: string): number[] => {
            const ins = tree.inputs.get(id) ?? [];

            return ins.length ? ins.flatMap((e) => leavesUnder(e.source)) : [seeds!.get(id)!];
        };

        visit(tree.sink);

        if (seeds) {
            const positions = new Map<string, number[]>();
            const collect = (id: string): number[] => {
                const ins = tree.inputs.get(id) ?? [];
                const list = ins.length ? ins.flatMap((e) => collect(e.source)) : [seeds!.get(id)!];

                positions.set(id, list);

                return list;
            };

            collect(tree.sink);

            for (const [id, list] of positions) {
                if ((tree.inputs.get(id) ?? []).length === 0) continue;

                const lo = Math.min(...list);
                const hi = Math.max(...list);

                if (hi - lo + 1 !== list.length) fail('constraint', 'The seed order must keep each match subtree in contiguous slots.', [id]);
            }

            order.sort((a, b) => seeds!.get(a)! - seeds!.get(b)!);
        }

        const cross = new Map<string, number>();
        let cursor = 0;

        for (const id of order) {
            const u = axis.get(id)!;

            cross.set(id, cursor + u.C / 2);
            cursor += u.C + resolved.nodeGap;
        }

        const maxRank = Math.max(...tree.ids.map(rankFinal));
        const columns: string[][] = Array.from({ length: maxRank + 1 }, () => []);

        for (const id of tree.ids) columns[rankFinal(id)].push(id);

        const ready = new Set<string>();

        for (let r = 0; r <= maxRank; r++) {
            const col = columns[r];

            for (const id of col) {
                const ins = tree.inputs.get(id) ?? [];

                if (ins.length) {
                    const xs = ins.map((e) => cross.get(e.source)!);

                    cross.set(id, (Math.min(...xs) + Math.max(...xs)) / 2);
                }
            }

            col.sort((a, b) => cross.get(a)! - cross.get(b)! || axis.get(a)!.index - axis.get(b)!.index);

            const spread = spreadRow(
                col.map((id) => cross.get(id)!),
                col.slice(1).map((id, i) => (axis.get(col[i])!.C + axis.get(id)!.C) / 2 + resolved.nodeGap)
            );

            col.forEach((id, i) => {
                cross.set(id, spread[i]);
                ready.add(id);
            });
        }

        const sizes = columns.map((col) => Math.max(0, ...col.map((id) => axis.get(id)!.M)));
        const centers = new Map<string, { x: number; y: number }>();
        let main = 0;

        columns.forEach((col, r) => {
            if (r > 0) main += sizes[r - 1] / 2 + resolved.rankGap + sizes[r] / 2;

            for (const id of col) centers.set(id, toReal(resolved.frame, main, cross.get(id)!));
        });

        placements.push({ ids: tree.ids, centers });
        yield { phase: 'coordinates', completed: placements.length, total: trees.length } as DiagramLayoutProgress;
    }

    return { positions: assemble(input, placements, { resolved }) };
});

// ---- family ----------------------------------------------------------------------------------------------------------------

interface Union {
    junction: string;
    partners: string[];
    children: string[];
}

function validateFamily(input: DiagramLayoutInput): Union[] {
    const family = input.options.family;

    if (!family || !Array.isArray(family.unions)) fail('invalid-input', 'The family layout needs explicit family.unions.');

    const known = new Set(input.nodes.map((n) => n.id));
    const junctions = new Set<string>();
    const unions: Union[] = family.unions.map((u) => ({ junction: u.junctionId, partners: [...u.partnerIds], children: [...u.childIds] }));
    const partnerCount = new Map<string, number>();
    const parentUnion = new Map<string, string>();
    const expected = new Set<string>();

    for (const u of unions) {
        for (const id of [u.junction, ...u.partners, ...u.children]) if (!known.has(id)) fail('invalid-input', 'A family union names an ID that is not a unit of the layout scope.', [id]);

        if (junctions.has(u.junction)) fail('invalid-input', 'Two unions share a junction.', [u.junction]);

        junctions.add(u.junction);

        if (u.partners.length < 1 || u.partners.length > 2 || new Set(u.partners).size !== u.partners.length) fail('invalid-input', 'A union has one or two distinct partners.', [u.junction]);

        if (new Set(u.children).size !== u.children.length) fail('invalid-input', 'A union lists a child twice.', [u.junction]);

        for (const p of u.partners) {
            partnerCount.set(p, (partnerCount.get(p) ?? 0) + 1);
            expected.add(p + '>' + u.junction);
        }

        for (const c of u.children) {
            if (u.partners.includes(c)) fail('invalid-input', 'A person cannot be both partner and child of one union.', [c]);

            if (parentUnion.has(c)) fail('invalid-input', 'A child belongs to at most one parent union.', [c]);

            parentUnion.set(c, u.junction);
            expected.add(u.junction + '>' + c);
        }
    }

    for (const u of unions) {
        for (const id of [...u.partners, ...u.children]) if (junctions.has(id)) fail('invalid-input', 'A junction cannot also be a person.', [id]);
    }

    for (const [id, count] of partnerCount) if (count > 2) fail('invalid-input', 'The supported profile allows at most two unions per person.', [id]);

    const seen = new Set<string>();

    for (const e of input.edges) {
        const key = e.source + '>' + e.target;

        if (seen.has(key)) fail('invalid-input', 'The family graph has a duplicate connector.', [e.id]);

        seen.add(key);

        if (!expected.has(key)) fail('invalid-input', 'A connector does not match a declared partner to junction to child relationship.', [e.id]);
    }

    for (const key of expected) if (!seen.has(key)) fail('invalid-input', `The saved graph is missing the connector ${key.replace('>', ' to ')}.`, key.split('>'));

    return unions;
}

function arrangeFamily(input: DiagramLayoutInput, resolved: ResolvedOptions, axis: ReadonlyMap<string, AxisUnit>, ids: readonly string[], allUnions: readonly Union[]): Placement {
    const members = new Set(ids);
    const unions = allUnions.filter((u) => members.has(u.junction));
    const junctionIds = new Set(unions.map((u) => u.junction));
    const unionOf = new Map(unions.map((u) => [u.junction, u]));
    const parentJunction = new Map<string, string>();
    const unionsOfPerson = new Map<string, Union[]>();

    for (const u of unions) {
        for (const c of u.children) parentJunction.set(c, u.junction);

        for (const p of u.partners) (unionsOfPerson.get(p) ?? unionsOfPerson.set(p, []).get(p)!).push(u);
    }

    // Generations: partners share one, children come one later.
    const gen = new Map(ids.map((id) => [id, 0]));

    for (let pass = 0; ; pass++) {
        if (pass > ids.length + 2) fail('constraint', 'The family relationships contain a cycle of generations.', ids.slice(0, 4));

        let changed = false;

        for (const u of unions) {
            const g = Math.max(...u.partners.map((p) => gen.get(p)!));

            for (const p of u.partners)
                if (gen.get(p) !== g) {
                    gen.set(p, g);
                    changed = true;
                }

            for (const c of u.children)
                if (gen.get(c)! < g + 1) {
                    gen.set(c, g + 1);
                    changed = true;
                }

            gen.set(u.junction, g);
        }

        if (!changed) break;
    }

    // Partner chains: person, junction, person, junction, person ...
    const chains: string[][] = [];
    const placed = new Set<string>();
    const sharing = (u: Union): Union[] => u.partners.flatMap((p) => (unionsOfPerson.get(p) ?? []).filter((o) => o !== u)).filter((o, i, list) => list.indexOf(o) === i);

    for (const start of unions) {
        if (placed.has(start.junction) || sharing(start).length > 1) continue;

        const seq: string[] = [];
        let current: Union | undefined = start;
        let previous: Union | undefined;

        while (current) {
            placed.add(current.junction);

            const next: Union | undefined = sharing(current).find((o) => o !== previous);
            const shared = next ? current.partners.find((p) => next.partners.includes(p)) : undefined;

            if (!previous) {
                const lead = current.partners.find((p) => p !== shared);

                if (shared) {
                    if (lead) seq.push(lead);

                    seq.push(current.junction, shared);
                } else {
                    seq.push(current.partners[0], current.junction);

                    if (current.partners[1]) seq.push(current.partners[1]);
                }
            } else {
                const entry = current.partners.find((p) => previous!.partners.includes(p));
                const other = current.partners.find((p) => p !== entry);

                seq.push(current.junction);

                if (other) seq.push(other);
            }

            previous = current;
            current = next;
        }

        chains.push(seq);
    }

    if (unions.some((u) => !placed.has(u.junction)))
        fail(
            'constraint',
            'The partner relationships form a cycle.',
            unions.filter((u) => !placed.has(u.junction)).map((u) => u.junction)
        );

    const inChain = new Set(chains.flat());

    for (const id of ids) if (!inChain.has(id) && !junctionIds.has(id)) chains.push([id]);

    // Rows by generation, ordered by the position of the parents.
    const rows: string[][][] = [];

    for (const chain of chains) {
        const g = gen.get(chain.find((id) => !junctionIds.has(id))!)!;

        (rows[g] ??= []).push(chain);
    }

    const order = new Map<string, number>();
    let counter = 0;

    rows.forEach((row, g) => {
        if (!row) return;

        if (g > 0) {
            const key = (chain: string[]): number => Math.min(...chain.map((id) => (parentJunction.has(id) ? order.get(parentJunction.get(id)!)! : Infinity)));

            row.sort((a, b) => key(a) - key(b) || axis.get(a[0])!.index - axis.get(b[0])!.index);
        } else if (resolved.incremental) row.sort((a, b) => axis.get(a.find((id) => !junctionIds.has(id))!)!.c - axis.get(b.find((id) => !junctionIds.has(id))!)!.c);

        for (const chain of row) for (const id of chain) order.set(id, counter++);
    });

    const flat = rows.map((row) => (row ?? []).flat());
    const cross = new Map<string, number>();
    const spacing = (a: string, b: string): number => {
        const small = junctionIds.has(a) || junctionIds.has(b);

        return (axis.get(a)!.C + axis.get(b)!.C) / 2 + (small ? Math.min(resolved.nodeGap, 16) : resolved.nodeGap);
    };
    const settle = (g: number, desired: (id: string) => number | undefined): void => {
        const row = flat[g];

        if (!row?.length) return;

        const wanted = row.map((id) => desired(id) ?? cross.get(id) ?? 0);
        const spread = spreadRow(
            wanted,
            row.slice(1).map((id, i) => spacing(row[i], id))
        );

        row.forEach((id, i) => cross.set(id, spread[i]));
    };

    flat.forEach((_, g) => settle(g, () => undefined));

    const mean = (list: readonly number[]): number | undefined => (list.length ? list.reduce((s, v) => s + v, 0) / list.length : undefined);
    const childrenCross = (id: string): number | undefined => {
        if (junctionIds.has(id)) return mean(unionOf.get(id)!.children.map((c) => cross.get(c)!));

        return mean((unionsOfPerson.get(id) ?? []).flatMap((u) => u.children.map((c) => cross.get(c)!)));
    };
    const partnersCross = (id: string): number | undefined => (junctionIds.has(id) ? mean(unionOf.get(id)!.partners.map((p) => cross.get(p)!)) : undefined);

    for (let pass = 0; pass < 4; pass++) {
        for (let g = 1; g < flat.length; g++) settle(g, (id) => (parentJunction.has(id) ? cross.get(parentJunction.get(id)!) : partnersCross(id)));

        for (let g = flat.length - 2; g >= 0; g--) settle(g, (id) => childrenCross(id));
    }

    for (let g = 1; g < flat.length; g++) settle(g, (id) => (parentJunction.has(id) ? cross.get(parentJunction.get(id)!) : partnersCross(id)));

    const sizes = flat.map((row) => Math.max(0, ...(row ?? []).map((id) => axis.get(id)!.M)));
    const centers = new Map<string, { x: number; y: number }>();
    let main = 0;

    flat.forEach((row, g) => {
        if (g > 0) main += sizes[g - 1] / 2 + resolved.rankGap + sizes[g] / 2;

        for (const id of row ?? []) centers.set(id, toReal(resolved.frame, main, cross.get(id)!));
    });

    return { ids, centers };
}

export const familyDiagramLayout = defineProvider('family', capabilities({ cycles: false, incremental: true }), function* (input) {
    const resolved = resolveOptions(input, { allow: ['family'] });

    checkBudget(input, 2000, 10000, 'The family layout');

    const unions = validateFamily(input);
    const axis = new Map(axisUnits(input.nodes, resolved.frame).map((a) => [a.id, a]));
    const placements: Placement[] = [];
    const components = connectedComponents(input.nodes, input.edges);

    for (const ids of components) {
        placements.push(arrangeFamily(input, resolved, axis, ids, unions));
        yield { phase: 'coordinates', completed: placements.length, total: components.length } as DiagramLayoutProgress;
    }

    return { positions: assemble(input, placements, { resolved }) };
});
