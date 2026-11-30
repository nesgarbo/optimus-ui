/**
 * The PDF editor's hands: everything that reads or changes a document, on top of the PDF engine.
 *
 * Nothing here knows about the screen. Annotations are written into the pages as ordinary page content, the fields of the form
 * are filled in, and pages can be turned, deleted, moved, added and merged.
 *
 * @module pdf-editing
 */
import type { PdfAnnotation, PdfFontFamily, PdfImageAnnotation, PdfPageInfo } from '@openng/optimus-ui/types/pdfeditor';
import { PdfDocument } from './pdf-document';
import { applyFormValues, flattenForm } from './pdf-editing-form';
import { canEncodeWinAnsi, encodeWinAnsi, standardFontMetrics, type StandardFontName } from './pdf-fonts-standard';
import { importPage } from './pdf-copy';
import { PdfDict, PdfName, PdfRef, PdfStream } from './pdf-objects';
import { addResource, appendContent, normalizeRotation, pageGeometry, shownSize, shownToUser } from './pdf-page-content';
import { decodePng, decodeWithBrowser, readJpegInfo, type RasterImage } from './pdf-png';
import { formatNumber } from './pdf-save';
import { embedFont, TrueTypeFont, type EmbeddedFont } from './pdf-truetype';
import type { PdfFormValues } from '@openng/optimus-ui/types/pdfeditor';

export { applyFormValues, flattenForm, readForm } from './pdf-editing-form';

/** Padding inside a text annotation, in points. */
export const TEXT_PADDING = 2;
/** Space between lines, as a multiple of the font size. */
export const LINE_HEIGHT = 1.2;

const FONT_FILES: Record<PdfFontFamily, StandardFontName> = {
    helvetica: 'Helvetica',
    times: 'Times-Roman',
    courier: 'Courier'
};

/** Opens a document. A document that is encrypted is opened with the empty password and saved decrypted. */
export function loadPdf(bytes: ArrayBuffer | Uint8Array): Promise<PdfDocument> {
    return PdfDocument.load(bytes);
}

/** The pages of a document, with the size each is shown at. */
export function pageInfos(doc: PdfDocument): PdfPageInfo[] {
    return doc.getPages().map((page, index) => {
        const g = pageGeometry(page);
        const shown = shownSize(g.width, g.height, g.rotation);

        return { index, width: shown.width, height: shown.height, rotation: g.rotation };
    });
}

// -------------------------------------------------------------------------------------------------
// Text
// -------------------------------------------------------------------------------------------------

/** What the measurer can tell about text: how wide it is, and how far its first line rises above the baseline. */
export interface TextMeasurer {
    (text: string, size: number, family: PdfFontFamily): number;
    /** The height of the first line above its baseline, in points. */
    ascent(text: string, size: number, family: PdfFontFamily): number;
}

/** The characters a standard font has besides Latin-1: the ones of Windows-1252 that sit in the 0x80-0x9F range. */
const WIN_ANSI_EXTRA = new Set('€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ');

/** Whether text has a character that the standard fonts do not, so that it needs a font of its own. */
export function needsUnicode(text: string): boolean {
    for (const char of text) {
        const code = char.codePointAt(0)!;

        if (code === 10 || code === 13 || (code >= 32 && code < 127) || (code >= 160 && code <= 255)) continue;
        if (WIN_ANSI_EXTRA.has(char)) continue;

        return true;
    }

    return false;
}

function parseFont(data: ArrayBuffer | Uint8Array | null | undefined): TrueTypeFont | null {
    if (!data) return null;

    try {
        return TrueTypeFont.parse(data);
    } catch {
        // A file that is not a font is as good as none.
        return null;
    }
}

/**
 * Builds a measurer from the real metrics of the standard fonts, so that the screen wraps text as the file does. With a font of
 * its own -- a TrueType or OpenType file -- it measures the text the standard fonts cannot show with that font.
 */
export async function createTextMeasurer(unicodeFont?: ArrayBuffer | Uint8Array | null): Promise<TextMeasurer> {
    const custom = parseFont(unicodeFont);
    const standard = (family: PdfFontFamily) => standardFontMetrics(FONT_FILES[family] ?? 'Helvetica')!;
    const useCustom = (text: string) => custom !== null && needsUnicode(text);
    const measure = ((text: string, size: number, family: PdfFontFamily) => (useCustom(text) ? custom!.widthOfText(text, size) : standard(family).widthOfText(safeText(text), size))) as TextMeasurer;

    measure.ascent = (text, size, family) => (useCustom(text) ? custom!.ascentAtSize(size) : (standard(family).ascent * size) / 1000);

    return measure;
}

