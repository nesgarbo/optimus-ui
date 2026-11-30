/**
 * An opened PDF document: it finds the objects of the file, reads the page tree, and holds the changes made to them until the document is saved.
 *
 * Opening reads the cross-reference tables or streams, follows `/Prev` through incremental updates and unpacks object streams. When the
 * cross-reference data is wrong or missing, the file is scanned for `N G obj` markers and rebuilt that way.
 */
import { PdfCrypt } from './pdf-crypt';
import { decodeStreamData, decodeStreamDataSync } from './pdf-filters';
import { PdfKeyword } from './pdf-lexer';
import { indexOfBytes, lastIndexOfBytes, PdfParser } from './pdf-parser';
import { savePdf, type PdfSaveOptions } from './pdf-save';
import { PdfDict, PdfName, PdfRef, PdfStream, PdfString, type DecodedStream, type PdfObject, type PdfPageNode, type PdfReader } from './pdf-objects';

interface XRefEntry {
    /**
     * 0 free, 1 at an offset of the file, 2 inside an object stream.
     */
    type: 0 | 1 | 2;
    /**
     * The offset in the file (type 1) or the number of the object stream (type 2).
     */
    offset: number;
    /**
     * The generation (type 1) or the index in the object stream (type 2).
     */
    gen: number;
}

interface ObjectStreamData {
    objects: Map<number, PdfObject>;
    /**
     * The index of each member in the stream.
     */
    order: Map<number, number>;
}

interface PageEntry {
    ref: PdfRef | null;
    dict: PdfDict;
    inherited: Map<string, PdfObject>;
}

type Box = [number, number, number, number];

const INHERITED = ['Resources', 'MediaBox', 'CropBox', 'Rotate'];
const DEFAULT_BOX: Box = [0, 0, 612, 792];

class MismatchError extends Error {}

/**
 * The document a PDF file holds.
 *
 * @group Interface
 */
export class PdfDocument implements PdfReader {
    /**
     * The trailer: `/Root`, `/Info` and `/ID`. The cross-reference bookkeeping of the file is not kept.
     */
    trailer = new PdfDict();
    /**
     * The version of the header, such as `1.7`.
     */
    version = '1.7';
    /**
     * Whether the file was encrypted. It is saved decrypted either way.
     */
    wasEncrypted = false;
    /**
     * Whether the file had to be rebuilt by scanning, because its cross-reference data could not be trusted.
     */
    reconstructed = false;

    private bytes: Uint8Array = new Uint8Array(0);
    private readonly entries = new Map<number, XRefEntry>();
    private readonly objects = new Map<number, PdfObject>();
    private readonly changed = new Set<number>();
    private readonly freed = new Set<number>();
    private readonly objectStreams = new Map<number, ObjectStreamData>();
    private pendingObjectStreams: number[] = [];
    private readonly loading = new Set<number>();
    private crypt: PdfCrypt | null = null;
    private encryptNum = -1;
    private nextNumber = 1;
    private pageEntries: PageEntry[] | null = null;
    private readonly hooks: (() => void | Promise<void>)[] = [];

    private constructor() {}

    /**
     * Opens a document. Throws `PdfPasswordError` when it is encrypted and the empty password does not open it, and an `Error` when the bytes are not a PDF.
     */
    static async load(input: Uint8Array | ArrayBuffer): Promise<PdfDocument> {
        const doc = new PdfDocument();

        await doc.open(input instanceof Uint8Array ? input : new Uint8Array(input));

        return doc;
    }

    /**
     * An empty document: a catalog and an empty page tree.
     */
    static create(): PdfDocument {
        const doc = new PdfDocument();
        const pages = doc.add(new PdfDict({ Type: PdfName.of('Pages'), Kids: [], Count: 0 }));
        const root = doc.add(new PdfDict({ Type: PdfName.of('Catalog'), Pages: pages }));

        doc.trailer.set('Root', root);

        return doc;
    }

    // ---------------------------------------------------------------------------------------------
    // Opening
    // ---------------------------------------------------------------------------------------------

