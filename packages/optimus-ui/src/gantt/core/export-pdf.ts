/**
 * The first-party PDF backend. Embeds static TrueType fonts as Identity-H CID fonts with a ToUnicode map (searchable, copyable text),
 * adds ActualText for right-to-left runs, draws rectangles and absolute M/L/H/V/C/Z paths, embeds JPEG as DCT and noninterlaced 8-bit
 * gray or RGB PNG through a Flate predictor, clips layers and links the page references. No tagged PDF or PDF/UA claim.
 */
import { parseColor, parsePath, hasRtl, inspectImage, type ImageInfo, type PageScene, type Rgb, type SceneEnvironment } from './export-scene';
import { paragraphRtl, shapeVisual, subsetFont, type FontInfo } from './export-font';

const PX_TO_PT = 0.75;
const encoder = new TextEncoder();
const num = (value: number): string => {
    const text = (Math.round(value * 1000) / 1000).toFixed(3).replace(/\.?0+$/, '');
    return text === '' || text === '-0' ? '0' : text;
};
const colorOps = (rgb: Rgb, op: 'rg' | 'RG'): string => `${rgb.map((c) => num(c / 255)).join(' ')} ${op}`;
const hex4 = (code: number): string => code.toString(16).padStart(4, '0').toUpperCase();
const utf16Hex = (text: string): string => {
    let out = '';
    for (let i = 0; i < text.length; i++) out += hex4(text.charCodeAt(i));
    return out;
};

/** zlib-wrapped deflate through `CompressionStream` when available; stored bytes otherwise (a `FlateDecode` stream is then not used). */
async function deflate(bytes: Uint8Array): Promise<Uint8Array | null> {
    const Compression = (globalThis as { CompressionStream?: new (format: string) => { readable: ReadableStream<Uint8Array>; writable: WritableStream<Uint8Array> } }).CompressionStream;
    if (!Compression) return null;
    const stream = new Compression('deflate');
    const writer = stream.writable.getWriter();
    void writer.write(bytes).then(() => writer.close());
    const reader = stream.readable.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        total += value.length;
    }
    const out = new Uint8Array(total);
    let at = 0;
    for (const chunk of chunks) {
        out.set(chunk, at);
        at += chunk.length;
    }
    return out;
}

class Writer {
    readonly #chunks: Uint8Array[] = [];
    readonly #offsets = new Map<number, number>();
    #length = 0;

    raw(data: Uint8Array | string): void {
        const bytes = typeof data === 'string' ? encoder.encode(data) : data;
        this.#chunks.push(bytes);
        this.#length += bytes.length;
    }

    object(id: number, dictionary: string, stream?: Uint8Array): void {
        this.#offsets.set(id, this.#length);
        if (stream) {
            this.raw(`${id} 0 obj\n<< ${dictionary} /Length ${stream.length} >>\nstream\n`);
            this.raw(stream);
            this.raw('\nendstream\nendobj\n');
        } else {
            this.raw(`${id} 0 obj\n${dictionary}\nendobj\n`);
        }
    }