/** Replaces what a standard font cannot show -- it has the characters of Latin-1 and a few more -- with a question mark. */
export function safeText(text: string): string {
    let out = '';

    for (const char of text) out += char === '\n' || canEncodeWinAnsi(char) ? char : '?';

    return out;
}

/** Breaks text into lines that fit a width: at the newlines, then at spaces, and inside a word that is longer than the line. */
export function wrapText(text: string, maxWidth: number, measure: (text: string) => number): string[] {
    const lines: string[] = [];

    for (const paragraph of text.split('\n')) {
        let line = '';

        for (const word of paragraph.split(' ')) {
            const candidate = line ? `${line} ${word}` : word;

            if (measure(candidate) <= maxWidth || !candidate) {
                line = candidate;
                continue;
            }

            if (line) lines.push(line);

            line = word;

            // A word wider than the line is cut where it stops fitting.
            while (line.length > 1 && measure(line) > maxWidth) {
                let cut = line.length - 1;

                while (cut > 1 && measure(line.slice(0, cut)) > maxWidth) cut--;

                lines.push(line.slice(0, cut));
                line = line.slice(cut);
            }
        }

        lines.push(line);
    }

    return lines;
}

/** Parses `#rgb`, `#rrggbb`, `rgb()` or `rgba()` into 0..1 channels. Anything else is black. */
function parseColor(color: string): { r: number; g: number; b: number } {
    const text = (color || '').trim().toLowerCase();
    let m = /^#([0-9a-f]{3})$/.exec(text);

    if (m) return { r: parseInt(m[1][0] + m[1][0], 16) / 255, g: parseInt(m[1][1] + m[1][1], 16) / 255, b: parseInt(m[1][2] + m[1][2], 16) / 255 };

    m = /^#([0-9a-f]{6})(?:[0-9a-f]{2})?$/.exec(text);

    if (m) return { r: parseInt(m[1].slice(0, 2), 16) / 255, g: parseInt(m[1].slice(2, 4), 16) / 255, b: parseInt(m[1].slice(4, 6), 16) / 255 };

    const rgb = /^rgba?\(\s*(\d+(?:\.\d+)?)[ ,]+(\d+(?:\.\d+)?)[ ,]+(\d+(?:\.\d+)?)/.exec(text);

    if (rgb) return { r: Math.min(+rgb[1], 255) / 255, g: Math.min(+rgb[2], 255) / 255, b: Math.min(+rgb[3], 255) / 255 };

    return { r: 0, g: 0, b: 0 };
}

// -------------------------------------------------------------------------------------------------
// Annotations
// -------------------------------------------------------------------------------------------------

function dataUrlBytes(url: string): Uint8Array {
    const match = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(url);

    if (!match) throw new Error('Not a data URL');

    const raw = match[2] ? atob(match[3]) : decodeURIComponent(match[3]);
    const bytes = new Uint8Array(raw.length);

    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);

    return bytes;
}

const standardFonts = new WeakMap<PdfDocument, Map<string, PdfRef>>();

function standardFontRef(doc: PdfDocument, family: PdfFontFamily): PdfRef {
    let cache = standardFonts.get(doc);

    if (!cache) standardFonts.set(doc, (cache = new Map()));

    const name = FONT_FILES[family] ?? 'Helvetica';
    let ref = cache.get(name);

    if (!ref) {
        ref = doc.add(new PdfDict({ Type: PdfName.of('Font'), Subtype: PdfName.of('Type1'), BaseFont: PdfName.of(name), Encoding: PdfName.of('WinAnsiEncoding') }));
        cache.set(name, ref);
    }

    return ref;
}

function pdfString(bytes: Uint8Array): string {
    let out = '(';

    for (const b of bytes) out += b === 0x28 || b === 0x29 || b === 0x5c ? '\\' + String.fromCharCode(b) : b < 32 || b > 126 ? '\\' + b.toString(8).padStart(3, '0') : String.fromCharCode(b);

    return out + ')';
}

const num = formatNumber;
const KAPPA = 0.5522847498;

