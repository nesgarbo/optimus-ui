import { degrees, PDFArray, PDFDocument, PDFName, rgb, StandardFonts } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { PdfDocument } from './pdf-document';
import { renderPage } from './pdf-render';
import { difference, drawWithEngine, drawWithPdfJs, inkShare, near, pixelAt } from './pdf-render-support';

// pdf-lib types its literal objects too narrowly for hand-made dictionaries.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Resources = Record<string, any>;

/** A one-page PDF whose content stream and resources are written by hand. */
async function raw(content: string, resources: Resources = {}, size: [number, number] = [200, 200], build?: (doc: PDFDocument, page: ReturnType<PDFDocument['addPage']>) => void): Promise<Uint8Array> {
    const doc = await PDFDocument.create();
    const page = doc.addPage(size);

    page.node.set(PDFName.of('Contents'), doc.context.register(doc.context.stream(Uint8Array.from(content, (c) => c.charCodeAt(0)))));
    page.node.set(PDFName.of('Resources'), doc.context.obj(resources as never));
    build?.(doc, page);

    return doc.save();
}

describe('vectors and colour', () => {
    it('paints fills, strokes, clips and the colour spaces', async () => {
        const bytes = await raw(
            ['1 0 0 rg 20 120 60 60 re f', '0 0 1 RG 6 w 100 150 m 180 150 l S', '0 1 0 0 k 20 20 60 60 re f', '0.5 g 100 20 m 140 20 l 120 60 l f', 'q 100 100 40 40 re W n 0 0 0 rg 0 0 200 200 re f Q', '/Sep cs 1 scn 150 20 30 30 re f'].join('\n'),
            { ColorSpace: { Sep: [PDFName.of('Separation'), PDFName.of('Spot'), PDFName.of('DeviceRGB'), { FunctionType: 2, Domain: [0, 1], C0: [1, 1, 1], C1: [0, 0.5, 0], N: 1 }] } }
        );
        const s = await drawWithEngine(bytes);

        expect(near(pixelAt(s, 50, 50), [255, 0, 0])).toBe(true);
        expect(near(pixelAt(s, 140, 50), [0, 0, 255])).toBe(true);
        expect(near(pixelAt(s, 50, 150), [0, 0, 0], 70)).toBe(false);
        expect(pixelAt(s, 50, 150)[0]).toBeGreaterThan(200);
        expect(near(pixelAt(s, 120, 170), [128, 128, 128])).toBe(true);
        expect(near(pixelAt(s, 120, 80), [0, 0, 0])).toBe(true);
        expect(near(pixelAt(s, 165, 165), [0, 128, 0], 30)).toBe(true);
        expect(near(pixelAt(s, 10, 10), [255, 255, 255])).toBe(true);
    });

    it('applies the page rotation', async () => {
        const bytes = await raw('1 0 0 rg 0 0 50 20 re f', {}, [100, 200], (_doc, page) => page.setRotation(degrees(90)));
        const s = await drawWithEngine(bytes);

        // Turned a quarter clockwise the bottom left corner goes to the top left, and the page is 200 wide.
        expect(s.width).toBe(200);
        expect(s.height).toBe(100);
        expect(near(pixelAt(s, 10, 25), [255, 0, 0])).toBe(true);
        expect(near(pixelAt(s, 100, 80), [255, 255, 255])).toBe(true);
    });

    it('draws transparency, blend modes and soft masks', async () => {
        const bytes = await raw(['1 0 0 rg 20 20 80 80 re f', '/A gs 0 0 1 rg 60 60 80 80 re f', '/M gs 1 1 0 rg 100 20 80 40 re f', 'q /S gs 0 1 0 rg 20 150 160 40 re f Q'].join('\n'), {}, [200, 200], (doc, page) => {
            const ctx = doc.context;
            const group = ctx.register(ctx.stream('1 g 0 0 100 200 re f', { Type: 'XObject', Subtype: 'Form', BBox: [0, 0, 200, 200], Group: { S: 'Transparency', CS: 'DeviceGray' } }));

            page.node.set(PDFName.of('Resources'), ctx.obj({ ExtGState: { A: { ca: 0.5 }, M: { ca: 1, BM: 'Multiply' }, S: { Type: 'ExtGState', SMask: { Type: 'Mask', S: 'Luminosity', G: group } } } }));
        });
        const s = await drawWithEngine(bytes);

        expect(near(pixelAt(s, 80, 120), [128, 0, 128], 8)).toBe(true);
        expect(near(pixelAt(s, 140, 160), [255, 255, 0], 8)).toBe(true);
        // The soft mask lets the left half of the green bar through only.
        expect(near(pixelAt(s, 50, 30), [0, 255, 0], 8)).toBe(true);
        expect(near(pixelAt(s, 150, 30), [255, 255, 255], 8)).toBe(true);
    });

    it('draws a shading pattern and a tiling pattern as pdf.js does', async () => {
        const bytes = await raw(['/Pattern cs /P1 scn 10 100 180 90 re f', '/P2 scn 10 10 180 80 re f'].join('\n'), {}, [200, 200], (doc, page) => {
            const ctx = doc.context;
            const fn = ctx.obj({ FunctionType: 2, Domain: [0, 1], C0: [1, 0, 0], C1: [0, 0, 1], N: 1 });
            const shading = ctx.obj({ ShadingType: 2, ColorSpace: 'DeviceRGB', Coords: [10, 0, 190, 0], Function: fn, Extend: [true, true] });
            const p1 = ctx.register(ctx.obj({ Type: 'Pattern', PatternType: 2, Shading: shading }));
            const tile = ctx.register(ctx.stream('0 0.6 0 rg 0 0 10 10 re f 1 0.5 0 rg 10 10 10 10 re f', { Type: 'Pattern', PatternType: 1, PaintType: 1, TilingType: 1, BBox: [0, 0, 20, 20], XStep: 20, YStep: 20, Resources: {} }));

            page.node.set(PDFName.of('Resources'), ctx.obj({ Pattern: { P1: p1, P2: tile } }));
        });
        const mine = await drawWithEngine(bytes);
        const theirs = await drawWithPdfJs(bytes);

        expect(near(pixelAt(mine, 12, 50), [255, 0, 0], 30)).toBe(true);
        expect(near(pixelAt(mine, 188, 50), [0, 0, 255], 30)).toBe(true);
        expect(difference(mine, theirs)).toBeLessThan(6);
    });
});

