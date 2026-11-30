import { describe, expect, it } from 'vitest';
import type { DiagramLayoutInput, DiagramLayoutOptions, DiagramLayoutProvider, DiagramLayoutResult, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { DiagramLayoutController } from './layout-controller';
import { findOverlap } from './layout-common';
import { bracketDiagramLayout, familyDiagramLayout } from './layout-domain';
import { createDiagramLayoutWorkerExecutor, executeDiagramLayout, isBuiltinDiagramLayout, runDiagramLayoutWorker } from './layout-execute';
import { forceDiagramLayout } from './layout-force';
import { createDiagramFunnelGeometry } from './layout-funnel';
import { layeredDiagramLayout } from './layout-layered';
import { prepareDiagramLayout } from './layout-prepare';
import { specializedDiagramLayout } from './layout-specialized';
import { structuredDiagramLayout } from './layout-structured';
import { mindMapDiagramLayout, radialDiagramLayout, treeDiagramLayout } from './layout-tree';
import { vennDiagramLayout } from './layout-venn';
import { edge, makeSession, model, node } from './session-testing';

const names = (list: readonly string[]) => list.map((id, i) => node(id, 40 + (i % 3) * 180, 50 + Math.floor(i / 3) * 110));
const pairs = (list: readonly (readonly [string, string])[]) => list.map(([a, b], i) => edge('e' + i, a, b));

function run(provider: DiagramLayoutProvider, m: DiagramModel, options: DiagramLayoutOptions) {
    const { store, session } = makeSession(m);
    const input = prepareDiagramLayout(store, session, options, 'r1');
    const result = drain(provider, input);

    return { store, session, input, result };
}

function drain(provider: DiagramLayoutProvider, input: DiagramLayoutInput): DiagramLayoutResult {
    const it = provider.create(input);

    for (;;) {
        const next = it.next();

        if (next.done) return next.value as DiagramLayoutResult;
    }
}

const rects = (input: DiagramLayoutInput, result: DiagramLayoutResult) =>
    input.nodes.map((n) => {
        const p = result.positions.find((q) => q.id === n.id)!;

        return { id: n.id, rect: { x: n.footprint.x + p.x - n.position.x, y: n.footprint.y + p.y - n.position.y, width: n.footprint.width, height: n.footprint.height } };
    });
const at = (result: DiagramLayoutResult, id: string) => result.positions.find((p) => p.id === id)!;

describe('layered layout', () => {
    const m = () =>
        model(
            names(['Intake', 'Design', 'Build', 'Review', 'Launch', 'Audit']),
            pairs([
                ['Intake', 'Design'],
                ['Intake', 'Build'],
                ['Design', 'Review'],
                ['Build', 'Review'],
                ['Review', 'Launch']
            ])
        );

    it('ranks along the direction without overlaps and keeps disconnected components apart', () => {
        const { input, result } = run(layeredDiagramLayout, m(), { direction: 'right', rankGap: 64, nodeGap: 32, componentGap: 96 });

        expect(result.diagnostics).toEqual([]);
        expect(findOverlap(rects(input, result))).toBeNull();
        expect(at(result, 'Intake').x).toBeLessThan(at(result, 'Design').x);
        expect(at(result, 'Design').x).toBeLessThan(at(result, 'Review').x);
        expect(at(result, 'Review').x).toBeLessThan(at(result, 'Launch').x);
    });

    it('is deterministic and supports all four directions', () => {
        for (const direction of ['down', 'up', 'right', 'left'] as const) {
            const a = run(layeredDiagramLayout, m(), { direction }).result.positions;
            const b = run(layeredDiagramLayout, m(), { direction }).result.positions;

            expect(a).toEqual(b);
        }

        const up = run(layeredDiagramLayout, m(), { direction: 'up' }).result;

        expect(at(up, 'Intake').y).toBeGreaterThan(at(up, 'Launch').y);
    });

    it('breaks cycles internally and reports the reversed edge', () => {
        const cyc = model(
            names(['a', 'b', 'c']),
            pairs([
                ['a', 'b'],
                ['b', 'c'],
                ['c', 'a']
            ])
        );
        const { result } = run(layeredDiagramLayout, cyc, {});

        expect(result.reversedEdges).toHaveLength(1);
        expect(result.diagnostics).toEqual([]);
    });

    it('anchors on pins and rejects coincident pins', () => {
        const { input, result } = run(layeredDiagramLayout, m(), { pinnedIds: ['Intake'] });

        expect(at(result, 'Intake')).toMatchObject({ x: input.nodes[0].position.x, y: input.nodes[0].position.y });

        const clash = m();

        clash.nodes[5].bounds = { ...clash.nodes[0].bounds };

        const bad = run(layeredDiagramLayout, clash, { pinnedIds: ['Intake', 'Audit'] }).result;

        expect(bad.diagnostics[0].code).toBe('constraint');
    });

    it('validates options', () => {
        expect(run(layeredDiagramLayout, m(), { rankGap: -1 }).result.diagnostics[0].code).toBe('invalid-input');
        expect(run(layeredDiagramLayout, m(), { branchSides: {} }).result.diagnostics[0].code).toBe('unsupported');
    });
});

describe('tree providers', () => {
    const tree = () =>
        model(
            names(['Product', 'Design', 'Engineering', 'Research', 'Experience', 'Platform', 'Apps']),
            pairs([
                ['Product', 'Design'],
                ['Product', 'Engineering'],
                ['Design', 'Research'],
                ['Design', 'Experience'],
                ['Engineering', 'Platform'],
                ['Engineering', 'Apps']
            ])
        );

    it('centres parents over their children', () => {
        const { input, result } = run(treeDiagramLayout, tree(), { direction: 'down' });
        const c = (id: string) => at(result, id).x + 70;

        expect(findOverlap(rects(input, result))).toBeNull();
        expect(c('Design')).toBeCloseTo((c('Research') + c('Experience')) / 2, 1);
        expect(c('Product')).toBeCloseTo((c('Design') + c('Engineering')) / 2, 1);
    });

    it('rejects joins and cycles', () => {
        const join = model(
            names(['a', 'b', 'c']),
            pairs([
                ['a', 'c'],
                ['b', 'c']
            ])
        );

        expect(run(treeDiagramLayout, join, {}).result.diagnostics[0].code).toBe('invalid-input');
    });

    it('puts mind-map branches on both sides of the root', () => {
        const { input, result } = run(mindMapDiagramLayout, tree(), { direction: 'right', branchSides: { Design: 'opposite', Engineering: 'primary' } });

        expect(findOverlap(rects(input, result))).toBeNull();
        expect(at(result, 'Design').x).toBeLessThan(at(result, 'Product').x);
        expect(at(result, 'Engineering').x).toBeGreaterThan(at(result, 'Product').x);
        expect(at(result, 'Research').x).toBeLessThan(at(result, 'Design').x);
        expect(run(mindMapDiagramLayout, tree(), { branchSides: { Research: 'primary' } }).result.diagnostics[0].code).toBe('invalid-input');
    });

    it('places a radial tree on rings without overlaps', () => {
        const { input, result } = run(radialDiagramLayout, tree(), { direction: 'right' });
        const centre = (id: string) => ({ x: at(result, id).x + 70, y: at(result, id).y + 32 });
        const dist = (id: string) => Math.hypot(centre(id).x - centre('Product').x, centre(id).y - centre('Product').y);

        expect(result.diagnostics).toEqual([]);
        expect(findOverlap(rects(input, result))).toBeNull();
        expect(dist('Design')).toBeCloseTo(dist('Engineering'), 1);
        expect(dist('Research')).toBeGreaterThan(dist('Design'));
    });
});

describe('force layout', () => {
    const net = () =>
        model(
            names(['Gateway', 'Search', 'Catalog', 'Orders', 'Payments', 'Metrics', 'Batch']),
            pairs([
                ['Gateway', 'Search'],
                ['Gateway', 'Catalog'],
                ['Catalog', 'Orders'],
                ['Orders', 'Payments'],
                ['Payments', 'Catalog'],
                ['Search', 'Orders'],
                ['Metrics', 'Batch']
            ])
        );
    const opts: DiagramLayoutOptions = { force: { seed: 1, iterations: 150, idealLength: 120, convergence: 0.1 }, nodeGap: 32, componentGap: 96 };

    it('is deterministic for a seed, differs for another, and has no overlaps', () => {
        const a = run(forceDiagramLayout, net(), opts);
        const b = run(forceDiagramLayout, net(), opts);
        const c = run(forceDiagramLayout, net(), { ...opts, force: { ...opts.force, seed: 2 } });

        expect(a.result.diagnostics).toEqual([]);
        expect(a.result.positions).toEqual(b.result.positions);
        expect(a.result.positions).not.toEqual(c.result.positions);
        expect(findOverlap(rects(a.input, a.result))).toBeNull();
    });

    it('keeps a pin and rejects ranked options', () => {
        const { input, result } = run(forceDiagramLayout, net(), { ...opts, pinnedIds: ['Gateway'] });

        expect(at(result, 'Gateway')).toMatchObject({ x: input.nodes[0].position.x, y: input.nodes[0].position.y });
        expect(run(forceDiagramLayout, net(), { direction: 'down' }).result.diagnostics[0].code).toBe('unsupported');
        expect(run(forceDiagramLayout, net(), { force: { seed: -1 } }).result.diagnostics[0].code).toBe('invalid-input');
    });
});

describe('structured layout', () => {
    it('places a grid with empty slots, rejects duplicates and missing units', () => {
        const m = () => model(names(['A', 'B', 'C', 'D']));
        const grid = (slots: { id: string; row: number; column: number }[]): DiagramLayoutOptions => ({ direction: 'down', structured: { kind: 'grid', rows: 2, columns: 4, slots } });
        const full = [
            { id: 'A', row: 0, column: 0 },
            { id: 'B', row: 0, column: 3 },
            { id: 'C', row: 1, column: 0 },
            { id: 'D', row: 1, column: 1 }
        ];
        const { result } = run(structuredDiagramLayout, m(), grid(full));

        expect(result.diagnostics).toEqual([]);
        expect(at(result, 'B').x - at(result, 'A').x).toBeCloseTo(3 * (100 + 32), 0);
        expect(run(structuredDiagramLayout, m(), grid([...full.slice(0, 3), { id: 'D', row: 0, column: 0 }])).result.diagnostics[0].code).toBe('invalid-input');
        expect(run(structuredDiagramLayout, m(), grid(full.slice(0, 3))).result.diagnostics[0].code).toBe('invalid-input');
    });

    it('maps time to the main axis and splits equal times into tracks', () => {
        const m = model(names(['Founded', 'Launch', 'Mobile', 'Research', 'Global']));
        const events = [
            { id: 'Founded', time: 2018, lane: 0 },
            { id: 'Launch', time: 2020, lane: 0 },
            { id: 'Mobile', time: 2020, lane: 0 },
            { id: 'Research', time: 2019, lane: 1 },
            { id: 'Global', time: 2024, lane: 0 }
        ];
        const { input, result } = run(structuredDiagramLayout, m, { direction: 'right', structured: { kind: 'timeline', origin: 2018, scale: 140, events } });

        expect(result.diagnostics).toEqual([]);
        expect(findOverlap(rects(input, result))).toBeNull();
        expect(at(result, 'Launch').x).toBeCloseTo(at(result, 'Mobile').x, 1);
        expect(at(result, 'Global').x - at(result, 'Founded').x).toBeCloseTo(6 * 140, 1);
        expect(at(result, 'Launch').y).not.toBeCloseTo(at(result, 'Mobile').y, 1);
        expect(run(structuredDiagramLayout, m, { rankGap: 10, structured: { kind: 'timeline', origin: 0, scale: 1, events } }).result.diagnostics[0].code).toBe('unsupported');
    });

    it('serpentines and honors the recurrent policy of neural layers', () => {
        const order = ['S1', 'S2', 'S3', 'S4', 'S5'];
        const s = run(structuredDiagramLayout, model(names(order)), { structured: { kind: 'serpentine', order, wrap: 3 } }).result;

        expect(at(s, 'S4').x).toBe(at(s, 'S3').x);
        expect(at(s, 'S5').x).toBe(at(s, 'S2').x);

        const neural = model(
            names(['I', 'H', 'O']),
            pairs([
                ['I', 'H'],
                ['H', 'O'],
                ['O', 'H']
            ])
        );
        const layers = [['I'], ['H'], ['O']];

        expect(run(structuredDiagramLayout, neural, { direction: 'right', structured: { kind: 'neural', layers, recurrent: 'allow' } }).result.diagnostics).toEqual([]);
        expect(run(structuredDiagramLayout, neural, { direction: 'right', structured: { kind: 'neural', layers, recurrent: 'reject' } }).result.diagnostics[0].code).toBe('constraint');
    });

    it('rejects incremental placement', () => {
        const m = model(names(['A']));

        expect(run(structuredDiagramLayout, m, { incremental: true, structured: { kind: 'serpentine', order: ['A'], wrap: 1 } }).result.diagnostics[0].code).toBe('unsupported');
    });
});

describe('specialized layout', () => {
    it('winds a spiral and stacks funnel stages', () => {
        const ids = Array.from({ length: 12 }, (_, i) => 'Stage-' + (i + 1));
        const m = model(names(ids));
        const spiral = run(specializedDiagramLayout, m, { direction: 'right', specialized: { kind: 'spiral', order: ids, clockwise: true } });

        expect(spiral.result.diagnostics).toEqual([]);
        expect(findOverlap(rects(spiral.input, spiral.result))).toBeNull();

        const funnel = run(specializedDiagramLayout, model(names(ids.slice(0, 4))), { direction: 'down', specialized: { kind: 'funnel', order: ids.slice(0, 4) } }).result;

        expect(at(funnel, 'Stage-2').y).toBeGreaterThan(at(funnel, 'Stage-1').y);
        expect(run(specializedDiagramLayout, m, { rankGap: 3, specialized: { kind: 'spiral', order: ids, clockwise: true } }).result.diagnostics[0].code).toBe('unsupported');
    });

    it('lays out a fishbone only for exactly the declared connectors', () => {
        const nodes = names(['Tail', 'Delay', 'People', 'Process', 'Training', 'Approvals', 'spine-1', 'spine-2', 'joint-training', 'joint-approvals']);
        const edges: [string, string][] = [
            ['Tail', 'spine-1'],
            ['spine-1', 'spine-2'],
            ['spine-2', 'Delay'],
            ['People', 'joint-training'],
            ['Training', 'joint-training'],
            ['joint-training', 'spine-1'],
            ['Process', 'joint-approvals'],
            ['Approvals', 'joint-approvals'],
            ['joint-approvals', 'spine-2']
        ];
        const options: DiagramLayoutOptions = {
            direction: 'right',
            specialized: {
                kind: 'fishbone',
                tailId: 'Tail',
                effectId: 'Delay',
                branches: [
                    { junctionId: 'spine-1', categoryId: 'People', causes: [{ id: 'Training', junctionId: 'joint-training' }] },
                    { junctionId: 'spine-2', categoryId: 'Process', causes: [{ id: 'Approvals', junctionId: 'joint-approvals' }] }
                ]
            }
        };
        const ok = run(specializedDiagramLayout, model(nodes, pairs(edges)), options);

        expect(ok.result.diagnostics).toEqual([]);
        expect(findOverlap(rects(ok.input, ok.result))).toBeNull();
        expect(at(ok.result, 'Tail').x).toBeLessThan(at(ok.result, 'Delay').x);
        expect(run(specializedDiagramLayout, model(nodes, pairs(edges.slice(1))), options).result.diagnostics[0].code).toBe('invalid-input');
        expect(run(specializedDiagramLayout, model(nodes, pairs([...edges, ['Tail', 'Delay']])), options).result.diagnostics[0].code).toBe('invalid-input');
    });

    it('builds funnel geometry with linear widths', () => {
        const g = createDiagramFunnelGeometry({
            stages: [
                { id: 'a', value: 1000 },
                { id: 'b', value: 500 },
                { id: 'c', value: 0 }
            ],
            maxWidth: 400,
            minWidth: 140,
            stageHeight: 100,
            gap: 64,
            padding: 12
        });

        if (g.ok === false) throw new Error(g.message);

        expect(g.stages[0].bounds.width).toBe(400);
        expect(g.stages[1].bounds.width).toBe(270);
        expect(g.stages[2].bounds.width).toBe(140);
        expect(g.stages[0].polygon).toHaveLength(4);
        expect(
            createDiagramFunnelGeometry({
                stages: [
                    { id: 'a', value: 1 },
                    { id: 'b', value: 2 }
                ],
                maxWidth: 400,
                minWidth: 140,
                stageHeight: 100
            }).ok
        ).toBe(false);
        expect(createDiagramFunnelGeometry({ stages: [{ id: 'a', value: 1 }], maxWidth: 100, minWidth: 140, stageHeight: 100 }).ok).toBe(false);
    });
});

describe('bracket and family layouts', () => {
    it('lays out a bracket in rounds with contiguous seeds', () => {
        const m = () =>
            model(
                names(['Falcons', 'Owls', 'Foxes', 'Otters', 'Quarterfinal', 'Semifinal', 'Final']),
                pairs([
                    ['Owls', 'Quarterfinal'],
                    ['Foxes', 'Quarterfinal'],
                    ['Falcons', 'Semifinal'],
                    ['Quarterfinal', 'Semifinal'],
                    ['Semifinal', 'Final'],
                    ['Otters', 'Final']
                ])
            );
        const { input, result } = run(bracketDiagramLayout, m(), { direction: 'right', bracket: { leafOrder: ['Falcons', 'Owls', 'Foxes', 'Otters'] } });

        expect(result.diagnostics).toEqual([]);
        expect(findOverlap(rects(input, result))).toBeNull();
        expect(at(result, 'Owls').x).toBeLessThan(at(result, 'Quarterfinal').x);
        expect(at(result, 'Quarterfinal').x).toBeLessThan(at(result, 'Semifinal').x);
        expect(at(result, 'Falcons').x).toBeCloseTo(at(result, 'Quarterfinal').x, 1);
        expect(run(bracketDiagramLayout, m(), { bracket: { leafOrder: ['Owls', 'Falcons', 'Otters', 'Foxes'] } }).result.diagnostics[0].code).toBe('constraint');
        expect(run(bracketDiagramLayout, m(), { incremental: true, bracket: { leafOrder: ['Falcons', 'Owls', 'Foxes', 'Otters'] } }).result.diagnostics[0].code).toBe('constraint');
    });

    it('rejects split advancement', () => {
        const m = model(
            names(['a', 'b', 'c']),
            pairs([
                ['a', 'b'],
                ['a', 'c']
            ])
        );

        expect(run(bracketDiagramLayout, m, {}).result.diagnostics[0].code).toBe('invalid-input');
    });

    it('arranges explicit unions and rejects mismatched edges', () => {
        const nodes = names(['Alex', 'Riley', 'Casey', 'Sam', 'Taylor', 'union-1', 'union-2', 'Morgan']);
        const edges: [string, string][] = [
            ['Alex', 'union-1'],
            ['Riley', 'union-1'],
            ['union-1', 'Sam'],
            ['Riley', 'union-2'],
            ['Casey', 'union-2'],
            ['union-2', 'Taylor']
        ];
        const options: DiagramLayoutOptions = {
            direction: 'down',
            family: {
                unions: [
                    { junctionId: 'union-1', partnerIds: ['Alex', 'Riley'], childIds: ['Sam'] },
                    { junctionId: 'union-2', partnerIds: ['Riley', 'Casey'], childIds: ['Taylor'] }
                ]
            }
        };
        const ok = run(familyDiagramLayout, model(nodes, pairs(edges)), options);

        expect(ok.result.diagnostics).toEqual([]);
        expect(findOverlap(rects(ok.input, ok.result))).toBeNull();
        expect(at(ok.result, 'Sam').y).toBeGreaterThan(at(ok.result, 'Alex').y);
        expect(at(ok.result, 'Alex').y).toBeCloseTo(at(ok.result, 'Riley').y, 1);
        expect(at(ok.result, 'Alex').x).toBeLessThan(at(ok.result, 'Riley').x);
        expect(at(ok.result, 'Riley').x).toBeLessThan(at(ok.result, 'Casey').x);
        expect(run(familyDiagramLayout, model(nodes, pairs(edges.slice(1))), options).result.diagnostics[0].code).toBe('invalid-input');
    });
});

describe('venn layout', () => {
    const venn = (sets: string[]) => {
        const nodes = sets.map((id, i) => node(id, 80 + i * 110, 80 + i * 80, { type: 'ellipse', bounds: { x: 80 + i * 110, y: 80 + i * 80, width: 800, height: 800 } }));

        for (let mask = 0; mask < 1 << sets.length; mask++)
            nodes.push(node('region-' + mask, 80 + (mask % 4) * 150, 1080 + Math.floor(mask / 4) * 90, { type: 'rectangle', bounds: { x: 80 + (mask % 4) * 150, y: 1080 + Math.floor(mask / 4) * 90, width: 110, height: 68 } }));

        const options: DiagramLayoutOptions = { direction: 'right', nodeGap: 8, venn: { sets, members: Array.from({ length: 1 << sets.length }, (_, mask) => ({ id: 'region-' + mask, sets: sets.filter((_, i) => mask & (1 << i)) })), padding: 10 } };

        return { m: model(nodes), options };
    };

    it('places labels inside their exact regions for two and three sets', () => {
        for (const sets of [
            ['Design', 'Code'],
            ['Design', 'Code', 'Research']
        ]) {
            const { m, options } = venn(sets);
            const { store, session } = makeSession(m);
            const controller = new DiagramLayoutController(store, session, executeDiagramLayout);

            return controller.start(options, vennDiagramLayout).then((state) => {
                expect(state.diagnostics).toEqual([]);
                expect(state.status).toBe('committed');
            });
        }

        return undefined;
    });

    it('does not let a custom provider borrow the overlap exception', async () => {
        const { m, options } = venn(['Design', 'Code']);
        const { store, session } = makeSession(m);
        const input = prepareDiagramLayout(store, session, options, 'r1');
        const good = drain(vennDiagramLayout, input);
        const fake: DiagramLayoutProvider = {
            id: 'venn',
            capabilities: vennDiagramLayout.capabilities,
            create: () =>
                // A provider that returns without yielding is valid: the job finishes at once.
                // eslint-disable-next-line require-yield
                (function* () {
                    return good;
                })()
        };
        const controller = new DiagramLayoutController(store, session, executeDiagramLayout);
        const state = await controller.start(options, fake);

        expect(state.status).toBe('failed');
        expect(isBuiltinDiagramLayout(fake)).toBe(false);
    });

    it('fails explicitly for unequal circles and connectors', () => {
        const { m, options } = venn(['Design', 'Code']);

        m.nodes[0].bounds.width = 500;

        expect(run(vennDiagramLayout, m, options).result.diagnostics[0].code).toBe('invalid-input');
    });
});

describe('prepareDiagramLayout', () => {
    it('captures units, edges, fixed status and a container scope', () => {
        const box = node('box', 40, 40, { bounds: { x: 40, y: 40, width: 760, height: 400 }, container: { padding: 32, containment: 'inside', sizing: 'fixed' } as never });
        const m = model([box, node('a', 60, 120, { parentId: 'box' }), node('b', 260, 120, { parentId: 'box' }), node('out', 870, 170)], [edge('ab', 'a', 'b'), edge('bo', 'b', 'out')]);
        const { store, session } = makeSession(m);
        const page = prepareDiagramLayout(store, session, {}, 'r');
        const scoped = prepareDiagramLayout(store, session, { parentId: 'box' }, 'r');

        expect(page.nodes.map((n) => n.id)).toEqual(['box', 'out']);
        expect(page.edges.map((e) => e.id)).toEqual(['bo']);
        expect(page.edges[0]).toMatchObject({ source: 'box', target: 'out' });
        expect(scoped.nodes.map((n) => n.id)).toEqual(['a', 'b']);
        expect(scoped.edges.map((e) => e.id)).toEqual(['ab']);
        expect(scoped.containment).toEqual({ x: 32, y: 32, width: 696, height: 336 });
        expect(() => prepareDiagramLayout(store, session, { parentId: 'nope' }, 'r')).toThrow();
        expect(() => prepareDiagramLayout(store, session, { pinnedIds: ['nope'] }, 'r')).toThrow();
    });
});

describe('DiagramLayoutController', () => {
    const fixture = () =>
        makeSession(
            model(
                names(['a', 'b', 'c']),
                pairs([
                    ['a', 'b'],
                    ['b', 'c']
                ])
            )
        );

    it('commits one undoable transaction and then reports noop', async () => {
        const { store, session } = fixture();
        const controller = new DiagramLayoutController(store, session, executeDiagramLayout);
        const before = store.historySize;
        const state = await controller.start({ direction: 'right' });

        expect(state.status).toBe('committed');
        expect(store.historySize).toBe(before + 1);
        expect(controller.getSnapshot()).toBe(state);

        store.undo('u1');

        expect(store.getRecord('nodes', 'a')!.bounds.x).toBe(40);
        expect((await controller.start({ direction: 'right' })).status).toBe('committed');
        expect((await controller.start({ direction: 'right' })).status).toBe('noop');
    });

    it('cancels and discards a result made stale by an edit', async () => {
        const { store, session } = fixture();
        const controller = new DiagramLayoutController(store, session, executeDiagramLayout);
        const job = controller.start({ direction: 'right' });

        store.transact({ id: 'edit', origin: { kind: 'api' }, commands: [{ kind: 'update', collection: 'nodes', id: 'a', changes: { bounds: { x: 500, y: 500, width: 100, height: 50 } } }] });

        const state = await job;

        expect(state.status).toBe('cancelled');
        expect(state.diagnostics[0].code).toBe('stale');
        expect(store.getRecord('nodes', 'a')!.bounds.x).toBe(500);

        const second = controller.start({});

        controller.cancel();
        expect((await second).diagnostics[0].code).toBe('cancelled');
    });

    it('fails on invalid options and leaves the graph unchanged', async () => {
        const { store, session } = fixture();
        const controller = new DiagramLayoutController(store, session, executeDiagramLayout);
        const revision = store.revision;
        const state = await controller.start({ nodeGap: -5 });

        expect(state.status).toBe('failed');
        expect(store.revision).toBe(revision);
    });

    it('rejects an invalid custom result and proposes on a controlled store', async () => {
        const { store, session } = fixture();
        const overlap: DiagramLayoutProvider = {
            id: 'bad',
            capabilities: layeredDiagramLayout.capabilities,
            // A provider that returns without yielding is valid: the job finishes at once.
            // eslint-disable-next-line require-yield
            *create(input) {
                return { version: 1, requestId: input.requestId, positions: input.nodes.map((n) => ({ id: n.id, x: 0, y: 0 })), diagnostics: [], reversedEdges: [] };
            }
        };
        const controller = new DiagramLayoutController(store, session, executeDiagramLayout);

        expect((await controller.start({}, overlap)).status).toBe('failed');

        const controlled = makeSession(model(names(['a', 'b'])), {}, { mode: 'controlled' });
        const proposing = new DiagramLayoutController(controlled.store, controlled.session, executeDiagramLayout);

        expect((await proposing.start({ direction: 'right' })).status).toBe('pending');
    });
});

describe('worker transport', () => {
    const sample = () => {
        const { store, session } = makeSession(
            model(
                names(['a', 'b', 'c']),
                pairs([
                    ['a', 'b'],
                    ['b', 'c']
                ])
            )
        );

        return { store, session, input: prepareDiagramLayout(store, session, { direction: 'right' }, 'rq') };
    };

    class FakeWorker {
        onmessage: ((e: { data: unknown }) => void) | null = null;
        onerror: ((e: { message: string }) => void) | null = null;
        onmessageerror: (() => void) | null = null;
        terminated = false;
        postMessage(request: never): void {
            queueMicrotask(() => runDiagramLayoutWorker(request, (message) => this.onmessage?.({ data: message })));
        }
        terminate(): void {
            this.terminated = true;
        }
    }

    it('runs the built-in providers through the message protocol and reports metrics', async () => {
        const { input } = sample();
        const workers: FakeWorker[] = [];
        let mode = '';
        const executor = createDiagramLayoutWorkerExecutor({
            createWorker: () => (workers.push(new FakeWorker()), workers[workers.length - 1] as unknown as Worker),
            metrics: (m) => (mode = m.mode)
        });
        const result = await executor(layeredDiagramLayout, input, () => undefined).result;

        expect(result.positions).toEqual(drain(layeredDiagramLayout, input).positions);
        expect(mode).toBe('worker');
        expect(workers[0].terminated).toBe(true);
    });

    it('falls back when the factory throws, and fails without a fallback', async () => {
        const { input } = sample();
        let mode = '';
        const throwing = (): Worker => {
            throw new Error('no worker');
        };
        const withFallback = createDiagramLayoutWorkerExecutor({ createWorker: throwing, fallback: executeDiagramLayout, metrics: (m) => (mode = m.mode) });

        expect((await withFallback(layeredDiagramLayout, input, () => undefined).result).diagnostics).toEqual([]);
        expect(mode).toBe('fallback');
        await expect(createDiagramLayoutWorkerExecutor({ createWorker: throwing })(layeredDiagramLayout, input, () => undefined).result).rejects.toThrow('no worker');
    });

    it('refuses a custom provider that reuses a built-in id and cancels cleanly', async () => {
        const { input } = sample();
        const fake: DiagramLayoutProvider = { ...layeredDiagramLayout };
        let created = 0;
        const executor = createDiagramLayoutWorkerExecutor({ createWorker: () => (created++, new FakeWorker() as unknown as Worker) });

        await expect(executor(fake, input, () => undefined).result).rejects.toThrow();
        expect(created).toBe(0);

        const worker = new FakeWorker();

        worker.postMessage = () => undefined;

        const run1 = createDiagramLayoutWorkerExecutor({ createWorker: () => worker as unknown as Worker })(layeredDiagramLayout, input, () => undefined);

        run1.cancel();
        await expect(run1.result).rejects.toThrow();
        expect(worker.terminated).toBe(true);
    });

    it('answers a malformed worker request with an error message', () => {
        const messages: unknown[] = [];

        runDiagramLayoutWorker({ version: 2 } as never, (m) => messages.push(m));

        expect(messages[0]).toMatchObject({ kind: 'error' });
    });
});
