import { describe, expect, it } from 'vitest';
import type { DiagramModel, DiagramNodeRecord, DiagramScene, DiagramSymbolDefinition } from '@openng/optimus-ui/types/diagram';
import { createDiagramScene } from './scene';
import { createDiagramExportScene, serializeDiagramSvg } from './export-svg';
import { createDiagramSymbolNode, createDiagramSymbolRegistry } from './symbols';
import { applyDiagramSymbolsToExportScene, compileDiagramSymbolPrimitives, diagramSymbolPlacements, diagramSymbolSceneOptions, diagramSymbolShapes, resolveDiagramNodeSymbol } from './symbols-scene';

const def = (extra: Partial<DiagramSymbolDefinition> = {}): DiagramSymbolDefinition => ({
    id: 'app.badge',
    name: 'Badge',
    description: '',
    category: 'App',
    width: 100,
    height: 50,
    boundary: 'ellipse',
    graphics: [
        { key: 'body', kind: 'path', d: 'M 1 1 H 99 V 49 Q 50 60 1 49 Z', fill: 'nodeFill', stroke: 'currentColor', strokeWidth: 2 },
        { key: 'label', kind: 'text', x: 50, y: 30, text: 'B', fontSize: 14, anchor: 'middle', fill: 'currentColor' },
        { key: 'dot', kind: 'ellipse', cx: 10, cy: 10, rx: 4, ry: 4, fill: '#00ff00', transform: { a: 1, b: 0, c: 0, d: 1, e: 5, f: 5 } },
        { key: 'ghost', kind: 'rect', x: 500, y: 500, width: 5, height: 5, fill: '#000' }
    ],
    ports: [{ key: 'in', position: { x: 0, y: 25 }, direction: 'input' }],
    ...extra
});

const model = (nodes: DiagramNodeRecord[]): DiagramModel => ({ schemaVersion: 1, id: 'm', pages: [{ id: 'p', name: 'P' }], layers: [{ id: 'l', pageId: 'p', name: 'L' }], nodes, connectors: [] });
const symbolNode = (id: string, extra: Partial<DiagramNodeRecord> = {}, definition = def()) => ({ ...createDiagramSymbolNode(definition, { id, pageId: 'p', layerId: 'l', bounds: { x: 10, y: 20, width: 200, height: 100 } }), ...extra });
const scene = (m: DiagramModel, symbols: Parameters<typeof diagramSymbolSceneOptions>[1]) => {
    const r = createDiagramScene(m, 'p', diagramSymbolSceneOptions(m, symbols));

    if (!r.ok) throw new Error(JSON.stringify(r.diagnostics));

    return r.value as DiagramScene;
};

const readySymbol = (node: DiagramNodeRecord, symbols: Parameters<typeof resolveDiagramNodeSymbol>[1]) => {
    const r = resolveDiagramNodeSymbol(node, symbols);

    if (r?.status !== 'ready') throw new Error('not ready');

    return r.symbol;
};

