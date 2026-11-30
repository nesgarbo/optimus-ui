import { describe, expect, it } from 'vitest';
import type { DiagramConnectorRecord, DiagramModel, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';
import type { DiagramExportScene } from '@openng/optimus-ui/types/diagram';
import { createDiagramExportScene, escapeXml, exportDiagramSvg, isExportColor, serializeDiagramSvg } from './export-svg';

const node = (id: string, x: number, y: number, extra: Partial<DiagramNodeRecord> = {}): DiagramNodeRecord => ({ id, pageId: 'p', layerId: 'l', type: 'task', bounds: { x, y, width: 100, height: 50 }, rotation: 0, ports: [], labels: [], ...extra });
const edge = (id: string, a: string, b: string, extra: Partial<DiagramConnectorRecord> = {}): DiagramConnectorRecord => ({
    id,
    pageId: 'p',
    layerId: 'l',
    type: 'straight',
    source: { kind: 'node', nodeId: a },
    target: { kind: 'node', nodeId: b },
    waypoints: [],
    labels: [],
    ...extra
});
const model = (nodes: DiagramNodeRecord[], connectors: DiagramConnectorRecord[] = []): DiagramModel => ({
    schemaVersion: 1,
    id: 'm',
    pages: [{ id: 'p', name: 'Page' }],
    layers: [{ id: 'l', pageId: 'p', name: 'L' }],
    nodes,
    connectors
});
const svgOf = async (m: unknown, options = {}) => {
    const r = await exportDiagramSvg(m, options);
    if (!r.ok) throw new Error(JSON.stringify(r.diagnostics));
    return r.value[0];
};
const sceneOf = async (m: unknown, options = {}) => {
    const r = await createDiagramExportScene(m, options);
    if (!r.ok) throw new Error(JSON.stringify(r.diagnostics));
    return r.value as DiagramExportScene;
};

describe('export scene', () => {
    it('compiles nodes, connectors and labels into primitives with a padded frame', async () => {
        const m = model(
            [node('a', 0, 0, { labels: [{ id: 'la', text: 'Hello', position: { x: 0, y: 0 }, layout: 'centered-inside' }] }), node('b', 300, 0, { type: 'ellipse' })],
            [edge('e', 'a', 'b', { targetDecorator: { kind: 'arrow', size: 10 } })]
        );
        const scene = await sceneOf(m);
        const page = scene.pages[0];
        expect(page.id).toBe('p');
        expect(page.name).toBe('Page');
        expect(page.background).toBe('#ffffff');
        expect(page.scale).toBe(1);
        expect(page.clipBounds).toBeUndefined();
        expect(page.bounds).toEqual({ x: -8, y: -8, width: 416, height: 66 });
        expect(page.primitives.map((p) => [p.ownerId, p.graphic.kind])).toEqual([
            ['a', 'rect'],
            ['la', 'text'],
            ['e', 'path'],
            ['e', 'path'],
            ['b', 'ellipse']
        ]);
        const text = page.primitives[1].graphic;
        expect(text).toMatchObject({ kind: 'text', text: 'Hello', anchor: 'middle', fontFamily: 'sans-serif', fontSize: 16 });
        // Centered-inside text is clipped to the node body.
        expect(page.primitives[1].clips).toHaveLength(1);
    });

    it('keeps node rotation in the primitive transform', async () => {
        const scene = await sceneOf(model([node('a', 0, 0, { rotation: 90 })]));
        const t = scene.pages[0].primitives[0].transform;
        expect(t.a).toBeCloseTo(0, 6);
        expect(t.b).toBeCloseTo(1, 6);
    });

    it('uses a 1x1 canvas for empty content and the supplied frame for page bounds', async () => {
        expect((await sceneOf(model([]))).pages[0].bounds).toEqual({ x: 0, y: 0, width: 1, height: 1 });
        const m = model([node('a', 0, 0)]);
        const paged = (await sceneOf(m, { bounds: 'page', pageBounds: { p: { x: 10, y: 10, width: 200, height: 100 } }, padding: 4 })).pages[0];
        expect(paged.clipBounds).toEqual({ x: 10, y: 10, width: 200, height: 100 });
        expect(paged.bounds).toEqual({ x: 6, y: 6, width: 208, height: 108 });
        const missing = await createDiagramExportScene(m, { bounds: 'page' });
        expect(missing.ok).toBe(false);
        expect(missing.diagnostics[0].code).toBe('page-bounds-required');
    });

    it('selects pages, layers and records', async () => {
        const m = model([node('a', 0, 0), node('b', 300, 0), node('c', 600, 0)], [edge('ab', 'a', 'b'), edge('bc', 'b', 'c')]);
        m.pages.push({ id: 'q', name: 'Second' });
        const ids = (s: DiagramExportScene) => [...new Set(s.pages[0].primitives.map((p) => p.ownerId))];
        expect((await sceneOf(m, { pageIds: ['p', 'q'] })).pages.map((p) => p.id)).toEqual(['p', 'q']);
        expect(ids(await sceneOf(m, { selection: { ids: ['a', 'b'] } }))).toEqual(['a', 'b']);
        expect(ids(await sceneOf(m, { selection: { ids: ['a', 'b'], edges: 'between-selected' } }))).toEqual(['a', 'ab', 'b']);
        expect(ids(await sceneOf(m, { selection: { ids: ['a', 'b'], edges: 'selected' } }))).toEqual(['a', 'b']);
        const omitted = await createDiagramExportScene(m, { selection: { ids: ['a', 'bc'], edges: 'selected' } });
        expect(omitted.ok && omitted.diagnostics.map((d) => d.code)).toEqual(['connector-omitted']);
        const layered = model([node('a', 0, 0), node('h', 300, 0, { layerId: 'x' })]);
        layered.layers.push({ id: 'x', pageId: 'p', name: 'X' });
        expect(ids(await sceneOf(layered, { layerIds: ['l'] }))).toEqual(['a']);
        layered.layers[1].visible = false;
        expect(ids(await sceneOf(layered))).toEqual(['a']);
    });

    it('includes container descendants only on request', async () => {
        const m = model([node('box', 0, 0, { container: {} }), node('kid', 10, 10, { parentId: 'box' })]);
        const owners = async (descendants: boolean) => [...new Set((await sceneOf(m, { selection: { ids: ['box'], descendants } })).pages[0].primitives.map((p) => p.ownerId))];
        expect(await owners(false)).toEqual(['box']);
        expect(await owners(true)).toEqual(['box', 'kid']);
        const kid = (await sceneOf(m)).pages[0].primitives.find((p) => p.ownerId === 'kid')!;
        expect(kid.clips).toHaveLength(1);
    });

    it('follows the edge layer policy', async () => {
        const m = model([node('a', 0, 0), node('b', 300, 0)], [edge('e', 'a', 'b')]);
        const order = async (edgeLayer: 'below' | 'above') => [...new Set((await sceneOf(m, { edgeLayer })).pages[0].primitives.map((p) => p.ownerId))];
        expect(await order('below')).toEqual(['a', 'e', 'b']);
        expect(await order('above')).toEqual(['a', 'b', 'e']);
        expect(await order('below')).toEqual(await sceneOf(m).then((s) => [...new Set(s.pages[0].primitives.map((p) => p.ownerId))]));
    });

    it('adds physical ports only when asked', async () => {
        const m = model([node('a', 0, 0, { ports: [{ id: 'o', position: { x: 100, y: 25 } }] })]);
        expect((await sceneOf(m)).pages[0].primitives).toHaveLength(1);
        const withPorts = (await sceneOf(m, { ports: true })).pages[0].primitives;
        expect(withPorts).toHaveLength(2);
        expect(withPorts[1].graphic.kind).toBe('ellipse');
    });

    it('applies captured geometry from the same snapshot and rejects mismatches', async () => {
        const m = model([node('a', 0, 0)]);
        const sized = await sceneOf(m, { geometry: { modelId: 'm', measurements: { a: { width: 200, height: 80 } } } });
        expect(sized.pages[0].primitives[0].bounds).toEqual({ x: 0, y: 0, width: 200, height: 80 });
        const wrong = await createDiagramExportScene(m, { geometry: { modelId: 'other' } });
        expect(wrong.diagnostics[0].code).toBe('geometry-model-mismatch');
        const unknown = await createDiagramExportScene(m, { geometry: { modelId: 'm', measurements: { ghost: { width: 1, height: 1 } } } });
        expect(unknown.diagnostics[0].code).toBe('unknown-geometry');
    });

    it('awaits text measurement before projection and survives a failing measurer', async () => {
        const m = model([
            node('a', 0, 0, {
                labels: [
                    { id: 'l1', text: 'wide', position: { x: 0, y: 0 } },
                    { id: 'l2', text: 'bad', position: { x: 0, y: 0 } }
                ]
            })
        ]);
        const r = await createDiagramExportScene(m, {
            measureText: async (req) => {
                if (req.text === 'bad') throw new Error('boom');
                return { width: 77, height: 20, baseline: 15 };
            }
        });
        expect(r.ok).toBe(true);
        const texts = (r.ok ? (r.value as DiagramExportScene).pages[0].primitives : []).filter((p) => p.graphic.kind === 'text');
        expect(texts[0].graphic).toMatchObject({ measuredBounds: { width: 77 } });
        expect(r.diagnostics.map((d) => d.code)).toEqual(['measure-failed']);
    });

    it('takes the theme font size for labels without an authored size', async () => {
        const m = model([
            node('a', 0, 0, {
                labels: [
                    { id: 'l1', text: 'x', position: { x: 0, y: 0 } },
                    { id: 'l2', text: 'y', position: { x: 0, y: 0 }, font: { size: 9 } }
                ]
            })
        ]);
        const sizes = (await sceneOf(m, { theme: { fontSize: 20 } })).pages[0].primitives.filter((p) => p.graphic.kind === 'text').map((p) => (p.graphic.kind === 'text' ? p.graphic.fontSize : 0));
        expect(sizes).toEqual([20, 9]);
    });

    it('rejects invalid options and models', async () => {
        const m = model([node('a', 0, 0)]);
        const code = async (options: object) => (await createDiagramExportScene(m, options)).diagnostics.map((d) => d.code);
        expect(await code({ scale: 0 })).toContain('invalid-options');
        expect(await code({ scale: 5000 })).toContain('invalid-options');
        expect(await code({ padding: -1 })).toContain('invalid-options');
        expect(await code({ background: 'url(javascript:x)' })).toContain('invalid-options');
        expect(await code({ theme: { connector: 'red' } })).toContain('invalid-theme');
        expect(await code({ styles: { a: { fill: 'rgb(1,2,3)' } } })).toContain('invalid-style');
        expect(await code({ styles: { a: { strokeDash: [1, -2] } } })).toContain('invalid-style');
        expect(await code({ pageIds: ['nope'] })).toContain('unknown-page');
        expect(await code({ layerIds: ['nope'] })).toContain('unknown-layer');
        expect(await code({ selection: { ids: ['nope'] } })).toContain('unknown-selection');
        expect(await code({ signal: { aborted: true } })).toContain('cancelled');
        expect(await code({ limits: { records: 1 } })).toContain('resource-limit');
        expect(await code({ limits: { primitives: 0 } })).toContain('resource-limit');
        expect((await createDiagramExportScene({ nope: true })).diagnostics[0].code).toBe('invalid-model');
        expect((await createDiagramExportScene(model([node('a', Number.NaN, 0)]))).diagnostics[0].code).toBe('scene-invalid');
    });

    it('applies authored styles by id', async () => {
        const scene = await sceneOf(model([node('a', 0, 0)]), { styles: { a: { fill: '#ff0000', stroke: '#00ff00', strokeWidth: 3 } } });
        expect(scene.pages[0].primitives[0].graphic).toMatchObject({ fill: '#ff0000', stroke: '#00ff00', strokeWidth: 3 });
    });
});

describe('svg serialization', () => {
    it('writes a standalone document sized to the frame and scale', async () => {
        const doc = await svgOf(model([node('a', 0, 0)]));
        expect(doc.pageId).toBe('p');
        expect(doc.width).toBe(116);
        expect(doc.height).toBe(66);
        expect(doc.svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="116" height="66" viewBox="0 0 116 66">/);
        expect(doc.svg).toContain('<rect width="100%" height="100%" fill="#ffffff"/>');
        expect(doc.svg).toContain('translate(8 8)');
        expect(doc.bytes).toBe(new TextEncoder().encode(doc.svg).length);
        expect((await svgOf(model([node('a', 0, 0)]), { scale: 2 })).width).toBe(232);
    });

    it('omits the backdrop for a transparent background', async () => {
        expect((await svgOf(model([node('a', 0, 0)]), { background: 'transparent' })).svg).not.toContain('width="100%"');
    });

    it('draws connectors with a constant pixel width by default and a world width on request', async () => {
        const m = model([node('a', 0, 0), node('b', 300, 0)], [edge('e', 'a', 'b', { strokeDash: [8, 4], lineCap: 'round' })]);
        const viewport = (await svgOf(m, { scale: 2 })).svg;
        expect(viewport).toContain('stroke-width="1"');
        expect(viewport).toContain('stroke-dasharray="8 4"');
        expect(viewport).toContain('stroke-linecap="round"');
        expect((await svgOf(m, { scale: 2, connectorStrokeScaling: 'world' })).svg).toContain('stroke-width="2"');
        expect((await svgOf(m, { styles: { e: { strokeWidth: 5 } } })).svg).toContain('stroke-width="5"');
    });

    it('paints decorators with solid, surface and open fills', async () => {
        const m = model([node('a', 0, 0), node('b', 300, 0)], [edge('e', 'a', 'b', { targetDecorator: { kind: 'arrow', size: 10 }, sourceDecorator: { kind: 'hollow-diamond', size: 10 } })]);
        const svg = (await svgOf(m, { theme: { connector: '#112233', surface: '#fafafa' } })).svg;
        expect(svg).toContain('fill="#112233" stroke="#112233"');
        expect(svg).toContain('fill="#fafafa" stroke="#112233"');
    });

    it('wraps clipped primitives in clip groups and crops page-bounds output', async () => {
        const m = model([node('box', 0, 0, { container: {} }), node('kid', 10, 10, { parentId: 'box' })]);
        const svg = (await svgOf(m, { bounds: 'page', pageBounds: { p: { x: 0, y: 0, width: 200, height: 100 } } })).svg;
        expect(svg).toMatch(/<clipPath id="dgm-clip-0"><polygon points="[^"]+"\/><\/clipPath>/);
        expect(svg).toContain('<g clip-path="url(#dgm-clip-0)">');
        expect(svg).toContain('id="dgm-crop"');
    });

    it('writes multiline text as positioned tspans and honors alignment', async () => {
        const m = model([node('a', 0, 0, { labels: [{ id: 'l', text: 'one\ntwo', position: { x: 50, y: 20 }, align: 'center', font: { weight: 700, color: '#aa0000' } }] })]);
        const svg = (await svgOf(m)).svg;
        expect(svg).toContain('text-anchor="middle"');
        expect(svg).toContain('font-weight="700"');
        expect(svg).toContain('fill="#aa0000"');
        expect(svg.match(/<tspan /g)).toHaveLength(2);
    });

    it('gives elevated connector labels a surface unless it is turned off', async () => {
        const m = model([node('a', 0, 0), node('b', 300, 0)], [edge('e', 'a', 'b', { labels: [{ id: 'cl', text: 'x', position: { x: 0, y: 0 }, path: { fraction: 0.5 } }] })]);
        const withSurface = await sceneOf(m, { theme: { labelSurface: '#eeeeee' } });
        expect(withSurface.pages[0].primitives.some((p) => p.ownerId === 'cl' && p.graphic.kind === 'rect' && p.graphic.fill === '#eeeeee')).toBe(true);
        const none = await sceneOf(m, { theme: { labelSurface: 'none' } });
        expect(none.pages[0].primitives.some((p) => p.ownerId === 'cl' && p.graphic.kind === 'rect')).toBe(false);
    });

    it('escapes model text so it can not break out of the document', async () => {
        const evil = '</text><script>alert(1)</script>"\'&\u0000\u0007\uD800end';
        const m = model([node('a', 0, 0, { labels: [{ id: 'l', text: evil, position: { x: 0, y: 0 } }] })]);
        const svg = (await svgOf(m)).svg;
        expect(svg).not.toContain('<script');
        expect(svg.match(/<text /g)).toHaveLength(1);
        expect(svg).toContain('&lt;/text&gt;&lt;script&gt;alert(1)&lt;/script&gt;&quot;&#39;&amp;end');
        // eslint-disable-next-line no-control-regex
        expect(svg).not.toMatch(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/);
        expect(escapeXml('a<b>"c"&\'d\'')).toBe('a&lt;b&gt;&quot;c&quot;&amp;&#39;d&#39;');
    });

    it('never lets a font family or a color inject attributes', async () => {
        const m = model([node('a', 0, 0, { labels: [{ id: 'l', text: 'x', position: { x: 0, y: 0 }, font: { family: 'x" onload="alert(1)', color: '#12345' } }] })]);
        const svg = (await svgOf(m)).svg;
        expect(svg).not.toContain('onload="');
        expect(svg).toContain('font-family="&#39;x onloadalert1&#39;"');
        expect(svg).toContain('fill="none"');
        expect(isExportColor('#abc')).toBe(true);
        expect(isExportColor('#abcd')).toBe(true);
        expect(isExportColor('#12345')).toBe(false);
        expect(isExportColor('red')).toBe(false);
        expect(isExportColor(5)).toBe(false);
    });

    it('drops paths outside the portable grammar and unknown images', () => {
        const base = { id: 'p', name: 'P', bounds: { x: 0, y: 0, width: 10, height: 10 }, scale: 1, background: '#ffffff' };
        const ident = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
        const prim = (graphic: DiagramExportScene['pages'][0]['primitives'][0]['graphic']) => ({ ownerId: 'o', layerId: 'l', graphic, transform: ident, clips: [], bounds: { x: 0, y: 0, width: 1, height: 1 } });
        const scene: DiagramExportScene = {
            pages: [
                {
                    ...base,
                    primitives: [
                        prim({ kind: 'path', d: 'M0 0 A5 5 0 0 1 1 1' }),
                        prim({ kind: 'path', d: 'M0 0 L"><x/>' }),
                        prim({ kind: 'image', bounds: { x: 0, y: 0, width: 1, height: 1 }, resource: 'missing' }),
                        prim({ kind: 'path', d: 'M0 0 L5 5', stroke: '#000000' })
                    ]
                }
            ],
            resources: [],
            fonts: [],
            diagnostics: [],
            embeddedFontsOnly: false
        };
        const r = serializeDiagramSvg(scene);
        expect(r.ok).toBe(true);
        expect(r.diagnostics.map((d) => d.code)).toEqual(['invalid-path', 'invalid-path', 'missing-resource']);
        if (r.ok) expect(r.value[0].svg.match(/<path /g)).toHaveLength(1);
    });

    it('embeds a valid image resource and nothing else', () => {
        const ident = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
        const mk = (data: string): DiagramExportScene => ({
            pages: [
                {
                    id: 'p',
                    name: 'P',
                    bounds: { x: 0, y: 0, width: 10, height: 10 },
                    scale: 1,
                    background: 'transparent',
                    primitives: [{ ownerId: 'o', layerId: 'l', graphic: { kind: 'image', bounds: { x: 0, y: 0, width: 5, height: 5 }, resource: 'img' }, transform: ident, clips: [], bounds: { x: 0, y: 0, width: 5, height: 5 } }]
                }
            ],
            resources: [{ id: 'img', kind: 'image', mime: 'image/png', data }],
            fonts: [],
            diagnostics: [],
            embeddedFontsOnly: false
        });
        const ok = serializeDiagramSvg(mk('iVBORw0KGgo='));
        expect(ok.ok && ok.value[0].svg).toContain('href="data:image/png;base64,iVBORw0KGgo="');
        const bad = serializeDiagramSvg(mk('"><script>'));
        expect(bad.ok && bad.value[0].svg).not.toContain('script');
    });

    it('fails when the output exceeds the byte limit', async () => {
        const r = await exportDiagramSvg(model([node('a', 0, 0)]), { limits: { outputBytes: 50 } });
        expect(r.ok).toBe(false);
        expect(r.diagnostics[0].code).toBe('resource-limit');
    });

    it('exports one document per page', async () => {
        const m = model([node('a', 0, 0), node('z', 0, 0, { pageId: 'q', layerId: 'lq' })]);
        m.pages.push({ id: 'q', name: 'Second' });
        m.layers.push({ id: 'lq', pageId: 'q', name: 'LQ' });
        const r = await exportDiagramSvg(m, { pageIds: ['p', 'q'] });
        expect(r.ok && r.value.map((d) => d.pageId)).toEqual(['p', 'q']);
    });

    it('is deterministic', async () => {
        const m = model([node('a', 0, 0, { labels: [{ id: 'l', text: 'x', position: { x: 0, y: 0 } }] }), node('b', 300, 0)], [edge('e', 'a', 'b', { targetDecorator: { kind: 'arrow', size: 10 } })]);
        expect((await svgOf(m)).svg).toBe((await svgOf(m)).svg);
    });
});
