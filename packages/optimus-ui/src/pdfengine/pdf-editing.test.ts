import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import type { PdfAnnotation } from '@openng/optimus-ui/types/pdfeditor';
import { applyFormValues, createTextMeasurer, deletePage, drawAnnotations, exportPdf, extractPages, flattenForm, insertBlankPage, loadPdf, looksLikePdf, mergePdf, movePage, pageInfos, readForm, rotatePage, wrapText } from './pdf-editing';
import { PdfDocument } from './pdf-document';
import { standardFontMetrics, unicodeToWinAnsi } from './pdf-fonts-standard';
import { PdfDict, PdfName, PdfStream } from './pdf-objects';
import { decodePng } from './pdf-png';
import { testFontBytes } from './pdf-test-font';
import { renderWithPdfJs, viaPdfJs } from './pdf-test-support';
import { embedFont, TrueTypeFont } from './pdf-truetype';

async function sample(pages = 3, size: [number, number] = [300, 400]): Promise<Uint8Array> {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);

    for (let i = 0; i < pages; i++) doc.addPage(size).drawText(`Page ${i + 1}`, { x: 20, y: 360, size: 18, font });

    return doc.save();
}

async function withForm(): Promise<Uint8Array> {
    const doc = await PDFDocument.create();
    const page = doc.addPage([300, 400]);
    const second = doc.addPage([300, 400]);
    const form = doc.getForm();

    form.createTextField('name').addToPage(page, { x: 20, y: 340, width: 200, height: 24 });
    form.getTextField('name').setText('Ada');
    form.createCheckBox('agree').addToPage(page, { x: 20, y: 300, width: 16, height: 16 });
    form.createDropdown('size').addToPage(second, { x: 20, y: 340, width: 100, height: 22 });
    form.getDropdown('size').addOptions(['S', 'M', 'L']);

    const radio = form.createRadioGroup('plan');

    radio.addOptionToPage('free', page, { x: 20, y: 260, width: 14, height: 14 });
    radio.addOptionToPage('pro', page, { x: 80, y: 260, width: 14, height: 14 });

    return doc.save();
}

const widths = (doc: PdfDocument) => doc.getPages().map((p) => p.mediaBox[2] - p.mediaBox[0]);

describe('standard fonts', () => {
    it('measure as the AFM files say, and as pdf-lib measures', async () => {
        const lib = await PDFDocument.create();
        const metrics = standardFontMetrics('Helvetica')!;
        const font = await lib.embedFont(StandardFonts.Helvetica);

        expect(metrics.widthOfText('HIHI 1234', 12)).toBeCloseTo(font.widthOfTextAtSize('HIHI 1234', 12), 1);
        expect(standardFontMetrics('Courier-Bold')!.widthOfText('abc', 10)).toBeCloseTo(18, 5);
        expect(standardFontMetrics('ArialMT')!.name).toBe('Helvetica');
        expect(standardFontMetrics('ABCDEF+TimesNewRomanPS-BoldItalicMT')!.name).toBe('Times-BoldItalic');
        expect(standardFontMetrics('Symbol')!.widths(0x61)).toBeGreaterThan(0);
        expect(standardFontMetrics('Nope')).toBeNull();
        expect(unicodeToWinAnsi(0x20ac)).toBe(128);
        expect(unicodeToWinAnsi(0x416)).toBe(-1);
    });
});

