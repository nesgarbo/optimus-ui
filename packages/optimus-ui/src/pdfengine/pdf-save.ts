/**
 * Writing a document: a full rewrite of everything that can be reached from the trailer, renumbered, as a classic cross-reference table or,
 * when object streams are asked for, as packed objects and a cross-reference stream.
 *
 * The output is never encrypted. Data that was encrypted in the source has been decrypted as it was read, so it is written plain.
 */
import { encodeFlate } from './pdf-filters';
import { PdfDict, PdfName, PdfRef, PdfStream, PdfString, type PdfObject } from './pdf-objects';
import type { PdfDocument } from './pdf-document';

/**
 * Options of `PdfDocument.save`.
 *
 * @group Interface
 */
export interface PdfSaveOptions {
    /**
     * Compresses the streams that are not compressed yet with Flate. On by default.
     */
    compress?: boolean;
    /**
     * Packs the objects that can be packed into object streams and writes a cross-reference stream (PDF 1.5). Off by default.
     */
    objectStreams?: boolean;
}

const latin1 = (text: string): Uint8Array => {
    const out = new Uint8Array(text.length);

    for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i) & 0xff;

    return out;
};

/**
 * A growing byte buffer.
 */
class ByteWriter {
    private buffer = new Uint8Array(1 << 16);
    length = 0;

    private reserve(extra: number): void {
        if (this.length + extra <= this.buffer.length) return;

        const grown = new Uint8Array(Math.max(this.buffer.length * 2, this.length + extra));

        grown.set(this.buffer.subarray(0, this.length));
        this.buffer = grown;
    }

    bytes(data: Uint8Array): void {
        this.reserve(data.length);
        this.buffer.set(data, this.length);
        this.length += data.length;
    }

    text(text: string): void {
        this.reserve(text.length);

        for (let i = 0; i < text.length; i++) this.buffer[this.length++] = text.charCodeAt(i) & 0xff;
    }

    result(): Uint8Array {
        return this.buffer.slice(0, this.length);
    }
}