    private async open(input: Uint8Array): Promise<void> {
        const header = indexOfBytes(input, '%PDF-', 0, Math.min(input.length, 1024));

        if (header < 0) throw new Error('Not a PDF file: the %PDF- header is missing');

        this.bytes = header > 0 ? input.subarray(header) : input;

        const match = /^%PDF-(\d\.\d)/.exec(String.fromCharCode(...this.bytes.subarray(0, 12)));

        if (match) this.version = match[1];

        let usable = false;

        try {
            await this.readCrossReferences();
            usable = true;
        } catch {
            // Rebuilt below.
        }

        if (usable) {
            await this.openEncryption();
            usable = this.hasPages();
        }

        if (!usable) {
            this.reconstruct();
            await this.openEncryption();
            this.registerObjectStreams();

            if (!this.hasPages()) throw new Error('Not a usable PDF file: it has no pages and no catalog');
        }

        this.nextNumber = 1 + Math.max(0, ...this.entries.keys());
    }

    private hasPages(): boolean {
        try {
            return this.catalog instanceof PdfDict && this.pageList().length > 0;
        } catch {
            return false;
        }
    }

    private async openEncryption(): Promise<void> {
        if (this.crypt) return;

        const ref = this.trailer.get('Encrypt');

        if (!ref) return;

        if (ref instanceof PdfRef) this.encryptNum = ref.num;

        const encrypt = this.resolve(ref);

        if (!(encrypt instanceof PdfDict)) return;

        const ids = this.resolve(this.trailer.get('ID'));
        const first = Array.isArray(ids) ? this.resolve(ids[0]) : null;

        this.crypt = await PdfCrypt.open(encrypt, first instanceof PdfString ? first.bytes : new Uint8Array(0), (o) => this.resolve(o));
        this.wasEncrypted = true;
        // What was read before the handler was opened was read as it is in the file.
        this.objects.clear();
        this.objectStreams.clear();
        this.pageEntries = null;
    }

    private async readCrossReferences(): Promise<void> {
        const { bytes } = this;
        const start = lastIndexOfBytes(bytes, 'startxref');

        if (start < 0) throw new Error('No startxref');

        const parser = new PdfParser(bytes, start + 9);
        const first = parser.readObject();

        if (typeof first !== 'number' || first < 0 || first >= bytes.length) throw new Error('Bad startxref');

        const pending = [first];
        const seen = new Set<number>();
        let main: PdfDict | null = null;

        while (pending.length) {
            const offset = pending.shift()!;

            if (seen.has(offset) || offset < 0 || offset >= bytes.length) continue;

            seen.add(offset);

            const section = await this.readSection(offset);
            const trailer = section.trailer;

            if (!main) main = trailer;
            else for (const [key, value] of trailer.entries) if (!main.has(key)) main.set(key, value);

            for (const [num, entry] of section.entries) if (!this.entries.has(num)) this.entries.set(num, entry);

            const prev = trailer.get('Prev');

            if (typeof prev === 'number') pending.push(prev);
        }

        if (!main || !main.has('Root')) throw new Error('No trailer');

        for (const key of ['Prev', 'XRefStm', 'Type', 'W', 'Index', 'Filter', 'DecodeParms', 'Length', 'Size']) main.delete(key);

        this.trailer = main;
    }

