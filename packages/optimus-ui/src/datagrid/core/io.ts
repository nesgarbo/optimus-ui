/**
 * File input and output with no DOM and no dependency: CSV (`csvLines`, `parseCsv`, the formula guard), a zip writer and reader, the `.xlsx`
 * writer (`writeXlsx`, `writeXlsxWorkbook`) and reader (`readXlsx`). All of it can run in a worker.
 */
import type { DataGridColumnDef, DataGridFormulaGuard, DataGridXlsxBytes, DataGridXlsxImport, DataGridXlsxReadOptions, XlsxColumn, XlsxRow, XlsxSheetInput, ZipCompressor, ZipEntry } from '@openng/optimus-ui/types/datagrid';

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Errors                                                                                                                               */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** Codes of the numbered errors of the readers. */
export const DATA_GRID_IMPORT_ERRORS = {
    /** The file is not an .xlsx workbook, or its archive is damaged. */
    notWorkbook: 30,
    /** The file holds more than the limits allow. */
    tooLarge: 31,
    /** An entry does not match its recorded size or CRC-32. */
    damaged: 32,
    /** The import was aborted. */
    aborted: 33,
    /** The text is not valid CSV, or holds more cells than the limit. */
    csv: 34
} as const;

export type DataGridErrorCode = number;

const IMPORT_MESSAGES: Readonly<Record<number, string>> = {
    30: 'the file is not an Excel workbook (.xlsx), or its archive is damaged',
    31: 'the file holds more than the limit allows; raise {0} for a file you trust',
    32: 'the archive entry {0} does not match its recorded size or CRC-32, so the file is damaged',
    33: 'the import was aborted',
    34: 'the CSV text holds more cells than {0}; raise maxCells for a text you trust'
};

/** The error the readers throw for a file they refuse. */
export class DataGridImportError extends Error {
    override cause?: unknown;
    readonly code: DataGridErrorCode;
    override readonly name = 'DataGridImportError' as const;

