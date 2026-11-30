import { describe, expect, it } from 'vitest';
import type { DiagramConnectorRecord, DiagramModel, DiagramNodeRecord, DiagramSceneOptions } from '@openng/optimus-ui/types/diagram';
import type { DiagramPath } from '@openng/optimus-ui/types/diagram';
import { bridgeDiagramRoute } from './routing-bridge';
import { busTopologyViolations, normalizeBusOptions, planDiagramBus } from './routing-bus';
import { normalizeDiagramRouting } from './routing';
import { createDiagramSceneCache } from './scene';
import { flattenDiagramPath, pathFromPoints } from './routing-path';

const node = (id: string, x: number, y: number, extra: Partial<DiagramNodeRecord> = {}): DiagramNodeRecord => ({ id, pageId: 'p', layerId: 'l', type: 'task', bounds: { x, y, width: 100, height: 50 }, rotation: 0, ports: [], labels: [], ...extra });
const edge = (id: string, from: string, to: string, extra: Partial<DiagramConnectorRecord> = {}): DiagramConnectorRecord => ({
    id,
    pageId: 'p',
    layerId: 'l',
    type: 'orthogonal',
    source: { kind: 'node', nodeId: from },
    target: { kind: 'node', nodeId: to },
    waypoints: [],
    labels: [],
    ...extra
});
const model = (nodes: DiagramNodeRecord[], connectors: DiagramConnectorRecord[]): DiagramModel => ({ schemaVersion: 1, id: 'm', pages: [{ id: 'p', name: 'P' }], layers: [{ id: 'l', pageId: 'p', name: 'L' }], nodes, connectors });
const chart = () => model([node('boss', 150, 0), node('a', 0, 200), node('b', 300, 200)], [edge('to-a', 'boss', 'a'), edge('to-b', 'boss', 'b')]);
const points = (path: DiagramPath) => flattenDiagramPath(path);

describe('bus options', () => {
    it('defaults to a downward bus through the middle', () => {
        expect(normalizeBusOptions({})).toEqual({ ok: true, value: { direction: 'down', alignment: 0.5, connectorIds: null } });
    });

    it('rejects an unknown direction and a non-finite alignment', () => {
        expect(normalizeBusOptions({ direction: 'sideways' as never }).ok).toBe(false);
        expect(normalizeBusOptions({ alignment: Number.NaN }).ok).toBe(false);
    });

    it('is carried by the normalized routing options', () => {
        expect(normalizeDiagramRouting({ bus: {}, deferred: true }).bus).toEqual({});
        expect(normalizeDiagramRouting().enabled).toBe(false);
    });
});

describe('bus topology', () => {
    it('accepts a forest and flags a report with two parents or a cycle', () => {
        expect(
            busTopologyViolations([
                { sourceId: 'a', targetId: 'b' },
                { sourceId: 'a', targetId: 'c' },
                { sourceId: 'b', targetId: 'd' }
            ]).size
        ).toBe(0);
        expect(
            [
                ...busTopologyViolations([
                    { sourceId: 'a', targetId: 'c' },
                    { sourceId: 'b', targetId: 'c' }
                ])
            ].sort()
        ).toEqual(['a', 'b']);
        expect(
            busTopologyViolations([
                { sourceId: 'a', targetId: 'b' },
                { sourceId: 'b', targetId: 'a' }
            ]).size
        ).toBe(2);
    });
});

describe('bus planner', () => {
    const end = (x: number, y: number) => ({ point: { x, y }, port: false });
    it('shares the stem and the bus and drops into each report', () => {
        const plan = planDiagramBus(
            [
                { id: 'a', source: end(100, 50), target: end(50, 200) },
                { id: 'b', source: end(100, 50), target: end(350, 200) }
            ],
            { direction: 'down', alignment: 0.5 },
            12
        );
        expect(plan.ok).toBe(true);
        if (plan.ok === false) return;
        expect(plan.paths.get('a')).toEqual([
            { x: 100, y: 50 },
            { x: 100, y: 125 },
            { x: 50, y: 125 },
            { x: 50, y: 200 }
        ]);
        expect(plan.paths.get('b')![1]).toEqual({ x: 100, y: 125 });
    });

    it('moves the bus with the alignment and keeps a stem and a drop', () => {
        const members = [
            { id: 'a', source: end(100, 50), target: end(50, 200) },
            { id: 'b', source: end(100, 50), target: end(350, 200) }
        ];
        const near = planDiagramBus(members, { direction: 'down', alignment: 0 }, 12);
        const far = planDiagramBus(members, { direction: 'down', alignment: 1 }, 12);
        if (near.ok === false || far.ok === false) throw new Error('plan');
        expect(near.paths.get('a')![1].y).toBe(62);
        expect(far.paths.get('a')![1].y).toBe(188);
    });

    it('flows right with a vertical bus', () => {
        const plan = planDiagramBus(
            [
                { id: 'a', source: end(100, 25), target: end(300, 100) },
                { id: 'b', source: end(100, 25), target: end(300, -50) }
            ],
            { direction: 'right', alignment: 0.5 },
            12
        );
        if (plan.ok === false) throw new Error('plan');
        expect(plan.paths.get('a')).toEqual([
            { x: 100, y: 25 },
            { x: 200, y: 25 },
            { x: 200, y: 100 },
            { x: 300, y: 100 }
        ]);
    });

    it('refuses reports that do not lie beyond the parent, and ports that do not face the flow', () => {
        const behind = planDiagramBus(
            [
                { id: 'a', source: end(100, 50), target: end(50, -100) },
                { id: 'b', source: end(100, 50), target: end(350, 200) }
            ],
            { direction: 'down', alignment: 0.5 },
            12
        );
        expect(behind.ok).toBe(false);
        const port = planDiagramBus(
            [
                { id: 'a', source: { point: { x: 100, y: 50 }, side: 'right', port: true }, target: end(50, 200) },
                { id: 'b', source: end(100, 50), target: end(350, 200) }
            ],
            { direction: 'down', alignment: 0.5 },
            12
        );
        expect(port.ok).toBe(false);
    });
});