function ellipsePath(cx: number, cy: number, rx: number, ry: number): string {
    const ox = rx * KAPPA;
    const oy = ry * KAPPA;

    return (
        `${num(cx + rx)} ${num(cy)} m ` +
        `${num(cx + rx)} ${num(cy + oy)} ${num(cx + ox)} ${num(cy + ry)} ${num(cx)} ${num(cy + ry)} c ` +
        `${num(cx - ox)} ${num(cy + ry)} ${num(cx - rx)} ${num(cy + oy)} ${num(cx - rx)} ${num(cy)} c ` +
        `${num(cx - rx)} ${num(cy - oy)} ${num(cx - ox)} ${num(cy - ry)} ${num(cx)} ${num(cy - ry)} c ` +
        `${num(cx + ox)} ${num(cy - ry)} ${num(cx + rx)} ${num(cy - oy)} ${num(cx + rx)} ${num(cy)} c h `
    );
}

function rgbOps(color: string, stroke: boolean): string {
    const c = parseColor(color);

    return `${num(c.r)} ${num(c.g)} ${num(c.b)} ${stroke ? 'RG' : 'rg'} `;
}

async function embedImage(doc: PdfDocument, dataUrl: string): Promise<PdfRef> {
    const bytes = dataUrlBytes(dataUrl);

    if (bytes[0] === 0xff && bytes[1] === 0xd8) {
        const info = readJpegInfo(bytes);
        const dict = new PdfDict({
            Type: PdfName.of('XObject'),
            Subtype: PdfName.of('Image'),
            Width: info.width,
            Height: info.height,
            ColorSpace: PdfName.of(info.components === 1 ? 'DeviceGray' : info.components === 4 ? 'DeviceCMYK' : 'DeviceRGB'),
            BitsPerComponent: 8,
            Filter: PdfName.of('DCTDecode')
        });

        // Photoshop writes CMYK JPEGs inverted.
        if (info.components === 4 && info.adobe) dict.set('Decode', [1, 0, 1, 0, 1, 0, 1, 0]);

        return doc.add(new PdfStream(dict, bytes));
    }

    let image: RasterImage | null = null;

    try {
        image = decodePng(bytes);
    } catch {
        image = await decodeWithBrowser(bytes, 'image/png');
    }

    if (!image) throw new Error('The picture cannot be read');

    const dict = new PdfDict({
        Type: PdfName.of('XObject'),
        Subtype: PdfName.of('Image'),
        Width: image.width,
        Height: image.height,
        ColorSpace: PdfName.of(image.channels === 1 ? 'DeviceGray' : 'DeviceRGB'),
        BitsPerComponent: 8
    });

    if (image.alpha) {
        dict.set('SMask', doc.add(new PdfStream(new PdfDict({ Type: PdfName.of('XObject'), Subtype: PdfName.of('Image'), Width: image.width, Height: image.height, ColorSpace: PdfName.of('DeviceGray'), BitsPerComponent: 8 }), image.alpha)));
    }

    return doc.add(new PdfStream(dict, image.data));
}