    constructor(code: DataGridErrorCode, ...values: readonly unknown[]) {
        const template = IMPORT_MESSAGES[code] ?? 'the file could not be read';
        super(`DataGrid error ${code}: ${template.replace(/\{(\d+)\}/g, (_m, i: string) => String(values[Number(i)] ?? ''))}`);
        this.code = code;
    }
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* CSV                                                                                                                                  */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

const FULL_WIDTH_SIGNS = '＝＋－＠';
const INVISIBLE = '\u0000- \u007f-\u009f​-‍⁠﻿ ';
const FORMULA_START = new RegExp(`^[${INVISIBLE}]*[=+\\-@${FULL_WIDTH_SIGNS}]`);
const PLAIN_NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;

/** Whether a text would run as a formula in a spreadsheet: it starts with `=`, `+`, `-`, `@`, a tab or a line break, behind spaces or not. */
export function isFormulaText(text: string): boolean {
    if (text === '') return false;
    if (text.startsWith('\t') || text.startsWith('\r') || text.startsWith('\n')) return true;
    if (!FORMULA_START.test(text)) return false;
    // A plain signed number such as -5 or +3.5 is not a formula.
    return !PLAIN_NUMBER.test(text);
}

/** Puts a single quote in front of a text that a spreadsheet would read as a formula (the OWASP guidance on CSV injection). */
export function guardFormula(text: string, guard: DataGridFormulaGuard | undefined = true, field = ''): string {
    if (guard === false) return text;
    if (typeof guard === 'function') return guard(text, field);
    return isFormulaText(text) ? `'${text}` : text;
}

/** Takes off the quote the formula guard added: `'=1` comes back as `=1`. */
export function unguardFormula(text: string): string {
    return text.startsWith("'") && isFormulaText(text.slice(1)) ? text.slice(1) : text;
}

const quoteCell = (text: string): string => `"${text.replace(/"/g, '""')}"`;

/** What `csvLines` writes: a header and rows of text. */
export interface CsvInput {
    cell(row: number, field: string): string;
    chunkRows?: number;
    fields: readonly string[];
    formulaGuard?: DataGridFormulaGuard;
    header(field: string): string;
    rowCount: number;
    separator?: string;
}

/** The CSV writer: a generator of chunks of text. Every cell is quoted, a quote is doubled, lines are separated by `\n` and the last one has no line end, as the original writes. */
export function* csvLines(input: CsvInput): Generator<string> {
    const separator = input.separator ?? ',';
    const chunkRows = Math.max(1, input.chunkRows ?? 5000);
    const guard = input.formulaGuard;
    yield input.fields.map((field) => quoteCell(guardFormula(input.header(field), guard, field))).join(separator);
    let chunk = '';
    for (let row = 0; row < input.rowCount; row++) {
        chunk += `\n${input.fields.map((field) => quoteCell(guardFormula(input.cell(row, field), guard, field))).join(separator)}`;
        if ((row + 1) % chunkRows === 0) {
            yield chunk;
            chunk = '';
        }
    }
    if (chunk) yield chunk;
}

/** Options of `parseCsv`. */
export interface ParseCsvOptions {
    maxCells?: number;
    separator?: string;
    /** Takes off the quote the formula guard added. */
    unguard?: boolean;
}

/** Reads CSV as the writer makes it: a leading byte order mark is skipped; quoted or bare cells, doubled quotes, `\n`, `\r\n` and `\r` line ends. */
export function parseCsv(text: string, separatorOrOptions?: string | ParseCsvOptions, given?: ParseCsvOptions): string[][] {
    const options: ParseCsvOptions = typeof separatorOrOptions === 'string' ? { ...given, separator: separatorOrOptions } : { ...separatorOrOptions, ...given };
    const separator = options.separator ?? ',';
    const maxCells = options.maxCells ?? 20_000_000;
    const source = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
    const rows: string[][] = [];
    let row: string[] = [];
    let cell = '';
    let quoted = false;
    let touched = false;
    let cells = 0;
    const endCell = (): void => {
        row.push(options.unguard ? unguardFormula(cell) : cell);
        cell = '';
        touched = false;
        if (++cells > maxCells) throw new DataGridImportError(DATA_GRID_IMPORT_ERRORS.csv, maxCells);
    };
    const endRow = (): void => {
        endCell();
        rows.push(row);
        row = [];
    };
    for (let i = 0; i < source.length; i++) {
        const char = source[i] as string;
        if (quoted) {
            if (char === '"') {
                if (source[i + 1] === '"') {
                    cell += '"';
                    i++;
                } else quoted = false;
            } else cell += char;
            continue;
        }
        if (char === '"' && cell === '') {
            quoted = true;
            touched = true;
        } else if (source.startsWith(separator, i)) {
            endCell();
            touched = true;
            i += separator.length - 1;
        } else if (char === '\r' || char === '\n') {
            if (char === '\r' && source[i + 1] === '\n') i++;
            endRow();
        } else {
            cell += char;
            touched = true;
        }
    }
    if (touched || cell !== '' || row.length > 0) endRow();
    return rows;
}

/** UTF-16 little endian bytes of a text, with the byte order mark when asked. */
export function utf16le(text: string, bom = false): Uint8Array {
    const out = new Uint8Array((text.length + (bom ? 1 : 0)) * 2);
    let at = 0;
    if (bom) {
        out[0] = 0xff;
        out[1] = 0xfe;
        at = 2;
    }
    for (let i = 0; i < text.length; i++) {
        const code = text.charCodeAt(i);
        out[at++] = code & 0xff;
        out[at++] = code >> 8;
    }
    return out;
}

/** The letters of a column, 0 as `A`, 25 as `Z`, 26 as `AA`. */
export function columnLetter(index: number): string {
    let n = Math.max(0, Math.trunc(index));
    let letters = '';
    do {
        letters = String.fromCharCode(65 + (n % 26)) + letters;
        n = Math.floor(n / 26) - 1;
    } while (n >= 0);
    return letters;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Zip                                                                                                                                  */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        table[n] = c >>> 0;
    }
    return table;
})();

/** The CRC-32 of bytes. Pass the result as `seed` to continue over the next chunk. */
export function crc32(bytes: Uint8Array, seed = 0): number {
    let c = ~seed >>> 0;
    for (let i = 0; i < bytes.length; i++) c = (CRC_TABLE[(c ^ (bytes[i] as number)) & 0xff] as number) ^ (c >>> 8);
    return ~c >>> 0;
}

const encoder = new TextEncoder();

/** Encodes text as UTF-8. */
export function utf8(text: string): Uint8Array {
    return encoder.encode(text);
}

function concat(chunks: readonly Uint8Array[]): Uint8Array {
    if (chunks.length === 1) return chunks[0] as Uint8Array;
    const out = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0));
    let at = 0;
    for (const chunk of chunks) {
        out.set(chunk, at);
        at += chunk.length;
    }
    return out;
}