describe('TrueType', () => {
    const real = async () => new Uint8Array(await (await fetch(new URL('/node_modules/pdfjs-dist/standard_fonts/LiberationSans-Regular.ttf', location.origin))).arrayBuffer());

    it('measures like fontkit does', async () => {
        const bytes = await real();
        const mine = TrueTypeFont.parse(bytes);
        const lib = await PDFDocument.create();

        lib.registerFontkit(fontkit);

        const font = await lib.embedFont(bytes, { subset: false });

        for (const text of ['Hello World', 'ñ é ü Å €', 'Привет Δ', 'iiii WWWW']) expect(mine.widthOfText(text, 12)).toBeCloseTo(font.widthOfTextAtSize(text, 12), 2);

        expect(mine.unitsPerEm).toBe(2048);
        expect(mine.glyphIndex(0x41)).toBeGreaterThan(0);
    });

    it('cuts a subset that fontkit and pdf.js accept, and that is a fraction of the font', async () => {
        const bytes = await real();
        const font = TrueTypeFont.parse(bytes);
        const gids = [0, ...Array.from('Hello Wörld Ä', (c) => font.glyphIndex(c.codePointAt(0)!))];
        const cut = font.subset(gids, new Map(gids.map((g, i) => [i, [0, 72, 101, 108, 108, 111, 32, 87, 246, 114, 108, 100, 32, 196][i]])));
        const again = TrueTypeFont.parse(cut.data);

        expect(cut.data.length).toBeLessThan(bytes.length / 5);
        expect(again.numGlyphs).toBeGreaterThanOrEqual(gids.length);
        expect(again.advance(1)).toBe(font.advance(gids[1]));

        const lib = await PDFDocument.create();

        lib.registerFontkit(fontkit);
        await lib.embedFont(cut.data, { subset: false });
    });

    it('writes text the standard fonts cannot show, which pdf.js reads back, from a font cut down to what is used', async () => {
        const bytes = await real();
        const note = { id: 't', page: 0, type: 'text', x: 20, y: 100, width: 250, height: 40, text: 'Привет Δ ñ ok', fontSize: 20, fontFamily: 'helvetica', color: '#000000' } as const;
        const out = await exportPdf(await sample(1), { annotations: [note], unicodeFont: bytes });
        const seen = await viaPdfJs(out);

        expect(seen.text[0]).toContain('Привет Δ ñ ok');
        expect(out.length).toBeLessThan(bytes.length / 4);

        const measure = await createTextMeasurer(bytes);

        expect(measure('Привет', 20, 'helvetica')).toBeGreaterThan(measure('Hello!', 20, 'helvetica') * 0.7);
    });

    it('also reads the small test font made by the subsetter, and fontkit agrees on it', async () => {
        const font = TrueTypeFont.parse(testFontBytes());
        const lib = await PDFDocument.create();

        lib.registerFontkit(fontkit);

        const oracle = await lib.embedFont(testFontBytes(), { subset: false });

        expect(font.widthOfText('Hello Привет', 10)).toBeCloseTo(oracle.widthOfTextAtSize('Hello Привет', 10), 2);
        expect(font.covers('Hello')).toBe(true);
        expect(font.covers('漢')).toBe(false);
    });

    it('embeds a CFF-flavoured OpenType font whole, as CIDFontType0', () => {
        const table = (name: string, data: number[]) => ({ name, data: Uint8Array.from(data) });
        const be16 = (n: number) => [n >> 8, n & 0xff];
        const head = new Array(54).fill(0);

        head[18] = 0x03;
        head[19] = 0xe8;
        const hhea = new Array(36).fill(0);

        hhea[35] = 1;
        const maxp = [0, 0, 0x50, 0, ...be16(1)];
        const tables = [table('CFF ', [1, 0, 4, 1]), table('head', head), table('hhea', hhea), table('hmtx', [0x02, 0x58, 0, 0]), table('maxp', maxp)];
        const file = new Uint8Array(12 + tables.length * 16 + tables.reduce((n, t) => n + t.data.length, 0));
        const view = new DataView(file.buffer);
        let at = 12 + tables.length * 16;

        view.setUint32(0, 0x4f54544f);
        view.setUint16(4, tables.length);
        tables.forEach((t, i) => {
            for (let k = 0; k < 4; k++) file[12 + i * 16 + k] = t.name.charCodeAt(k);

            view.setUint32(12 + i * 16 + 8, at);
            view.setUint32(12 + i * 16 + 12, t.data.length);
            file.set(t.data, at);
            at += t.data.length;
        });

        const doc = PdfDocument.create();
        const font = embedFont(doc, file);
        const type0 = doc.resolve(font.ref) as PdfDict;
        const cid = doc.resolve((type0.get('DescendantFonts') as never[])[0]) as PdfDict;
        const descriptor = doc.resolve(cid.get('FontDescriptor')) as PdfDict;

        expect(font.font.isCff).toBe(true);
        expect((cid.get('Subtype') as PdfName).value).toBe('CIDFontType0');
        expect(descriptor.has('FontFile3')).toBe(true);
        expect((doc.resolve(descriptor.get('FontFile3')) as PdfStream).dict.get('Subtype')).toBe(PdfName.of('OpenType'));
    });
});