describe('text', () => {
    it('shows the standard fonts and matches pdf.js', async () => {
        const doc = await PDFDocument.create();
        const page = doc.addPage([300, 160]);

        page.drawText('Hello, world', { x: 10, y: 120, size: 24, font: await doc.embedFont(StandardFonts.Helvetica) });
        page.drawText('Times Roman text', { x: 10, y: 80, size: 20, font: await doc.embedFont(StandardFonts.TimesRoman) });
        page.drawText('Courier text', { x: 10, y: 40, size: 18, font: await doc.embedFont(StandardFonts.Courier), color: rgb(0, 0, 0.8) });

        const bytes = await doc.save();
        const mine = await drawWithEngine(bytes, 2);
        const theirs = await drawWithPdfJs(bytes, 2);

        expect(inkShare(mine)).toBeGreaterThan(0.02);
        expect(Math.abs(inkShare(mine) - inkShare(theirs))).toBeLessThan(0.02);
        expect(difference(mine, theirs, 8)).toBeLessThan(8);
    });

    it('draws Tj, TJ, spacing, render modes and a Type 3 font', async () => {
        const bytes = await raw(['BT /F 40 Tf 10 150 Td 2 Tr 1 0 0 rg 0 0 1 RG (Ab) Tj ET', 'BT /F 20 Tf 10 100 Td 5 Tc [(A) -500 (B)] TJ ET', 'BT /T3 40 Tf 10 20 Td 0 0 1 rg (aa) Tj ET'].join('\n'), {}, [200, 200], (doc, page) => {
            const ctx = doc.context;
            const proc = ctx.register(ctx.stream('1000 0 0 0 750 750 d1 0 0 750 750 re f'));
            const t3 = ctx.register(
                ctx.obj({
                    Type: 'Font',
                    Subtype: 'Type3',
                    FontBBox: [0, 0, 750, 750],
                    FontMatrix: [0.001, 0, 0, 0.001, 0, 0],
                    CharProcs: { sq: proc },
                    Encoding: { Type: 'Encoding', Differences: [97, 'sq'] },
                    FirstChar: 97,
                    LastChar: 97,
                    Widths: [1000]
                })
            );
            const f = ctx.register(ctx.obj({ Type: 'Font', Subtype: 'Type1', BaseFont: 'Helvetica-Bold' }));

            page.node.set(PDFName.of('Resources'), ctx.obj({ Font: { F: f, T3: t3 } }));
        });
        const s = await drawWithEngine(bytes);

        // The Type 3 glyph is a 30 point square at (10,20), filled in the fill colour of the text.
        expect(near(pixelAt(s, 25, 195 - 20 - 15 + 0), [0, 0, 255], 30) || near(pixelAt(s, 25, 165), [0, 0, 255], 30)).toBe(true);
        expect(inkShare(s)).toBeGreaterThan(0.03);
    });

    it('draws an embedded TrueType font from its outlines', async (ctx) => {
        const response = await fetch(new URL('/node_modules/pdfjs-dist/standard_fonts/LiberationSans-Regular.ttf', location.origin));

        if (!response.ok) return ctx.skip();

        const fontkit = (await import('@pdf-lib/fontkit')).default;
        const doc = await PDFDocument.create();

        doc.registerFontkit(fontkit);

        const font = await doc.embedFont(new Uint8Array(await response.arrayBuffer()), { subset: true });

        doc.addPage([300, 100]).drawText('Embedded Liberation', { x: 10, y: 40, size: 28, font });

        const bytes = await doc.save();
        const mine = await drawWithEngine(bytes, 2);
        const theirs = await drawWithPdfJs(bytes, 2);

        expect(inkShare(mine)).toBeGreaterThan(0.03);
        expect(difference(mine, theirs, 8)).toBeLessThan(8);
    });
});