    private async readSection(offset: number): Promise<{ trailer: PdfDict; entries: Map<number, XRefEntry> }> {
        const { bytes } = this;
        const parser = new PdfParser(bytes, offset);

        parser.lexer.skipSpace();

        if (indexOfBytes(bytes, 'xref', parser.pos, parser.pos + 4) === parser.pos) {
            parser.pos += 4;

            const entries = this.readTable(parser);
            const keyword = parser.readObject();

            if (keyword !== PdfKeyword.of('trailer')) throw new Error('No trailer after the xref table');

            const trailer = parser.readObject();

            if (!(trailer instanceof PdfDict)) throw new Error('Bad trailer');

            const stm = trailer.get('XRefStm');

            if (typeof stm === 'number' && stm >= 0 && stm < bytes.length) {
                try {
                    const hybrid = await this.readSection(stm);

                    // The table lists the objects of the object streams as free, which the stream corrects.
                    for (const [num, entry] of hybrid.entries) {
                        const own = entries.get(num);

                        if (!own || own.type === 0) entries.set(num, entry);
                    }
                } catch {
                    // A bad hybrid stream leaves the table as it is.
                }
            }

            return { trailer, entries };
        }

        const object = parser.readIndirectObject();

        if (!object || !(object.value instanceof PdfStream)) throw new Error('No xref section at the offset');

        const stream = object.value;
        const { data } = await decodeStreamData(stream, (o) => o ?? null);
        const w = stream.dict.get('W');

        if (!Array.isArray(w) || w.length < 3 || !w.every((n) => typeof n === 'number' && n >= 0)) throw new Error('Bad xref stream');

        const [w0, w1, w2] = w as number[];
        const size = typeof stream.dict.get('Size') === 'number' ? (stream.dict.get('Size') as number) : 0;
        const index = stream.dict.get('Index');
        const ranges = Array.isArray(index) && index.length >= 2 ? (index as number[]) : [0, size];
        const entries = new Map<number, XRefEntry>();
        const row = w0 + w1 + w2;
        let at = 0;
        const read = (width: number): number => {
            let value = 0;

            for (let i = 0; i < width; i++) value = value * 256 + data[at++];

            return value;
        };

        for (let r = 0; r + 1 < ranges.length; r += 2) {
            for (let n = 0; n < ranges[r + 1]; n++) {
                if (at + row > data.length) break;

                const type = w0 ? read(w0) : 1;
                const second = read(w1);
                const third = read(w2);
                const num = ranges[r] + n;

                if (type === 0) entries.set(num, { type: 0, offset: 0, gen: third });
                else if (type === 1) entries.set(num, { type: 1, offset: second, gen: third });
                else if (type === 2) entries.set(num, { type: 2, offset: second, gen: third });
            }
        }

        return { trailer: stream.dict, entries };
    }

    private readTable(parser: PdfParser): Map<number, XRefEntry> {
        const entries = new Map<number, XRefEntry>();
        let firstSubsection = true;

        for (;;) {
            const save = parser.pos;
            const startToken = parser.readObject();

            if (typeof startToken !== 'number') {
                parser.pos = save;

                break;
            }

            const count = parser.readObject();

            if (typeof count !== 'number') throw new Error('Bad xref subsection');

            let start = startToken;

            for (let i = 0; i < count; i++) {
                const offset = parser.readObject();
                const gen = parser.readObject();
                const kind = parser.readObject();

                if (typeof offset !== 'number' || typeof gen !== 'number' || !(kind instanceof PdfKeyword)) throw new Error('Bad xref entry');

                // Some writers start the first subsection at 1 though its first entry is the free head of the list.
                if (firstSubsection && i === 0 && start === 1 && kind.value === 'f' && offset === 0 && gen === 65535) start = 0;

                if (kind.value === 'n') entries.set(start + i, { type: 1, offset, gen });
                else if (kind.value === 'f') entries.set(start + i, { type: 0, offset: 0, gen });
                else throw new Error('Bad xref entry');
            }

            firstSubsection = false;
        }

        return entries;
    }

