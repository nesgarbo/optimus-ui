import { describe, expect, it, vi } from 'vitest';
import type { DiagramNodeRecord, DiagramSymbolDefinition } from '@openng/optimus-ui/types/diagram';
import {
    createDiagramSymbolNode,
    createDiagramSymbolRegistry,
    diagnoseDiagramSymbol,
    diagramSymbolReference,
    DIAGRAM_SYMBOL_LIMITS,
    importDiagramSymbolSvg,
    isDiagramSymbolPaint,
    normalizeDiagramSymbolPath,
    resolveDiagramSymbol,
    validateDiagramSymbol,
    validateDiagramSymbolImage
} from './symbols';
import { normalizeDiagramModel } from './model';

const ticket = (extra: Partial<DiagramSymbolDefinition> = {}): DiagramSymbolDefinition => ({
    id: 'app.ticket',
    name: 'Ticket',
    description: 'A ticket.',
    category: 'Application',
    width: 120,
    height: 80,
    boundary: 'rectangle',
    graphics: [
        { key: 'body', kind: 'path', d: 'M 1 1 L 119 1 L 119 79 L 1 79 Z', fill: 'nodeFill', stroke: 'currentColor', strokeWidth: 2 },
        { key: 'title', kind: 'text', x: 60, y: 40, text: 'Ticket', fontSize: 16, anchor: 'middle', fill: 'currentColor', stroke: 'none' },
        { key: 'seal', kind: 'ellipse', cx: 88, cy: 18, rx: 7, ry: 5, fill: '#ff0000', stroke: 'none', opacity: 0.6, transform: { a: 1, b: 0, c: 0.15, d: 1, e: 0, f: 0 } }
    ],
    ports: [
        { key: 'in', position: { x: 0, y: 40 }, direction: 'input' },
        { key: 'out', position: { x: 120, y: 40 }, direction: 'output' }
    ],
    ...extra
});

const referenced = (node: DiagramNodeRecord, definition: DiagramSymbolDefinition) => resolveDiagramSymbol(node, definition);

// A real 1x1 PNG.
const PNG_1X1 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

const CRC_TABLE = (() => {
    const t: number[] = [];

    for (let n = 0; n < 256; n++) {
        let c = n;

        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;

        t.push(c >>> 0);
    }

    return t;
})();

function crc(bytes: number[]): number {
    let c = 0xffffffff;

    for (const b of bytes) c = CRC_TABLE[(c ^ b) & 255] ^ (c >>> 8);

    return (c ^ 0xffffffff) >>> 0;
}

const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];

function chunk(type: string, data: number[]): number[] {
    const body = [...type].map((c) => c.charCodeAt(0)).concat(data);

    return [...u32(data.length), ...body, ...u32(crc(body))];
}

const ihdr = (w: number, h: number, depth = 8, color = 6, interlace = 0) => chunk('IHDR', [...u32(w), ...u32(h), depth, color, 0, 0, interlace]);

function png(...chunks: number[][]): string {
    const bytes = chunks.reduce((all, c) => all.concat(c), [137, 80, 78, 71, 13, 10, 26, 10]);

    let binary = '';

    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.slice(i, i + 8192));

    return 'data:image/png;base64,' + btoa(binary);
}

