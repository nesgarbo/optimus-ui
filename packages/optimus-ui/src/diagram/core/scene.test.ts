import { describe, expect, it } from 'vitest';
import type { DiagramConnectorRecord, DiagramModel, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';
import type { DiagramScene } from '@openng/optimus-ui/types/diagram';
import { diagramPaintOrder, createDiagramScene, createDiagramSceneCache, hitTestDiagramScene, queryDiagramRect } from './scene';
import { diagramPathEndTangent, isContinuousDiagramPath } from './routing-path';

const node = (id: string, x: number, y: number, extra: Partial<DiagramNodeRecord> = {}): DiagramNodeRecord => ({ id, pageId: 'p', layerId: 'l', type: 'task', bounds: { x, y, width: 100, height: 50 }, rotation: 0, ports: [], labels: [], ...extra });
const edge = (id: string, source: DiagramConnectorRecord['source'], target: DiagramConnectorRecord['target'], extra: Partial<DiagramConnectorRecord> = {}): DiagramConnectorRecord => ({
    id,
    pageId: 'p',
    layerId: 'l',
    type: 'straight',
    source,
    target,
    waypoints: [],
    labels: [],
    ...extra
});
const model = (nodes: DiagramNodeRecord[], connectors: DiagramConnectorRecord[] = [], layers: DiagramModel['layers'] = [{ id: 'l', pageId: 'p', name: 'L' }]): DiagramModel => ({
    schemaVersion: 1,
    id: 'm',
    pages: [{ id: 'p', name: 'P' }],
    layers,
    nodes,
    connectors
});
const project = (m: DiagramModel, options = {}) => {
    const r = createDiagramScene(m, 'p', options);
    if (!r.ok) throw new Error(JSON.stringify(r.diagnostics));
    return r.value as DiagramScene;
};
const nodeOf = (s: DiagramScene, id: string) => s.nodes.find((n) => n.id === id)!;
const edgeOf = (s: DiagramScene, id: string) => s.connectors.find((c) => c.id === id)!;

describe('nodes', () => {
    it('projects local bounds, transform and world bounds', () => {
        const s = project(model([node('a', 10, 20)]));
        const a = nodeOf(s, 'a');
        expect(a.localBounds).toEqual({ x: 0, y: 0, width: 100, height: 50 });
        expect(a.worldBounds).toEqual({ x: 10, y: 20, width: 100, height: 50 });
        expect(a.sizeSource).toBe('model');
        expect(a.shape).toBe('rectangle');
        expect(a.rotationOrigin).toEqual({ x: 50, y: 25 });
        expect(s.layerIds).toEqual(['l']);
        expect(s.worldBounds).toEqual({ x: 10, y: 20, width: 100, height: 50 });
    });

    it('selects ellipse and diamond from the node type, other shapes from the options', () => {
        const s = project(model([node('e', 0, 0, { type: 'ellipse' }), node('d', 0, 0, { type: 'diamond' }), node('h', 0, 0, { type: 'custom' })]), { shapes: new Map([['h', 'hexagon']]) });
        expect(nodeOf(s, 'e').shape).toBe('ellipse');
        expect(nodeOf(s, 'd').shape).toBe('diamond');
        expect(nodeOf(s, 'h').shape).toBe('hexagon');
        expect(project(model([node('x', 0, 0, { type: 'custom' })])).nodes[0].shape).toBe('rectangle');
    });

    it('rotates around the center and widens the world bounds', () => {
        const s = project(model([node('a', 0, 0, { rotation: 90 })]));
        const w = nodeOf(s, 'a').worldBounds;
        expect(w.x).toBeCloseTo(25, 6);
        expect(w.y).toBeCloseTo(-25, 6);
        expect(w.width).toBeCloseTo(50, 6);
        expect(w.height).toBeCloseTo(100, 6);
    });

    it('honors a rotation origin override', () => {
        const s = project(model([node('a', 0, 0, { rotation: 90 })]), { rotationOrigins: new Map([['a', { x: 0, y: 0 }]]) });
        const w = nodeOf(s, 'a').worldBounds;
        expect(w.x).toBeCloseTo(-50, 6);
        expect(w.y).toBeCloseTo(0, 6);
    });

    it('prefers preview over measurement over the saved size', () => {
        const m = model([node('a', 0, 0)]);
        expect(nodeOf(project(m, { measurements: new Map([['a', { width: 200, height: 80 }]]) }), 'a')).toMatchObject({ sizeSource: 'measurement', localBounds: { width: 200, height: 80 } });
        const previewed = nodeOf(project(m, { measurements: new Map([['a', { width: 200, height: 80 }]]), previews: new Map([['a', { bounds: { x: 5, y: 6, width: 10, height: 10 }, rotation: 0 }]]) }), 'a');
        expect(previewed).toMatchObject({ sizeSource: 'preview', worldBounds: { x: 5, y: 6, width: 10, height: 10 } });
    });

    it('places a child in its rotated parent and sizes a children container', () => {
        const parent = node('parent', 100, 100, { rotation: 90, container: { sizing: 'fixed' } });
        const child = node('child', 10, 0, { parentId: 'parent' });
        const s = project(model([child, parent]));
        const c = nodeOf(s, 'child');
        expect(c.parentId).toBe('parent');
        expect(s.nodes.map((n) => n.id)).toEqual(['parent', 'child']);
        // The parent's x axis points down, so the child's origin is 10 below the parent's rotated top-left corner.
        const origin = { x: c.transform.e, y: c.transform.f };
        const parentOrigin = { x: nodeOf(s, 'parent').transform.e, y: nodeOf(s, 'parent').transform.f };
        expect(origin.x).toBeCloseTo(parentOrigin.x, 6);
        expect(origin.y).toBeCloseTo(parentOrigin.y + 10, 6);
        const sized = project(model([node('box', 0, 0, { container: { sizing: 'children', padding: 8 } }), node('k', 4, 4, { parentId: 'box' })]));
        expect(nodeOf(sized, 'box').localBounds).toMatchObject({ width: 112, height: 62 });
    });

    it('does not clip the children of a container that does not ask for it', () => {
        const s = project(model([node('box', 0, 0, { container: {} }), node('out', 1000, 1000, { parentId: 'box' })]));
        expect(nodeOf(s, 'out').clip).toBeUndefined();
        expect(nodeOf(s, 'out').hidden).toBeUndefined();
    });

    it('clips children to a container and hides those fully outside', () => {
        const s = project(model([node('box', 0, 0, { container: { clip: true } }), node('in', 10, 10, { parentId: 'box' }), node('out', 1000, 1000, { parentId: 'box' })]));
        expect(nodeOf(s, 'in').clip).toHaveLength(4);
        expect(nodeOf(s, 'in').hidden).toBeUndefined();
        expect(nodeOf(s, 'out')).toMatchObject({ hidden: true, hiddenReason: 'clip' });
        expect(s.worldBounds).toEqual({ x: 0, y: 0, width: 110, height: 60 });
    });

    it('hides nodes of a hidden layer and leaves them out of the world bounds', () => {
        const m = model(
            [node('a', 0, 0), node('b', 500, 500, { layerId: 'h' })],
            [],
            [
                { id: 'l', pageId: 'p', name: 'L' },
                { id: 'h', pageId: 'p', name: 'H', visible: false }
            ]
        );
        const s = project(m);
        expect(nodeOf(s, 'b')).toMatchObject({ hidden: true, hiddenReason: 'layer' });
        expect(s.worldBounds).toEqual({ x: 0, y: 0, width: 100, height: 50 });
    });
});

describe('ports', () => {
    const ports = [
        { id: 'fixed', position: { x: 100, y: 25 } },
        { id: 'dyn', position: { x: 0.5, y: 1 }, mode: 'dynamic' as const }
    ];

    it('resolves fixed and dynamic ports in the world', () => {
        const a = nodeOf(project(model([node('a', 10, 20, { ports })])), 'a');
        expect(a.ports[0]).toMatchObject({ id: 'fixed', layoutPosition: { x: 100, y: 25 }, position: { x: 110, y: 45 } });
        expect(a.ports[1].position).toEqual({ x: 60, y: 70 });
    });

    it('lets measured anchors override and keeps the configured layout position', () => {
        const a = nodeOf(project(model([node('a', 0, 0, { ports })]), { portMeasurements: new Map([['a', new Map([['fixed', { x: 90, y: 5 }]])]]) }), 'a');
        expect(a.ports[0].position).toEqual({ x: 90, y: 5 });
        expect(a.ports[0].layoutPosition).toEqual({ x: 100, y: 25 });
    });

    it('follows a measured size for dynamic ports', () => {
        const a = nodeOf(project(model([node('a', 0, 0, { ports })]), { measurements: new Map([['a', { width: 200, height: 100 }]]) }), 'a');
        expect(a.ports[1].position).toEqual({ x: 100, y: 100 });
    });
});

describe('labels', () => {
    it('centers an inside label and reports the clip area', () => {
        const a = nodeOf(project(model([node('a', 0, 0, { labels: [{ id: 't', text: 'Title', position: { x: 0, y: 0 }, layout: 'centered-inside' }] })])), 'a');
        const l = a.labels[0];
        expect(l.layout).toBe('centered-inside');
        expect(l.contentBounds).toEqual({ x: 0, y: 0, width: 100, height: 50 });
        expect(l.worldBounds.x + l.worldBounds.width / 2).toBeCloseTo(50, 6);
        expect(l.worldBounds.y + l.worldBounds.height / 2).toBeCloseTo(25, 6);
        expect(l.measured).toBe(false);
        expect(a.visualBounds).toEqual(a.worldBounds);
    });

    it('anchors by alignment and widens the visual bounds for outside labels', () => {
        const label = { id: 'n', text: 'note', position: { x: 50, y: 70 }, align: 'center' as const, verticalAlign: 'top' as const };
        const a = nodeOf(project(model([node('a', 0, 0, { labels: [label] })])), 'a');
        const l = a.labels[0];
        expect(l.localBounds.y).toBe(70);
        expect(l.localBounds.x + l.localBounds.width / 2).toBeCloseTo(50, 6);
        expect(a.visualBounds.height).toBeGreaterThan(50);
        expect(a.worldBounds.height).toBe(50);
    });

    it('uses supplied metrics and keeps their baseline', () => {
        const label = { id: 'n', text: 'a\nb', position: { x: 0, y: 0 } };
        const a = nodeOf(project(model([node('a', 0, 0, { labels: [label] })]), { labelMeasurements: new Map([['n', { width: 30, height: 40, baseline: 12 }]]) }), 'a');
        expect(a.labels[0]).toMatchObject({ measured: true, baseline: 12, lineHeight: 20, localBounds: { width: 30, height: 40, y: -12 } });
    });

    it('rotates a label around its anchor with the node transform', () => {
        const a = nodeOf(project(model([node('a', 100, 0, { rotation: 90, labels: [{ id: 'n', text: 'x', position: { x: 10, y: 10 }, rotation: 90 }] })])), 'a');
        expect(a.labels[0].transform).not.toEqual(a.transform);
    });

    it('marks layer-stacked labels as overlay and connector labels by default', () => {
        const s = project(
            model(
                [
                    node('a', 0, 0, {
                        labels: [
                            { id: 'own', text: 'o', position: { x: 0, y: 0 } },
                            { id: 'up', text: 'u', position: { x: 0, y: 0 }, stacking: 'layer' }
                        ]
                    }),
                    node('b', 300, 0)
                ],
                [
                    edge(
                        'e',
                        { kind: 'node', nodeId: 'a' },
                        { kind: 'node', nodeId: 'b' },
                        {
                            labels: [
                                { id: 'cl', text: 'c', position: { x: 0, y: 0 }, path: { fraction: 0.5 } },
                                { id: 'co', text: 'c', position: { x: 0, y: 0 }, stacking: 'owner' }
                            ]
                        }
                    )
                ]
            )
        );
        expect(nodeOf(s, 'a').labels.map((l) => !!l.overlay)).toEqual([false, true]);
        expect(edgeOf(s, 'e').labels.map((l) => !!l.overlay)).toEqual([true, false]);
    });

    it('places a connector label along the route by arc length with offsets and tangent rotation', () => {
        const e = edge(
            'e',
            { kind: 'point', point: { x: 0, y: 0 } },
            { kind: 'point', point: { x: 200, y: 0 } },
            {
                labels: [{ id: 'l', text: 'x', position: { x: 0, y: 0 }, align: 'center', verticalAlign: 'middle', path: { fraction: 0.5, offset: 10, rotate: 'tangent' } }]
            }
        );
        const l = edgeOf(project(model([], [e])), 'e').labels[0];
        expect(l.position.x).toBeCloseTo(100, 6);
        expect(l.position.y).toBeCloseTo(10, 6);
        expect(l.transform.a).toBeCloseTo(1, 6);
    });

    it('flips an upright label on a reversed route', () => {
        const e = edge(
            'e',
            { kind: 'point', point: { x: 200, y: 0 } },
            { kind: 'point', point: { x: 0, y: 0 } },
            {
                labels: [
                    { id: 'l', text: 'x', position: { x: 0, y: 0 }, path: { fraction: 0.5, rotate: 'upright' } },
                    { id: 'm', text: 'x', position: { x: 0, y: 0 }, path: { fraction: 0.5, rotate: 'tangent' } }
                ]
            }
        );
        const [upright, tangent] = edgeOf(project(model([], [e])), 'e').labels;
        expect(upright.transform.a).toBeCloseTo(1, 6);
        expect(tangent.transform.a).toBeCloseTo(-1, 6);
    });
});

describe('connectors', () => {
    const a = node('a', 0, 0);
    const b = node('b', 300, 0);

    it('docks body endpoints on the boundary facing the other end', () => {
        const c = edgeOf(project(model([a, b], [edge('e', { kind: 'node', nodeId: 'a' }, { kind: 'node', nodeId: 'b' })])), 'e');
        expect(c.source).toEqual({ x: 100, y: 25 });
        expect(c.target).toEqual({ x: 300, y: 25 });
        expect(c.sourceNodeId).toBe('a');
        expect(c.worldBounds).toEqual({ x: 100, y: 25, width: 200, height: 0 });
    });

    it('docks an ellipse on its curve, not its box', () => {
        const el = node('el', 0, 0, { type: 'ellipse', bounds: { x: 0, y: 0, width: 100, height: 100 } });
        const t = node('t', 300, 300, { bounds: { x: 300, y: 300, width: 10, height: 10 } });
        const c = edgeOf(project(model([el, t], [edge('e', { kind: 'node', nodeId: 'el' }, { kind: 'node', nodeId: 't' })])), 'e');
        expect(Math.hypot(c.source.x - 50, c.source.y - 50)).toBeCloseTo(50, 0);
    });

    it('attaches to a named port and to free points', () => {
        const p = node('p', 0, 0, { ports: [{ id: 'out', position: { x: 100, y: 10 } }] });
        const c = edgeOf(project(model([p], [edge('e', { kind: 'node', nodeId: 'p', portId: 'out' }, { kind: 'point', point: { x: 500, y: 400 } })])), 'e');
        expect(c.source).toEqual({ x: 100, y: 10 });
        expect(c.target).toEqual({ x: 500, y: 400 });
    });

    it('transforms point endpoints and waypoints by the connector parent', () => {
        const parent = node('box', 1000, 1000, { container: {} });
        const c = edgeOf(project(model([parent], [edge('e', { kind: 'point', point: { x: 1, y: 2 } }, { kind: 'point', point: { x: 11, y: 2 } }, { type: 'polyline', parentId: 'box', waypoints: [{ x: 5, y: 9 }] })])), 'e');
        expect(c.source).toEqual({ x: 1001, y: 1002 });
        expect(c.authoredWaypoints).toEqual([{ x: 1005, y: 1009 }]);
        expect(c.path.segments).toHaveLength(2);
    });

    it('draws each saved path type', () => {
        const kinds = ['straight', 'polyline', 'orthogonal', 'bezier'];
        const s = project(
            model(
                [a, b],
                kinds.map((k) => edge(k, { kind: 'node', nodeId: 'a' }, { kind: 'node', nodeId: 'b' }, { type: k }))
            )
        );
        expect(edgeOf(s, 'straight').path.segments).toHaveLength(1);
        expect(edgeOf(s, 'bezier').path.segments[0].kind).toBe('cubic');
        expect(isContinuousDiagramPath(edgeOf(s, 'orthogonal').path)).toBe(true);
        expect(project(model([a, b], [edge('x', { kind: 'node', nodeId: 'a' }, { kind: 'node', nodeId: 'b' }, { type: 'bpmn:flow' })])).connectors[0].path.segments).toHaveLength(1);
    });

    it('uses authored bezier controls and kind overrides', () => {
        const controls = { control1: { x: 150, y: 100 }, control2: { x: 250, y: 100 } };
        const s = project(model([a, b], [edge('e', { kind: 'node', nodeId: 'a' }, { kind: 'node', nodeId: 'b' }, { type: 'bezier', controls })]));
        const seg = edgeOf(s, 'e').path.segments[0];
        expect(seg.kind === 'cubic' && seg.control1).toEqual(controls.control1);
        const forced = project(model([a, b], [edge('e', { kind: 'node', nodeId: 'a' }, { kind: 'node', nodeId: 'b' }, { type: 'bezier' })]), { connectorKinds: new Map([['e', 'straight' as const]]) });
        expect(edgeOf(forced, 'e').path.segments[0].kind).toBe('line');
    });

    it('adds decorators, dash, cap and a midpoint adornment', () => {
        const c = edgeOf(
            project(
                model(
                    [a, b],
                    [
                        edge(
                            'e',
                            { kind: 'node', nodeId: 'a' },
                            { kind: 'node', nodeId: 'b' },
                            {
                                targetDecorator: { kind: 'arrow', size: 10 },
                                sourceDecorator: { kind: 'open-circle', size: 8 },
                                strokeDash: [0, 6],
                                lineCap: 'round',
                                midpointAdornment: {
                                    outline: [
                                        { x: -4, y: -4 },
                                        { x: 4, y: -4 },
                                        { x: 0, y: 4 }
                                    ],
                                    strokes: [],
                                    fill: 'surface'
                                }
                            }
                        )
                    ]
                )
            ),
            'e'
        );
        expect(c.decorations).toHaveLength(2);
        expect(c.decorationStyles).toEqual([{ fill: 'none' }, { fill: 'solid' }]);
        expect(c.strokeDash).toEqual([0, 6]);
        expect(c.lineCap).toBe('round');
        expect(c.midpointAdornment).toMatchObject({ position: { x: 200, y: 25 }, fillRule: 'evenodd', fill: 'surface' });
        expect(c.midpointAdornment!.outline[0]).toEqual({ x: 196, y: 21 });
        expect(c.worldBounds.height).toBeGreaterThanOrEqual(8);
        expect(diagramPathEndTangent(c.path, 'end')).toEqual({ x: 1, y: 0 });
    });

    it('hides a connector with a hidden endpoint or layer', () => {
        const hiddenNode = node('h', 600, 0, { layerId: 'x' });
        const layers = [
            { id: 'l', pageId: 'p', name: 'L' },
            { id: 'x', pageId: 'p', name: 'X', visible: false }
        ];
        const s = project(model([a, hiddenNode], [edge('e', { kind: 'node', nodeId: 'a' }, { kind: 'node', nodeId: 'h' })], layers));
        expect(edgeOf(s, 'e').hidden).toBe(true);
        expect(s.worldBounds).toEqual({ x: 0, y: 0, width: 100, height: 50 });
    });

    it('accepts an external route that agrees with its endpoints and rejects one that does not', () => {
        const m = model([a, b], [edge('e', { kind: 'node', nodeId: 'a' }, { kind: 'node', nodeId: 'b' })]);
        const route = {
            segments: [
                { kind: 'line' as const, start: { x: 100, y: 25 }, end: { x: 200, y: 200 } },
                { kind: 'line' as const, start: { x: 200, y: 200 }, end: { x: 300, y: 25 } }
            ]
        };
        expect(edgeOf(project(m, { routes: new Map([['e', route]]) }), 'e').path.segments).toHaveLength(2);
        const bad = createDiagramScene(m, 'p', { routes: new Map([['e', { segments: [{ kind: 'line' as const, start: { x: 0, y: 0 }, end: { x: 1, y: 1 } }] }]]) });
        expect(bad.ok).toBe(false);
    });
});

describe('obstacle routing in the scene', () => {
    const a = node('a', 0, 0);
    const b = node('b', 400, 0);
    const wall = node('wall', 180, -50, { bounds: { x: 180, y: -50, width: 40, height: 150 } });
    const m = model([a, b, wall], [edge('e', { kind: 'node', nodeId: 'a' }, { kind: 'node', nodeId: 'b' }, { type: 'orthogonal' })]);

    it('leaves orthogonal routes alone unless routing is enabled', () => {
        expect(edgeOf(project(m), 'e').routing).toBeUndefined();
    });

    it('routes around a node that is not an endpoint', () => {
        const c = edgeOf(project(m, { routing: { enabled: true, clearance: 10 } }), 'e');
        expect(c.routing?.status).toBe('settled');
        expect(c.routing?.obstacles).toBe(1);
        expect(c.path.segments.length).toBeGreaterThan(3);
        for (const s of c.path.segments) expect(s.kind === 'line' && (s.start.x === s.end.x || s.start.y === s.end.y)).toBe(true);
    });

    it('does not treat the endpoint nodes or their container as obstacles', () => {
        const withBox = model(
            [node('box', -50, -50, { bounds: { x: -50, y: -50, width: 600, height: 200 }, container: {} }), node('a', 0, 0, { parentId: 'box' }), node('b', 400, 0, { parentId: 'box' })],
            [edge('e', { kind: 'node', nodeId: 'a' }, { kind: 'node', nodeId: 'b' }, { type: 'orthogonal' })]
        );
        const c = edgeOf(project(withBox, { routing: { enabled: true } }), 'e');
        expect(c.routing?.obstacles).toBe(0);
        expect(c.routing?.status).toBe('settled');
    });

    it('defers routing to the host and settles it on request', () => {
        const cache = createDiagramSceneCache(m, 'p', { routing: { enabled: true, deferred: true } });
        expect(cache.routingPending).toBe(true);
        expect(cache.connectors.get('e')!.routing?.status).toBe('provisional');
        const seen: string[][] = [];
        cache.subscribe((change) => seen.push([...change.connectorIds]));
        expect(cache.routingWork.routes).toBe(1);
        expect(cache.settleRouting()).toBe(true);
        expect(seen).toEqual([['e']]);
        expect(cache.routingPending).toBe(false);
        expect(cache.connectors.get('e')!.routing?.status).toBe('settled');
        expect(cache.settleRouting()).toBe(false);
    });
});

describe('validation', () => {
    it('rejects what is not a model, a missing page and dangling references', () => {
        expect(createDiagramScene(null, 'p')).toMatchObject({ ok: false, diagnostics: [{ code: 'invalid-schema' }] });
        expect(createDiagramScene(model([]), 'nope')).toMatchObject({ ok: false, diagnostics: [{ code: 'invalid-reference', path: '/pages' }] });
        const dangling = createDiagramScene(model([node('a', 0, 0)], [edge('e', { kind: 'node', nodeId: 'a' }, { kind: 'node', nodeId: 'ghost' })]), 'p');
        expect(dangling).toMatchObject({ ok: false, diagnostics: [{ code: 'invalid-reference', path: '/connectors/0/target' }] });
    });

    it('rejects non-finite geometry and ownership cycles without echoing values', () => {
        const nan = createDiagramScene(model([node('a', Number.NaN, 0)]), 'p');
        expect(nan).toMatchObject({ ok: false, diagnostics: [{ code: 'invalid-geometry', path: '/nodes/0/bounds' }] });
        expect(JSON.stringify(nan)).not.toContain('NaN');
        const cycle = createDiagramScene(model([node('a', 0, 0, { parentId: 'b' }), node('b', 0, 0, { parentId: 'a' })]), 'p');
        expect(cycle.ok).toBe(false);
    });

    it('projects only the requested page', () => {
        const m = model([node('a', 0, 0), node('z', 0, 0, { pageId: 'other' })]);
        m.pages.push({ id: 'other', name: 'O' });
        expect(project(m).nodes.map((n) => n.id)).toEqual(['a']);
    });
});

describe('paint order and hit testing', () => {
    const a = node('a', 0, 0);
    const b = node('b', 300, 0);
    const m = model([a, b], [edge('e', { kind: 'node', nodeId: 'a' }, { kind: 'node', nodeId: 'b' }, { labels: [{ id: 'cl', text: 'x', position: { x: 0, y: 0 }, path: { fraction: 0.5 } }] })]);
    const s = project(m);

    it('puts each connector just below its highest endpoint by default and above all bodies on request', () => {
        expect(diagramPaintOrder(s, 'below').map((i) => i.id)).toEqual(['a', 'e', 'b', 'cl']);
        expect(diagramPaintOrder(s, 'above').map((i) => i.id)).toEqual(['a', 'b', 'e', 'cl']);
    });

    it('paints a later layer above an earlier one and keeps overlay labels above their layer', () => {
        const layered = project(
            model(
                [a, node('c', 50, 0, { layerId: 'top' })],
                [],
                [
                    { id: 'l', pageId: 'p', name: 'L' },
                    { id: 'top', pageId: 'p', name: 'T' }
                ]
            )
        );
        expect(diagramPaintOrder(layered).map((i) => i.id)).toEqual(['a', 'c']);
        const labelled = project(model([node('n', 0, 0, { labels: [{ id: 'up', text: 'u', position: { x: 0, y: 0 }, stacking: 'layer' }] }), node('o', 0, 0)]));
        expect(diagramPaintOrder(labelled).map((i) => i.id)).toEqual(['n', 'o', 'up']);
    });

    it('returns hits topmost first', () => {
        const overlap = project(model([node('under', 0, 0), node('over', 50, 0)]));
        const hits = hitTestDiagramScene(overlap, { x: 75, y: 25 });
        expect(hits.map((h) => h.id)).toEqual(['over', 'under']);
        expect(hitTestDiagramScene(overlap, { x: 500, y: 500 })).toEqual([]);
    });

    it('hits a connector within tolerance and its label', () => {
        expect(hitTestDiagramScene(s, { x: 200, y: 27 }, { tolerance: 2 }).map((h) => h.kind)).toContain('connector');
        expect(hitTestDiagramScene(s, { x: 200, y: 60 }, { tolerance: 2 }).filter((h) => h.kind === 'connector')).toHaveLength(0);
        const label = edgeOf(s, 'e').labels[0];
        const at = { x: label.worldBounds.x + 1, y: label.worldBounds.y + 1 };
        expect(hitTestDiagramScene(s, at).find((h) => h.kind === 'label')).toMatchObject({ id: 'cl', ownerId: 'e' });
    });

    it('hits ports before anything else, nearest first, and honors the port radius', () => {
        const ported = project(model([node('p', 0, 0, { ports: [{ id: 'o', position: { x: 100, y: 25 } }] })]));
        const near = hitTestDiagramScene(ported, { x: 98, y: 25 }, { portRadius: 6 });
        expect(near[0]).toMatchObject({ kind: 'port', id: 'o', ownerId: 'p' });
        expect(near[1]).toMatchObject({ kind: 'node', id: 'p' });
        expect(hitTestDiagramScene(ported, { x: 98, y: 25 }).some((h) => h.kind === 'port')).toBe(false);
        expect(hitTestDiagramScene(ported, { x: 80, y: 25 }, { portRadius: 6 })[0].kind).toBe('node');
    });

    it('picks a frame by its border and skips hidden entities', () => {
        const framed = project(model([node('f', 0, 0, { frame: true })]));
        expect(hitTestDiagramScene(framed, { x: 50, y: 25 })).toEqual([]);
        expect(hitTestDiagramScene(framed, { x: 0, y: 25 }, { tolerance: 1 })).toHaveLength(1);
        const hidden = project(
            model(
                [node('h', 0, 0, { layerId: 'x' })],
                [],
                [
                    { id: 'l', pageId: 'p', name: 'L' },
                    { id: 'x', pageId: 'p', name: 'X', visible: false }
                ]
            )
        );
        expect(hitTestDiagramScene(hidden, { x: 10, y: 10 })).toEqual([]);
    });

    it('selects by rectangle: contained or touching', () => {
        const rect = { x: -10, y: -10, width: 150, height: 100 };
        expect(queryDiagramRect(s, rect, 'intersect').nodes).toEqual(['a']);
        expect(queryDiagramRect(s, { x: 50, y: 0, width: 400, height: 50 }, 'intersect')).toEqual({ nodes: ['a', 'b'], connectors: ['e'] });
        expect(queryDiagramRect(s, { x: 50, y: 0, width: 400, height: 50 }, 'contain').nodes).toEqual(['b']);
        expect(queryDiagramRect(s, { x: 150, y: 100, width: 10, height: 10 }, 'intersect').connectors).toEqual([]);
    });
});

describe('scene cache', () => {
    const base = model(
        [node('a', 0, 0), node('b', 300, 0), node('far', 5000, 5000)],
        [edge('ab', { kind: 'node', nodeId: 'a' }, { kind: 'node', nodeId: 'b' }), edge('far', { kind: 'point', point: { x: 5000, y: 5000 } }, { kind: 'point', point: { x: 5100, y: 5000 } })]
    );

    it('recomputes only the changed node and the connectors attached to it', () => {
        const cache = createDiagramSceneCache(base, 'p');
        const before = { a: cache.nodes.get('a'), b: cache.nodes.get('b'), far: cache.nodes.get('far'), ab: cache.connectors.get('ab'), farEdge: cache.connectors.get('far') };
        const seen: number[] = [];
        const off = cache.subscribe((c) => seen.push(c.revision));
        const moved = { ...base, nodes: base.nodes.map((n) => (n.id === 'a' ? { ...n, bounds: { ...n.bounds, x: 40 } } : n)) };
        const change = cache.update(moved);
        expect(change.nodeIds).toEqual(['a']);
        expect(change.connectorIds).toEqual(['ab']);
        expect(cache.nodes.get('a')).not.toBe(before.a);
        expect(cache.nodes.get('b')).toBe(before.b);
        expect(cache.nodes.get('far')).toBe(before.far);
        expect(cache.connectors.get('ab')).not.toBe(before.ab);
        expect(cache.connectors.get('far')).toBe(before.farEdge);
        expect(cache.connectors.get('ab')!.source.x).toBe(140);
        expect(seen).toEqual([change.revision]);
        off();
        cache.update(moved);
        expect(seen).toHaveLength(1);
    });

    it('moves descendants with a changed parent', () => {
        const nested = model([node('p', 0, 0, { container: {} }), node('c', 10, 10, { parentId: 'p' })]);
        const cache = createDiagramSceneCache(nested, 'p');
        const change = cache.update({ ...nested, nodes: nested.nodes.map((n) => (n.id === 'p' ? { ...n, bounds: { ...n.bounds, x: 200 } } : n)) });
        expect([...change.nodeIds].sort()).toEqual(['c', 'p']);
        expect(cache.nodes.get('c')!.worldBounds.x).toBe(210);
        expect(cache.descendantIds('p')).toEqual(['c']);
    });

    it('reports removals and drops removed entities from the indexes', () => {
        const cache = createDiagramSceneCache(base, 'p');
        const change = cache.update({ ...base, nodes: base.nodes.filter((n) => n.id !== 'far'), connectors: base.connectors.filter((c) => c.id !== 'far') });
        expect(change.nodeIds).toContain('far');
        expect(change.connectorIds).toContain('far');
        expect(cache.nodes.has('far')).toBe(false);
        expect(cache.counters).toMatchObject({ nodes: 2, connectors: 1 });
        expect(cache.worldBounds).toEqual({ x: 0, y: 0, width: 400, height: 50 });
    });

    it('recomputes a routed connector when an obstacle moves into its way', () => {
        const routed = model([node('a', 0, 0), node('b', 400, 0), node('o', 180, 500)], [edge('e', { kind: 'node', nodeId: 'a' }, { kind: 'node', nodeId: 'b' }, { type: 'orthogonal' })]);
        const cache = createDiagramSceneCache(routed, 'p', { routing: { enabled: true } });
        const before = cache.connectors.get('e')!;
        expect(before.path.segments).toHaveLength(1);
        const change = cache.update({ ...routed, nodes: routed.nodes.map((n) => (n.id === 'o' ? { ...n, bounds: { x: 190, y: -10, width: 20, height: 70 } } : n)) });
        expect(change.connectorIds).toEqual(['e']);
        expect(cache.connectors.get('e')!.path.segments.length).toBeGreaterThan(1);
    });

    it('invalidates and reconfigures', () => {
        const cache = createDiagramSceneCache(base, 'p');
        expect(cache.invalidate(['a']).nodeIds).toContain('a');
        const change = cache.configure({ measurements: new Map([['a', { width: 300, height: 50 }]]) });
        expect(change.nodeIds).toContain('a');
        expect(cache.nodes.get('a')!.sizeSource).toBe('measurement');
        expect(cache.affectedConnectorIds(['a'])).toEqual(['ab']);
    });

    it('answers pick, label pick, region and snap queries', () => {
        const cache = createDiagramSceneCache(
            model(
                [node('under', 0, 0), node('over', 50, 0, { labels: [{ id: 'lab', text: 'hello', position: { x: 0, y: 0 }, layout: 'centered-inside' }] }), node('z', 400, 0)],
                [edge('e', { kind: 'node', nodeId: 'under' }, { kind: 'node', nodeId: 'z' })]
            ),
            'p'
        );
        expect(cache.pick({ x: 75, y: 25 })).toEqual({ kind: 'node', id: 'over' });
        expect(cache.pick({ x: 20, y: 25 })).toEqual({ kind: 'node', id: 'under' });
        expect(cache.pick({ x: 9000, y: 9000 })).toBeNull();
        expect(cache.pickLabel({ x: 100, y: 25 })).toEqual({ ownerId: 'over', labelId: 'lab' });
        expect(cache.pickLabel({ x: 9000, y: 9000 })).toBeNull();
        expect(cache.query({ x: 390, y: 0, width: 5, height: 5 }).nodes.map((n) => n.id)).toEqual([]);
        expect(cache.query({ x: 450, y: 0, width: 5, height: 5 }).nodes.map((n) => n.id)).toEqual(['z']);
        expect(cache.querySnapNodes({ x: -10, y: -10, width: 300, height: 100 }, 10, new Set(['under'])).map((n) => n.id)).toEqual(['over']);
        expect(cache.querySnapNodes({ x: -10, y: -10, width: 600, height: 100 }, 1)).toHaveLength(1);
        expect(cache.orderedIds).toEqual(['under', 'over', 'e', 'z']);
        expect(cache.isVisible('under')).toBe(true);
        expect(cache.isVisible('missing')).toBe(false);
        expect(cache.snapshot()).toBe(cache.snapshot());
        cache.dispose();
        expect(cache.nodes.size).toBe(0);
    });

    it('reports a failing page instead of throwing', () => {
        const cache = createDiagramSceneCache(model([]), 'missing');
        expect(cache.diagnostics[0].code).toBe('invalid-reference');
        expect(cache.snapshot().nodes).toEqual([]);
    });
});