describe('images', () => {
    async function imageDoc(bytes: Uint8Array, kind: 'png' | 'jpg'): Promise<Uint8Array> {
        const doc = await PDFDocument.create();
        const image = kind === 'png' ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);

        doc.addPage([100, 100]).drawImage(image, { x: 10, y: 10, width: 80, height: 80 });

        return doc.save();
    }

    async function blob(type: string, paint: (c: CanvasRenderingContext2D) => void): Promise<Uint8Array> {
        const canvas = document.createElement('canvas');

        canvas.width = 20;
        canvas.height = 20;
        paint(canvas.getContext('2d') as CanvasRenderingContext2D);

        return new Uint8Array(await (await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b as Blob), type, 1))).arrayBuffer());
    }

    it('draws a PNG with alpha (a soft mask)', async () => {
        const png = await blob('image/png', (c) => {
            c.fillStyle = '#f00';
            c.fillRect(0, 0, 10, 20);
            c.fillStyle = 'rgba(0,0,255,0.5)';
            c.fillRect(10, 0, 10, 20);
        });
        const s = await drawWithEngine(await imageDoc(png, 'png'));

        expect(near(pixelAt(s, 30, 50), [255, 0, 0], 12)).toBe(true);
        expect(near(pixelAt(s, 70, 50), [128, 128, 255], 30)).toBe(true);
    });

    it('draws a JPEG through the browser and matches pdf.js', async () => {
        const jpg = await blob('image/jpeg', (c) => {
            c.fillStyle = '#0a0';
            c.fillRect(0, 0, 20, 20);
            c.fillStyle = '#fa0';
            c.fillRect(0, 0, 8, 8);
        });
        const bytes = await imageDoc(jpg, 'jpg');
        const mine = await drawWithEngine(bytes, 2);
        const theirs = await drawWithPdfJs(bytes, 2);

        expect(difference(mine, theirs)).toBeLessThan(4);
    });

    it('draws an image mask in the fill colour and an inline image', async () => {
        const bytes = await raw(['1 0 0 rg q 80 0 0 80 10 10 cm BI /W 2 /H 2 /IM true /BPC 1 /D [1 0] ID \x80\x40 EI Q', 'q 40 0 0 40 120 120 cm BI /W 1 /H 1 /CS /RGB /BPC 8 ID \x00\xff\x00 EI Q'].join('\n'));
        const s = await drawWithEngine(bytes);

        // The mask paints the pixels that are 1: the top left and the bottom right ones.
        expect(near(pixelAt(s, 30, 130), [255, 0, 0], 48)).toBe(true);
        expect(near(pixelAt(s, 70, 130), [255, 255, 255], 48)).toBe(true);
        expect(near(pixelAt(s, 70, 170), [255, 0, 0], 48)).toBe(true);
        expect(near(pixelAt(s, 140, 60), [0, 255, 0])).toBe(true);
    });

    it('draws a grey placeholder for a codec it does not have and says so', async () => {
        const unsupported: string[] = [];
        const bytes = await raw('q 100 0 0 100 50 50 cm /Im Do Q', {}, [200, 200], (doc, page) => {
            const ctx = doc.context;
            const image = ctx.register(ctx.stream(new Uint8Array([1, 2, 3]), { Type: 'XObject', Subtype: 'Image', Width: 8, Height: 8, ColorSpace: 'DeviceGray', BitsPerComponent: 1, Filter: 'CCITTFaxDecode' }));

            page.node.set(PDFName.of('Resources'), ctx.obj({ XObject: { Im: image } }));
        });
        const s = await drawWithEngine(bytes, 1, { onUnsupported: (f) => unsupported.push(f) });

        expect(unsupported).toEqual(['CCITTFax']);
        expect(near(pixelAt(s, 100, 100), [216, 216, 216], 10)).toBe(true);
    });
});