    /**
     * Rebuilds the table of objects by looking for `N G obj` in the bytes of the file.
     */
    private reconstruct(): void {
        const { bytes } = this;
        const length = bytes.length;
        const candidates: { catalog: number[]; objStm: number[]; xref: number[] } = { catalog: [], objStm: [], xref: [] };
        const trailers: PdfDict[] = [];

        this.reconstructed = true;
        this.entries.clear();
        this.objectStreams.clear();
        this.pageEntries = null;

        for (const num of [...this.objects.keys()]) if (!this.changed.has(num)) this.objects.delete(num);

        let from = 0;

        for (;;) {
            const at = indexOfBytes(bytes, 'obj', from, length);

            if (at < 0) break;

            from = at + 3;

            if (at === 0 || (at + 3 < length && !isSpaceOrDelimiter(bytes[at + 3]))) continue;

            let p = at - 1;

            if (!isSpace(bytes[p])) continue;

            while (p >= 0 && isSpace(bytes[p])) p--;

            const genEnd = p;

            while (p >= 0 && isDigit(bytes[p])) p--;

            if (p === genEnd || !isSpace(bytes[p])) continue;

            const genStart = p + 1;

            while (p >= 0 && isSpace(bytes[p])) p--;

            const numEnd = p;

            while (p >= 0 && isDigit(bytes[p])) p--;

            if (p === numEnd) continue;

            const numStart = p + 1;
            const num = parseInt(String.fromCharCode(...bytes.subarray(numStart, numEnd + 1)), 10);
            const gen = parseInt(String.fromCharCode(...bytes.subarray(genStart, genEnd + 1)), 10);

            this.entries.set(num, { type: 1, offset: numStart, gen });

            const window = String.fromCharCode(...bytes.subarray(at + 3, Math.min(at + 303, length)));

            if (window.includes('/Catalog')) candidates.catalog.push(num);
            if (window.includes('/ObjStm')) candidates.objStm.push(num);
            if (window.includes('/XRef')) candidates.xref.push(num);
        }

        let t = 0;

        for (;;) {
            t = indexOfBytes(bytes, 'trailer', t, length);

            if (t < 0) break;

            const parsed = new PdfParser(bytes, t + 7).readObject();

            if (parsed instanceof PdfDict) trailers.push(parsed);

            t += 7;
        }

        for (const num of candidates.xref) {
            const entry = this.entries.get(num);

            if (!entry) continue;

            try {
                const object = new PdfParser(bytes, entry.offset).readIndirectObject();

                if (object?.value instanceof PdfStream) trailers.push(object.value.dict);
            } catch {
                // Not a stream after all.
            }
        }

        const merged = new PdfDict();

        // The newest trailer comes last and wins; one without a Root does not erase the others' keys.
        for (const trailer of trailers) for (const key of ['Root', 'Info', 'ID', 'Encrypt']) if (trailer.has(key)) merged.set(key, trailer.get(key)!);

        this.trailer = merged;
        this.pendingObjectStreams = candidates.objStm;

        if (!this.crypt && !merged.has('Encrypt')) this.registerObjectStreams();

        if (!merged.has('Root')) {
            const catalog = candidates.catalog[candidates.catalog.length - 1];

            if (catalog !== undefined) merged.set('Root', new PdfRef(catalog, this.entries.get(catalog)?.gen ?? 0));
        }
    }

    private registerObjectStreams(): void {
        const list = this.pendingObjectStreams;

        this.pendingObjectStreams = [];

        for (const num of list) {
            try {
                const members = this.objectStream(num);

                for (const [member, ordinal] of members.order) if (!this.entries.has(member)) this.entries.set(member, { type: 2, offset: num, gen: ordinal });
            } catch {
                // An object stream that cannot be read holds nothing.
            }
        }

        if (!this.trailer.has('Root')) {
            for (const [num, entry] of this.entries) {
                if (entry.type !== 2) continue;

                const object = this.load(num);

                if (object instanceof PdfDict && this.name(object.get('Type')) === 'Catalog') this.trailer.set('Root', new PdfRef(num, 0));
            }
        }
    }

    // ---------------------------------------------------------------------------------------------
    // Objects
    // ---------------------------------------------------------------------------------------------

    private name(value: PdfObject | undefined): string | null {
        const v = this.resolve(value);

        return v instanceof PdfName ? v.value : null;
    }