describe('normalizeDiagramSymbolPath', () => {
    it('writes explicit absolute commands separated by single spaces', () => {
        expect(normalizeDiagramSymbolPath('M1,1L119 1  H 5 V7 C1 2 3 4 5 6 Q 1 2 3 4 Z')).toBe('M 1 1 L 119 1 H 5 V 7 C 1 2 3 4 5 6 Q 1 2 3 4 Z');
        expect(normalizeDiagramSymbolPath('M 0.12345 -3.5e1')).toBe('M 0.1235 -35');
    });

    it.each([
        ['relative commands', 'm 1 1 l 2 2'],
        ['arcs', 'M 1 1 A 2 2 0 0 1 3 3'],
        ['implicit repetition', 'M 1 1 2 2'],
        ['a missing start', 'L 1 1'],
        ['a missing coordinate', 'M 1'],
        ['a stray token', 'M 1 1 # 2'],
        ['an empty path', '   '],
        ['an out of range coordinate', 'M 1 99999'],
        ['a number after Z', 'M 1 1 Z 5']
    ])('rejects %s', (_, d) => {
        expect(() => normalizeDiagramSymbolPath(d)).toThrow();
    });

    it('enforces the length and command limits', () => {
        expect(() => normalizeDiagramSymbolPath('M 1 1 ' + 'L 1 1 '.repeat(1024))).toThrow(/too many commands/);
        expect(() => normalizeDiagramSymbolPath('M 1 1 ' + ' '.repeat(DIAGRAM_SYMBOL_LIMITS.pathLength))).toThrow(/too long/);
        expect(normalizeDiagramSymbolPath('M 1 1 ' + 'L 1 1 '.repeat(1023))).toContain('L 1 1');
    });
});