function dosTime(date: Date): { date: number; time: number } {
    return {
        date: (Math.max(0, date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
        time: (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1)
    };
}

/** A compressor that deflates with the browser's `CompressionStream`, or undefined where there is none. */
export function defaultCompressor(): ZipCompressor | undefined {
    const Stream = (globalThis as { CompressionStream?: new (format: string) => { readable: ReadableStream<Uint8Array>; writable: WritableStream<Uint8Array> } }).CompressionStream;
    if (!Stream) return undefined;
    return async (chunks) => {
        const stream = new Stream('deflate-raw');
        const writer = stream.writable.getWriter();
        void (async () => {
            for (const chunk of chunks) await writer.write(chunk);
            await writer.close();
        })();
        const parts: Uint8Array[] = [];
        const reader = stream.readable.getReader();
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            parts.push(value);
        }
        return concat(parts);
    };
}

/** Writes a zip archive. Entries are stored, or deflated with `compress` (which returns raw deflate bytes). */
export async function writeZip(entries: readonly ZipEntry[], compress?: ZipCompressor, now: Date = new Date(), yieldTo?: () => Promise<void>): Promise<Uint8Array> {
    const stamp = dosTime(now);
    const parts: Uint8Array[] = [];
    const central: Uint8Array[] = [];
    let offset = 0;
    for (const entry of entries) {
        const name = utf8(entry.name);
        let crc = 0;
        let size = 0;
        for (const chunk of entry.chunks) {
            crc = crc32(chunk, crc);
            size += chunk.length;
        }
        let data: Uint8Array;
        let method = 0;
        if (compress && size > 0) {
            data = await compress(entry.chunks);
            method = 8;
        } else data = concat(entry.chunks.length ? entry.chunks : [new Uint8Array(0)]);
        const header = new DataView(new ArrayBuffer(30));
        header.setUint32(0, 0x04034b50, true);
        header.setUint16(4, 20, true);
        header.setUint16(6, 0x0800, true);
        header.setUint16(8, method, true);
        header.setUint16(10, stamp.time, true);
        header.setUint16(12, stamp.date, true);
        header.setUint32(14, crc, true);
        header.setUint32(18, data.length, true);
        header.setUint32(22, size, true);
        header.setUint16(26, name.length, true);
        parts.push(new Uint8Array(header.buffer), name, data);
        const dir = new DataView(new ArrayBuffer(46));
        dir.setUint32(0, 0x02014b50, true);
        dir.setUint16(4, 20, true);
        dir.setUint16(6, 20, true);
        dir.setUint16(8, 0x0800, true);
        dir.setUint16(10, method, true);
        dir.setUint16(12, stamp.time, true);
        dir.setUint16(14, stamp.date, true);
        dir.setUint32(16, crc, true);
        dir.setUint32(20, data.length, true);
        dir.setUint32(24, size, true);
        dir.setUint16(28, name.length, true);
        dir.setUint32(42, offset, true);
        central.push(new Uint8Array(dir.buffer), name);
        offset += 30 + name.length + data.length;
        if (yieldTo) await yieldTo();
    }
    const centralSize = central.reduce((sum, chunk) => sum + chunk.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, entries.length, true);
    end.setUint16(10, entries.length, true);
    end.setUint32(12, centralSize, true);
    end.setUint32(16, offset, true);
    return concat([...parts, ...central, new Uint8Array(end.buffer)]);
}

interface ZipItem {
    readonly crc: number;
    readonly dataAt: number;
    readonly method: number;
    readonly name: string;
    readonly packed: number;
    readonly size: number;
}

/** Reads the directory of a zip archive. Throws a DataGridImportError for bytes that are not one. */
export function readZipDirectory(bytes: Uint8Array): Map<string, ZipItem> {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let end = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65_535); i--) {
        if (view.getUint32(i, true) === 0x06054b50) {
            end = i;
            break;
        }
    }
    if (end < 0) throw new DataGridImportError(DATA_GRID_IMPORT_ERRORS.notWorkbook);
    const count = view.getUint16(end + 10, true);
    let at = view.getUint32(end + 16, true);
    const out = new Map<string, ZipItem>();
    const decoder = new TextDecoder();
    for (let i = 0; i < count; i++) {
        if (at + 46 > bytes.length || view.getUint32(at, true) !== 0x02014b50) throw new DataGridImportError(DATA_GRID_IMPORT_ERRORS.notWorkbook);
        const nameLength = view.getUint16(at + 28, true);
        const extra = view.getUint16(at + 30, true);
        const comment = view.getUint16(at + 32, true);
        const local = view.getUint32(at + 42, true);
        const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength));
        if (local + 30 > bytes.length) throw new DataGridImportError(DATA_GRID_IMPORT_ERRORS.notWorkbook);
        const dataAt = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
        out.set(name, { crc: view.getUint32(at + 16, true), dataAt, method: view.getUint16(at + 10, true), name, packed: view.getUint32(at + 20, true), size: view.getUint32(at + 24, true) });
        at += 46 + nameLength + extra + comment;
    }
    return out;
}

async function inflate(data: Uint8Array, limit: number): Promise<Uint8Array> {
    const Stream = (globalThis as { DecompressionStream?: new (format: string) => { readable: ReadableStream<Uint8Array>; writable: WritableStream<Uint8Array> } }).DecompressionStream;
    if (!Stream) throw new DataGridImportError(DATA_GRID_IMPORT_ERRORS.notWorkbook);
    const stream = new Stream('deflate-raw');
    const writer = stream.writable.getWriter();
    writer
        .write(data)
        .then(() => writer.close())
        .catch(() => undefined);
    const parts: Uint8Array[] = [];
    let total = 0;
    const reader = stream.readable.getReader();
    try {
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            total += value.length;
            if (total > limit) {
                void reader.cancel();
                throw new DataGridImportError(DATA_GRID_IMPORT_ERRORS.tooLarge, 'maxBytes');
            }
            parts.push(value);
        }
    } catch (error) {
        if (error instanceof DataGridImportError) throw error;
        const failure = new DataGridImportError(DATA_GRID_IMPORT_ERRORS.notWorkbook);
        failure.cause = error;
        throw failure;
    }
    return concat(parts);
}