    private objectStream(num: number): ObjectStreamData {
        const cached = this.objectStreams.get(num);

        if (cached) return cached;

        const stream = this.load(num);

        if (!(stream instanceof PdfStream)) throw new Error('Not an object stream');

        const { data } = decodeStreamDataSync(stream, (o) => this.resolve(o));
        const count = this.resolve(stream.dict.get('N'));
        const first = this.resolve(stream.dict.get('First'));

        if (typeof count !== 'number' || typeof first !== 'number') throw new Error('Bad object stream');

        const header = new PdfParser(data, 0);
        const pairs: [number, number][] = [];

        for (let i = 0; i < count; i++) {
            const n = header.readObject();
            const o = header.readObject();

            if (typeof n !== 'number' || typeof o !== 'number') break;

            pairs.push([n, o]);
        }

        const result: ObjectStreamData = { objects: new Map(), order: new Map() };

        pairs.forEach(([n, o], index) => {
            const value = new PdfParser(data, first + o).readObject();

            result.objects.set(n, value instanceof PdfKeyword ? null : value);
            result.order.set(n, index);
        });

        this.objectStreams.set(num, result);

        return result;
    }

    private load(num: number): PdfObject {
        if (this.objects.has(num)) return this.objects.get(num)!;
        if (this.freed.has(num)) return null;

        const entry = this.entries.get(num);

        if (!entry || entry.type === 0 || this.loading.has(num)) return null;

        this.loading.add(num);

        let value: PdfObject = null;

        try {
            value = entry.type === 1 ? this.parseAt(num, entry) : this.fromObjectStream(num, entry);
        } catch (error) {
            if (error instanceof MismatchError && !this.reconstructed) {
                this.loading.delete(num);
                this.reconstruct();

                return this.load(num);
            }
        } finally {
            this.loading.delete(num);
        }

        this.objects.set(num, value);

        return value;
    }

    private parseAt(num: number, entry: XRefEntry): PdfObject {
        const crypt = this.crypt && num !== this.encryptNum ? this.crypt : null;
        const parser = new PdfParser(this.bytes, entry.offset, {
            decryptString: crypt ? (b) => crypt.decryptString(b, num, entry.gen) : null,
            resolveLength: (ref) => {
                const v = this.resolve(ref);

                return typeof v === 'number' ? v : null;
            }
        });
        const object = parser.readIndirectObject();

        if (!object || object.num !== num) throw new MismatchError();

        const { value } = object;

        if (crypt && value instanceof PdfStream) value.data = crypt.decryptStream(value.data, num, entry.gen, value.dict, (o) => this.resolve(o));

        return value;
    }

    private fromObjectStream(num: number, entry: XRefEntry): PdfObject {
        const members = this.objectStream(entry.offset);

        return members.objects.get(num) ?? null;
    }

    resolve(object: PdfObject | undefined): PdfObject {
        let value: PdfObject = object ?? null;

        for (let hops = 0; value instanceof PdfRef && hops < 32; hops++) value = this.load(value.num);

        return value instanceof PdfRef ? null : value;
    }

    getDict(dict: PdfDict, key: string): PdfDict | null {
        const value = this.resolve(dict.get(key));

        return value instanceof PdfDict ? value : null;
    }

    getArray(dict: PdfDict, key: string): PdfObject[] | null {
        const value = this.resolve(dict.get(key));

        return Array.isArray(value) ? value : null;
    }

    getNumber(dict: PdfDict, key: string): number | null {
        const value = this.resolve(dict.get(key));

        return typeof value === 'number' ? value : null;
    }

    getName(dict: PdfDict, key: string): string | null {
        return this.name(dict.get(key));
    }

    getStream(dict: PdfDict, key: string): PdfStream | null {
        const value = this.resolve(dict.get(key));

        return value instanceof PdfStream ? value : null;
    }

    decodeStream(stream: PdfStream): Promise<DecodedStream> {
        return decodeStreamData(stream, (o) => this.resolve(o));
    }

    /**
     * The document catalog.
     */
    get catalog(): PdfDict {
        const root = this.resolve(this.trailer.get('Root'));

        if (!(root instanceof PdfDict)) throw new Error('The document has no catalog');

        return root;
    }

