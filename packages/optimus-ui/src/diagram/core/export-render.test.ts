import { describe, expect, it } from 'vitest';
import type { DiagramExportScene, DiagramModel, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';
import { createDiagramExportScene, exportDiagramSvg } from './export-svg';
import { createDiagramPrintPlan } from './print-plan';
import { createDiagramRasterPlan, getDiagramRasterTile } from './raster-plan';

const node = (id: string, x: number, y: number, extra: Partial<DiagramNodeRecord> = {}): DiagramNodeRecord => ({ id, pageId: 'p', layerId: 'l', type: 'card', bounds: { x, y, width: 160, height: 80 }, rotation: 0, ports: [], labels: [], ...extra });
const model = (nodes: DiagramNodeRecord[]): DiagramModel => ({ schemaVersion: 1, id: 'm', pages: [{ id: 'p', name: 'Page' }], layers: [{ id: 'l', pageId: 'p', name: 'L' }], nodes, connectors: [] });
const sceneOf = async (m: DiagramModel, options = {}) => {
    const result = await createDiagramExportScene(m, options);

    if (result.ok === false) throw new Error(JSON.stringify(result.diagnostics));

    return result.value as DiagramExportScene;
};

describe('custom types and adapters', () => {
    const m = model([node('a', 0, 0)]);
    const adapter = ({ geometry, theme }: { geometry: { localBounds: { x: number; y: number; width: number; height: number } }; theme: { nodeFill: string } }) => [
        { kind: 'rect' as const, bounds: { ...geometry.localBounds }, fill: theme.nodeFill, stroke: '#000000' }
    ];

    it('replaces the body of a declared custom type with the graphics of its adapter', async () => {
        const result = await exportDiagramSvg(m, { customTypes: ['card'], adapters: { card: adapter } });

        expect(result.ok).toBe(true);
        expect(result.ok && result.value[0].svg).toContain('<rect');
    });

    it('fails when a declared custom type has no adapter', async () => {
        const result = await createDiagramExportScene(m, { customTypes: ['card'] });

        expect(result.ok).toBe(false);
        expect(result.diagnostics[0]).toMatchObject({ code: 'adapter-missing', elementId: 'a' });
    });

    it('rejects an adapter for an undeclared type, an empty result and an unknown graphic', async () => {
        expect((await createDiagramExportScene(m, { adapters: { card: adapter } })).diagnostics[0].code).toBe('adapter-undeclared');
        expect((await createDiagramExportScene(m, { customTypes: ['card'], adapters: { card: () => [] } })).diagnostics[0].code).toBe('adapter-invalid');
        expect((await createDiagramExportScene(m, { customTypes: ['card'], adapters: { card: () => [{ kind: 'script' } as never] } })).diagnostics[0].code).toBe('adapter-invalid');
    });

    it('reports an adapter that throws and passes it a signal', async () => {
        const seen: boolean[] = [];
        const result = await createDiagramExportScene(m, {
            customTypes: ['card'],
            adapters: {
                card: ({ signal }) => {
                    seen.push(signal.aborted);
                    throw new Error('boom');
                }
            }
        });

        expect(seen).toEqual([false]);
        expect(result.diagnostics[0]).toMatchObject({ code: 'adapter-failed' });
    });

    it('keeps links off by default and includes only plain http, https and mailto with safe', async () => {
        const link = (href: string) => ({ card: () => [{ kind: 'rect' as const, bounds: { x: 0, y: 0, width: 10, height: 10 }, link: href }] });
        const off = await exportDiagramSvg(m, { customTypes: ['card'], adapters: link('https://example.com') });
        const safe = await exportDiagramSvg(m, { customTypes: ['card'], adapters: link('https://example.com'), links: 'safe' });
        const script = await exportDiagramSvg(m, { customTypes: ['card'], adapters: link('javascript:alert(1)'), links: 'safe' });

        expect(off.ok && off.value[0].svg).not.toContain('<a ');
        expect(off.diagnostics.some((d) => d.code === 'link-omitted')).toBe(true);
        expect(safe.ok && safe.value[0].svg).toContain('<a href="https://example.com">');
        expect(script.ok && script.value[0].svg).not.toContain('javascript');
    });
});

describe('resources and fonts', () => {
    const m = model([node('a', 0, 0)]);
    const text = () => [{ kind: 'text' as const, text: 'Hi', x: 4, y: 20, fontFamily: 'Demo Sans', fontSize: 14 }];

    it('embeds an explicit font and reports a fallback when none matches', async () => {
        const options = { customTypes: ['card'], adapters: { card: text } };
        const plain = await exportDiagramSvg(m, { ...options, fonts: [{ family: 'Other', resource: 'f' }], resourceProvider: async () => ({ mime: 'font/woff2' as const, data: 'AAAA' }) });
        const matching = await createDiagramExportScene(m, { ...options, fonts: [{ family: 'Demo Sans', resource: 'f' }], resourceProvider: async () => ({ mime: 'font/woff2' as const, data: 'AAAA' }) });

        expect(plain.diagnostics.some((d) => d.code === 'font-fallback')).toBe(true);
        expect(matching.ok && (matching.value as DiagramExportScene).embeddedFontsOnly).toBe(true);

        const svg = await exportDiagramSvg(m, { ...options, fonts: [{ family: 'Demo Sans', resource: 'f' }], resourceProvider: async () => ({ mime: 'font/woff2' as const, data: 'AAAA' }) });

        expect(svg.ok && svg.value[0].svg).toContain('@font-face');
    });

    it('fails on a broken resource without falling back', async () => {
        const result = await createDiagramExportScene(m, { fonts: [{ family: 'Demo Sans', resource: 'f' }], resourceProvider: async () => ({ mime: 'image/png' as never, data: 'AAAA' }) });

        expect(result.diagnostics[0].code).toBe('resource-invalid');
        expect((await createDiagramExportScene(m, { fonts: [{ family: 'Demo Sans', resource: 'f' }] })).diagnostics[0].code).toBe('resource-missing');
    });

    it('needs a rendered source for a color scheme', async () => {
        expect((await createDiagramExportScene(m, { colorScheme: 'dark' })).diagnostics[0].code).toBe('render-source-required');
    });
});

describe('raster plan', () => {
    const scene = (width: number, height: number, scale = 1) =>
        ({ pages: [{ id: 'p', name: 'P', bounds: { x: 0, y: 0, width, height }, scale, background: '#ffffff', primitives: [] }], resources: [], fonts: [], diagnostics: [], embeddedFontsOnly: false }) as DiagramExportScene;

    it('derives row-major tiles that cover the page exactly', () => {
        const plan = createDiagramRasterPlan(scene(300, 200), { format: 'png', mode: 'tiles', tileSize: 128 });

        expect(plan.ok).toBe(true);

        const page = plan.ok && plan.value.pages[0];

        if (!page) return;

        expect([page.columns, page.rows]).toEqual([3, 2]);
        expect(getDiagramRasterTile(page, 0).pixels).toEqual({ x: 0, y: 0, width: 128, height: 128 });
        expect(getDiagramRasterTile(page, 5).pixels).toEqual({ x: 256, y: 128, width: 44, height: 72 });
        expect(getDiagramRasterTile(page, 5).world).toEqual({ x: 256, y: 128, width: 44, height: 72 });
        expect(() => getDiagramRasterTile(page, 6)).toThrow(RangeError);
    });

    it('honors the scale as pixels per world unit and rounds the page up', () => {
        const plan = createDiagramRasterPlan(scene(10.2, 5, 2), { format: 'png' });

        expect(plan.ok && plan.value.pages[0]).toMatchObject({ width: 21, height: 10 });
    });

    it('rejects an axis above the surface, a tile budget and a tiny memory budget', () => {
        expect(createDiagramRasterPlan(scene(8193, 204), { format: 'png' }).diagnostics[0].code).toBe('raster-plan-failed');
        expect(createDiagramRasterPlan(scene(8193, 204), { format: 'png', mode: 'tiles', tileSize: 1024 }).ok).toBe(true);
        expect(createDiagramRasterPlan(scene(640, 360), { format: 'png', mode: 'tiles', tileSize: 128, limits: { liveBytes: 1024 } }).diagnostics[0].code).toBe('render-resource-limit');
        expect(createDiagramRasterPlan(scene(640, 360), { format: 'png', mode: 'tiles', tileSize: 16, limits: { tiles: 4 } }).diagnostics[0].code).toBe('render-resource-limit');
    });

    it('needs an opaque hexadecimal background for JPEG and refuses a PNG quality', () => {
        expect(createDiagramRasterPlan(scene(10, 10), { format: 'jpeg' }).ok).toBe(false);
        expect(createDiagramRasterPlan(scene(10, 10), { format: 'jpeg', background: 'transparent' }).ok).toBe(false);
        expect(createDiagramRasterPlan(scene(10, 10), { format: 'jpeg', background: '#fff', quality: 0.5 }).ok).toBe(true);
        expect(createDiagramRasterPlan(scene(10, 10), { format: 'png', quality: 0.5 }).ok).toBe(false);
    });
});

describe('print plan', () => {
    const two = async () => sceneOf({ ...model([node('a', 0, 0), node('b', 1000, 0)]), pages: [{ id: 'p', name: 'Page' }] }, { padding: 0 });

    it('fits each source page on one sheet and orients the paper', async () => {
        const plan = createDiagramPrintPlan(await two(), { orientation: 'landscape' });

        expect(plan.ok).toBe(true);
        expect(plan.ok && plan.value.paperMm).toEqual({ widthMm: 297, heightMm: 210 });
        expect(plan.ok && plan.value.pages).toHaveLength(1);
        expect(plan.ok && plan.value.pages[0].svg.startsWith('<svg')).toBe(true);
    });

    it('cuts an actual-scale page into row-major sheets', async () => {
        const plan = createDiagramPrintPlan(await two(), { mode: 'actual', scale: 2 });

        expect(plan.ok).toBe(true);

        const pages = plan.ok ? plan.value.pages : [];

        expect(pages.length).toBeGreaterThan(1);
        expect(pages.map((p) => [p.row, p.column])[0]).toEqual([0, 0]);
        expect(pages.every((p) => p.scale === 2)).toBe(true);
    });

    it('rejects a scale in fit mode, a bad paper, tight margins and a sheet limit', async () => {
        const scene = await two();

        expect(createDiagramPrintPlan(scene, { scale: 2 }).ok).toBe(false);
        expect(createDiagramPrintPlan(scene, { paper: { widthMm: 10, heightMm: 10 } }).ok).toBe(false);
        expect(createDiagramPrintPlan(scene, { paper: { widthMm: 100, heightMm: 100 }, marginsMm: { top: 50, right: 50, bottom: 50, left: 50 } }).ok).toBe(false);
        expect(createDiagramPrintPlan(scene, { mode: 'actual', scale: 2, limits: { pages: 1 } }).ok).toBe(false);
    });
});
