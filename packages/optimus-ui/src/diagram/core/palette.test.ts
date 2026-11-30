import { describe, expect, it, vi } from 'vitest';
import type { DiagramModel, DiagramNodeRecord, DiagramPaletteItem, DiagramPaletteModel, DiagramStore, DiagramSymbolDefinition } from '@openng/optimus-ui/types/diagram';
import { createDiagramBasicLibrary, createDiagramFlowchartLibrary, createDiagramLibraryPalette } from './libraries';
import {
    captureDiagramPaletteItem,
    createDiagramPaletteCollection,
    createDiagramPaletteModel,
    DIAGRAM_PALETTE_LIMITS,
    normalizeDiagramPaletteText,
    parseDiagramPalette,
    planDiagramPaletteInsert,
    prepareDiagramPaletteItem,
    queryDiagramPalette,
    registerDiagramPaletteSymbols,
    serializeDiagramPalette,
    validateDiagramPalette
} from './palette';
import { createDiagramStore } from './store';
import { createDiagramSymbolNode, createDiagramSymbolRegistry } from './symbols';

const box = (id: string, x: number, y: number, extra: Partial<DiagramNodeRecord> = {}): DiagramNodeRecord => ({ id, pageId: 'p', layerId: 'l', type: 'task', bounds: { x, y, width: 100, height: 50 }, rotation: 0, ports: [], labels: [], ...extra });

function makeStore(extra: Partial<DiagramModel> = {}): DiagramStore {
    const result = createDiagramStore({
        schemaVersion: 1,
        id: 'm',
        pages: [{ id: 'p', name: 'P' }],
        layers: [
            { id: 'l', pageId: 'p', name: 'L' },
            { id: 'locked', pageId: 'p', name: 'Locked', locked: true }
        ],
        nodes: [box('container', 500, 400, { container: { sizing: 'fixed' }, bounds: { x: 500, y: 400, width: 400, height: 300 } })],
        connectors: [],
        ...extra
    });

    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));

    return result.value;
}

const palette = (libraries = [createDiagramBasicLibrary(), createDiagramFlowchartLibrary()]) => createDiagramLibraryPalette(libraries, 'test') as unknown as DiagramPaletteModel;
const setup = () => {
    const registry = createDiagramSymbolRegistry();
    const model = palette();

    registerDiagramPaletteSymbols(registry, model);

    return { registry, model, store: makeStore() };
};
const target = { pageId: 'p', layerId: 'l' };
const item = (model: DiagramPaletteModel, id: string) => model.items.find((i) => i.id === id)!;

describe('validate, serialize and parse', () => {
    it('round-trips a palette through JSON', () => {
        const model = palette();
        const text = serializeDiagramPalette(model);
        const back = parseDiagramPalette(text);

        expect(back).toEqual(model);
        expect(Object.isFrozen(back)).toBe(true);
        expect(serializeDiagramPalette(back)).toBe(text);
    });

    it('detaches the validated copy from the input', () => {
        const model = structuredClone(palette());
        const valid = validateDiagramPalette(model);

        model.items[0].name = 'Changed';

        expect(valid.items[0].name).toBe('Rectangle');
    });

    const mutate = (change: (m: Record<string, any>) => void) => {
        const m = structuredClone(palette()) as unknown as Record<string, any>;

        change(m);

        return m;
    };

    it.each([
        ['a non-object', () => 5, /object/],
        ['a wrong format', (m: any) => (m.format = 'x'), /format/],
        ['an unknown version', (m: any) => (m.version = 2), /version/],
        ['an unknown property', (m: any) => (m.extra = 1), /unknown property/],
        ['a bad palette id', (m: any) => (m.id = 'a b'), /\/id/],
        ['an empty name', (m: any) => (m.name = ''), /\/name/],
        ['non-array items', (m: any) => (m.items = {}), /\/items/],
        ['duplicate item IDs', (m: any) => (m.items[1].id = m.items[0].id), /unique/],
        ['an unknown item kind', (m: any) => (m.items[0].kind = 'component'), /kind/],
        ['an unknown item property', (m: any) => (m.items[0].component = 'X'), /unknown property/],
        ['too many keywords', (m: any) => (m.items[0].keywords = new Array(33).fill('a')), /keywords/],
        ['a bad keyword', (m: any) => (m.items[0].keywords = [5]), /keywords\/0/],
        ['a bad symbol id', (m: any) => (m.items[0].symbolId = 'a b'), /symbolId/],
        ['a bad item config', (m: any) => (m.items[0].config = { fill: 'red' }), /config/],
        ['a bad item size', (m: any) => (m.items[0].width = 0), /width/],
        ['a bad definition', (m: any) => (m.symbols[0].width = 0), /symbols\/0\/width/],
        ['duplicate definition IDs', (m: any) => (m.symbols[1].id = m.symbols[0].id), /unique/],
        ['a missing symbols list', (m: any) => delete m.symbols, /symbols/]
    ])('rejects %s', (_, change, message) => {
        const input = typeof change === 'function' && change.length === 0 ? (change as () => unknown)() : mutate(change as (m: Record<string, any>) => void);

        expect(() => validateDiagramPalette(input)).toThrow(message);
    });

    it('enforces the item and definition counts', () => {
        const base = { format: 'primeui.diagram.palette', version: 1, id: 'p', name: 'P', symbols: [] };
        const items = (n: number) => Array.from({ length: n }, (_, i) => ({ kind: 'symbol', id: `i${i}`, name: 'N', description: '', category: 'C', keywords: [], symbolId: 'x' }));

        expect(() => validateDiagramPalette({ ...base, items: items(DIAGRAM_PALETTE_LIMITS.items) })).not.toThrow();
        expect(() => validateDiagramPalette({ ...base, items: items(DIAGRAM_PALETTE_LIMITS.items + 1) })).toThrow(/\/items/);
        expect(() => validateDiagramPalette({ ...base, items: [], symbols: new Array(257).fill({}) })).toThrow(/\/symbols/);
    });

    it('keeps an item whose symbol has no definition: it stays explicit and unavailable', () => {
        const m = validateDiagramPalette({ format: 'primeui.diagram.palette', version: 1, id: 'p', name: 'P', symbols: [], items: [{ kind: 'symbol', id: 'a', name: 'A', description: '', category: 'C', keywords: [], symbolId: 'unknown.symbol' }] });

        expect(m.items).toHaveLength(1);
    });

    it('rejects text that is not JSON, too long or the wrong type', () => {
        expect(() => parseDiagramPalette('{')).toThrow(/not valid JSON/);
        expect(() => parseDiagramPalette('x'.repeat(DIAGRAM_PALETTE_LIMITS.textLength + 1))).toThrow(/too large/);
        expect(() => parseDiagramPalette(5 as never)).toThrow(/string/);
        expect(() => parseDiagramPalette('{"format":"primeui.diagram.palette","version":9}')).toThrow(/version/);
    });

    it('does not execute or interpret anything in the data', () => {
        const hostile = JSON.stringify({ ...palette(), items: [{ ...palette().items[0], keywords: ['__proto__', 'constructor'] }] });

        expect(parseDiagramPalette(hostile).items[0].keywords).toEqual(['__proto__', 'constructor']);
        expect(({} as Record<string, unknown>)['polluted']).toBeUndefined();
    });
});