describe('pages', () => {
    it('reports the size each page is shown at, turned or not', async () => {
        const doc = await loadPdf(await sample(2));

        rotatePage(doc, 1, 90);

        expect(pageInfos(doc)).toEqual([
            { index: 0, width: 300, height: 400, rotation: 0 },
            { index: 1, width: 400, height: 300, rotation: 90 }
        ]);
    });

    it('turns a page clockwise and anticlockwise, and a turn that goes round comes back', async () => {
        const doc = await loadPdf(await sample(1));

        rotatePage(doc, 0, 90);
        rotatePage(doc, 0, 90);
        expect(pageInfos(doc)[0].rotation).toBe(180);
        rotatePage(doc, 0, -270);
        expect(pageInfos(doc)[0].rotation).toBe(270);
        rotatePage(doc, 0, 90);
        expect(pageInfos(doc)[0].rotation).toBe(0);
    });

    it('deletes a page, and keeps the last one', async () => {
        const doc = await loadPdf(await sample(2));

        deletePage(doc, 0);
        expect(doc.getPageCount()).toBe(1);
        expect(() => deletePage(doc, 0)).toThrow('at least one page');
    });

    it('moves a page, and the saved file shows them in the new order', async () => {
        const doc = await loadPdf(await sample(3));

        await movePage(doc, 0, 2);
        expect((await viaPdfJs(await doc.save())).text).toEqual(['Page 2', 'Page 3', 'Page 1']);

        await movePage(doc, 2, 0);
        expect((await viaPdfJs(await doc.save())).text).toEqual(['Page 1', 'Page 2', 'Page 3']);
    });

    it('adds a blank page as large as the one before it, or as asked', async () => {
        const doc = await loadPdf(await sample(2, [300, 400]));

        insertBlankPage(doc, 1);
        insertBlankPage(doc, 0, { width: 50, height: 60 });
        insertBlankPage(doc, 99);

        expect(doc.getPages().map((p) => [p.mediaBox[2], p.mediaBox[3]])).toEqual([
            [50, 60],
            [300, 400],
            [300, 400],
            [300, 400],
            [300, 400]
        ]);
        expect((await viaPdfJs(await doc.save())).pages).toBe(5);
    });

    it('merges another document in, at a position, with its text and its size', async () => {
        const doc = await loadPdf(await sample(2, [300, 400]));
        const added = await mergePdf(doc, await sample(3, [350, 400]), 1);

        expect(added).toBe(3);
        expect(widths(doc)).toEqual([300, 350, 350, 350, 300]);
        expect((await viaPdfJs(await doc.save())).text).toEqual(['Page 1', 'Page 1', 'Page 2', 'Page 3', 'Page 2']);
    });

    it('extracts some pages into a new file', async () => {
        const doc = await loadPdf(await sample(4));
        const bytes = await extractPages(doc, [3, 1]);

        expect((await viaPdfJs(bytes)).text).toEqual(['Page 4', 'Page 2']);
        expect((await PDFDocument.load(bytes)).getPageCount()).toBe(2);
    });

    it('knows a PDF when it sees one', async () => {
        expect(looksLikePdf(await sample(1))).toBe(true);
        expect(looksLikePdf(new TextEncoder().encode('hello'))).toBe(false);
    });
});

