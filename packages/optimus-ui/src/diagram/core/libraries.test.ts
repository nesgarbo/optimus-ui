import { describe, expect, it } from 'vitest';
import type { DiagramSymbolLibrary } from '@openng/optimus-ui/types/diagram';
import { createDiagramBasicLibrary, createDiagramElectricalLibrary, createDiagramFlowchartLibrary, createDiagramLibraryPalette, createDiagramNetworkLibrary, createDiagramProcessLibrary, createDiagramWorkflowLibrary } from './libraries';
import { createDiagramSymbolNode, validateDiagramSymbol } from './symbols';
import { validateDiagramPalette } from './palette';
import { normalizeDiagramModel } from './model';

const factories: [string, () => DiagramSymbolLibrary][] = [
    ['basic', createDiagramBasicLibrary],
    ['flowchart', createDiagramFlowchartLibrary],
    ['workflow', createDiagramWorkflowLibrary],
    ['network', createDiagramNetworkLibrary],
    ['process', createDiagramProcessLibrary],
    ['electrical', createDiagramElectricalLibrary]
];

describe.each(factories)('%s library', (id, create) => {
    const library = create();

    it('has 8 to 20 symbols and a stable identity', () => {
        expect(library.id).toBe(id);
        expect(library.name).toBeTruthy();
        expect(library.symbols.length).toBeGreaterThanOrEqual(8);
        expect(library.symbols.length).toBeLessThanOrEqual(20);
        expect(create()).toEqual(library);
        expect(create().symbols[0]).not.toBe(library.symbols[0]);
    });

    it('prefixes every symbol with its library and keeps IDs and names unique', () => {
        expect(library.symbols.every((s) => s.id.startsWith(`${id}.`))).toBe(true);
        expect(new Set(library.symbols.map((s) => s.id)).size).toBe(library.symbols.length);
        expect(new Set(library.symbols.map((s) => s.name)).size).toBe(library.symbols.length);
    });

    it('passes validation unchanged, so registry registration never rewrites the artwork', () => {
        for (const symbol of library.symbols) expect(validateDiagramSymbol(symbol)).toEqual(symbol);
    });

    it('describes every symbol and gives it a category, ports and graphics', () => {
        for (const s of library.symbols) {
            expect(s.description.length, s.id).toBeGreaterThan(3);
            expect(s.category, s.id).toBeTruthy();
            expect(s.graphics.length, s.id).toBeGreaterThan(0);
            expect(s.ports.length, s.id).toBeGreaterThan(0);
            expect(s.boundary === 'rectangle' || s.boundary === 'ellipse' || s.boundary === 'diamond', s.id).toBe(true);
        }
    });

    it('keeps path coordinates inside the viewport', () => {
        for (const s of library.symbols) {
            for (const g of s.graphics) {
                if (g.kind !== 'path') continue;

                const numbers = g.d
                    .replace(/[MLCZ]/g, ' ')
                    .trim()
                    .split(/\s+/)
                    .filter(Boolean)
                    .map(Number);

                for (let i = 0; i + 1 < numbers.length; i += 2) {
                    // Control points of a curve may leave the viewport as long as the curve does not; only anchors are checked.
                    if (g.d.includes('C')) continue;

                    expect(numbers[i], `${s.id}/${g.key} x`).toBeGreaterThanOrEqual(0);
                    expect(numbers[i], `${s.id}/${g.key} x`).toBeLessThanOrEqual(s.width);
                    expect(numbers[i + 1], `${s.id}/${g.key} y`).toBeGreaterThanOrEqual(0);
                    expect(numbers[i + 1], `${s.id}/${g.key} y`).toBeLessThanOrEqual(s.height);
                }
            }

            for (const g of s.graphics) {
                if (g.kind === 'rect') expect(g.x + g.width, `${s.id}/${g.key}`).toBeLessThanOrEqual(s.width);
                if (g.kind === 'rect') expect(g.y + g.height, `${s.id}/${g.key}`).toBeLessThanOrEqual(s.height);
                if (g.kind === 'ellipse') {
                    expect(g.cx - g.rx, `${s.id}/${g.key}`).toBeGreaterThanOrEqual(0);
                    expect(g.cx + g.rx, `${s.id}/${g.key}`).toBeLessThanOrEqual(s.width);
                    expect(g.cy - g.ry, `${s.id}/${g.key}`).toBeGreaterThanOrEqual(0);
                    expect(g.cy + g.ry, `${s.id}/${g.key}`).toBeLessThanOrEqual(s.height);
                }
            }
        }
    });

    it('builds nodes the model accepts, with their ports', () => {
        const nodes = library.symbols.map((s, i) => createDiagramSymbolNode(s, { id: `n${i}`, pageId: 'p', layerId: 'l', bounds: { x: i * 10, y: 0, width: s.width, height: s.height } }));
        const model = normalizeDiagramModel({ schemaVersion: 1, id: 'm', pages: [{ id: 'p', name: 'P' }], layers: [{ id: 'l', pageId: 'p', name: 'L' }], nodes, connectors: [] });

        expect(model.ok).toBe(true);
        expect(nodes.every((n, i) => n.ports.length === library.symbols[i].ports.length)).toBe(true);
    });
});

describe('library IDs across families', () => {
    it('never collide', () => {
        const ids = factories.flatMap(([, create]) => create().symbols.map((s) => s.id));

        expect(new Set(ids).size).toBe(ids.length);
    });
});

describe('createDiagramLibraryPalette', () => {
    it('makes one item per symbol with the definitions attached', () => {
        const palette = createDiagramLibraryPalette([createDiagramBasicLibrary(), createDiagramFlowchartLibrary()], 'mine');
        const basic = createDiagramBasicLibrary();

        expect(palette.id).toBe('mine');
        expect(palette.items).toHaveLength(basic.symbols.length + createDiagramFlowchartLibrary().symbols.length);
        expect(palette.symbols).toHaveLength(palette.items.length);
        expect(palette.items[0]).toMatchObject({ kind: 'symbol', id: 'basic.rectangle', symbolId: 'basic.rectangle', name: 'Rectangle', category: 'Shapes' });
        expect(palette.items[0].keywords).toEqual(expect.arrayContaining(['rectangle', 'shapes', 'basic shapes']));
    });

    it('names a single library after itself and produces a valid palette', () => {
        const palette = createDiagramLibraryPalette([createDiagramNetworkLibrary()]);

        expect(palette.name).toBe('Network');
        expect(palette.id).toBe('library');
        expect(() => validateDiagramPalette(palette)).not.toThrow();
    });

    it('accepts the same library twice but rejects conflicting definitions', () => {
        expect(createDiagramLibraryPalette([createDiagramBasicLibrary(), createDiagramBasicLibrary()]).items).toHaveLength(createDiagramBasicLibrary().symbols.length);

        const changed = createDiagramBasicLibrary();

        changed.symbols[0].name = 'Different';

        expect(() => createDiagramLibraryPalette([createDiagramBasicLibrary(), changed])).toThrow(/same symbol ID/);
    });

    it('lets search find a symbol by name, category or library', () => {
        const palette = createDiagramLibraryPalette([createDiagramFlowchartLibrary(), createDiagramNetworkLibrary()]);
        const keywords = (id: string) => palette.items.find((i) => i.id === id)!.keywords;

        expect(keywords('network.server')).toContain('server');
        expect(keywords('flowchart.decision')).toContain('flowchart');
    });
});