describe('resolveDiagramNodeSymbol', () => {
    it('is null for a node without a symbol reference', () => {
        const plain = { id: 'a', pageId: 'p', layerId: 'l', type: 'task', bounds: { x: 0, y: 0, width: 1, height: 1 }, rotation: 0, ports: [], labels: [] } as DiagramNodeRecord;

        expect(resolveDiagramNodeSymbol(plain, new Map())).toBeNull();
    });

    it('reads the registry first and reports unregistered artwork', () => {
        const registry = createDiagramSymbolRegistry();
        const node = symbolNode('n');

        expect(resolveDiagramNodeSymbol(node, registry.snapshot)).toEqual({ status: 'unavailable', id: 'app.badge', reason: 'unregistered' });

        registry.register(def());

        expect(resolveDiagramNodeSymbol(node, registry.snapshot)).toMatchObject({ status: 'ready', source: 'registered' });
    });

    it('falls back to a valid embedded definition that matches the reference id', () => {
        const node = symbolNode('n');
        const embedded = { ...node, extensions: { ...node.extensions, primeuiEmbeddedSymbol: def({ name: 'Embedded' }) as never } };

        expect(resolveDiagramNodeSymbol(embedded, new Map())).toMatchObject({ status: 'ready', source: 'embedded', symbol: { name: 'Embedded' } });

        const mismatched = { ...node, extensions: { ...node.extensions, primeuiEmbeddedSymbol: def({ id: 'app.other' }) as never } };
        const broken = { ...node, extensions: { ...node.extensions, primeuiEmbeddedSymbol: { id: 'app.badge' } as never } };

        expect(resolveDiagramNodeSymbol(mismatched, new Map())).toMatchObject({ status: 'unavailable', reason: 'invalid-definition' });
        expect(resolveDiagramNodeSymbol(broken, new Map())).toMatchObject({ status: 'unavailable', reason: 'invalid-definition' });
    });

    it('prefers registered artwork over embedded and does not fall through on a bad configuration', () => {
        const registry = createDiagramSymbolRegistry();

        registry.register(def({ name: 'Registered' }));

        const node = symbolNode('n');
        const embedded = { ...node, extensions: { ...node.extensions, primeuiEmbeddedSymbol: def({ name: 'Embedded' }) as never } };

        expect(resolveDiagramNodeSymbol(embedded, registry.snapshot)).toMatchObject({ source: 'registered', symbol: { name: 'Registered' } });

        const badConfig = { ...embedded, extensions: { ...embedded.extensions, primeuiSymbol: { id: 'app.badge', config: { fill: 'red' } } as never } };

        expect(resolveDiagramNodeSymbol(badConfig, registry.snapshot)).toEqual({ status: 'unavailable', id: 'app.badge', reason: 'invalid-config' });
    });
});

describe('scene integration', () => {
    it('maps symbol nodes to their boundary and leaves other nodes alone', () => {
        const registry = createDiagramSymbolRegistry();

        registry.register(def());

        const plain = { id: 'a', pageId: 'p', layerId: 'l', type: 'task', bounds: { x: 0, y: 0, width: 1, height: 1 }, rotation: 0, ports: [], labels: [] } as DiagramNodeRecord;
        const m = model([symbolNode('n'), plain, symbolNode('missing', { extensions: { primeuiSymbol: { id: 'app.none' } } })]);

        expect([...diagramSymbolShapes(m, registry.snapshot)]).toEqual([['n', 'ellipse']]);

        const s = scene(m, registry.snapshot);

        expect(s.nodes.find((n) => n.id === 'n')?.shape).toBe('ellipse');
        expect(s.nodes.find((n) => n.id === 'a')?.shape).toBe('rectangle');
        expect(s.nodes.find((n) => n.id === 'missing')?.shape).toBe('rectangle');
    });

    it('lets the base options override a node and keeps the other options', () => {
        const registry = createDiagramSymbolRegistry();

        registry.register(def());

        const m = model([symbolNode('n')]);
        const options = diagramSymbolSceneOptions(m, registry.snapshot, { shapes: new Map([['n', 'hexagon']]), routing: { enabled: false } });

        expect(options.shapes?.get('n')).toBe('hexagon');
        expect(options.routing).toEqual({ enabled: false });
    });

    it('draws the symbol ports where the dynamic fractions put them', () => {
        const registry = createDiagramSymbolRegistry();

        registry.register(def());

        const s = scene(model([symbolNode('n')]), registry.snapshot);

        expect(s.nodes[0].ports[0].position).toEqual({ x: 10, y: 70 });
    });

    it('places the artwork with the rotation and the scale of the node', () => {
        const registry = createDiagramSymbolRegistry();

        registry.register(def());

        const m = model([symbolNode('n', { rotation: 90 }), symbolNode('missing', { extensions: { primeuiSymbol: { id: 'app.none' } } })]);
        const placements = diagramSymbolPlacements(scene(m, registry.snapshot), m, registry.snapshot);
        const ready = placements.find((p) => p.nodeId === 'n')!;

        expect(placements).toHaveLength(2);
        expect(ready.resolution.status).toBe('ready');
        // The intrinsic origin lands on the rotated node origin; a 100x50 viewport on a 200x100 node scales by two.
        expect(Math.hypot(ready.matrix.a, ready.matrix.b)).toBeCloseTo(2, 6);
        expect(placements.find((p) => p.nodeId === 'missing')?.resolution).toMatchObject({ status: 'unavailable', reason: 'unregistered' });
    });
});