/** Writes annotations into the pages of a document, as page content. They are no longer annotations after that: they are part of the page. */
export async function drawAnnotations(doc: PdfDocument, annotations: readonly PdfAnnotation[], options: { unicodeFont?: ArrayBuffer | Uint8Array | null } = {}): Promise<void> {
    if (!annotations.length) return;

    const pages = doc.getPages();
    const content = new Map<number, string>();
    const names = new Map<string, string>();
    const images = new Map<string, PdfRef>();
    const named = (page: number, key: string, make: () => string): string => {
        const id = `${page}|${key}`;
        let name = names.get(id);

        if (!name) {
            name = make();
            names.set(id, name);
        }

        return name;
    };
    let custom: EmbeddedFont | null | undefined;
    // The font of its own is embedded once, and only if some text needs it.
    const unicode = (): EmbeddedFont | null => {
        if (custom !== undefined) return custom;

        const font = parseFont(options.unicodeFont);

        custom = font ? embedFont(doc, font, { subset: true }) : null;

        return custom;
    };

    for (const a of annotations) {
        const page = pages[a.page];

        if (!page) continue;

        const g = pageGeometry(page);
        const shown = shownSize(g.width, g.height, g.rotation);
        const m = shownToUser(g.width, g.height, g.rotation, g.x0, g.y0);
        // Annotations are placed from the top; the page content is drawn from the bottom, so y is flipped once here.
        const up = (y: number) => shown.height - y;
        const opacity = (fill: number, stroke: number) => named(a.page, `gs${fill}/${stroke}`, () => addResource(doc, page, 'ExtGState', 'OGs', new PdfDict({ Type: PdfName.of('ExtGState'), ca: fill, CA: stroke })));
        let ops = '';

        try {
            switch (a.type) {
                case 'highlight':
                    ops += `/${opacity(a.opacity, a.opacity)} gs ${rgbOps(a.color, false)}${num(a.x)} ${num(up(a.y + a.height))} ${num(a.width)} ${num(a.height)} re f `;
                    break;
                case 'rectangle':
                case 'ellipse': {
                    const stroke = a.strokeWidth > 0;
                    const fill = !!a.fillColor;

                    if (!stroke && !fill) break;

                    if (fill) ops += `/${opacity(a.fillOpacity, 1)} gs ${rgbOps(a.fillColor, false)}`;
                    if (stroke) ops += `${rgbOps(a.color, true)}${num(a.strokeWidth)} w `;

                    ops += a.type === 'rectangle' ? `${num(a.x)} ${num(up(a.y + a.height))} ${num(a.width)} ${num(a.height)} re ` : ellipsePath(a.x + a.width / 2, up(a.y + a.height / 2), a.width / 2, a.height / 2);
                    ops += stroke && fill ? 'B ' : fill ? 'f ' : 'S ';
                    break;
                }
                case 'line':
                case 'arrow': {
                    ops += `${rgbOps(a.color, true)}${num(a.strokeWidth)} w 1 J 1 j ${num(a.x1)} ${num(up(a.y1))} m ${num(a.x2)} ${num(up(a.y2))} l S `;

                    if (a.type === 'arrow') {
                        const angle = Math.atan2(a.y2 - a.y1, a.x2 - a.x1);
                        const head = Math.max(a.strokeWidth * 4, 10);

                        for (const side of [-1, 1]) ops += `${num(a.x2)} ${num(up(a.y2))} m ${num(a.x2 - head * Math.cos(angle + (side * Math.PI) / 7))} ${num(up(a.y2 - head * Math.sin(angle + (side * Math.PI) / 7)))} l S `;
                    }

                    break;
                }
                case 'draw': {
                    if (!a.points.length) break;

                    if (a.points.length === 1) {
                        ops += `${rgbOps(a.color, false)}${ellipsePath(a.points[0][0], up(a.points[0][1]), a.strokeWidth / 2, a.strokeWidth / 2)}f `;
                        break;
                    }

                    ops += `${rgbOps(a.color, true)}${num(a.strokeWidth)} w 1 J 1 j `;
                    ops += a.points.map(([x, y], i) => `${num(x)} ${num(up(y))} ${i ? 'l' : 'm'}`).join(' ') + ' S ';
                    break;
                }
                case 'text': {
                    const own = needsUnicode(a.text) ? unicode() : null;
                    const metrics = standardFontMetrics(FONT_FILES[a.fontFamily] ?? 'Helvetica')!;
                    const width = (t: string) => (own ? own.font.widthOfText(t, a.fontSize) : metrics.widthOfText(safeText(t), a.fontSize));
                    const lines = wrapText(a.text, Math.max(a.width - TEXT_PADDING * 2, 1), width);
                    const ascent = own ? own.font.ascentAtSize(a.fontSize) : (metrics.ascent * a.fontSize) / 1000;
                    const fontName = named(a.page, own ? 'own' : `font${a.fontFamily}`, () => addResource(doc, page, 'Font', 'OF', own ? own.ref : standardFontRef(doc, a.fontFamily)));

                    ops += `${rgbOps(a.color, false)}BT /${fontName} ${num(a.fontSize)} Tf `;

                    lines.forEach((text, i) => {
                        if (!text) return;

                        const baseline = up(a.y + TEXT_PADDING) - ascent - i * a.fontSize * LINE_HEIGHT;

                        ops += `1 0 0 1 ${num(a.x + TEXT_PADDING)} ${num(baseline)} Tm ${own ? own.encodeHex(text) : pdfString(encodeWinAnsi(text))} Tj `;
                    });

                    ops += 'ET ';
                    break;
                }
                case 'image':
                case 'signature': {
                    const key = (a as PdfImageAnnotation).dataUrl;
                    let ref = images.get(key);

                    if (!ref) {
                        ref = await embedImage(doc, key);
                        images.set(key, ref);
                    }

                    const name = named(a.page, `im${ref.num}`, () => addResource(doc, page, 'XObject', 'OIm', ref as PdfRef));

                    ops += `q ${num(a.width)} 0 0 ${num(a.height)} ${num(a.x)} ${num(up(a.y + a.height))} cm /${name} Do Q `;
                    break;
                }
            }
        } catch (error) {
            // A picture that cannot be read is skipped; anything else is a bug and surfaces.
            if (!(a.type === 'image' || a.type === 'signature')) throw error;

            ops = '';
        }

        if (ops) content.set(a.page, (content.get(a.page) ?? '') + `q ${m.map(num).join(' ')} cm ${ops}Q\n`);
    }

    for (const [index, text] of content) appendContent(doc, pages[index], text);
}