    /**
     * The number of every object of the document, in the order of the file.
     */
    objectNumbers(): number[] {
        const numbers = new Set<number>();

        for (const [num, entry] of this.entries) if (entry.type !== 0 && !this.freed.has(num)) numbers.add(num);
        for (const num of this.objects.keys()) numbers.add(num);

        return [...numbers].sort((a, b) => a - b);
    }

    // ---------------------------------------------------------------------------------------------
    // Changes
    // ---------------------------------------------------------------------------------------------

    /**
     * Adds an object to the document and gives its reference.
     */
    add(object: PdfObject): PdfRef {
        const ref = new PdfRef(this.nextNumber++, 0);

        this.objects.set(ref.num, object);
        this.changed.add(ref.num);

        return ref;
    }

    /**
     * Replaces the object a reference points to.
     */
    set(ref: PdfRef, object: PdfObject): void {
        this.objects.set(ref.num, object);
        this.changed.add(ref.num);
        this.freed.delete(ref.num);
        this.nextNumber = Math.max(this.nextNumber, ref.num + 1);
        this.pageEntries = null;
    }

    /**
     * Removes an object: references to it resolve to null.
     */
    delete(ref: PdfRef): void {
        this.objects.delete(ref.num);
        this.changed.delete(ref.num);
        this.freed.add(ref.num);
        this.pageEntries = null;
    }

    /**
     * Registers work to do just before the document is saved, such as writing the font programs that were used.
     */
    onBeforeSave(hook: () => void | Promise<void>): void {
        this.hooks.push(hook);
    }

    /**
     * Writes the document: every object that can be reached from the trailer, renumbered, as a whole new file. It is never encrypted.
     */
    async save(options: PdfSaveOptions = {}): Promise<Uint8Array> {
        for (const hook of this.hooks) await hook();

        return savePdf(this, options);
    }

    // ---------------------------------------------------------------------------------------------
    // Pages
    // ---------------------------------------------------------------------------------------------

    get pageCount(): number {
        return this.pageList().length;
    }

    getPageCount(): number {
        return this.pageCount;
    }

    private pageList(): PageEntry[] {
        if (this.pageEntries) return this.pageEntries;

        const list: PageEntry[] = [];
        const visited = new Set<PdfDict>();
        const walk = (node: PdfObject, inherited: Map<string, PdfObject>, depth: number): void => {
            const ref = node instanceof PdfRef ? node : null;
            const dict = this.resolve(node);

            if (!(dict instanceof PdfDict) || visited.has(dict) || depth > 64) return;

            visited.add(dict);

            const kids = this.getArray(dict, 'Kids');
            const type = this.getName(dict, 'Type');

            if (kids || type === 'Pages') {
                const next = new Map(inherited);

                for (const key of INHERITED) if (dict.has(key)) next.set(key, dict.get(key)!);

                for (const kid of kids ?? []) walk(kid, next, depth + 1);

                return;
            }

            list.push({ ref, dict, inherited });
        };
        const root = this.resolve(this.trailer.get('Root'));

        if (root instanceof PdfDict) walk(root.get('Pages') ?? null, new Map(), 0);

        if (!list.length && this.reconstructed) {
            // A page tree that cannot be walked: the pages are the objects that call themselves pages.
            for (const num of this.objectNumbers()) {
                const object = this.load(num);

                if (object instanceof PdfDict && this.getName(object, 'Type') === 'Page') list.push({ ref: new PdfRef(num, 0), dict: object, inherited: new Map() });
            }
        }

        this.pageEntries = list;

        return list;
    }