describe('export', () => {
    const registry = createDiagramSymbolRegistry();

    registry.register(def());

    it('compiles clipped primitives in the export grammar with theme paints', () => {
        const symbol = readySymbol(symbolNode('n'), registry.snapshot);
        const { primitives } = compileDiagramSymbolPrimitives('n', 'l', symbol, { a: 2, b: 0, c: 0, d: 2, e: 10, f: 20 }, { nodeFill: '#fafafa', nodeStroke: '#101010', fontFamily: 'Inter' });

        // The ghost rect lies outside the viewport and is dropped.
        expect(primitives.map((p) => p.graphic.kind)).toEqual(['path', 'text', 'ellipse']);
        expect(primitives[0].graphic).toMatchObject({ kind: 'path', fill: '#fafafa', stroke: '#101010', strokeWidth: 2, strokeScaling: 'world' });
        expect((primitives[0].graphic as { d: string }).d).toMatch(/^[MLCZ0-9eE.,\s+-]*$/);
        expect(primitives[1].graphic).toMatchObject({ kind: 'text', fill: '#101010', fontFamily: 'Inter', anchor: 'middle' });
        expect(primitives[2].graphic).toMatchObject({ fill: '#00ff00', stroke: 'none' });
        expect(primitives[2].transform).toEqual({ a: 2, b: 0, c: 0, d: 2, e: 20, f: 30 });
        expect(primitives[0].clips[0]).toEqual([
            { x: 10, y: 20 },
            { x: 210, y: 20 },
            { x: 210, y: 120 },
            { x: 10, y: 120 }
        ]);
    });

    it('replaces the boundary primitive of a symbol node in a detached export and serializes it', async () => {
        const m = model([symbolNode('n'), symbolNode('missing', { extensions: { primeuiSymbol: { id: 'app.none' } } })]);
        const result = await createDiagramExportScene(m, { geometry: { modelId: 'm', shapes: Object.fromEntries(diagramSymbolShapes(m, registry.snapshot)) } });

        if (!result.ok) throw new Error('export failed');

        const plain = result.value.pages[0].primitives;
        const applied = applyDiagramSymbolsToExportScene(result.value, m, registry.snapshot);
        const primitives = applied.pages[0].primitives;

        expect(plain.filter((p) => p.ownerId === 'n')).toHaveLength(1);
        expect(primitives.filter((p) => p.ownerId === 'n').map((p) => p.graphic.kind)).toEqual(['path', 'text', 'ellipse']);
        expect(primitives.filter((p) => p.ownerId === 'missing')).toHaveLength(1);

        const svg = serializeDiagramSvg(applied);

        expect(svg.ok).toBe(true);
        expect(svg.ok && svg.value[0].svg).toContain('<text');
        expect(svg.ok && svg.diagnostics.filter((d) => d.severity === 'warning')).toEqual([]);
    });

    it('adds PNG resources once and references them from the image primitive', () => {
        const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
        const image = def({
            graphics: [
                { key: 'a', kind: 'image', x: 0, y: 0, width: 10, height: 10, source: 'data:image/png;base64,' + png },
                { key: 'b', kind: 'image', x: 20, y: 0, width: 10, height: 10, source: 'data:image/png;base64,' + png }
            ]
        });
        const local = createDiagramSymbolRegistry();

        local.register(image);

        const symbol = readySymbol(symbolNode('n', {}, image), local.snapshot);
        const out = compileDiagramSymbolPrimitives('n', 'l', symbol, { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });

        expect(out.resources).toHaveLength(1);
        expect(out.resources[0]).toMatchObject({ kind: 'image', mime: 'image/png', data: png });
        expect(out.primitives.map((p) => (p.graphic as { resource: string }).resource)).toEqual([out.resources[0].id, out.resources[0].id]);
    });

    it('converts quadratic, horizontal and vertical commands exactly', () => {
        const q = def({ graphics: [{ key: 'q', kind: 'path', d: 'M 0 0 H 10 V 10 Q 20 20 30 10 Z', fill: 'none', stroke: 'currentColor' }] });
        const local = createDiagramSymbolRegistry();

        local.register(q);

        const symbol = readySymbol(symbolNode('n', {}, q), local.snapshot);
        const out = compileDiagramSymbolPrimitives('n', 'l', symbol, { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });

        expect((out.primitives[0].graphic as { d: string }).d).toBe('M 0 0 L 10 0 L 10 10 C 16.6667 16.6667 23.3333 16.6667 30 10 Z');
    });
});