describe('annotations', () => {
    const all: PdfAnnotation[] = [
        { id: '1', page: 0, type: 'text', x: 20, y: 20, width: 120, height: 40, text: 'Hello world, this wraps', fontSize: 12, fontFamily: 'times', color: '#ff0000' },
        { id: '2', page: 0, type: 'highlight', x: 20, y: 80, width: 100, height: 14, color: '#ffff00', opacity: 0.4 },
        { id: '3', page: 0, type: 'rectangle', x: 20, y: 110, width: 60, height: 30, color: '#0000ff', strokeWidth: 2, fillColor: '#00ff00', fillOpacity: 0.5 },
        { id: '4', page: 1, type: 'ellipse', x: 20, y: 110, width: 60, height: 30, color: '#0000ff', strokeWidth: 2, fillColor: '', fillOpacity: 1 },
        { id: '5', page: 1, type: 'line', x1: 10, y1: 10, x2: 100, y2: 100, color: '#000000', strokeWidth: 2 },
        { id: '6', page: 1, type: 'arrow', x1: 10, y1: 200, x2: 100, y2: 150, color: '#000000', strokeWidth: 2 },
        {
            id: '7',
            page: 2,
            type: 'draw',
            points: [
                [10, 10],
                [30, 40],
                [60, 20]
            ],
            color: '#8800ff',
            strokeWidth: 3
        },
        { id: '8', page: 2, type: 'draw', points: [[100, 100]], color: '#8800ff', strokeWidth: 4 }
    ];

    it('are written into the pages as content, and pdf.js and pdf-lib open the file with the same pages and the text', async () => {
        const bytes = await sample(3);
        const out = await exportPdf(bytes, { annotations: all });

        expect(out.length).toBeGreaterThan(bytes.length);
        expect((await loadPdf(out)).getPageCount()).toBe(3);
        expect((await PDFDocument.load(out)).getPageCount()).toBe(3);

        const seen = await viaPdfJs(out);

        expect(seen.pages).toBe(3);
        expect(seen.text[0]).toContain('Hello world, this');
        expect(seen.text[0]).toContain('wraps');
    });

    it('land where the page is shown, whatever its rotation', async () => {
        const rect: PdfAnnotation = { id: 'r', page: 0, type: 'rectangle', x: 20, y: 20, width: 40, height: 40, color: '#000000', strokeWidth: 0, fillColor: '#00ff00', fillOpacity: 1 };

        for (const turn of [0, 90, 180, 270]) {
            const doc = await loadPdf(await sample(1, [300, 400]));

            rotatePage(doc, 0, turn);
            await drawAnnotations(doc, [rect]);

            const shown = pageInfos(doc)[0];
            const view = await renderWithPdfJs(await doc.save());

            expect(view.width).toBe(shown.width);
            expect(view.pixel(40, 40)).toEqual([0, 255, 0, 255]);
            expect(view.pixel(shown.width / 2, shown.height / 2)).toEqual([255, 255, 255, 255]);
        }
    });

    it('draw translucent shapes and a PNG with an alpha channel, and a JPEG', async () => {
        const canvas = document.createElement('canvas');

        canvas.width = canvas.height = 8;

        const context = canvas.getContext('2d')!;

        context.fillStyle = 'rgba(255, 0, 0, 0.5)';
        context.fillRect(0, 0, 8, 8);

        const png = canvas.toDataURL('image/png');

        context.clearRect(0, 0, 8, 8);
        context.fillStyle = '#0000ff';
        context.fillRect(0, 0, 8, 8);

        const jpeg = canvas.toDataURL('image/jpeg');
        const doc = await loadPdf(await sample(1, [200, 200]));

        await drawAnnotations(doc, [
            { id: 'a', page: 0, type: 'image', x: 10, y: 10, width: 50, height: 50, dataUrl: png },
            { id: 'b', page: 0, type: 'signature', x: 100, y: 10, width: 50, height: 50, dataUrl: jpeg },
            { id: 'c', page: 0, type: 'highlight', x: 10, y: 100, width: 50, height: 50, color: '#ff0000', opacity: 0.5 }
        ]);

        const view = await renderWithPdfJs(await doc.save());
        const near = (got: number[], want: number[], by = 12) => got.every((v, i) => Math.abs(v - want[i]) <= by);

        expect(near(view.pixel(30, 30), [255, 127, 127, 255])).toBe(true);
        expect(near(view.pixel(120, 30), [0, 0, 255, 255], 30)).toBe(true);
        expect(near(view.pixel(30, 120), [255, 127, 127, 255])).toBe(true);
        expect(decodePng(Uint8Array.from(atob(png.split(',')[1]), (c) => c.charCodeAt(0))).alpha![0]).toBeGreaterThan(120);
    });

    it('skip a page that is not there, and an empty list does nothing', async () => {
        const doc = await loadPdf(await sample(1));

        await drawAnnotations(doc, [{ ...(all[2] as never as PdfAnnotation), page: 7 }]);
        await drawAnnotations(doc, []);
        expect(doc.getPageCount()).toBe(1);
    });

    it('cope with characters a standard font does not have', async () => {
        const out = await exportPdf(await sample(1), { annotations: [{ ...(all[0] as never as PdfAnnotation), text: 'Привет 日本 ok ñ é' } as PdfAnnotation] });

        expect((await viaPdfJs(out)).text[0]).toContain('ok ñ é');
    });

    it('wrap text where it stops fitting, at newlines, and inside a word too long for a line', async () => {
        const measure = await createTextMeasurer();
        const width = (t: string) => measure(t, 10, 'helvetica');

        expect(wrapText('one two three four five six', width('one two three') + 1, width)).toEqual(['one two three', 'four five six']);
        expect(wrapText('a\n\nb', 500, width)).toEqual(['a', '', 'b']);

        const lines = wrapText('supercalifragilisticexpialidocious', width('supercali') + 1, width);

        expect(lines.length).toBeGreaterThan(2);
        expect(lines.join('')).toBe('supercalifragilisticexpialidocious');
    });

    it('measure the three standard fonts differently', async () => {
        const measure = await createTextMeasurer();
        const w = ['helvetica', 'times', 'courier'].map((f) => measure('Hello World', 12, f as never));

        expect(new Set(w).size).toBe(3);
        expect(w[2]).toBeCloseTo(11 * 0.6 * 12, 1);
    });
});