describe('validateDiagramSymbolImage', () => {
    it('accepts a real PNG and a structurally valid synthetic one', () => {
        expect(validateDiagramSymbolImage(PNG_1X1)).toBe(PNG_1X1);
        expect(validateDiagramSymbolImage(png(ihdr(2, 2), chunk('IDAT', [1, 2, 3]), chunk('IEND', [])))).toContain('base64');
        expect(validateDiagramSymbolImage(png(ihdr(2, 2, 8, 3), chunk('PLTE', [0, 0, 0, 255, 255, 255]), chunk('tRNS', [0]), chunk('IDAT', [1]), chunk('IEND', [])))).toContain('base64');
    });

    it.each([
        ['a remote URL', 'https://example.com/a.png'],
        ['an SVG data URL', 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='],
        ['a JPEG data URL', 'data:image/jpeg;base64,AAAA'],
        ['invalid base64', 'data:image/png;base64,@@@@'],
        ['non PNG bytes', 'data:image/png;base64,' + btoa('x'.repeat(60))],
        ['a damaged checksum', PNG_1X1.replace('AChwGA', 'ACiwGA')],
        ['a missing IEND', png(ihdr(1, 1), chunk('IDAT', [1]), chunk('tEXt', [65]))],
        ['an unsupported chunk', png(ihdr(1, 1), chunk('tEXt', [65, 0, 66]), chunk('IDAT', [1]), chunk('IEND', []))],
        ['an animated PNG', png(ihdr(1, 1), chunk('acTL', [0, 0, 0, 1, 0, 0, 0, 0]), chunk('IDAT', [1]), chunk('IEND', []))],
        ['interlacing', png(ihdr(1, 1, 8, 6, 1), chunk('IDAT', [1]), chunk('IEND', []))],
        ['too many pixels', png(ihdr(4096, 1025), chunk('IDAT', [1]), chunk('IEND', []))],
        ['an invalid depth', png(ihdr(1, 1, 3, 6), chunk('IDAT', [1]), chunk('IEND', []))],
        ['no image data', png(ihdr(1, 1), chunk('IEND', []))],
        ['an indexed image without palette', png(ihdr(1, 1, 8, 3), chunk('IDAT', [1]), chunk('IEND', []))],
        ['data after IEND', png(ihdr(1, 1), chunk('IDAT', [1]), chunk('IEND', []), chunk('IDAT', [1]))],
        ['split image data', png(ihdr(1, 1), chunk('IDAT', [1]), chunk('tRNS', [0]), chunk('IDAT', [1]), chunk('IEND', []))],
        ['not starting with IHDR', png(chunk('IDAT', [1]), chunk('IEND', []))],
        ['a non-string', 5 as never]
    ])('rejects %s', (_, source) => {
        expect(() => validateDiagramSymbolImage(source)).toThrow();
    });

    it('rejects an image over the byte limit', () => {
        const big = png(ihdr(2, 2), chunk('IDAT', new Array(DIAGRAM_SYMBOL_LIMITS.pngBytes).fill(0)), chunk('IEND', []));

        expect(() => validateDiagramSymbolImage(big)).toThrow(/size limit/);
    });
});

describe('validateDiagramSymbol', () => {
    it('returns a frozen normalized copy', () => {
        const input = ticket();
        const out = validateDiagramSymbol({ ...input, graphics: [{ key: 'p', kind: 'path', d: 'M1,1 L5,5' }], ports: [] });

        expect(Object.isFrozen(out)).toBe(true);
        expect(Object.isFrozen(out.graphics[0])).toBe(true);
        expect((out.graphics[0] as { d: string }).d).toBe('M 1 1 L 5 5');
        expect(validateDiagramSymbol(input)).toEqual(input);
    });

    it('accepts the paint vocabulary and an embedded PNG', () => {
        for (const p of ['nodeFill', 'currentColor', 'none', 'transparent', '#abc', '#aabbcc', '#aabbccdd']) expect(isDiagramSymbolPaint(p)).toBe(true);

        const def = ticket({ graphics: [{ key: 'img', kind: 'image', x: 0, y: 0, width: 10, height: 10, source: PNG_1X1 }] });

        expect(diagnoseDiagramSymbol(def).ok).toBe(true);
    });

    const bad: [string, (d: Record<string, unknown>) => void, string][] = [
        ['an unknown property', (d) => (d['extra'] = 1), '/extra'],
        ['an invalid id', (d) => (d['id'] = 'has space'), '/id'],
        ['a zero width', (d) => (d['width'] = 0), '/width'],
        ['a huge height', (d) => (d['height'] = 5000), '/height'],
        ['an empty name', (d) => (d['name'] = ' '), '/name'],
        ['a bad boundary', (d) => (d['boundary'] = 'a b'), '/boundary'],
        ['css paint', (d) => ((d['graphics'] as Record<string, unknown>[])[0]['fill'] = 'url(#x)'), '/graphics/0/fill'],
        ['a named color', (d) => ((d['graphics'] as Record<string, unknown>[])[0]['stroke'] = 'red'), '/graphics/0/stroke'],
        ['a duplicate graphic key', (d) => ((d['graphics'] as Record<string, unknown>[])[1]['key'] = 'body'), '/graphics/1/key'],
        ['a bad graphic key', (d) => ((d['graphics'] as Record<string, unknown>[])[1]['key'] = '1 2'), '/graphics/1/key'],
        ['an unknown kind', (d) => ((d['graphics'] as Record<string, unknown>[])[0]['kind'] = 'script'), '/graphics/0'],
        ['a relative path', (d) => ((d['graphics'] as Record<string, unknown>[])[0]['d'] = 'm 1 1 l 2 2'), '/graphics/0/d'],
        ['a non-finite coordinate', (d) => ((d['graphics'] as Record<string, unknown>[])[2]['cx'] = Number.NaN), '/graphics/2/cx'],
        ['a bad opacity', (d) => ((d['graphics'] as Record<string, unknown>[])[2]['opacity'] = 2), '/graphics/2/opacity'],
        ['a zero dash', (d) => ((d['graphics'] as Record<string, unknown>[])[0]['strokeDash'] = [0, 0]), '/graphics/0/strokeDash'],
        ['a bad matrix', (d) => ((d['graphics'] as Record<string, unknown>[])[2]['transform'] = { a: 1 }), '/graphics/2/transform/b'],
        ['control characters in text', (d) => ((d['graphics'] as Record<string, unknown>[])[1]['text'] = 'a\u0000b'), '/graphics/1/text'],
        ['a zero font size', (d) => ((d['graphics'] as Record<string, unknown>[])[1]['fontSize'] = 0), '/graphics/1/fontSize'],
        ['a bad anchor', (d) => ((d['graphics'] as Record<string, unknown>[])[1]['anchor'] = 'left'), '/graphics/1/anchor'],
        ['a remote image', (d) => ((d['graphics'] as unknown[])[0] = { key: 'i', kind: 'image', x: 0, y: 0, width: 1, height: 1, source: 'https://x/y.png' }), '/graphics/0/source'],
        ['a port outside the viewport', (d) => ((d['ports'] as Record<string, unknown>[])[1]['position'] = { x: 121, y: 0 }), '/ports/1/position/x'],
        ['a duplicate port key', (d) => ((d['ports'] as Record<string, unknown>[])[1]['key'] = 'in'), '/ports/1/key'],
        ['a bad direction', (d) => ((d['ports'] as Record<string, unknown>[])[0]['direction'] = 'in'), '/ports/0/direction']
    ];

    it.each(bad)('rejects %s with a pointer and no echoed value', (_, change, path) => {
        const input = structuredClone(ticket()) as unknown as Record<string, unknown>;

        change(input);

        const result = diagnoseDiagramSymbol(input);

        expect(result.ok).toBe(false);

        if (!result.ok) {
            expect(result.diagnostics.some((d) => d.path === path)).toBe(true);
            expect(JSON.stringify(result.diagnostics)).not.toMatch(/has space|url\(#x\)|a\\u0000b/);
        }
    });

    it('enforces the graphics and ports counts', () => {
        const many = (n: number) => Array.from({ length: n }, (_, i) => ({ key: `r${i}`, kind: 'rect' as const, x: 0, y: 0, width: 1, height: 1 }));

        expect(diagnoseDiagramSymbol(ticket({ graphics: many(256) })).ok).toBe(true);
        expect(diagnoseDiagramSymbol(ticket({ graphics: many(257) })).ok).toBe(false);
        expect(diagnoseDiagramSymbol(ticket({ ports: Array.from({ length: 65 }, (_, i) => ({ key: `p${i}`, position: { x: 0, y: 0 } })) })).ok).toBe(false);
    });

    it('rejects non-objects and throws a readable error from validateDiagramSymbol', () => {
        expect(diagnoseDiagramSymbol(null).ok).toBe(false);
        expect(() => validateDiagramSymbol({ ...ticket(), width: -1 })).toThrow(/\/width/);
    });
});

describe('createDiagramSymbolNode', () => {
    const create = (extra = {}) => createDiagramSymbolNode(ticket(), { id: 'n1', pageId: 'p', layerId: 'l', bounds: { x: 10, y: 20, width: 240, height: 160 }, ...extra });

    it('builds a symbol node with a reference and dynamic ports', () => {
        const node = create({ config: { fill: '#112233', note: 'kept' }, data: { title: 'T' }, rotation: 15 });

        expect(node.type).toBe('symbol');
        expect(node.rotation).toBe(15);
        expect(node.extensions).toEqual({ primeuiSymbol: { id: 'app.ticket', config: { fill: '#112233', note: 'kept' } } });
        expect(node.data).toEqual({ title: 'T' });
        expect(node.ports).toEqual([
            { id: 'n1:in', position: { x: 0, y: 0.5 }, mode: 'dynamic', direction: 'in', extensions: { primeuiSymbolPort: 'in' } },
            { id: 'n1:out', position: { x: 1, y: 0.5 }, mode: 'dynamic', direction: 'out', extensions: { primeuiSymbolPort: 'out' } }
        ]);
    });

    it('produces a record the model accepts', () => {
        const node = create();
        const model = normalizeDiagramModel({ schemaVersion: 1, id: 'm', pages: [{ id: 'p', name: 'P' }], layers: [{ id: 'l', pageId: 'p', name: 'L' }], nodes: [node], connectors: [] });

        expect(model.ok).toBe(true);
    });

    it('sets the parent only when given and does not alias the config', () => {
        const config = { text: 'x' };
        const node = create({ parentId: 'c', config });

        expect(node.parentId).toBe('c');

        config.text = 'changed';

        expect((node.extensions as { primeuiSymbol: { config: { text: string } } }).primeuiSymbol.config.text).toBe('x');
        expect(create().parentId).toBeUndefined();
    });

    it.each([
        ['an invalid id', { id: 'a b' }],
        ['an invalid page', { pageId: '' }],
        ['a zero size', { bounds: { x: 0, y: 0, width: 0, height: 10 } }],
        ['a non-finite position', { bounds: { x: Number.NaN, y: 0, width: 1, height: 1 } }],
        ['a bad paint in the config', { config: { fill: 'red' } }],
        ['a bad text in the config', { config: { text: 5 } }],
        ['a non-JSON config', { config: { f: () => 1 } }],
        ['a non-finite rotation', { rotation: Infinity }],
        ['an id too long for port ids', { id: 'x'.repeat(126) }]
    ])('throws for %s', (_, extra) => {
        expect(() => create(extra)).toThrow();
    });

    it('throws for an invalid definition', () => {
        expect(() => createDiagramSymbolNode({ ...ticket(), width: 0 }, { id: 'n', pageId: 'p', layerId: 'l', bounds: { x: 0, y: 0, width: 1, height: 1 } })).toThrow();
    });
});

describe('diagramSymbolReference', () => {
    const withExt = (extensions: unknown) => ({ id: 'n', pageId: 'p', layerId: 'l', type: 'symbol', bounds: { x: 0, y: 0, width: 1, height: 1 }, rotation: 0, ports: [], labels: [], extensions }) as unknown as DiagramNodeRecord;

    it('reads a valid reference and drops malformed ones', () => {
        expect(diagramSymbolReference(withExt({ primeuiSymbol: { id: 'a.b', config: { fill: '#fff' } } }))).toEqual({ id: 'a.b', config: { fill: '#fff' } });
        expect(diagramSymbolReference(withExt({ primeuiSymbol: { id: 'a.b' } }))).toEqual({ id: 'a.b' });
        expect(diagramSymbolReference(withExt({ primeuiSymbol: { id: 'a b' } }))).toBeNull();
        expect(diagramSymbolReference(withExt({ primeuiSymbol: { id: 'a', config: [] } }))).toBeNull();
        expect(diagramSymbolReference(withExt({ primeuiSymbol: 'a' }))).toBeNull();
        expect(diagramSymbolReference(withExt(undefined))).toBeNull();
    });
});

describe('resolveDiagramSymbol', () => {
    const nodeWith = (config?: Record<string, unknown>) => createDiagramSymbolNode(ticket(), { id: 'n1', pageId: 'p', layerId: 'l', bounds: { x: 0, y: 0, width: 240, height: 40 }, ...(config ? { config: config as never } : {}) });

    it('keeps theme tokens when no override exists and reports scale and ports', () => {
        const r = referenced(nodeWith(), ticket());

        expect(r.scale).toEqual({ x: 2, y: 0.5 });
        expect(r.boundaryPolicy).toBe('conservative');
        expect(r.clip).toBe(true);
        expect(r.graphics[0]).toMatchObject({ fill: 'nodeFill', stroke: 'currentColor' });
        expect(r.ports).toEqual([
            { id: 'n1:in', key: 'in', position: { x: 0, y: 40 }, direction: 'input' },
            { id: 'n1:out', key: 'out', position: { x: 120, y: 40 }, direction: 'output' }
        ]);
    });

    it('applies fill, stroke and text overrides to tokens only, leaving explicit hex paints alone', () => {
        const r = referenced(nodeWith({ fill: '#101010', stroke: '#202020', text: 'Hi' }), ticket());

        expect(r.graphics[0]).toMatchObject({ fill: '#101010', stroke: '#202020' });
        expect(r.graphics[1]).toMatchObject({ text: 'Hi', fill: '#202020' });
        expect(r.graphics[2]).toMatchObject({ fill: '#ff0000' });
    });

    it('does not mutate the definition and freezes the result', () => {
        const def = validateDiagramSymbol(ticket());
        const r = resolveDiagramSymbol(nodeWith({ text: 'Z' }), def);

        expect((def.graphics[1] as { text: string }).text).toBe('Ticket');
        expect(Object.isFrozen(r)).toBe(true);
    });

    it('throws for a missing, mismatched or invalid reference', () => {
        const node = nodeWith();

        expect(() => resolveDiagramSymbol({ ...node, extensions: {} }, ticket())).toThrow(/no valid symbol reference/);
        expect(() => resolveDiagramSymbol(node, ticket({ id: 'other' }))).toThrow(/different symbol/);
        expect(() => resolveDiagramSymbol({ ...node, extensions: { primeuiSymbol: { id: 'app.ticket', config: { fill: 'red' } } } }, ticket())).toThrow(/paint/);
    });
});

describe('registry', () => {
    it('registers a validated copy and exposes get, has, list and snapshot', () => {
        const registry = createDiagramSymbolRegistry();
        const input = ticket();

        registry.register(input);
        input.name = 'Mutated';

        expect(registry.get('app.ticket')?.name).toBe('Ticket');
        expect(Object.isFrozen(registry.get('app.ticket'))).toBe(true);
        expect(registry.has('app.ticket')).toBe(true);
        expect(registry.has('nope')).toBe(false);
        expect(registry.list()).toHaveLength(1);
        expect(registry.snapshot.get('app.ticket')?.id).toBe('app.ticket');
    });

    it('publishes once per change with a new snapshot map', () => {
        const registry = createDiagramSymbolRegistry();
        const listener = vi.fn();
        const unsubscribe = registry.subscribe(listener);
        const before = registry.snapshot;
        const remove = registry.register(ticket());

        expect(listener).toHaveBeenCalledTimes(1);
        expect(registry.snapshot).not.toBe(before);
        expect(before.size).toBe(0);

        remove();

        expect(listener).toHaveBeenCalledTimes(2);

        remove();

        expect(listener).toHaveBeenCalledTimes(2);

        unsubscribe();
        registry.register(ticket());

        expect(listener).toHaveBeenCalledTimes(2);
    });

    it('lets a replacement win and ignores the stale removal of the older registration', () => {
        const registry = createDiagramSymbolRegistry();
        const removeOld = registry.register(ticket({ name: 'Old' }));

        registry.register(ticket({ name: 'New' }));
        removeOld();

        expect(registry.get('app.ticket')?.name).toBe('New');
        expect(registry.unregister('app.ticket')).toBe(true);
        expect(registry.unregister('app.ticket')).toBe(false);
    });

    it('throws on an invalid definition without changing anything and at the registration limit', () => {
        const registry = createDiagramSymbolRegistry();

        registry.register(ticket());

        expect(() => registry.register({ ...ticket(), width: 0 })).toThrow();
        expect(registry.list()).toHaveLength(1);

        for (let i = 1; i < DIAGRAM_SYMBOL_LIMITS.registrations; i++) registry.register(ticket({ id: `s.${i}` }));

        expect(() => registry.register(ticket({ id: 'one.too.many' }))).toThrow(/full/);
        expect(() => registry.register(ticket())).not.toThrow();
    });

    it('isolates a failing listener', () => {
        const registry = createDiagramSymbolRegistry();
        const ok = vi.fn();

        registry.subscribe(() => {
            throw new Error('boom');
        });
        registry.subscribe(ok);
        registry.register(ticket());

        expect(ok).toHaveBeenCalled();
        expect(registry.has('app.ticket')).toBe(true);
    });

    it('stops working after dispose', () => {
        const registry = createDiagramSymbolRegistry();
        const remove = registry.register(ticket());

        registry.dispose();
        remove();

        expect(registry.isDisposed).toBe(true);
        expect(registry.snapshot.size).toBe(0);
        expect(() => registry.register(ticket())).toThrow(/disposed/);
        expect(registry.unregister('app.ticket')).toBe(false);
    });
});

describe('importDiagramSymbolSvg', () => {
    const meta = { id: 'svg.one', name: 'One', description: 'd', category: 'Imported', ports: [] as DiagramSymbolDefinition['ports'] };
    const svg = (body: string, attrs = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50"') => `<svg ${attrs}>${body}</svg>`;

    it('imports every supported element with theme defaults', () => {
        const def = importDiagramSymbolSvg(
            svg(`
                <path d="M 1 1 L 9 9" stroke="#000" stroke-width="2" />
                <rect x="1" y="2" width="10" height="20" rx="3" fill="#abc" />
                <circle cx="5" cy="6" r="4" />
                <ellipse cx="5" cy="6" rx="4" ry="2" opacity="0.5" />
                <line x1="0" y1="0" x2="10" y2="10" stroke="currentColor" />
                <polyline points="0,0 10,0 10,10" stroke="#111" />
                <polygon points="0 0 10 0 10 10" fill="nodeFill" stroke="currentColor" />
                <text x="50" y="25" font-size="12" text-anchor="middle">Hello world</text>
            `),
            meta
        );

        expect(def.width).toBe(100);
        expect(def.height).toBe(50);
        expect(def.boundary).toBe('rectangle');
        expect(def.graphics.map((g) => g.kind)).toEqual(['path', 'rect', 'ellipse', 'ellipse', 'path', 'path', 'path', 'text']);
        expect(def.graphics[0]).toMatchObject({ d: 'M 1 1 L 9 9', fill: 'currentColor', stroke: '#000', strokeWidth: 2 });
        expect(def.graphics[1]).toMatchObject({ rx: 3, fill: '#abc', stroke: 'none' });
        expect(def.graphics[2]).toMatchObject({ kind: 'ellipse', rx: 4, ry: 4 });
        expect(def.graphics[3]).toMatchObject({ opacity: 0.5 });
        expect(def.graphics[4]).toMatchObject({ d: 'M 0 0 L 10 10', fill: 'none' });
        expect(def.graphics[5]).toMatchObject({ d: 'M 0 0 L 10 0 L 10 10' });
        expect(def.graphics[6]).toMatchObject({ d: 'M 0 0 L 10 0 L 10 10 Z', fill: 'nodeFill' });
        expect(def.graphics[7]).toMatchObject({ kind: 'text', text: 'Hello world', fontSize: 12, anchor: 'middle' });
        expect(new Set(def.graphics.map((g) => g.key)).size).toBe(8);
    });

    it('flattens groups, inheriting paint and composing transforms and opacity', () => {
        const def = importDiagramSymbolSvg(svg(`<g stroke="#123" stroke-width="3" opacity="0.5" transform="translate(10 20)"><g transform="scale(2)" opacity="0.5"><rect width="5" height="5" /></g></g>`), meta);
        const g = def.graphics[0];

        expect(g).toMatchObject({ kind: 'rect', stroke: '#123', strokeWidth: 3, opacity: 0.25 });
        expect(g.transform).toEqual({ a: 2, b: 0, c: 0, d: 2, e: 10, f: 20 });
    });

    it('accepts a matrix transform, empty open-close leaf tags and ports metadata', () => {
        const def = importDiagramSymbolSvg(svg(`<path d="M 0 0 L 4 4" transform="matrix(1 0 0 1 5 6)"></path>`), { ...meta, boundary: 'ellipse', ports: [{ key: 'a', position: { x: 0, y: 0 } }] });

        expect(def.graphics[0].transform).toEqual({ a: 1, b: 0, c: 0, d: 1, e: 5, f: 6 });
        expect(def.boundary).toBe('ellipse');
        expect(def.ports).toHaveLength(1);
    });

    const unsafe: [string, string][] = [
        ['a script element', svg('<script>alert(1)</script>')],
        ['a style element', svg('<style>*{fill:red}</style>')],
        ['a use reference', svg('<use href="#a" />')],
        ['an image element', svg('<image href="data:image/png;base64,AAAA" />')],
        ['a foreignObject', svg('<foreignObject><div></div></foreignObject>')],
        ['an event handler', svg('<rect width="1" height="1" onclick="alert(1)" />')],
        ['an href attribute', svg('<rect width="1" height="1" href="http://x" />')],
        ['a style attribute', svg('<rect width="1" height="1" style="fill:red" />')],
        ['an id attribute', svg('<rect id="a" width="1" height="1" />')],
        ['a url paint', svg('<rect width="1" height="1" fill="url(#g)" />')],
        ['a named color', svg('<rect width="1" height="1" fill="red" />')],
        ['a comment', svg('<!-- hi --><rect width="1" height="1" />')],
        ['an entity', svg('<text>&lt;</text>')],
        ['a doctype', '<!DOCTYPE svg><svg viewBox="0 0 1 1"></svg>'],
        ['a processing instruction', '<?xml version="1.0"?><svg viewBox="0 0 1 1"></svg>'],
        ['CDATA', svg('<text><![CDATA[x]]></text>')],
        ['single quoted attributes', svg("<rect width='1' height='1' />")],
        ['a unit', svg('<rect width="1px" height="1" />')],
        ['a percentage', svg('<rect width="50%" height="1" />')],
        ['a nested svg', svg('<svg viewBox="0 0 1 1"></svg>')],
        ['text outside text', svg('hello')],
        ['a tspan', svg('<text>a<tspan>b</tspan></text>')],
        ['a child in a leaf', svg('<rect width="1" height="1"><rect width="1" height="1" /></rect>')],
        ['a wrong viewBox origin', svg('', 'viewBox="1 0 10 10"')],
        ['a missing viewBox', svg('', 'width="10"')],
        ['an oversize viewBox', svg('', 'viewBox="0 0 5000 10"')],
        ['a foreign namespace', svg('', 'xmlns="http://evil" viewBox="0 0 1 1"')],
        ['a relative path', svg('<path d="m 1 1 l 2 2" />')],
        ['an arc path', svg('<path d="M 1 1 A 1 1 0 0 1 2 2" />')],
        ['unbalanced tags', '<svg viewBox="0 0 1 1"><g></svg>'],
        ['content after the root', svg('') + '<rect width="1" height="1" />'],
        ['a non svg root', '<g></g>'],
        ['a rect with unequal radii', svg('<rect width="1" height="1" rx="1" ry="2" />')],
        ['a bad transform', svg('<rect width="1" height="1" transform="rotate(10)" />')],
        ['an empty text', svg('<text>  </text>')],
        ['markup outside the profile', svg('<rect width="1" height="1" data-x=1 />')],
        ['a repeated attribute', svg('<rect width="1" width="2" height="1" />')],
        ['empty source', '  ']
    ];

    it.each(unsafe)('rejects %s', (_, source) => {
        expect(() => importDiagramSymbolSvg(source, meta)).toThrow();
    });

    it('rejects deep group nesting, too many shapes and oversize sources', () => {
        const deep = svg('<g>'.repeat(6) + '<rect width="1" height="1" />' + '</g>'.repeat(6));
        const shapes = svg('<rect width="1" height="1" />'.repeat(257));

        expect(() => importDiagramSymbolSvg(deep, meta)).toThrow(/nested/);
        expect(() => importDiagramSymbolSvg(shapes, meta)).toThrow(/too many/);
        expect(() => importDiagramSymbolSvg(svg('<g></g>'.repeat(30000)), meta)).toThrow(/too large/);
    });

    it('does not register anything and fails metadata validation', () => {
        expect(() => importDiagramSymbolSvg(svg(''), { ...meta, id: 'bad id' })).toThrow();
    });
});