    finish(root: number, info: number, count: number): Uint8Array {
        const start = this.#length;
        let table = `xref\n0 ${count + 1}\n0000000000 65535 f \n`;
        for (let id = 1; id <= count; id++) table += `${String(this.#offsets.get(id) ?? 0).padStart(10, '0')} 00000 n \n`;
        this.raw(table + `trailer\n<< /Size ${count + 1} /Root ${root} 0 R /Info ${info} 0 R >>\nstartxref\n${start}\n%%EOF\n`);
        const out = new Uint8Array(this.#length);
        let at = 0;
        for (const chunk of this.#chunks) {
            out.set(chunk, at);
            at += chunk.length;
        }
        return out;
    }
}

interface FontUse {
    readonly font: FontInfo;
    readonly glyphs: Map<number, string>;
    name: string;
}

export interface PdfMeta {
    readonly language: string;
    readonly title: string;
}

/** Renders the pages to PDF bytes. Colors, paths, fonts and assets are validated beforehand by the scene validation. */
export async function renderPdf(pages: readonly PageScene[], env: SceneEnvironment, meta: PdfMeta): Promise<Uint8Array> {
    const fontUse = new Map<string, FontUse>();
    const imageUse = new Map<string, { id: number; info: ImageInfo; name: string }>();
    const useFont = (font: FontInfo): FontUse => {
        let item = fontUse.get(font.id);
        if (!item) {
            item = { font, glyphs: new Map(), name: `F${fontUse.size + 1}` };
            fontUse.set(font.id, item);
        }
        return item;
    };

    // Object ids: 1 catalog, 2 pages, 3 info, then page and content pairs, then fonts and images.
    const pageIds = pages.map((_, i) => 4 + i * 2);
    const contentIds = pages.map((_, i) => 5 + i * 2);
    let nextId = 4 + pages.length * 2;
    const imageIdOf = (assetId: string): { id: number; info: ImageInfo; name: string } => {
        let item = imageUse.get(assetId);
        if (!item) {
            const asset = env.assets.get(assetId)!;
            const inspected = inspectImage(asset);
            if (inspected.ok === false) throw new Error(inspected.message);
            item = { id: nextId++, info: inspected.image, name: `Im${imageUse.size + 1}` };
            imageUse.set(assetId, item);
        }
        return item;
    };

    const contents: string[] = [];
    const pageResources: { fonts: Set<string>; images: Set<string> }[] = [];
    for (const page of pages) {
        const resources = { fonts: new Set<string>(), images: new Set<string>() };
        pageResources.push(resources);
        const ops: string[] = [`q ${num(PX_TO_PT)} 0 0 ${num(-PX_TO_PT)} 0 ${num(page.height * PX_TO_PT)} cm`];
        if (page.background) {
            const rgb = parseColor(page.background);
            if (rgb) ops.push(colorOps(rgb, 'rg'), `0 0 ${num(page.width)} ${num(page.height)} re f`);
        }
        for (const layer of page.layers) {
            ops.push('q');
            if (layer.clip) ops.push(`${num(layer.clip.x)} ${num(layer.clip.y)} ${num(layer.clip.width)} ${num(layer.clip.height)} re W n`);
            for (const node of layer.nodes) {
                if (node.kind === 'rect') {
                    const rgb = parseColor(node.fill) as Rgb;
                    ops.push(colorOps(rgb, 'rg'), `${num(node.x)} ${num(node.y)} ${num(node.width)} ${num(node.height)} re f`);
                } else if (node.kind === 'path') {
                    const parsed = parsePath(node.d);
                    if (!parsed.ok) continue;
                    const rgb = parseColor(node.stroke) as Rgb;
                    ops.push(colorOps(rgb, 'RG'), `${num(node.strokeWidth)} w 1 J 1 j`);
                    let x = 0;
                    let y = 0;
                    for (const segment of parsed.segments) {
                        if (segment.c === 'M') {
                            [x, y] = segment.v;
                            ops.push(`${num(x)} ${num(y)} m`);
                        } else if (segment.c === 'L') {
                            [x, y] = segment.v;
                            ops.push(`${num(x)} ${num(y)} l`);
                        } else if (segment.c === 'H') {
                            x = segment.v[0];
                            ops.push(`${num(x)} ${num(y)} l`);
                        } else if (segment.c === 'V') {
                            y = segment.v[0];
                            ops.push(`${num(x)} ${num(y)} l`);
                        } else if (segment.c === 'C') {
                            const [x1, y1, x2, y2, x3, y3] = segment.v;
                            ops.push(`${num(x1)} ${num(y1)} ${num(x2)} ${num(y2)} ${num(x3)} ${num(y3)} c`);
                            x = x3;
                            y = y3;
                        } else {
                            ops.push('h');
                        }
                    }
                    ops.push('S');
                } else if (node.kind === 'image') {
                    const image = imageIdOf(node.assetId);
                    resources.images.add(node.assetId);
                    ops.push(`q ${num(node.width)} 0 0 ${num(-node.height)} ${num(node.x)} ${num(node.y + node.height)} cm /${image.name} Do Q`);
                } else {
                    const font = env.fonts.get(node.fontId) as FontInfo;
                    const use = useFont(font);
                    resources.fonts.add(node.fontId);
                    const rtl = paragraphRtl(node.text);
                    const shaped = shapeVisual(node.text, rtl);
                    let gids = '';
                    let width = 0;
                    for (const glyph of shaped) {
                        const gid = font.glyph(glyph.codePoint);
                        gids += hex4(gid);
                        width += font.advance(gid);
                        if (!use.glyphs.has(gid)) use.glyphs.set(gid, glyph.logical || String.fromCodePoint(glyph.codePoint));
                    }
                    const rgb = parseColor(node.color) as Rgb;
                    // Node x is the left edge in both directions: visual order is already left to right here.
                    const marked = hasRtl(node.text);
                    if (marked) ops.push(`/Span << /ActualText <FEFF${utf16Hex(node.text)}> >> BDC`);
                    ops.push(colorOps(rgb, 'rg'), `BT /${use.name} ${num(node.fontSize)} Tf 1 0 0 -1 ${num(node.x)} ${num(node.y)} Tm <${gids}> Tj ET`);
                    if (marked) ops.push('EMC');
                    void width;
                }
            }
            ops.push('Q');
        }
        ops.push('Q');
        contents.push(ops.join('\n'));
    }

    const writer = new Writer();
    writer.raw('%PDF-1.7\n%âãÏÓ\n');
    const fontIds = new Map<string, { descendant: number; descriptor: number; file: number; root: number; unicode: number }>();
    for (const [id] of fontUse) fontIds.set(id, { descendant: nextId++, descriptor: nextId++, file: nextId++, root: nextId++, unicode: nextId++ });
    const count = nextId - 1;

    writer.object(1, `<< /Type /Catalog /Pages 2 0 R /Lang (${meta.language.replace(/[^A-Za-z-]/g, '') || 'en'}) /ViewerPreferences << /DisplayDocTitle true >> >>`);
    writer.object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] >>`);
    writer.object(3, `<< /Title <FEFF${utf16Hex(meta.title)}> /Producer (Optimus UI Gantt) >>`);

    for (let i = 0; i < pages.length; i++) {
        const page = pages[i] as PageScene;
        const resources = pageResources[i] as { fonts: Set<string>; images: Set<string> };
        const fontEntries = [...resources.fonts].map((id) => `/${(fontUse.get(id) as FontUse).name} ${(fontIds.get(id) as { root: number }).root} 0 R`).join(' ');
        const imageEntries = [...resources.images].map((id) => `/${(imageUse.get(id) as { name: string }).name} ${(imageUse.get(id) as { id: number }).id} 0 R`).join(' ');
        const annots = page.links
            .filter((link) => link.page >= 1 && link.page <= pages.length)
            .map((link) => {
                const x1 = link.box.x * PX_TO_PT;
                const x2 = (link.box.x + link.box.width) * PX_TO_PT;
                const y1 = (page.height - link.box.y - link.box.height) * PX_TO_PT;
                const y2 = (page.height - link.box.y) * PX_TO_PT;
                return `<< /Type /Annot /Subtype /Link /Rect [${num(x1)} ${num(y1)} ${num(x2)} ${num(y2)}] /Border [0 0 0] /Dest [${pageIds[link.page - 1]} 0 R /Fit] >>`;
            });
        writer.object(
            pageIds[i] as number,
            `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(page.width * PX_TO_PT)} ${num(page.height * PX_TO_PT)}] /Contents ${contentIds[i]} 0 R /Resources << /ProcSet [/PDF /Text /ImageB /ImageC]${fontEntries ? ` /Font << ${fontEntries} >>` : ''}${imageEntries ? ` /XObject << ${imageEntries} >>` : ''} >>${annots.length ? ` /Annots [${annots.join(' ')}]` : ''} >>`
        );
        const body = encoder.encode(contents[i] as string);
        const packed = await deflate(body);
        writer.object(contentIds[i] as number, packed ? '/Filter /FlateDecode' : '', packed ?? body);
    }

    for (const [assetId, item] of imageUse) {
        void assetId;
        const info = item.info;
        const space = info.components === 1 ? '/DeviceGray' : '/DeviceRGB';
        if (info.format === 'jpeg') writer.object(item.id, `/Type /XObject /Subtype /Image /Width ${info.width} /Height ${info.height} /ColorSpace ${space} /BitsPerComponent 8 /Filter /DCTDecode`, info.bytes);
        else
            writer.object(
                item.id,
                `/Type /XObject /Subtype /Image /Width ${info.width} /Height ${info.height} /ColorSpace ${space} /BitsPerComponent 8 /Filter /FlateDecode /DecodeParms << /Predictor 15 /Colors ${info.components} /BitsPerComponent 8 /Columns ${info.width} >>`,
                info.data
            );
    }

    for (const [id, use] of fontUse) {
        const ids = fontIds.get(id) as { descendant: number; descriptor: number; file: number; root: number; unicode: number };
        const font = use.font;
        const scale = 1000 / font.unitsPerEm;
        const baseName = `${font.family}-${font.weight}${font.italic ? 'Italic' : ''}`.replace(/[^A-Za-z0-9-]/g, '');
        const gids = [...use.glyphs.keys()].sort((a, b) => a - b);
        const widths = gids.map((gid) => `${gid} [${num(font.advance(gid) * scale)}]`).join(' ');
        writer.object(ids.root, `<< /Type /Font /Subtype /Type0 /BaseFont /${baseName} /Encoding /Identity-H /DescendantFonts [${ids.descendant} 0 R] /ToUnicode ${ids.unicode} 0 R >>`);
        writer.object(
            ids.descendant,
            `<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${baseName} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${ids.descriptor} 0 R /CIDToGIDMap /Identity /DW 500 /W [${widths}] >>`
        );
        const [x0, y0, x1, y1] = font.bbox;
        writer.object(
            ids.descriptor,
            `<< /Type /FontDescriptor /FontName /${baseName} /Flags 4 /FontBBox [${num(x0 * scale)} ${num(y0 * scale)} ${num(x1 * scale)} ${num(y1 * scale)}] /ItalicAngle ${font.italic ? -12 : 0} /Ascent ${num(font.ascent * scale)} /Descent ${num(font.descent * scale)} /CapHeight ${num(font.capHeight * scale)} /StemV 80 /FontFile2 ${ids.file} 0 R >>`
        );
        const subset = subsetFont(font, gids);
        const file = (await deflate(subset)) ?? subset;
        writer.object(ids.file, `/Length1 ${subset.length}${file === subset ? '' : ' /Filter /FlateDecode'}`, file);
        const entries = gids.map((gid) => `<${hex4(gid)}> <${utf16Hex(use.glyphs.get(gid) as string)}>`);
        const blocks: string[] = [];
        for (let start = 0; start < entries.length; start += 100) blocks.push(`${Math.min(100, entries.length - start)} beginbfchar\n${entries.slice(start, start + 100).join('\n')}\nendbfchar`);
        const cmap = `/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n${blocks.join('\n')}\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend`;
        writer.object(ids.unicode, '', encoder.encode(cmap));
    }

    return writer.finish(1, 3, count);
}