const NAME_SAFE = /[A-Za-z0-9!"$&'*+,\-.:;<=>?@^_`|~]/;
const utf8 = new TextEncoder();
const HEX = '0123456789abcdef';

/**
 * Formats a number as PDF wants it: no exponent, at most 6 decimals.
 *
 * @group Method
 */
export function formatNumber(value: number): string {
    if (!Number.isFinite(value)) return '0';
    if (Number.isInteger(value)) return String(value);

    const text = value.toFixed(6);

    if (/e/i.test(text)) return String(Math.round(value));

    return text.replace(/0+$/, '').replace(/\.$/, '') || '0';
}

/**
 * Writes a name with `#xx` for what a name cannot hold.
 *
 * @group Method
 */
export function formatName(value: string): string {
    let out = '/';

    for (const char of value) {
        if (NAME_SAFE.test(char)) out += char;
        else for (const byte of utf8.encode(char)) out += '#' + HEX[byte >> 4] + HEX[byte & 15];
    }

    return out;
}

function formatString(bytes: Uint8Array): string {
    let printable = true;

    for (const b of bytes) {
        if (b < 0x20 || b > 0x7e) {
            printable = false;

            break;
        }
    }

    if (printable) {
        let out = '(';

        for (const b of bytes) out += b === 0x28 || b === 0x29 || b === 0x5c ? '\\' + String.fromCharCode(b) : String.fromCharCode(b);

        return out + ')';
    }

    let out = '<';

    for (const b of bytes) out += HEX[b >> 4] + HEX[b & 15];

    return out + '>';
}

/**
 * Writes an object as text. `ref` writes a reference; it decides what number an object has in the new file, and gives null for one that is gone.
 * A stream is not written here: only its dictionary is.
 *
 * @group Method
 */
export function formatObject(value: PdfObject, ref: (r: PdfRef) => string | null = (r) => `${r.num} ${r.gen} R`): string {
    if (value === null || value === undefined) return 'null';
    if (typeof value === 'boolean') return value ? 'true' : 'false';
    if (typeof value === 'number') return formatNumber(value);
    if (value instanceof PdfName) return formatName(value.value);
    if (value instanceof PdfString) return formatString(value.bytes);
    if (value instanceof PdfRef) return ref(value) ?? 'null';
    if (Array.isArray(value)) return '[' + value.map((v) => formatObject(v, ref)).join(' ') + ']';

    const dict = value instanceof PdfStream ? value.dict : value;
    let out = '<<';

    for (const [key, entry] of dict.entries) out += formatName(key) + ' ' + formatObject(entry, ref) + ' ';

    return out.replace(/ $/, '') + '>>';
}

function randomBytes(length: number): Uint8Array {
    const out = new Uint8Array(length);

    if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(out);
    else for (let i = 0; i < length; i++) out[i] = Math.floor(Math.random() * 256);

    return out;
}

function hexOf(bytes: Uint8Array): string {
    let out = '';

    for (const b of bytes) out += HEX[b >> 4] + HEX[b & 15];

    return out;
}

interface Item {
    num: number;
    value: PdfObject;
}

/**
 * Writes a document. See `PdfDocument.save`.
 *
 * @group Method
 */
export async function savePdf(doc: PdfDocument, options: PdfSaveOptions = {}): Promise<Uint8Array> {
    const compress = options.compress !== false;
    const numbers = new Map<number, number>();
    const items: Item[] = [];
    const queue: PdfObject[] = [];
    const resolved = new Map<number, PdfObject>();
    const encrypt = doc.trailer.get('Encrypt');

    const visit = (value: PdfObject): void => {
        if (value instanceof PdfRef) {
            if (numbers.has(value.num)) return;

            const target = doc.resolve(value);

            // A reference to nothing is written as null, so it takes no number.
            if (target === null) return;

            const num = numbers.size + 1;

            numbers.set(value.num, num);
            resolved.set(value.num, target);
            items.push({ num, value: target });
            queue.push(target);

            return;
        }

        if (Array.isArray(value)) for (const v of value) visit(v);
        else if (value instanceof PdfDict) for (const v of value.entries.values()) visit(v);
        else if (value instanceof PdfStream) for (const [key, v] of value.dict.entries) if (key !== 'Length') visit(v);
    };

    for (const key of ['Root', 'Info']) {
        const entry = doc.trailer.get(key);

        if (entry !== undefined && entry !== encrypt) visit(entry);
    }

    // Breadth first from the catalog: what is nearest the root comes first in the file.
    for (let i = 0; i < queue.length; i++) visit(queue[i]);

    const refText = (r: PdfRef): string | null => {
        const num = numbers.get(r.num);

        return num === undefined ? null : `${num} 0 R`;
    };

    const rootRef = doc.trailer.get('Root');
    const rootNum = rootRef instanceof PdfRef ? numbers.get(rootRef.num) : undefined;

    if (rootNum === undefined) throw new Error('The document has no catalog to save');

    const infoRef = doc.trailer.get('Info');
    const infoNum = infoRef instanceof PdfRef ? numbers.get(infoRef.num) : undefined;
    const oldId = doc.resolve(doc.trailer.get('ID'));
    const first = Array.isArray(oldId) && oldId[0] instanceof PdfString && oldId[0].bytes.length ? oldId[0].bytes : randomBytes(16);
    const idText = `[<${hexOf(first)}><${hexOf(randomBytes(16))}>]`;

    const prepared = new Map<number, PdfStream>();

    // Streams get their final dictionary and bytes before anything is written, since compressing is asynchronous.
    for (const item of items) {
        if (!(item.value instanceof PdfStream)) continue;

        prepared.set(item.num, await prepareStream(item.value, compress, doc.wasEncrypted));
    }

    const out = new ByteWriter();
    const useStreams = options.objectStreams === true;
    const version = useStreams ? maxVersion(doc.version, '1.5') : doc.version;

    out.text(`%PDF-${version}\n`);
    out.bytes(Uint8Array.from([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

    const offsets = new Map<number, number>();
    const packed: Item[] = [];
    const writeObject = (num: number, body: Uint8Array | string, stream?: Uint8Array): void => {
        offsets.set(num, out.length);
        out.text(`${num} 0 obj\n`);
        typeof body === 'string' ? out.text(body) : out.bytes(body);

        if (stream) {
            out.text('\nstream\n');
            out.bytes(stream);
            out.text('\nendstream');
        }

        out.text('\nendobj\n');
    };

    for (const item of items) {
        const stream = prepared.get(item.num);

        if (stream) writeObject(item.num, formatObject(stream.dict, refText), stream.data);
        else if (useStreams) packed.push(item);
        else writeObject(item.num, formatObject(item.value, refText));
    }

    let size = items.length + 1;
    const trailerBody = (extra: string): string => `/Root ${rootNum} 0 R${infoNum !== undefined ? ` /Info ${infoNum} 0 R` : ''} /ID ${idText}${extra}`;

    if (!useStreams) {
        const xrefAt = out.length;
        let table = `xref\n0 ${size}\n0000000000 65535 f \n`;

        for (let num = 1; num < size; num++) table += `${String(offsets.get(num)).padStart(10, '0')} 00000 n \n`;

        out.text(table);
        out.text(`trailer\n<</Size ${size} ${trailerBody('')}>>\nstartxref\n${xrefAt}\n%%EOF\n`);

        return out.result();
    }

    // Packed objects: up to 100 to a stream, each stream compressed on its own.
    const compressed = new Map<number, { stream: number; index: number }>();

    for (let i = 0; i < packed.length; i += 100) {
        const group = packed.slice(i, i + 100);
        const streamNum = size++;
        let head = '';
        let body = '';

        group.forEach((item, index) => {
            head += `${item.num} ${body.length} `;
            body += formatObject(item.value, refText) + '\n';
            compressed.set(item.num, { stream: streamNum, index });
        });

        const raw = latin1(head + body);
        const data = compress ? await encodeFlate(raw) : raw;
        const dict = `<</Type /ObjStm /N ${group.length} /First ${head.length}${compress ? ' /Filter /FlateDecode' : ''} /Length ${data.length}>>`;

        writeObject(streamNum, dict, data);
    }

    const xrefNum = size++;
    const xrefAt = out.length;
    const widthOffset = out.length + 1 > 0xffffff ? 4 : 3;
    const rows = new Uint8Array(size * (1 + widthOffset + 2));
    let at = 0;
    const put = (type: number, a: number, b: number): void => {
        rows[at++] = type;

        for (let k = widthOffset - 1; k >= 0; k--) rows[at++] = (a / 2 ** (8 * k)) & 0xff;

        rows[at++] = (b >> 8) & 0xff;
        rows[at++] = b & 0xff;
    };

    put(0, 0, 65535);

    for (let num = 1; num < size; num++) {
        const pack = compressed.get(num);

        if (pack) put(2, pack.stream, pack.index);
        else if (num === xrefNum) put(1, xrefAt, 0);
        else put(1, offsets.get(num) ?? 0, 0);
    }

    const rowData = compress ? await encodeFlate(rows) : rows;

    offsets.set(xrefNum, xrefAt);
    out.text(`${xrefNum} 0 obj\n<</Type /XRef /Size ${size} /W [1 ${widthOffset} 2] ${trailerBody(compress ? ' /Filter /FlateDecode' : '')} /Length ${rowData.length}>>\nstream\n`);
    out.bytes(rowData);
    out.text(`\nendstream\nendobj\nstartxref\n${xrefAt}\n%%EOF\n`);

    return out.result();
}

function maxVersion(a: string, b: string): string {
    return parseFloat(a) >= parseFloat(b) ? a : b;
}

async function prepareStream(stream: PdfStream, compress: boolean, stripCrypt: boolean): Promise<PdfStream> {
    const dict = new PdfDict(stream.dict.entries);
    let data = stream.data;

    if (stripCrypt) stripCryptFilter(dict);

    const type = dict.get('Type');

    if (compress && !dict.has('Filter') && !(type instanceof PdfName && type.value === 'XRef') && data.length > 24) {
        const packed = await encodeFlate(data);

        if (packed.length < data.length) {
            data = packed;
            dict.set('Filter', PdfName.of('FlateDecode'));
            dict.delete('DecodeParms');
        }
    }

    dict.set('Length', data.length);
    dict.delete('F');
    dict.delete('FFilter');
    dict.delete('FDecodeParms');
    dict.delete('DL');

    return new PdfStream(dict, data);
}

function stripCryptFilter(dict: PdfDict): void {
    const filter = dict.get('Filter');
    const isCrypt = (f: PdfObject | undefined) => f instanceof PdfName && f.value === 'Crypt';

    if (isCrypt(filter)) {
        dict.delete('Filter');
        dict.delete('DecodeParms');
    } else if (Array.isArray(filter) && filter.some(isCrypt)) {
        const parms = dict.get('DecodeParms');
        const keep = filter.map((f, i) => !isCrypt(f) && i >= 0);

        dict.set(
            'Filter',
            filter.filter((_, i) => keep[i])
        );

        if (Array.isArray(parms))
            dict.set(
                'DecodeParms',
                parms.filter((_, i) => keep[i])
            );
    }
}