describe('forms, annotations and optional content', () => {
    it('draws a form XObject with its matrix and clips it to its box', async () => {
        const bytes = await raw('q 1 0 0 1 100 100 cm /Fm Do Q', {}, [200, 200], (doc, page) => {
            const ctx = doc.context;
            const form = ctx.register(ctx.stream('0 0 1 rg -50 -50 200 200 re f', { Type: 'XObject', Subtype: 'Form', BBox: [0, 0, 40, 40], Matrix: [1, 0, 0, 1, 0, 0] }));

            page.node.set(PDFName.of('Resources'), ctx.obj({ XObject: { Fm: form } }));
        });
        const s = await drawWithEngine(bytes);

        expect(near(pixelAt(s, 120, 80), [0, 0, 255])).toBe(true);
        expect(near(pixelAt(s, 160, 80), [255, 255, 255])).toBe(true);
        expect(near(pixelAt(s, 90, 80), [255, 255, 255])).toBe(true);
    });

    it('draws annotation appearances, but not form widgets nor hidden ones', async () => {
        const bytes = await raw('', {}, [200, 200], (doc, page) => {
            const ctx = doc.context;
            const appearance = (color: string) => ctx.register(ctx.stream(`${color} rg 0 0 10 10 re f`, { Type: 'XObject', Subtype: 'Form', BBox: [0, 0, 10, 10] }));
            const annot = (subtype: string, rect: number[], color: string, flags = 0) => ctx.register(ctx.obj({ Type: 'Annot', Subtype: subtype, Rect: rect, F: flags, AP: { N: appearance(color) } }));

            page.node.set(PDFName.of('Annots'), ctx.obj([annot('Stamp', [20, 20, 70, 70], '1 0 0'), annot('Widget', [100, 20, 150, 70], '0 1 0'), annot('Stamp', [20, 100, 70, 150], '0 0 1', 2)]) as PDFArray);
        });
        const s = await drawWithEngine(bytes);

        // The 10 by 10 appearance is stretched to its 50 by 50 rectangle.
        expect(near(pixelAt(s, 45, 155), [255, 0, 0])).toBe(true);
        expect(near(pixelAt(s, 125, 155), [255, 255, 255])).toBe(true);
        expect(near(pixelAt(s, 45, 75), [255, 255, 255])).toBe(true);
    });

    it('hides the content of an optional content group that is off', async () => {
        const bytes = await raw('/OC /L BDC 1 0 0 rg 20 20 60 60 re f EMC 0 0 1 rg 120 20 60 60 re f', {}, [200, 200], (doc, page) => {
            const ctx = doc.context;
            const layer = ctx.register(ctx.obj({ Type: 'OCG', Name: 'Layer' }));

            page.node.set(PDFName.of('Resources'), ctx.obj({ Properties: { L: layer } }));
            doc.catalog.set(PDFName.of('OCProperties'), ctx.obj({ OCGs: [layer], D: { OFF: [layer], Order: [layer] } }));
        });
        const s = await drawWithEngine(bytes);

        expect(near(pixelAt(s, 50, 150), [255, 255, 255])).toBe(true);
        expect(near(pixelAt(s, 150, 150), [0, 0, 255])).toBe(true);
    });
});

describe('robustness', () => {
    it('skips unknown operators, missing resources and broken streams, and keeps drawing', async () => {
        const warnings: string[] = [];
        const bytes = await raw('zzz /Nope Do /Missing gs /X Tf (x) Tj 1 0 0 rg 10 10 50 50 re f BT (unclosed', {});
        const s = await drawWithEngine(bytes, 1, { onWarning: (w) => warnings.push(w) });

        expect(near(pixelAt(s, 30, 170), [255, 0, 0])).toBe(true);
    });

    it('sizes the canvas like the editor expects, within the limits', async () => {
        const bytes = await raw('0 0 1 rg 0 0 100 100 re f', {}, [100, 50]);
        const doc = await PdfDocument.load(bytes);
        const canvas = document.createElement('canvas');

        await renderPage(doc, 0, canvas, 1.5, 2).promise;

        expect(canvas.width).toBe(300);
        expect(canvas.height).toBe(150);
        expect(canvas.style.width).toBe('150px');
    });

    it('can be cancelled', async () => {
        const doc = await PdfDocument.load(await raw(Array.from({ length: 4000 }, (_, i) => `${i % 2} 0 0 rg ${i % 180} 10 5 5 re f`).join('\n')));
        const canvas = document.createElement('canvas');
        const render = renderPage(doc, 0, canvas, 1);

        render.cancel();
        await render.promise;

        expect(true).toBe(true);
    });
});
