/**
 * The object model of the PDF engine: the values a PDF file is made of, and the read-side contract
 * the parser implements and the renderer, the writer and the editor consume.
 *
 * Nothing in here knows how a file is parsed or written. A parser produces these values, a writer
 * consumes them, and a renderer reads them through `PdfReader`.
 */

/**
 * A name object, `/Like#20This`. Compared with `===` thanks to interning.
 *
 * @group Interface
 */
export class PdfName {
    private static readonly pool = new Map<string, PdfName>();

    private constructor(readonly value: string) {}

    static of(value: string): PdfName {
        let name = PdfName.pool.get(value);

        if (!name) {
            name = new PdfName(value);
            PdfName.pool.set(value, name);
        }

        return name;
    }
}

/**
 * An indirect reference, `12 0 R`. Compared by number and generation, not identity.
 *
 * @group Interface
 */
export class PdfRef {
    constructor(
        readonly num: number,
        readonly gen = 0
    ) {}

    get key(): string {
        return `${this.num} ${this.gen}`;
    }
}

/**
 * A string object: raw bytes. Text strings are PDFDocEncoding or UTF-16BE; `toText` decodes either.
 *
 * @group Interface
 */
export class PdfString {
    constructor(readonly bytes: Uint8Array) {}

    toText(): string {
        const b = this.bytes;

        if (b.length >= 2 && b[0] === 0xfe && b[1] === 0xff) {
            let out = '';

            for (let i = 2; i + 1 < b.length; i += 2) out += String.fromCharCode((b[i] << 8) | b[i + 1]);

            return out;
        }

        let out = '';

        for (let i = 0; i < b.length; i++) out += String.fromCharCode(b[i]);

        return out;
    }

    static fromText(text: string): PdfString {
        const ascii = /^[\x20-\x7e]*$/.test(text);

        if (ascii) return new PdfString(Uint8Array.from(text, (c) => c.charCodeAt(0)));

        const bytes = new Uint8Array(2 + text.length * 2);

        bytes[0] = 0xfe;
        bytes[1] = 0xff;

        for (let i = 0; i < text.length; i++) {
            const code = text.charCodeAt(i);

            bytes[2 + i * 2] = code >> 8;
            bytes[3 + i * 2] = code & 0xff;
        }

        return new PdfString(bytes);
    }
}

/**
 * Every value a PDF object can hold.
 *
 * @group Interface
 */
export type PdfObject = null | boolean | number | PdfString | PdfName | PdfRef | PdfObject[] | PdfDict | PdfStream;

/**
 * A dictionary. Values are stored as parsed, so an entry may be a `PdfRef` - resolve it through a
 * `PdfReader` before using it.
 *
 * @group Interface
 */
export class PdfDict {
    readonly entries = new Map<string, PdfObject>();

    constructor(entries?: Record<string, PdfObject> | Iterable<[string, PdfObject]>) {
        if (!entries) return;

        for (const [key, value] of Symbol.iterator in entries ? (entries as Iterable<[string, PdfObject]>) : Object.entries(entries)) this.entries.set(key, value);
    }

    get(key: string): PdfObject | undefined {
        return this.entries.get(key);
    }

    has(key: string): boolean {
        return this.entries.has(key);
    }

    set(key: string, value: PdfObject): this {
        this.entries.set(key, value);

        return this;
    }

    delete(key: string): void {
        this.entries.delete(key);
    }

    keys(): string[] {
        return Array.from(this.entries.keys());
    }
}

/**
 * A stream: a dictionary and the bytes after it, still encoded as the file holds them. Decoding goes
 * through `PdfReader.decodeStream`.
 *
 * @group Interface
 */
export class PdfStream {
    constructor(
        readonly dict: PdfDict,
        public data: Uint8Array
    ) {}
}

/**
 * Image data a stream filter cannot be decoded to bytes in JavaScript here, and has to be handed to
 * the browser or a dedicated decoder.
 *
 * @group Interface
 */
export type PdfImageFilter = 'DCTDecode' | 'JPXDecode' | 'JBIG2Decode' | 'CCITTFaxDecode';

/**
 * The result of decoding a stream.
 *
 * @group Interface
 */
export interface DecodedStream {
    /**
     * The bytes after every general-purpose filter (Flate, LZW, ASCII85, ASCIIHex, RunLength, with
     * predictors undone) was applied. When `imageFilter` is set these are the still-compressed image
     * bytes of that last filter.
     */
    data: Uint8Array;
    /**
     * Set when the last filter is an image codec that was left undecoded.
     */
    imageFilter?: PdfImageFilter;
    /**
     * The `DecodeParms` that belong to the image filter, for CCITT and JBIG2.
     */
    imageParams?: PdfDict | null;
}

/**
 * A page, with the attributes the page tree lets it inherit already resolved.
 *
 * @group Interface
 */
export interface PdfPageNode {
    index: number;
    ref: PdfRef | null;
    dict: PdfDict;
    /**
     * Inherited `/Resources`, empty when absent.
     */
    resources: PdfDict;
    /**
     * `[x0, y0, x1, y1]`, normalised so x0 < x1 and y0 < y1.
     */
    mediaBox: [number, number, number, number];
    /**
     * The crop box, or the media box when the page has none.
     */
    cropBox: [number, number, number, number];
    rotate: 0 | 90 | 180 | 270;
    /**
     * The page's `/Contents` streams in order.
     */
    contents: PdfStream[];
    /**
     * The resolved annotation dictionaries.
     */
    annotations: PdfDict[];
}

/**
 * The read side of an opened document.
 *
 * @group Interface
 */
export interface PdfReader {
    readonly pageCount: number;
    /**
     * The document catalog.
     */
    readonly catalog: PdfDict;
    /**
     * Follows indirect references until a direct object is reached. A dangling reference gives null.
     */
    resolve(object: PdfObject | undefined): PdfObject;
    /**
     * Typed lookups that resolve references: they return null when the entry is absent or of another type.
     */
    getDict(dict: PdfDict, key: string): PdfDict | null;
    getArray(dict: PdfDict, key: string): PdfObject[] | null;
    getNumber(dict: PdfDict, key: string): number | null;
    getName(dict: PdfDict, key: string): string | null;
    getStream(dict: PdfDict, key: string): PdfStream | null;
    page(index: number): PdfPageNode;
    /**
     * Decodes a stream's general-purpose filters. Image codecs are left for the caller; see `DecodedStream`.
     */
    decodeStream(stream: PdfStream): Promise<DecodedStream>;
}