describe('form', () => {
    it('lists the fields with their type, value, page and place', async () => {
        const fields = readForm(await loadPdf(await withForm()));
        const by = (name: string) => fields.filter((f) => f.name === name);

        expect(fields.map((f) => f.name)).toEqual(['name', 'agree', 'size', 'plan', 'plan']);
        expect(by('name')[0]).toMatchObject({ type: 'text', page: 0, value: 'Ada' });
        expect(by('name')[0].width).toBeGreaterThanOrEqual(200);
        expect(by('name')[0].width).toBeLessThanOrEqual(202);
        expect(by('name')[0].x).toBeLessThanOrEqual(20);
        expect(by('name')[0].y + by('name')[0].height).toBeLessThanOrEqual(400 - 340 + 2);
        expect(by('agree')[0]).toMatchObject({ type: 'checkbox', value: false });
        expect(by('size')[0]).toMatchObject({ type: 'dropdown', page: 1, options: ['S', 'M', 'L'] });
        expect(by('plan').map((f) => f.option)).toEqual(['free', 'pro']);
        expect(by('plan')[0].type).toBe('radio');
    });

    it('places a field of a turned page as the page is shown', async () => {
        const doc = await loadPdf(await withForm());

        rotatePage(doc, 0, 90);

        const f = readForm(doc).find((x) => x.name === 'name')!;

        expect(f.width).toBeCloseTo(25, 0);
        expect(f.height).toBeCloseTo(201, 0);
    });

    it('fills in the fields, and the values come back out of the saved file, and out of pdf-lib', async () => {
        const out = await exportPdf(await withForm(), { formValues: { name: 'Grace', agree: true, size: 'L', plan: 'pro', missing: 'x' } });
        const fields = readForm(await loadPdf(out));
        const value = (name: string) => fields.find((f) => f.name === name)!.value;

        expect(value('name')).toBe('Grace');
        expect(value('agree')).toBe(true);
        expect(value('size')).toBe('L');
        expect(value('plan')).toBe('pro');

        const lib = (await PDFDocument.load(out)).getForm();

        expect(lib.getTextField('name').getText()).toBe('Grace');
        expect(lib.getCheckBox('agree').isChecked()).toBe(true);
        expect(lib.getDropdown('size').getSelected()).toEqual(['L']);
        expect(lib.getRadioGroup('plan').getSelected()).toBe('pro');
    });

    it('draws the value of a field in an appearance a viewer shows', async () => {
        const out = await exportPdf(await withForm(), { formValues: { name: 'Grace' } });
        const view = await renderWithPdfJs(out);
        let dark = 0;

        // The box of the field, as it is shown: from y 36 to 60 at x 20.
        for (let x = 22; x < 80; x++) for (let y = 38; y < 58; y++) if (view.pixel(x, y)[0] < 128) dark++;

        expect(dark).toBeGreaterThan(30);
    });

    it('ignores a value the field cannot hold', async () => {
        const doc = await loadPdf(await withForm());

        expect(() => applyFormValues(doc, { plan: 'gold', size: 'XL', agree: 'not a boolean' as never })).not.toThrow();
        expect(readForm(doc).find((f) => f.name === 'plan')!.value).toBe('');
        expect(readForm(doc).find((f) => f.name === 'size')!.value).toBe('');
    });

    it('can be made part of the pages, with the filled values drawn into them', async () => {
        const doc = await loadPdf(await withForm());

        applyFormValues(doc, { name: 'Grace', agree: true });
        flattenForm(doc);

        expect(readForm(doc)).toEqual([]);

        const out = await doc.save();

        expect((await viaPdfJs(out)).text[0]).toContain('Grace');
        expect((await PDFDocument.load(out)).getForm().getFields().length).toBe(0);
    });

    it('is empty for a document without a form', async () => {
        expect(readForm(await loadPdf(await sample(1)))).toEqual([]);
    });

    it('survives a merge: the fields of the copied pages are still fields', async () => {
        const doc = await loadPdf(await sample(1));

        await mergePdf(doc, await withForm());

        expect(readForm(doc).map((f) => f.name)).toEqual(['name', 'agree', 'plan', 'plan', 'size']);
        expect(readForm(doc)[0].page).toBe(1);
    });
});