describe('bus in the scene', () => {
    const options: DiagramSceneOptions = { routing: { bus: {} } };

    it('draws every report of one parent through a shared bus', () => {
        const cache = createDiagramSceneCache(chart(), 'p', options);
        const a = cache.connectors.get('to-a')!;
        const b = cache.connectors.get('to-b')!;
        expect(a.routing?.status).toBe('settled');
        expect(points(a.path)[1]).toEqual(points(b.path)[1]);
        expect(points(a.path)[0]).toEqual(points(b.path)[0]);
    });

    it('does nothing without the option', () => {
        const cache = createDiagramSceneCache(chart(), 'p', {});
        expect(cache.connectors.get('to-a')!.routing).toBeUndefined();
    });

    it('updates the siblings when one report moves', () => {
        const cache = createDiagramSceneCache(chart(), 'p', options);
        const before = points(cache.connectors.get('to-b')!.path);
        const moved = chart();
        moved.nodes = moved.nodes.map((n) => (n.id === 'a' ? { ...n, bounds: { ...n.bounds, y: 100 } } : n));
        cache.update(moved);
        expect(points(cache.connectors.get('to-b')!.path)).not.toEqual(before);
    });

    it('falls back with a bus-constraint diagnostic when a report lies behind its parent', () => {
        const m = chart();
        m.nodes = m.nodes.map((n) => (n.id === 'a' ? { ...n, bounds: { ...n.bounds, y: -200 } } : n));
        const cache = createDiagramSceneCache(m, 'p', options);
        for (const id of ['to-a', 'to-b']) {
            const c = cache.connectors.get(id)!;
            expect(c.routing?.status).toBe('fallback');
            expect(c.routing?.diagnostics[0].code).toBe('bus-constraint');
        }
    });

    it('refuses a report with two parents', () => {
        const m = model([node('x', 0, 0), node('y', 300, 0), node('c', 150, 200), node('d', 400, 200)], [edge('xc', 'x', 'c'), edge('xd', 'x', 'd'), edge('yc', 'y', 'c'), edge('yd', 'y', 'd')]);
        const cache = createDiagramSceneCache(m, 'p', options);
        expect(cache.connectors.get('xc')!.routing?.diagnostics[0].code).toBe('bus-constraint');
    });

    it('uses an ordinary connection for a single report and leaves excluded connectors alone', () => {
        const single = model([node('boss', 150, 0), node('a', 0, 200)], [edge('to-a', 'boss', 'a')]);
        expect(createDiagramSceneCache(single, 'p', options).connectors.get('to-a')!.routing).toBeUndefined();
        const only = createDiagramSceneCache(chart(), 'p', { routing: { bus: { connectorIds: ['to-a'] } } });
        expect(only.connectors.get('to-a')!.routing).toBeUndefined();
        const none = createDiagramSceneCache(chart(), 'p', { routing: { bus: { connectorIds: [] } } });
        expect(none.connectors.get('to-b')!.routing).toBeUndefined();
        const manual = chart();
        manual.connectors = manual.connectors.map((c) => (c.id === 'to-a' ? { ...c, waypoints: [{ x: 50, y: 100 }] } : c));
        const mixed = createDiagramSceneCache(manual, 'p', options);
        expect(mixed.connectors.get('to-b')!.routing).toBeUndefined();
    });

    it('does not extend a bus to a hidden report', () => {
        const m = chart();
        m.layers = [{ id: 'l', pageId: 'p', name: 'L' }];
        const cache = createDiagramSceneCache(m, 'p', options);
        expect(cache.connectors.get('to-a')!.hidden).toBeUndefined();
    });

    it('with avoidance on, refuses a bus that would run through a node', () => {
        const m = chart();
        m.nodes.push(node('wall', 0, 95, { bounds: { x: -100, y: 95, width: 700, height: 20 } }));
        const cache = createDiagramSceneCache(m, 'p', { routing: { bus: {}, enabled: true } });
        expect(cache.connectors.get('to-a')!.routing?.diagnostics.map((d) => d.code)).toContain('blocked');
    });
});