    private box(value: PdfObject | undefined): Box | null {
        const array = this.resolve(value);

        if (!Array.isArray(array) || array.length < 4) return null;

        const numbers = array.slice(0, 4).map((n) => this.resolve(n));

        if (!numbers.every((n) => typeof n === 'number' && Number.isFinite(n))) return null;

        const [a, b, c, d] = numbers as number[];

        return [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)];
    }

    page(index: number): PdfPageNode {
        const entry = this.pageList()[index];

        if (!entry) throw new RangeError(`There is no page ${index}`);

        const { dict, inherited } = entry;
        const own = (key: string): PdfObject | undefined => (dict.has(key) ? dict.get(key) : inherited.get(key));
        const mediaBox = this.box(own('MediaBox')) ?? [...DEFAULT_BOX];
        let cropBox = this.box(own('CropBox')) ?? mediaBox;

        // The crop box is clipped to the media box.
        const clipped: Box = [Math.max(cropBox[0], mediaBox[0]), Math.max(cropBox[1], mediaBox[1]), Math.min(cropBox[2], mediaBox[2]), Math.min(cropBox[3], mediaBox[3])];

        cropBox = clipped[2] > clipped[0] && clipped[3] > clipped[1] ? clipped : mediaBox;

        const rotation = this.resolve(own('Rotate'));
        const turns = typeof rotation === 'number' && Number.isFinite(rotation) ? ((Math.round(rotation / 90) % 4) + 4) % 4 : 0;
        const resources = this.resolve(own('Resources'));
        const contents = this.resolve(dict.get('Contents'));
        const streams: PdfStream[] = [];

        for (const item of Array.isArray(contents) ? contents : [contents]) {
            const stream = this.resolve(item);

            if (stream instanceof PdfStream) streams.push(stream);
        }

        const annotations: PdfDict[] = [];

        for (const item of this.getArray(dict, 'Annots') ?? []) {
            const annotation = this.resolve(item);

            if (annotation instanceof PdfDict) annotations.push(annotation);
        }

        return {
            index,
            ref: entry.ref,
            dict,
            resources: resources instanceof PdfDict ? resources : new PdfDict(),
            mediaBox,
            cropBox,
            rotate: (turns * 90) as 0 | 90 | 180 | 270,
            contents: streams,
            annotations
        };
    }

    /**
     * All the pages.
     */
    getPages(): PdfPageNode[] {
        return this.pageList().map((_, i) => this.page(i));
    }

    /**
     * The references of the pages in order. A page that is a direct dictionary in the tree (which is not valid, but happens) is made an object.
     */
    pageRefs(): PdfRef[] {
        return this.pageList().map((entry) => {
            if (!entry.ref) entry.ref = this.add(entry.dict);

            return entry.ref;
        });
    }

    /**
     * Makes the page tree a flat list of these pages, in this order. The attributes pages inherit are copied into the pages first, so no page changes.
     * A page that is no longer listed is no longer in the document.
     */
    setPageRefs(refs: PdfRef[]): void {
        const known = new Map<string, PageEntry>();

        for (const entry of this.pageList()) if (entry.ref) known.set(entry.ref.key, entry);

        const root = this.catalog;
        let pagesRef = root.get('Pages');

        if (!(pagesRef instanceof PdfRef)) {
            pagesRef = this.add(new PdfDict({ Type: PdfName.of('Pages'), Kids: [], Count: 0 }));
            root.set('Pages', pagesRef);
        }

        const pages = this.resolve(pagesRef);

        if (!(pages instanceof PdfDict)) throw new Error('The page tree is damaged');

        for (const ref of refs) {
            const page = this.resolve(ref);

            if (!(page instanceof PdfDict)) continue;

            const entry = known.get(ref.key);

            if (entry) for (const [key, value] of entry.inherited) if (!page.has(key)) page.set(key, value);

            page.set('Parent', pagesRef);

            if (!page.has('Type')) page.set('Type', PdfName.of('Page'));
        }

        pages.set('Type', PdfName.of('Pages'));
        pages.set('Kids', [...refs]);
        pages.set('Count', refs.length);

        for (const key of INHERITED) pages.delete(key);

        pages.delete('Parent');
        this.pageEntries = null;
    }
}

function isSpace(byte: number): boolean {
    return byte === 32 || byte === 10 || byte === 13 || byte === 9 || byte === 12 || byte === 0;
}

function isSpaceOrDelimiter(byte: number): boolean {
    return isSpace(byte) || byte === 0x3c || byte === 0x5b || byte === 0x2f || byte === 0x28 || byte === 0x25;
}

function isDigit(byte: number): boolean {
    return byte >= 48 && byte <= 57;
}