// -------------------------------------------------------------------------------------------------
// Pages
// -------------------------------------------------------------------------------------------------

/** Turns a page by a multiple of 90 degrees, clockwise when positive. */
export function rotatePage(doc: PdfDocument, index: number, by: number): void {
    const page = doc.page(index);

    page.dict.set('Rotate', normalizeRotation(page.rotate + by));
}

/** Removes a page. A document keeps at least one. */
export function deletePage(doc: PdfDocument, index: number): void {
    if (doc.getPageCount() <= 1) throw new Error('A document needs at least one page');

    const refs = doc.pageRefs();

    refs.splice(index, 1);
    doc.setPageRefs(refs);
}

/** Moves a page from one position to another. */
export function movePage(doc: PdfDocument, from: number, to: number): Promise<void> {
    if (from !== to) {
        const refs = doc.pageRefs();
        const [moved] = refs.splice(from, 1);

        refs.splice(to, 0, moved);
        doc.setPageRefs(refs);
    }

    return Promise.resolve();
}

/** Adds an empty page, as large as the page next to it unless a size is given. */
export function insertBlankPage(doc: PdfDocument, at: number, size?: { width: number; height: number }): void {
    const count = doc.getPageCount();
    const g = count ? pageGeometry(doc.page(Math.min(Math.max(at - 1, 0), count - 1))) : null;
    const width = size?.width ?? g?.width ?? 595.28;
    const height = size?.height ?? g?.height ?? 841.89;
    const page = doc.add(new PdfDict({ Type: PdfName.of('Page'), MediaBox: [0, 0, width, height], Resources: new PdfDict() }));
    const refs = doc.pageRefs();

    refs.splice(Math.min(Math.max(at, 0), count), 0, page);
    doc.setPageRefs(refs);
}

/** Copies every page of another document into this one, at a position. Returns how many were added. */
export async function mergePdf(doc: PdfDocument, other: ArrayBuffer | Uint8Array, at = doc.getPageCount()): Promise<number> {
    const source = await loadPdf(other);
    const copies: PdfRef[] = [];

    for (let i = 0; i < source.getPageCount(); i++) copies.push(importPage(doc, source, i));

    const refs = doc.pageRefs();

    refs.splice(Math.min(Math.max(at, 0), refs.length), 0, ...copies);
    doc.setPageRefs(refs);

    return copies.length;
}

/** A new document made of some pages of this one. */
export async function extractPages(doc: PdfDocument, indexes: readonly number[]): Promise<Uint8Array> {
    const out = PdfDocument.create();
    const refs = indexes.map((i) => importPage(out, doc, i));

    out.setPageRefs(refs);

    return out.save();
}

// -------------------------------------------------------------------------------------------------
// Save
// -------------------------------------------------------------------------------------------------

/** Options of {@link exportPdf}. */
export interface ExportOptions {
    annotations?: readonly PdfAnnotation[];
    formValues?: PdfFormValues;
    /** Makes the form part of the pages. */
    flatten?: boolean;
    /** A TrueType or OpenType font for the text that the standard fonts cannot show. */
    unicodeFont?: ArrayBuffer | Uint8Array | null;
}

/** Makes the new file: the document with its form filled in and the annotations written into its pages. */
export async function exportPdf(bytes: ArrayBuffer | Uint8Array, options: ExportOptions = {}): Promise<Uint8Array> {
    const doc = await loadPdf(bytes);

    applyFormValues(doc, options.formValues ?? {});
    // The form is drawn before the annotations so that what is written over a field stays over it.
    if (options.flatten) flattenForm(doc);

    await drawAnnotations(doc, options.annotations ?? [], { unicodeFont: options.unicodeFont });

    return doc.save();
}

/** Whether bytes start like a PDF. */
export function looksLikePdf(bytes: Uint8Array): boolean {
    const head = new TextDecoder('latin1').decode(bytes.subarray(0, 1024));

    return head.includes('%PDF-');
}