describe('bridges', () => {
    const horizontal = pathFromPoints([
        { x: 0, y: 50 },
        { x: 200, y: 50 }
    ]);
    const vertical = pathFromPoints([
        { x: 100, y: 0 },
        { x: 100, y: 100 }
    ]);

    it('hops a route over a route it properly crosses', () => {
        const bridged = bridgeDiagramRoute(horizontal, [vertical], 5);
        expect(bridged.segments.map((s) => s.kind)).toEqual(['line', 'cubic', 'line']);
        expect(bridged.segments[1].start).toEqual({ x: 95, y: 50 });
        expect(bridged.segments[1].end).toEqual({ x: 105, y: 50 });
    });

    it('does nothing for radius zero, shared endpoints or collinear overlap', () => {
        expect(bridgeDiagramRoute(horizontal, [vertical], 0)).toBe(horizontal);
        const touching = pathFromPoints([
            { x: 100, y: 50 },
            { x: 100, y: 100 }
        ]);
        expect(bridgeDiagramRoute(horizontal, [touching], 5)).toBe(horizontal);
        const overlap = pathFromPoints([
            { x: 20, y: 50 },
            { x: 80, y: 50 }
        ]);
        expect(bridgeDiagramRoute(horizontal, [overlap], 5)).toBe(horizontal);
    });

    it('skips a crossing close to the end, to an obstacle or outside the clip', () => {
        const near = pathFromPoints([
            { x: 3, y: 0 },
            { x: 3, y: 100 }
        ]);
        expect(bridgeDiagramRoute(horizontal, [near], 5)).toBe(horizontal);
        expect(bridgeDiagramRoute(horizontal, [vertical], 5, [{ x: 90, y: 40, width: 20, height: 20 }])).toBe(horizontal);
        expect(
            bridgeDiagramRoute(
                horizontal,
                [vertical],
                5,
                [],
                [
                    { x: 0, y: 0 },
                    { x: 50, y: 0 },
                    { x: 50, y: 100 },
                    { x: 0, y: 100 }
                ]
            )
        ).toBe(horizontal);
    });

    it('bridges the later of two crossing routes in the scene', () => {
        const m = model([node('s1', 0, 100), node('t1', 400, 100), node('s2', 200, -100), node('t2', 200, 300)], [edge('flat', 's1', 't1'), edge('tall', 's2', 't2')]);
        const cache = createDiagramSceneCache(m, 'p', { routing: { enabled: true } });
        const tall = cache.connectors.get('tall')!;
        expect(tall.path.segments.some((s) => s.kind === 'cubic')).toBe(true);
        expect(tall.routingPath!.segments.every((s) => s.kind === 'line')).toBe(true);
        expect(cache.connectors.get('flat')!.path.segments.every((s) => s.kind === 'line')).toBe(true);
        const off = createDiagramSceneCache(m, 'p', { routing: { enabled: true, bridgeRadius: 0 } });
        expect(off.connectors.get('tall')!.path.segments.every((s) => s.kind === 'line')).toBe(true);
    });
});

describe('routing tickets', () => {
    const m = chart();
    const deferred: DiagramSceneOptions = { routing: { enabled: true, deferred: true } };

    it('carries the page, the revisions and a growing generation', () => {
        const cache = createDiagramSceneCache(m, 'p', deferred);
        const one = cache.prepareRouting();
        const two = cache.prepareRouting();
        expect(one.pageId).toBe('p');
        expect(two.generation).toBe(one.generation + 1);
        expect(two.geometryRevision).toBe(cache.revision);
    });

    it('settles under the current ticket and counts the pending work', () => {
        const cache = createDiagramSceneCache(m, 'p', deferred);
        expect(cache.routingWork).toEqual({ routes: 2, bridges: 2 });
        expect(cache.settleRouting(cache.prepareRouting())).toBe(true);
        expect(cache.routingWork).toEqual({ routes: 0, bridges: 0 });
        expect(cache.routingMetrics.batches).toBe(1);
    });

    it('refuses a ticket that was superseded, cancelled or outdated by a change', () => {
        const cache = createDiagramSceneCache(m, 'p', deferred);
        const old = cache.prepareRouting();
        cache.prepareRouting();
        expect(cache.settleRouting(old)).toBe(false);
        const cancelled = cache.prepareRouting();
        cache.cancelRouting(cancelled);
        expect(cache.settleRouting(cancelled)).toBe(false);
        const stale = cache.prepareRouting();
        cache.update({ ...m, nodes: m.nodes.map((n) => (n.id === 'a' ? { ...n, bounds: { ...n.bounds, x: 5 } } : n)) });
        expect(cache.settleRouting(stale)).toBe(false);
        expect(cache.routingPending).toBe(true);
        expect(cache.settleRouting(cache.prepareRouting())).toBe(true);
    });
});