/** Reads one entry of a zip archive, checked against its recorded size and CRC-32. */
export async function readZipEntry(bytes: Uint8Array, item: ZipItem, limit = Number.POSITIVE_INFINITY): Promise<Uint8Array> {
    if (item.size > limit) throw new DataGridImportError(DATA_GRID_IMPORT_ERRORS.tooLarge, 'maxBytes');
    const packed = bytes.subarray(item.dataAt, item.dataAt + item.packed);
    if (packed.length !== item.packed) throw new DataGridImportError(DATA_GRID_IMPORT_ERRORS.notWorkbook);
    const data = item.method === 0 ? packed : item.method === 8 ? await inflate(packed, Math.min(limit, item.size + 1)) : null;
    if (!data) throw new DataGridImportError(DATA_GRID_IMPORT_ERRORS.notWorkbook);
    if (data.length !== item.size || crc32(data) !== item.crc) throw new DataGridImportError(DATA_GRID_IMPORT_ERRORS.damaged, item.name);
    return data;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* XLSX writer                                                                                                                          */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** Rows a worksheet holds below its header. */
export const XLSX_MAX_ROWS = 1_048_575;

// eslint-disable-next-line no-control-regex -- the characters XML 1.0 cannot hold
const XML_BAD = /[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g;
const escapeXml = (text: string): string => text.replace(XML_BAD, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The Excel serial number of a date: days since 1899-12-30 as the wall clock shows them (or the UTC clock). A spreadsheet date has no zone. */
export function excelSerial(date: Date, utc = false): number {
    const ms = utc ? date.getTime() : Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds());
    return ms / 86_400_000 + 25_569;
}

interface StyleKey {
    readonly bold: boolean;
    readonly format: string;
}

class WorkbookStyles {
    readonly #formats = new Map<string, number>();
    readonly #xfs: StyleKey[] = [{ bold: false, format: 'General' }];
    readonly #index = new Map<string, number>([['0|General', 0]]);

    xf(format: string, bold: boolean): number {
        const id = `${bold ? 1 : 0}|${format}`;
        let at = this.#index.get(id);
        if (at === undefined) {
            at = this.#xfs.length;
            this.#xfs.push({ bold, format });
            this.#index.set(id, at);
            if (!BUILT_IN_FORMATS.has(format)) if (!this.#formats.has(format)) this.#formats.set(format, 164 + this.#formats.size);
        }
        return at;
    }

    xml(): string {
        const formats = [...this.#formats].map(([code, id]) => `<numFmt numFmtId="${id}" formatCode="${escapeXml(code)}"/>`).join('');
        const xfs = this.#xfs
            .map((xf) => {
                const numFmtId = BUILT_IN_FORMATS.get(xf.format) ?? this.#formats.get(xf.format) ?? 0;
                return `<xf numFmtId="${numFmtId}" fontId="${xf.bold ? 1 : 0}" fillId="0" borderId="0" xfId="0"${numFmtId ? ' applyNumberFormat="1"' : ''}${xf.bold ? ' applyFont="1"' : ''}/>`;
            })
            .join('');
        return (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
            (formats ? `<numFmts count="${this.#formats.size}">${formats}</numFmts>` : '') +
            '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
            '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
            '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
            '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
            `<cellXfs count="${this.#xfs.length}">${xfs}</cellXfs>` +
            '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'
        );
    }
}

const BUILT_IN_FORMATS = new Map<string, number>([
    ['General', 0],
    ['0', 1],
    ['0.00', 2],
    ['#,##0', 3],
    ['#,##0.00', 4],
    ['0%', 9],
    ['0.00%', 10]
]);

class SharedStrings {
    readonly #index = new Map<string, number>();
    readonly #list: string[] = [];
    count = 0;

    add(text: string): number {
        this.count++;
        let at = this.#index.get(text);
        if (at === undefined) {
            at = this.#list.length;
            this.#list.push(text);
            this.#index.set(text, at);
        }
        return at;
    }

    xml(): string {
        const items = this.#list.map((text) => `<si><t xml:space="preserve">${escapeXml(text)}</t></si>`).join('');
        return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${this.count}" uniqueCount="${this.#list.length}">${items}</sst>`;
    }
}

const DATE_FORMAT = 'yyyy-mm-dd';

/** The Excel format of a column: its own `format`, or the one of its type. */
function formatOf(column: XlsxColumn): string {
    if (column.format) return column.format;
    if (column.type === 'date') return DATE_FORMAT;
    if (column.type === 'percent') return '0.00%';
    return 'General';
}

function isLongDigits(value: string): boolean {
    return /^\d{16,}$/.test(value);
}

/** The SUBTOTAL function number of an aggregate name, or null when the aggregate has no formula. */
export function subtotalFunction(total: XlsxColumn['total']): number | null {
    switch (total) {
        case 'sum':
            return 9;
        case 'avg':
            return 1;
        case 'count':
            return 3;
        case 'min':
            return 5;
        case 'max':
            return 4;
        default:
            return null;
    }
}

function cellXml(ref: string, value: unknown, column: XlsxColumn, styles: WorkbookStyles, strings: SharedStrings, bold: boolean): string {
    const format = formatOf(column);
    const style = (f: string) => styles.xf(f, bold);
    if (value === null || value === undefined || value === '') return bold ? `<c r="${ref}" s="${style('General')}"/>` : '';
    if (typeof value === 'bigint') return `<c r="${ref}" s="${style('General')}" t="s"><v>${strings.add(value.toString())}</v></c>`;
    if (value instanceof Date) {
        if (Number.isNaN(value.getTime())) return '';
        return `<c r="${ref}" s="${style(column.type === 'date' ? format : DATE_FORMAT)}"><v>${excelSerial(value, column.utc === true)}</v></c>`;
    }
    if (typeof value === 'boolean') return `<c r="${ref}" s="${style('General')}" t="b"><v>${value ? 1 : 0}</v></c>`;
    if (typeof value === 'number') {
        if (!Number.isFinite(value)) return '';
        if (Number.isInteger(value) && !Number.isSafeInteger(value)) return `<c r="${ref}" s="${style('General')}" t="s"><v>${strings.add(BigInt(value).toString())}</v></c>`;
        return `<c r="${ref}" s="${style(column.type === 'string' ? 'General' : format)}"><v>${value}</v></c>`;
    }
    const text = String(value);
    if (column.type === 'number' || column.type === 'percent') {
        // Typed text that holds a plain number stays a number, unless a long digit string would lose digits.
        if (/^-?\d+(\.\d+)?$/.test(text) && !isLongDigits(text.replace(/^-/, '').replace(/\..*/, ''))) return `<c r="${ref}" s="${style(format)}"><v>${text}</v></c>`;
    }
    return `<c r="${ref}" s="${style('General')}" t="s"><v>${strings.add(text)}</v></c>`;
}

function columnWidth(column: XlsxColumn): number {
    return column.width ?? 14;
}

interface SheetOut {
    readonly name: string;
    readonly xml: string[];
}

/** Writes the rows of a sheet as the XML chunks of a worksheet part. Splits at `maxRows`. */
async function sheetParts(input: XlsxSheetInput, styles: WorkbookStyles, strings: SharedStrings): Promise<SheetOut[]> {
    const maxRows = Math.max(1, input.maxRows ?? XLSX_MAX_ROWS);
    const chunkRows = Math.max(1, input.chunkRows ?? 5000);
    const columns = input.columns;
    const hasTotal = (index: number): boolean => input.rowCount > index && input.row(index).kind === 'total';
    const dataCount = input.rowCount > 0 && hasTotal(input.rowCount - 1) ? input.rowCount - 1 : input.rowCount;
    const sheets: SheetOut[] = [];
    const total = input.rowCount > dataCount ? input.row(input.rowCount - 1) : null;
    const pages = Math.max(1, Math.ceil(dataCount / maxRows));
    for (let page = 0; page < pages; page++) {
        const start = page * maxRows;
        const end = Math.min(dataCount, start + maxRows);
        const xml: string[] = [];
        const lastRow = end - start + 1 + (total && page === pages - 1 ? 1 : 0);
        const lastCol = columnLetter(Math.max(0, columns.length - 1));
        let head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">';
        head += `<dimension ref="A1:${lastCol}${Math.max(1, lastRow)}"/>`;
        head += '<sheetViews><sheetView workbookViewId="0">';
        if (input.freezeHeader !== false) head += '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>';
        head += '</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15" outlineLevelRow="8"/>';
        head += `<cols>${columns.map((column, i) => `<col min="${i + 1}" max="${i + 1}" width="${columnWidth(column)}" customWidth="1"/>`).join('')}</cols><sheetData>`;
        xml.push(head);
        let rows = `<row r="1">${columns.map((column, c) => `<c r="${columnLetter(c)}1" s="${styles.xf('General', true)}" t="s"><v>${strings.add(column.title)}</v></c>`).join('')}</row>`;
        for (let r = start; r < end; r++) {
            const row: XlsxRow = input.row(r);
            const number = r - start + 2;
            let cells = '';
            for (let c = 0; c < columns.length; c++) cells += cellXml(`${columnLetter(c)}${number}`, row.values[c], columns[c] as XlsxColumn, styles, strings, row.kind === 'group');
            const outline = row.level > 0 ? ` outlineLevel="${Math.min(7, row.level)}"` : '';
            rows += `<row r="${number}"${outline}>${cells}</row>`;
            if ((r - start + 1) % chunkRows === 0) {
                xml.push(rows);
                rows = '';
                if (input.yield) await input.yield();
            }
        }
        if (total && page === pages - 1) {
            const number = end - start + 2;
            let cells = '';
            for (let c = 0; c < columns.length; c++) {
                const column = columns[c] as XlsxColumn;
                const fn = subtotalFunction(column.total);
                const value = total.values[c];
                if (fn !== null && end > start) {
                    const letter = columnLetter(c);
                    const cached = typeof value === 'number' && Number.isFinite(value) ? `<v>${value}</v>` : '';
                    cells += `<c r="${letter}${number}" s="${styles.xf(formatOf(column), true)}"><f>SUBTOTAL(${fn},${letter}2:${letter}${number - 1})</f>${cached}</c>`;
                } else cells += cellXml(`${columnLetter(c)}${number}`, value, column, styles, strings, true);
            }
            rows += `<row r="${number}">${cells}</row>`;
        }
        xml.push(`${rows}</sheetData></worksheet>`);
        sheets.push({ name: pages === 1 || page === 0 ? input.name : `${input.name} (${page + 1})`, xml });
    }
    return sheets;
}

function uniqueSheetName(name: string, used: Set<string>): string {
    const clean = name.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'Sheet';
    let candidate = clean;
    let n = 2;
    while (used.has(candidate.toLowerCase())) candidate = `${clean.slice(0, 31 - ` (${n})`.length)} (${n++})`;
    used.add(candidate.toLowerCase());
    return candidate;
}

/** Writes a workbook of several sheets. A sheet name used twice becomes `Name (2)`; strings and number formats are shared across the sheets. */
export async function writeXlsxWorkbook(inputs: readonly XlsxSheetInput[]): Promise<Uint8Array> {
    const styles = new WorkbookStyles();
    const strings = new SharedStrings();
    const parts: SheetOut[] = [];
    for (const input of inputs) parts.push(...(await sheetParts(input, styles, strings)));
    if (parts.length === 0) parts.push({ name: 'Sheet1', xml: ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData/></worksheet>'] });
    const used = new Set<string>();
    const names = parts.map((part) => uniqueSheetName(part.name, used));
    const ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const entries: ZipEntry[] = [
        {
            chunks: [
                utf8(
                    `${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${parts.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/></Types>`
                )
            ],
            name: '[Content_Types].xml'
        },
        { chunks: [utf8(`${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`)], name: '_rels/.rels' },
        {
            chunks: [utf8(`${head}<workbook xmlns="${ns}" xmlns:r="${rel}"><sheets>${names.map((name, i) => `<sheet name="${escapeXml(name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`)],
            name: 'xl/workbook.xml'
        },
        {
            chunks: [
                utf8(
                    `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${parts.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${rel}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${parts.length + 1}" Type="${rel}/styles" Target="styles.xml"/><Relationship Id="rId${parts.length + 2}" Type="${rel}/sharedStrings" Target="sharedStrings.xml"/></Relationships>`
                )
            ],
            name: 'xl/_rels/workbook.xml.rels'
        },
        { chunks: [utf8(styles.xml())], name: 'xl/styles.xml' },
        { chunks: [utf8(strings.xml())], name: 'xl/sharedStrings.xml' },
        ...parts.map((part, i) => ({ chunks: part.xml.map((chunk) => utf8(chunk)), name: `xl/worksheets/sheet${i + 1}.xml` }))
    ];
    const first = inputs[0];
    return writeZip(entries, first?.compress ?? defaultCompressor(), new Date(), first?.yield);
}

/** Writes a workbook of one sheet. */
export function writeXlsx(input: XlsxSheetInput): Promise<Uint8Array> {
    return writeXlsxWorkbook([input]);
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* XLSX reader                                                                                                                          */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

function unescapeXml(text: string): string {
    return text.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_m, entity: string) => {
        switch (entity.toLowerCase()) {
            case 'amp':
                return '&';
            case 'lt':
                return '<';
            case 'gt':
                return '>';
            case 'quot':
                return '"';
            case 'apos':
                return "'";
            default: {
                const code = entity[1]?.toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
                return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
            }
        }
    });
}

const attr = (tag: string, name: string): string | undefined => {
    const match = new RegExp(`\\b${name}="([^"]*)"`).exec(tag);
    return match ? unescapeXml(match[1] as string) : undefined;
};

const textOf = (xml: string): string => {
    let out = '';
    const re = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>|<t\s*\/>/g;
    for (let m = re.exec(xml); m; m = re.exec(xml)) out += unescapeXml(m[1] ?? '');
    return out;
};

const DATE_BUILT_IN = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 45, 46, 47]);

function isDateFormat(code: string): boolean {
    const bare = code
        .replace(/"[^"]*"/g, '')
        .replace(/\[[^\]]*\]/g, '')
        .replace(/\\./g, '');
    return /[ymdhs]/i.test(bare) && !/^(general|0|#)/i.test(bare.trim());
}

/** The column index of a cell reference such as `AB12`. */
function columnOfRef(ref: string): number {
    let n = 0;
    for (const char of ref) {
        const code = char.charCodeAt(0);
        if (code < 65 || code > 90) break;
        n = n * 26 + (code - 64);
    }
    return n - 1;
}

/** A date from an Excel serial: the wall clock time the sheet shows, as a local date. */
export function dateOfSerial(serial: number): Date {
    const ms = Math.round((serial - 25_569) * 86_400_000);
    const utc = new Date(ms);
    return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate(), utc.getUTCHours(), utc.getUTCMinutes(), utc.getUTCSeconds(), utc.getUTCMilliseconds());
}

const clampNumber = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

/**
 * Reads one sheet of an Excel workbook into `columns` and `rows` for a grid. The file never leaves the page and needs no library. A crafted or
 * damaged file throws a `DataGridImportError`.
 */
export async function readXlsx(source: DataGridXlsxBytes | ArrayBuffer | Uint8Array, options: DataGridXlsxReadOptions = {}): Promise<DataGridXlsxImport> {
    const check = (): void => {
        if (options.signal?.aborted) throw new DataGridImportError(DATA_GRID_IMPORT_ERRORS.aborted);
    };
    check();
    const buffer = source instanceof Uint8Array ? source : source instanceof ArrayBuffer ? new Uint8Array(source) : new Uint8Array(await source.arrayBuffer());
    check();
    const maxBytes = options.maxBytes ?? clampNumber(buffer.length * 256, 32 * 1024 * 1024, 256 * 1024 * 1024);
    const directory = readZipDirectory(buffer);
    let unpacked = 0;
    for (const item of directory.values()) unpacked += item.size;
    if (unpacked > maxBytes) throw new DataGridImportError(DATA_GRID_IMPORT_ERRORS.tooLarge, 'maxBytes');
    const decoder = new TextDecoder();
    const part = async (name: string, limit = 16 * 1024 * 1024): Promise<string | null> => {
        const item = directory.get(name);
        return item ? decoder.decode(await readZipEntry(buffer, item, limit)) : null;
    };
    const workbook = await part('xl/workbook.xml');
    if (workbook === null) throw new DataGridImportError(DATA_GRID_IMPORT_ERRORS.notWorkbook);
    const rels = (await part('xl/_rels/workbook.xml.rels')) ?? '';
    const targets = new Map<string, string>();
    for (const tag of rels.match(/<Relationship\b[^>]*>/g) ?? []) {
        const id = attr(tag, 'Id');
        const target = attr(tag, 'Target');
        if (id && target) targets.set(id, target.startsWith('/') ? target.slice(1) : `xl/${target}`);
    }
    const sheets: Array<{ name: string; path: string }> = [];
    for (const tag of workbook.match(/<sheet\b[^>]*>/g) ?? []) {
        const name = attr(tag, 'name');
        const id = attr(tag, 'r:id');
        const path = id ? targets.get(id) : undefined;
        if (name !== undefined && path) sheets.push({ name, path });
    }
    if (sheets.length === 0) throw new DataGridImportError(DATA_GRID_IMPORT_ERRORS.notWorkbook);
    const wanted = typeof options.sheet === 'string' ? sheets.find((s) => s.name === options.sheet) : sheets[options.sheet ?? 0];
    if (!wanted) throw new DataGridImportError(DATA_GRID_IMPORT_ERRORS.notWorkbook);
    const sheetXml = await part(wanted.path, maxBytes);
    if (sheetXml === null) throw new DataGridImportError(DATA_GRID_IMPORT_ERRORS.notWorkbook);
    const sharedXml = (await part('xl/sharedStrings.xml')) ?? '';
    const stylesXml = (await part('xl/styles.xml')) ?? '';
    const packed = (directory.get(wanted.path)?.packed ?? 0) + (directory.get('xl/sharedStrings.xml')?.packed ?? 0);
    const maxCells = options.maxCells ?? clampNumber(packed * 4, 2_000_000, 20_000_000);
    let cellsSeen = 0;
    const strings: string[] = [];
    for (const si of sharedXml.match(/<si\b[\s\S]*?<\/si>|<si\s*\/>/g) ?? []) {
        strings.push(textOf(si));
        if (++cellsSeen > maxCells) throw new DataGridImportError(DATA_GRID_IMPORT_ERRORS.tooLarge, 'maxCells');
    }
    // Which cell formats are dates.
    const customFormats = new Map<number, string>();
    for (const tag of stylesXml.match(/<numFmt\b[^>]*>/g) ?? []) {
        const id = Number(attr(tag, 'numFmtId'));
        const code = attr(tag, 'formatCode');
        if (Number.isFinite(id) && code !== undefined) customFormats.set(id, code);
    }
    const dateStyles = new Set<number>();
    const cellXfs = /<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/.exec(stylesXml)?.[1] ?? '';
    (cellXfs.match(/<xf\b[^>]*?(?:\/>|>)/g) ?? []).forEach((tag, index) => {
        const id = Number(attr(tag, 'numFmtId'));
        if (DATE_BUILT_IN.has(id) || (customFormats.has(id) && isDateFormat(customFormats.get(id) as string))) dateStyles.add(index);
    });
    const maxRows = options.maxRows ?? Number.POSITIVE_INFINITY;
    const matrix: unknown[][] = [];
    let skipped = 0;
    let rowsRead = 0;
    let lastYield = Date.now();
    const rowRe = /<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g;
    for (let rowMatch = rowRe.exec(sheetXml); rowMatch; rowMatch = rowRe.exec(sheetXml)) {
        check();
        const body = rowMatch[1] ?? '';
        const values: unknown[] = [];
        const cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
        let at = 0;
        let any = false;
        for (let cell = cellRe.exec(body); cell; cell = cellRe.exec(body)) {
            const tag = cell[1] ?? '';
            const inner = cell[2] ?? '';
            const ref = attr(tag, 'r');
            const col = ref ? columnOfRef(ref) : at;
            at = col + 1;
            const type = attr(tag, 't');
            const raw = /<v>([\s\S]*?)<\/v>/.exec(inner)?.[1];
            let value: unknown = null;
            if (type === 'inlineStr') value = textOf(inner);
            else if (raw !== undefined) {
                const text = unescapeXml(raw);
                if (type === 's') value = strings[Number(text)] ?? null;
                else if (type === 'str' || type === 'e') value = text;
                else if (type === 'b') value = text === '1';
                else {
                    const number = Number(text);
                    value = Number.isFinite(number) ? (dateStyles.has(Number(attr(tag, 's'))) ? dateOfSerial(number) : number) : text;
                }
            }
            if (value === null || value === '') continue;
            if (++cellsSeen > maxCells) throw new DataGridImportError(DATA_GRID_IMPORT_ERRORS.tooLarge, 'maxCells');
            values[col] = value;
            any = true;
        }
        if (!any) {
            skipped++;
            continue;
        }
        matrix.push(values);
        if (matrix.length - (options.header === false ? 0 : 1) >= maxRows) break;
        if (++rowsRead % 500 === 0 && options.yield && Date.now() - lastYield > 5) {
            await options.yield();
            lastYield = Date.now();
        }
    }
    const width = matrix.reduce((max, row) => Math.max(max, row.length), 0);
    const header = options.header !== false;
    const fields: string[] = [];
    const titles: string[] = [];
    const seen = new Set<string>();
    for (let c = 0; c < width; c++) {
        const title = header ? String((matrix[0] ?? [])[c] ?? '').trim() : '';
        let field = title || columnLetter(c);
        let n = 2;
        while (seen.has(field)) field = `${title || columnLetter(c)} (${n++})`;
        seen.add(field);
        fields.push(field);
        titles.push(title || columnLetter(c));
    }
    const body = header ? matrix.slice(1) : matrix;
    const rows = body.map((row) => {
        const record: Record<string, unknown> = {};
        for (let c = 0; c < width; c++) record[fields[c] as string] = row[c] ?? null;
        return record;
    });
    const columns: DataGridColumnDef[] = fields.map((field, c) => {
        const first = rows.find((row) => row[field] !== null)?.[field];
        const dataType = first instanceof Date ? 'date' : typeof first === 'number' ? 'number' : typeof first === 'boolean' ? 'boolean' : 'string';
        return { dataType, field, header: titles[c] as string };
    });
    return { columns, rows, sheet: wanted.name, sheets: sheets.map((s) => s.name), skipped };
}

/** Saves a result as a file in the browser. A no-op where there is no document. */
export function downloadDataGridExport(result: { readonly blob: Blob; readonly fileName: string }): void {
    const doc = (globalThis as { document?: Document }).document;
    const urlApi = (globalThis as { URL?: typeof URL }).URL;
    if (!doc || !urlApi?.createObjectURL) return;
    const url = urlApi.createObjectURL(result.blob);
    const link = doc.createElement('a');
    link.href = url;
    link.download = result.fileName;
    link.rel = 'noopener';
    link.style.display = 'none';
    doc.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => urlApi.revokeObjectURL(url), 0);
}