describe('collection', () => {
    it('validates the initial model and publishes replacements', () => {
        expect(() => createDiagramPaletteCollection({ format: 'nope' })).toThrow();

        const collection = createDiagramPaletteCollection();
        const listener = vi.fn();
        const unsubscribe = collection.subscribe(listener);

        expect(collection.snapshot.items).toEqual([]);

        collection.replace(palette());

        expect(listener).toHaveBeenCalledTimes(1);
        expect(collection.snapshot.items.length).toBeGreaterThan(0);

        unsubscribe();
        collection.replace(palette());

        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('keeps the current palette when a replacement is invalid', () => {
        const collection = createDiagramPaletteCollection(palette());
        const before = collection.snapshot;

        expect(() => collection.replace({ format: 'primeui.diagram.palette', version: 1, id: 'p', name: 'P', items: [{}], symbols: [] })).toThrow();
        expect(collection.snapshot).toBe(before);
    });

    it('removes an item and keeps definitions', () => {
        const collection = createDiagramPaletteCollection(palette());
        const symbols = collection.snapshot.symbols.length;
        const items = collection.snapshot.items.length;
        const listener = vi.fn();

        collection.subscribe(listener);

        expect(collection.remove('basic.rectangle')).toBe(true);
        expect(collection.remove('basic.rectangle')).toBe(false);
        expect(collection.snapshot.items).toHaveLength(items - 1);
        expect(collection.snapshot.symbols).toHaveLength(symbols);
        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('isolates a failing listener and stops after dispose', () => {
        const collection = createDiagramPaletteCollection();
        const ok = vi.fn();

        collection.subscribe(() => {
            throw new Error('x');
        });
        collection.subscribe(ok);
        collection.replace(palette());

        expect(ok).toHaveBeenCalled();

        collection.dispose();

        expect(collection.isDisposed).toBe(true);
        expect(() => collection.replace(palette())).toThrow(/disposed/);
        expect(collection.remove('basic.circle')).toBe(false);
    });
});

describe('queryDiagramPalette', () => {
    const model = palette();

    it('returns everything with stable order and group order', () => {
        const r = queryDiagramPalette(model);

        expect(r.total).toBe(model.items.length);
        expect(r.items.map((i) => i.id)).toEqual(model.items.map((i) => i.id));
        expect(r.groups.map((g) => g.name)).toEqual(['Shapes', 'Arrows', 'Flow', 'Data', 'Connectors', 'Notes']);
        expect(r.categories.find((c) => c.name === 'Shapes')?.count).toBe(11);
    });

    it('matches every word, ignoring case and accents', () => {
        expect(queryDiagramPalette(model, 'DECISION').items.map((i) => i.id)).toEqual(['flowchart.decision']);
        expect(queryDiagramPalette(model, 'rounded rectangle').items.map((i) => i.id)).toEqual(['basic.rounded-rectangle']);
        expect(queryDiagramPalette(model, 'décisión').items).toHaveLength(1);
        expect(queryDiagramPalette(model, 'decision nothing').total).toBe(0);
        expect(queryDiagramPalette(model, '   ').total).toBe(model.items.length);
        expect(queryDiagramPalette(model, 'flowchart').total).toBeGreaterThan(10);
    });

    it('filters by category and counts categories ignoring the filter', () => {
        const r = queryDiagramPalette(model, 'process', 'Flow');

        expect(r.items.map((i) => i.id)).toEqual(['flowchart.process', 'flowchart.predefined-process']);

        const all = queryDiagramPalette(model, 'a', 'Arrows');

        expect(all.items.every((i) => i.category === 'Arrows')).toBe(true);
        expect(all.categories.length).toBeGreaterThan(1);
        expect(queryDiagramPalette(model, '', null).total).toBe(model.items.length);
        expect(queryDiagramPalette(model, '', 'Missing').total).toBe(0);
    });

    it('limits the query length', () => {
        expect(normalizeDiagramPaletteText('x'.repeat(1000))).toHaveLength(256);
        expect(queryDiagramPalette(model, 'x'.repeat(1000)).query).toHaveLength(256);
        expect(queryDiagramPalette(model, 'rectangle' + ' '.repeat(500) + 'zzzz').total).toBe(0);
    });

    describe('paging', () => {
        const many = {
            ...model,
            items: Array.from({ length: 150 }, (_, i) => ({ kind: 'symbol', id: `i${i}`, name: `Item ${i}`, description: '', category: i % 2 ? 'Odd' : 'Even', keywords: [], symbolId: 'x' }) as DiagramPaletteItem),
            symbols: []
        } as DiagramPaletteModel;

        it('shows at most 64 items per page', () => {
            const first = queryDiagramPalette(many);

            expect(first.items).toHaveLength(64);
            expect(first.pagination).toEqual({ page: 1, pageCount: 3, start: 1, end: 64, total: 150, canPrevious: false, canNext: true });

            const last = queryDiagramPalette(many, '', null, 128);

            expect(last.items).toHaveLength(22);
            expect(last.pagination).toMatchObject({ page: 3, start: 129, end: 150, canNext: false, canPrevious: true });
        });

        it('aligns and clamps the offset', () => {
            expect(queryDiagramPalette(many, '', null, 70).offset).toBe(64);
            expect(queryDiagramPalette(many, '', null, 10_000).offset).toBe(128);
            expect(queryDiagramPalette(many, '', null, -5).offset).toBe(0);
            expect(queryDiagramPalette(many, '', null, Number.NaN).offset).toBe(0);
        });

        it('honours a smaller page size but never a larger one', () => {
            expect(queryDiagramPalette(many, '', null, 0, 10).items).toHaveLength(10);
            expect(queryDiagramPalette(many, '', null, 0, 1000).items).toHaveLength(64);
        });

        it('describes an empty result', () => {
            expect(queryDiagramPalette(many, 'zzz').pagination).toEqual({ page: 1, pageCount: 1, start: 0, end: 0, total: 0, canPrevious: false, canNext: false });
        });
    });
});

describe('registerDiagramPaletteSymbols', () => {
    const symbolsOf = (m: DiagramPaletteModel, ids: string[]): DiagramPaletteModel => ({ ...m, symbols: m.symbols.filter((s) => ids.includes(s.id)) });

    it('installs absent definitions and releases them', () => {
        const registry = createDiagramSymbolRegistry();
        const model = symbolsOf(palette(), ['basic.circle', 'basic.cross']);
        const release = registerDiagramPaletteSymbols(registry, model);

        expect(registry.list().map((s) => s.id)).toEqual(['basic.circle', 'basic.cross']);

        release();
        release();

        expect(registry.list()).toEqual([]);
    });

    it('shares leases: the definition leaves with the last release', () => {
        const registry = createDiagramSymbolRegistry();
        const model = symbolsOf(palette(), ['basic.circle']);
        const a = registerDiagramPaletteSymbols(registry, model);
        const b = registerDiagramPaletteSymbols(registry, model);

        a();

        expect(registry.has('basic.circle')).toBe(true);

        b();

        expect(registry.has('basic.circle')).toBe(false);
    });

    it('leaves an identical host definition alone and never removes it', () => {
        const registry = createDiagramSymbolRegistry();
        const model = symbolsOf(palette(), ['basic.circle']);

        registry.register(model.symbols[0]);
        registerDiagramPaletteSymbols(registry, model)();

        expect(registry.has('basic.circle')).toBe(true);
    });

    it('rejects a conflicting definition before changing anything', () => {
        const registry = createDiagramSymbolRegistry();
        const model = symbolsOf(palette(), ['basic.circle', 'basic.cross']);

        registry.register({ ...model.symbols[1], name: 'Host cross' });

        expect(() => registerDiagramPaletteSymbols(registry, model)).toThrow(/conflicts/);
        expect(registry.has('basic.circle')).toBe(false);
        expect(registry.get('basic.cross')?.name).toBe('Host cross');
    });

    it('does not remove a replacement the host registered later', () => {
        const registry = createDiagramSymbolRegistry();
        const model = symbolsOf(palette(), ['basic.circle']);
        const release = registerDiagramPaletteSymbols(registry, model);

        registry.register({ ...model.symbols[0], name: 'Host replacement' });
        release();

        expect(registry.get('basic.circle')?.name).toBe('Host replacement');
    });

    it('treats a lease whose definition the host replaced as host-owned', () => {
        const registry = createDiagramSymbolRegistry();
        const model = symbolsOf(palette(), ['basic.circle']);

        registerDiagramPaletteSymbols(registry, model);
        registry.register({ ...model.symbols[0], name: 'Host replacement' });

        expect(() => registerDiagramPaletteSymbols(registry, model)).toThrow(/conflicts/);
    });
});

describe('prepareDiagramPaletteItem', () => {
    it('builds a one-node fragment and an inert scene for a symbol item', () => {
        const { registry, model } = setup();
        const prepared = prepareDiagramPaletteItem(item(model, 'basic.ellipse'), registry);

        expect(prepared.fragment.document.nodes).toHaveLength(1);
        expect(prepared.fragment.document.nodes[0]).toMatchObject({ type: 'symbol', bounds: { x: 0, y: 0, width: 120, height: 80 } });
        expect(prepared.scene.nodes[0].shape).toBe('ellipse');
        expect(prepared.fragment.selectedIds).toEqual([prepared.fragment.document.nodes[0].id]);
    });

    it('uses the item size and configuration', () => {
        const { registry, model } = setup();
        const custom = { ...item(model, 'basic.rectangle'), width: 300, height: 90, config: { text: 'Hi', fill: '#102030' } } as DiagramPaletteItem;
        const node = prepareDiagramPaletteItem(custom, registry).fragment.document.nodes[0];

        expect(node.bounds).toMatchObject({ width: 300, height: 90 });
        expect(node.extensions).toMatchObject({ primeuiSymbol: { id: 'basic.rectangle', config: { text: 'Hi', fill: '#102030' } } });
    });

    it('throws when the symbol is not registered, and recovers once it is', () => {
        const { model } = setup();
        const empty = createDiagramSymbolRegistry();

        expect(() => prepareDiagramPaletteItem(item(model, 'basic.circle'), empty)).toThrow(/not registered/);

        registerDiagramPaletteSymbols(empty, model);

        expect(() => prepareDiagramPaletteItem(item(model, 'basic.circle'), empty)).not.toThrow();
    });

    it('does not mutate the stored item', () => {
        const { registry, model } = setup();
        const before = JSON.stringify(model);

        prepareDiagramPaletteItem(item(model, 'basic.star'), registry);

        expect(JSON.stringify(model)).toBe(before);
    });
});

describe('planDiagramPaletteInsert', () => {
    it('places the top-left of a symbol at the point with fresh IDs', () => {
        const { registry, model, store } = setup();
        const plan = planDiagramPaletteInsert(item(model, 'basic.rectangle'), registry, store, target, { x: 200, y: 100 });

        if (!plan.ok) throw new Error(JSON.stringify(plan.diagnostics));

        const add = plan.transaction.commands.find((c) => c.kind === 'add' && c.collection === 'nodes') as { record: DiagramNodeRecord };

        expect(add.record.bounds).toEqual({ x: 200, y: 100, width: 120, height: 80 });
        expect(add.record).toMatchObject({ pageId: 'p', layerId: 'l', type: 'symbol' });
        expect(add.record.id).toBe('basic.rectangle-1');
        expect(add.record.ports.map((p) => p.id)).toEqual(['basic.rectangle:top-1', 'basic.rectangle:right-1', 'basic.rectangle:bottom-1', 'basic.rectangle:left-1']);
        expect(plan.createdIds).toEqual(['basic.rectangle-1']);
        expect(plan.selectedIds).toEqual(['basic.rectangle-1']);
        expect(plan.position).toEqual({ x: 200, y: 100 });
        expect(plan.transaction.origin).toEqual({ kind: 'user' });
    });

    it('snaps to the grid and carries the options through', () => {
        const { registry, model, store } = setup();
        const plan = planDiagramPaletteInsert(item(model, 'basic.circle'), registry, store, target, { x: 133, y: 47 }, { gridSize: 20, transactionId: 'tx-1', origin: { kind: 'api' }, baseRevision: 0 });

        if (!plan.ok) throw new Error('plan failed');

        expect(plan.position).toEqual({ x: 140, y: 40 });
        expect(plan.transaction).toMatchObject({ id: 'tx-1', origin: { kind: 'api' }, baseRevision: 0 });
        expect((plan.transaction.commands[0] as { record: DiagramNodeRecord }).record.bounds).toMatchObject({ x: 140, y: 40 });
    });

    it('accepts a model as well as a store, and counter transaction IDs differ', () => {
        const { registry, model, store } = setup();
        const a = planDiagramPaletteInsert(item(model, 'basic.circle'), registry, store.getSnapshot(), target, { x: 0, y: 0 });
        const b = planDiagramPaletteInsert(item(model, 'basic.circle'), registry, store.getSnapshot(), target, { x: 0, y: 0 });

        expect(a.ok && b.ok && a.transaction.id !== b.transaction.id).toBe(true);
    });

    it('commits as one atomic undo step, and a second insertion gets different IDs', () => {
        const { registry, model, store } = setup();
        const insert = () => {
            const plan = planDiagramPaletteInsert(item(model, 'flowchart.decision'), registry, store, target, { x: 10, y: 10 });

            if (!plan.ok) throw new Error('plan failed');

            return store.transact(plan.transaction);
        };
        const first = insert();
        const second = insert();

        expect(first.status).toBe('committed');
        expect(second.status).toBe('committed');

        const ids = store.getSnapshot().nodes.map((n) => n.id);

        expect(ids).toEqual(['container', 'flowchart.decision-1', 'flowchart.decision-2']);

        store.undo('undo-1');

        expect(store.getSnapshot().nodes.map((n) => n.id)).toEqual(['container', 'flowchart.decision-1']);
    });

    it('inserts into a container, relative to it', () => {
        const { registry, model, store } = setup();
        const plan = planDiagramPaletteInsert(item(model, 'basic.circle'), registry, store, { ...target, parentId: 'container' }, { x: 600, y: 450 });

        if (!plan.ok) throw new Error('plan failed');

        const node = (plan.transaction.commands[0] as { record: DiagramNodeRecord }).record;

        expect(node.parentId).toBe('container');
        expect(node.bounds).toMatchObject({ x: 100, y: 50 });
        expect(store.transact(plan.transaction).status).toBe('committed');
    });

    it.each([
        ['an unknown layer', { pageId: 'p', layerId: 'nope' }, { x: 0, y: 0 }],
        ['an unknown page', { pageId: 'nope', layerId: 'l' }, { x: 0, y: 0 }],
        ['an unknown container', { pageId: 'p', layerId: 'l', parentId: 'nope' }, { x: 0, y: 0 }],
        ['a non-finite point', target, { x: Number.NaN, y: 0 }]
    ])('fails without throwing for %s', (_, t, point) => {
        const { registry, model, store } = setup();
        const plan = planDiagramPaletteInsert(item(model, 'basic.circle'), registry, store, t, point);

        expect(plan.ok).toBe(false);
        expect(plan.ok === false && plan.diagnostics.length).toBeGreaterThan(0);
    });

    it('reports an unregistered symbol as a diagnostic', () => {
        const { model, store } = setup();
        const plan = planDiagramPaletteInsert(item(model, 'basic.circle'), createDiagramSymbolRegistry(), store, target, { x: 0, y: 0 });

        expect(plan.ok).toBe(false);
        expect(plan.ok === false && plan.diagnostics[0].message).toMatch(/not registered/);
    });

    it('lets the store reject a locked layer and leaves no partial graph', () => {
        const { registry, model, store } = setup();
        const plan = planDiagramPaletteInsert(item(model, 'basic.circle'), registry, store, { pageId: 'p', layerId: 'locked' }, { x: 0, y: 0 });

        if (!plan.ok) throw new Error('plan failed');

        const before = store.getSnapshot().nodes.length;
        const result = store.transact(plan.transaction);

        // The store, not the plan, owns permissions; whatever it decides must be all or nothing.
        expect(store.getSnapshot().nodes.length).toBe(result.status === 'committed' ? before + 1 : before);
    });
});

describe('captureDiagramPaletteItem', () => {
    const graph = (registry = createDiagramSymbolRegistry()) => {
        const def = createDiagramBasicLibrary().symbols[0];
        const embeddedDef = createDiagramBasicLibrary().symbols[3];

        registry.register(def);

        const a = createDiagramSymbolNode(def, { id: 'a', pageId: 'p', layerId: 'l', bounds: { x: 100, y: 100, width: 120, height: 80 } });
        const b = createDiagramSymbolNode(embeddedDef, { id: 'b', pageId: 'p', layerId: 'l', bounds: { x: 300, y: 120, width: 120, height: 80 } });

        b.extensions = { ...b.extensions, primeuiEmbeddedSymbol: embeddedDef as never };

        const store = makeStore({
            nodes: [a, b, box('outside', 900, 900)],
            connectors: [{ id: 'c', pageId: 'p', layerId: 'l', type: 'straight', source: { kind: 'node', nodeId: 'a', portId: 'a:right' }, target: { kind: 'node', nodeId: 'b', portId: 'b:left' }, waypoints: [], labels: [] }]
        });

        return { registry, store };
    };
    const meta = { id: 'pair', name: 'Pair', description: 'Two linked shapes.', category: 'Saved', keywords: ['pair'] };

    it('captures nodes and their internal connector with the definitions they use', () => {
        const { registry, store } = graph();
        const captured = captureDiagramPaletteItem(store, registry, meta, ['a', 'b']);

        expect(captured.item).toMatchObject({ kind: 'fragment', id: 'pair', category: 'Saved' });
        expect(captured.item.kind === 'fragment' && captured.item.fragment.document.nodes.map((n) => n.id)).toEqual(['a', 'b']);
        expect(captured.item.kind === 'fragment' && captured.item.fragment.document.connectors.map((c) => c.id)).toEqual(['c']);
        expect(captured.symbols.map((s) => s.id).sort()).toEqual(['basic.circle', 'basic.rectangle']);
        expect(Object.isFrozen(captured.item)).toBe(true);
    });

    it('produces an item that validates, prepares and inserts as a graph', () => {
        const { registry, store } = graph();
        const { item: captured, symbols } = captureDiagramPaletteItem(store, registry, meta, ['a', 'b']);
        const model = validateDiagramPalette({ format: 'primeui.diagram.palette', version: 1, id: 'saved', name: 'Saved', items: [captured], symbols });
        const fresh = createDiagramSymbolRegistry();

        registerDiagramPaletteSymbols(fresh, model);

        const plan = planDiagramPaletteInsert(model.items[0], fresh, store, { pageId: 'p', layerId: 'l' }, { x: 500, y: 500 });

        if (!plan.ok) throw new Error(JSON.stringify(plan.diagnostics));

        expect(store.transact(plan.transaction).status).toBe('committed');

        const snapshot = store.getSnapshot();
        const created = snapshot.nodes.filter((n) => plan.createdIds.includes(n.id));

        expect(created).toHaveLength(2);
        expect(snapshot.connectors).toHaveLength(2);
        expect(Math.min(...created.map((n) => n.bounds.x))).toBe(500);
        expect(Math.min(...created.map((n) => n.bounds.y))).toBe(500);
        expect(snapshot.connectors[1].source).toMatchObject({ kind: 'node', nodeId: created[0].id });

        store.undo('u');

        expect(store.getSnapshot().nodes).toHaveLength(snapshot.nodes.length - 2);
        expect(store.getSnapshot().connectors).toHaveLength(1);
    });

    it('survives a JSON round trip of the palette', () => {
        const { registry, store } = graph();
        const { item: captured, symbols } = captureDiagramPaletteItem(store, registry, meta, ['a']);
        const text = serializeDiagramPalette({ format: 'primeui.diagram.palette', version: 1, id: 'saved', name: 'Saved', items: [captured], symbols } as never);

        expect(parseDiagramPalette(text).items[0]).toEqual(captured);
    });

    it('leaves out a definition that is not available and then reports the item unavailable', () => {
        const { store } = graph();
        const empty = createDiagramSymbolRegistry();
        const captured = captureDiagramPaletteItem(store, empty, meta, ['a']);

        expect(captured.symbols).toEqual([]);
        expect(() => prepareDiagramPaletteItem(captured.item, empty)).toThrow(/not registered/);
    });

    it('accepts a model in place of a store and rejects bad input', () => {
        const { registry, store } = graph();

        expect(captureDiagramPaletteItem(store.getSnapshot(), registry, meta, ['a']).item.id).toBe('pair');
        expect(() => captureDiagramPaletteItem(store, registry, meta, [])).toThrow();
        expect(() => captureDiagramPaletteItem(store, registry, meta, ['nope'])).toThrow();
        expect(() => captureDiagramPaletteItem(store, registry, { ...meta, id: 'bad id' }, ['a'])).toThrow(/\/item\/id/);
        expect(() => captureDiagramPaletteItem(store, registry, { ...meta, name: '' }, ['a'])).toThrow(/name/);
    });

    it('rejects a graph over the node limit', () => {
        const { registry } = graph();
        const nodes = Array.from({ length: 65 }, (_, i) => box(`n${i}`, i * 10, 0));
        const store = makeStore({ nodes });

        expect(() =>
            captureDiagramPaletteItem(
                store,
                registry,
                meta,
                nodes.map((n) => n.id)
            )
        ).toThrow(/at most 64 nodes/);
    });
});

describe('createDiagramPaletteModel', () => {
    const make = (extra: Record<string, unknown> = {}) => {
        const registry = createDiagramSymbolRegistry();
        const collection = createDiagramPaletteCollection(palette());
        const store = makeStore();
        const release = registerDiagramPaletteSymbols(registry, collection.snapshot);
        const controller = createDiagramPaletteModel({ collection, registry, store, target: () => ({ pageId: 'p', layerId: 'l' }), center: () => ({ x: 40, y: 60 }), ...extra });

        return { registry, collection, store, controller, release };
    };

    it('starts with everything on the first page, ready', () => {
        const { controller, collection } = make();
        const s = controller.getSnapshot();

        expect(s.query).toBe('');
        expect(s.category).toBeNull();
        expect(s.rows).toHaveLength(collection.snapshot.items.length);
        expect(s.rows.every((r) => !r.disabled && r.scene)).toBe(true);
        expect(s.pagination).toMatchObject({ page: 1, total: collection.snapshot.items.length });
        expect(s.categoryChoices[0]).toEqual({ label: 'All categories', value: '' });
        expect(s.categoryChoices[1]).toEqual({ label: 'Shapes (11)', value: 'Shapes' });
        expect(s.feedback).toMatchObject({ message: 'Ready.', reasons: [], resultReason: '' });
        expect(s.placement.status).toBe('idle');
        expect(s.groups.every((g) => g.expanded)).toBe(true);
    });

    it('returns the same snapshot until something changes and notifies subscribers', () => {
        const { controller } = make();
        const listener = vi.fn();
        const unsubscribe = controller.subscribe(listener);
        const first = controller.getSnapshot();

        expect(controller.getSnapshot()).toBe(first);

        controller.setQuery('star');

        expect(listener).toHaveBeenCalledTimes(1);
        expect(controller.getSnapshot()).not.toBe(first);

        controller.setQuery('star');

        expect(listener).toHaveBeenCalledTimes(1);

        unsubscribe();
        controller.setQuery('x');

        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('searches, keeps the raw query, filters by category and explains an empty result', () => {
        const { controller } = make();

        controller.setQuery('Decision');

        expect(controller.getSnapshot().query).toBe('Decision');
        expect(controller.getSnapshot().rows.map((r) => r.item.id)).toEqual(['flowchart.decision']);

        controller.setQuery('zzz');

        expect(controller.getSnapshot().feedback.message).toMatch(/No palette items match/);

        controller.setQuery('');
        controller.setCategory('Arrows');

        expect(controller.getSnapshot().rows.map((r) => r.item.id)).toEqual(['basic.arrow-right']);

        controller.setCategory('');

        expect(controller.getSnapshot().category).toBeNull();
        expect(controller.getSnapshot().rows.length).toBeGreaterThan(1);
    });

    it('limits the query to 256 characters', () => {
        const { controller } = make();

        controller.setQuery('a'.repeat(400));

        expect(controller.getSnapshot().query).toHaveLength(256);
    });

    it('pages within bounds and resets the page on a new search', () => {
        const items = Array.from({ length: 150 }, (_, i) => ({ kind: 'symbol', id: `i${i}`, name: `Item ${i}`, description: '', category: 'C', keywords: [], symbolId: 'basic.circle' }));
        const { controller } = make({ collection: createDiagramPaletteCollection({ ...palette(), items }) });

        expect(controller.getSnapshot().rows).toHaveLength(64);

        controller.page(1);
        controller.page(1);
        controller.page(1);

        expect(controller.getSnapshot().pagination).toMatchObject({ page: 3, start: 129, end: 150, canNext: false });
        expect(controller.getSnapshot().rows).toHaveLength(22);

        controller.page(-10);

        expect(controller.getSnapshot().pagination.page).toBe(1);

        controller.page(1);
        controller.setQuery('Item 1');

        expect(controller.getSnapshot().offset).toBe(0);
    });

    it('expands and collapses groups, and can start collapsed', () => {
        const { controller } = make();

        expect(controller.isExpanded('Shapes')).toBe(true);

        controller.toggle('Shapes');

        expect(controller.isExpanded('Shapes')).toBe(false);
        expect(controller.isExpanded('Flow')).toBe(true);
        expect(controller.getSnapshot().groups.find((g) => g.name === 'Shapes')?.expanded).toBe(false);

        controller.toggle('Shapes');

        expect(controller.isExpanded('Shapes')).toBe(true);

        const collapsed = make({ collapsedByDefault: true }).controller;

        expect(collapsed.isExpanded('Shapes')).toBe(false);

        collapsed.toggle('Shapes');

        expect(collapsed.isExpanded('Shapes')).toBe(true);
        expect(collapsed.isExpanded('Flow')).toBe(false);
    });

    it('tracks the selected item', () => {
        const { controller } = make();

        controller.select('basic.star');

        expect(controller.getSnapshot().selectedItemId).toBe('basic.star');

        controller.select(null);

        expect(controller.getSnapshot().selectedItemId).toBeNull();
    });

    it('inserts through a preview: begin, update, finish', () => {
        const onInserted = vi.fn();
        const { controller, store } = make({ onInserted, gridSize: 10 });
        const begun = controller.beginPlacement('basic.rectangle');

        expect(begun).toMatchObject({ status: 'preview', itemId: 'basic.rectangle', point: { x: 40, y: 60 } });
        expect(begun.scene?.nodes).toHaveLength(1);

        controller.updatePlacement({ x: 123, y: 87 });

        expect(controller.getSnapshot().placement.point).toEqual({ x: 123, y: 87 });
        expect(controller.getSnapshot().feedback.message).toMatch(/Place the item/);

        const done = controller.finishPlacement();

        expect(done).toMatchObject({ status: 'committed', point: { x: 120, y: 90 }, itemId: 'basic.rectangle' });
        expect(store.getSnapshot().nodes.find((n) => n.id === 'basic.rectangle-1')?.bounds).toMatchObject({ x: 120, y: 90 });
        expect(onInserted).toHaveBeenCalledTimes(1);
        expect(onInserted.mock.calls[0][0].selectedIds).toEqual(['basic.rectangle-1']);
        expect(controller.getSnapshot().feedback.message).toBe('Inserted.');
    });

    it('inserts in one call at an explicit point or the center', () => {
        const { controller, store } = make();

        expect(controller.insert('basic.circle', { x: 5, y: 6 }).status).toBe('committed');
        expect(controller.insert('basic.circle').status).toBe('committed');
        expect(
            store
                .getSnapshot()
                .nodes.slice(1)
                .map((n) => [n.bounds.x, n.bounds.y])
        ).toEqual([
            [5, 6],
            [40, 60]
        ]);
    });

    it('cancels a preview without touching the model', () => {
        const { controller, store } = make();

        controller.beginPlacement('basic.circle');
        controller.cancel('Escape pressed.');

        expect(controller.getSnapshot().placement).toMatchObject({ status: 'cancelled', reason: 'Escape pressed.' });
        expect(controller.getSnapshot().feedback.message).toBe('Escape pressed.');
        expect(controller.finishPlacement().status).toBe('cancelled');
        expect(store.getSnapshot().nodes).toHaveLength(1);
    });

    it('rejects an unknown item', () => {
        const { controller } = make();

        expect(controller.beginPlacement('nope')).toMatchObject({ status: 'rejected', reason: expect.stringMatching(/no longer exists/) });
        expect(controller.getSnapshot().feedback.resultReason).toMatch(/no longer exists/);
    });

    it('marks items unavailable with a reason while a symbol is missing, then recovers', () => {
        const registry = createDiagramSymbolRegistry();
        const collection = createDiagramPaletteCollection(palette([createDiagramBasicLibrary()]));
        const controller = createDiagramPaletteModel({ collection, registry, store: makeStore(), target: () => target });
        const s = controller.getSnapshot();

        expect(s.rows.every((r) => r.disabled && r.scene === null)).toBe(true);
        expect(s.rows[0].reason).toBe('"Rectangle" needs a symbol that is not registered.');
        expect(s.feedback.reasons).toHaveLength(s.rows.length);
        expect(controller.insert('basic.rectangle')).toMatchObject({ status: 'rejected', reason: s.rows[0].reason });

        const listener = vi.fn();

        controller.subscribe(listener);
        registerDiagramPaletteSymbols(registry, collection.snapshot);

        expect(listener).toHaveBeenCalled();
        expect(controller.getSnapshot().rows.every((r) => !r.disabled && r.scene)).toBe(true);
        expect(controller.getSnapshot().feedback.reasons).toEqual([]);
        expect(controller.insert('basic.rectangle').status).toBe('committed');
    });

    it('shows each distinct shared reason once', () => {
        const { controller } = make({ target: () => ({ pageId: 'p', layerId: 'locked' }) });
        const s = controller.getSnapshot();

        expect(s.rows.every((r) => r.disabled)).toBe(true);
        expect(s.feedback.reasons).toEqual(['The destination layer is locked.']);
        expect(s.feedback.message).toBe('The destination layer is locked.');
        expect(s.rows[0].scene).not.toBeNull();
    });

    it.each([
        ['no store', { store: undefined }, /No diagram is connected/],
        ['no target', { target: undefined }, /No insertion target/],
        ['an unknown page', { target: () => ({ pageId: 'x', layerId: 'l' }) }, /page does not exist/],
        ['an unknown layer', { target: () => ({ pageId: 'p', layerId: 'x' }) }, /layer does not exist/],
        ['an unknown container', { target: () => ({ pageId: 'p', layerId: 'l', parentId: 'x' }) }, /container does not exist/]
    ])('explains %s', (_, extra, reason) => {
        const { controller } = make(extra);

        expect(controller.getSnapshot().rows[0].reason).toMatch(reason);
        expect(controller.beginPlacement('basic.circle').status).toBe('rejected');
    });

    it('re-reads the destination after refresh', () => {
        let layer = 'locked';
        const { controller } = make({ target: () => ({ pageId: 'p', layerId: layer }) });

        expect(controller.getSnapshot().rows[0].disabled).toBe(true);

        layer = 'l';
        controller.refresh();

        expect(controller.getSnapshot().rows[0].disabled).toBe(false);
    });

    it('cancels a preview when its item is removed or the symbol vanishes', () => {
        const a = make();

        a.controller.beginPlacement('basic.circle');
        a.collection.remove('basic.circle');

        expect(a.controller.getSnapshot().placement).toMatchObject({ status: 'cancelled', reason: expect.stringMatching(/no longer exists/) });

        const b = make();

        b.controller.beginPlacement('basic.circle');
        b.registry.unregister('basic.circle');

        expect(b.controller.getSnapshot().placement).toMatchObject({ status: 'cancelled', reason: expect.stringMatching(/unavailable/) });
        expect(b.controller.finishPlacement().status).toBe('cancelled');
    });

    it('reports a store rejection or a stale revision as the placement reason', () => {
        const { controller, store } = make();
        const real = store.transact.bind(store);

        controller.beginPlacement('basic.circle');
        vi.spyOn(store, 'transact').mockImplementationOnce((tx) => ({ status: 'rejected', transactionId: tx.id, revision: 0, diagnostics: [{ code: 'proposal-rejected', path: '', message: 'Blocked by policy.' }] }));

        expect(controller.finishPlacement()).toMatchObject({ status: 'rejected', reason: 'Blocked by policy.' });
        expect(controller.getSnapshot().feedback.resultReason).toBe('Blocked by policy.');

        controller.beginPlacement('basic.circle');
        vi.spyOn(store, 'transact').mockImplementationOnce((tx) => ({ status: 'pending', transactionId: tx.id, revision: 0, diagnostics: [] }));

        expect(controller.finishPlacement().status).toBe('pending');

        controller.beginPlacement('basic.circle');
        vi.spyOn(store, 'transact').mockImplementationOnce((tx) => ({ status: 'stale', transactionId: tx.id, revision: 0, diagnostics: [] }));

        expect(controller.finishPlacement()).toMatchObject({ status: 'rejected', reason: expect.stringMatching(/changed meanwhile/) });

        controller.beginPlacement('basic.circle');
        vi.spyOn(store, 'transact').mockImplementationOnce((tx) => ({ status: 'cancelled', transactionId: tx.id, revision: 0, diagnostics: [] }));

        expect(controller.finishPlacement().status).toBe('cancelled');
        expect(real).toBeTypeOf('function');
    });

    it('follows collection replacement and drops stale scenes', () => {
        const { controller, collection } = make();
        const first = controller.getSnapshot().rows[0].scene;

        collection.replace(palette([createDiagramBasicLibrary()]));

        expect(controller.getSnapshot().rows).toHaveLength(createDiagramBasicLibrary().symbols.length);
        expect(controller.getSnapshot().rows[0].scene).not.toBe(first);
    });

    it('stops reacting after dispose', () => {
        const { controller, collection, registry } = make();
        const listener = vi.fn();

        controller.subscribe(listener);
        controller.dispose();
        controller.dispose();
        collection.replace(palette());
        registry.unregister('basic.circle');
        controller.setQuery('x');

        expect(listener).not.toHaveBeenCalled();
        expect(controller.beginPlacement('basic.circle').status).not.toBe('preview');
    });

    it('isolates a failing subscriber', () => {
        const { controller } = make();
        const ok = vi.fn();

        controller.subscribe(() => {
            throw new Error('x');
        });
        controller.subscribe(ok);
        controller.setQuery('a');

        expect(ok).toHaveBeenCalled();
    });

    it('handles a graph item from a captured selection end to end', () => {
        const { registry, collection, store, controller } = make();
        const a = createDiagramSymbolNode(registry.get('basic.circle')!, { id: 'ca', pageId: 'p', layerId: 'l', bounds: { x: 0, y: 0, width: 80, height: 80 } });

        store.transact({ id: 'seed', origin: { kind: 'api' }, commands: [{ kind: 'add', collection: 'nodes', record: a }] });

        const captured = captureDiagramPaletteItem(store, registry, { id: 'saved', name: 'Saved circle', description: '', category: 'Saved', keywords: [] }, ['ca']);

        collection.replace({ ...collection.snapshot, items: [...collection.snapshot.items, captured.item], symbols: collection.snapshot.symbols });
        controller.setCategory('Saved');

        expect(controller.getSnapshot().rows.map((r) => r.item.id)).toEqual(['saved']);
        expect(controller.insert('saved', { x: 300, y: 300 }).status).toBe('committed');
        expect(store.getSnapshot().nodes.some((n) => n.bounds.x === 300 && n.bounds.y === 300)).toBe(true);
    });

    it('shares the registry snapshot identity with the scene hook', () => {
        const { registry } = make();
        const before = registry.snapshot;

        registry.register({ ...(registry.get('basic.circle') as DiagramSymbolDefinition), name: 'Renamed circle' });

        expect(registry.snapshot).not.toBe(before);
    });
});
