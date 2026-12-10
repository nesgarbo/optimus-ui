/**
 * Helpers the cell writers share (editing, clipboard, fill, search): the cells of a range in view order, and the reading of typed text by data
 * type.
 */
import type { DataGridCellAddress, DataGridColumnDef, DataGridDataType, DataGridLocaleText } from '@openng/optimus-ui/types/datagrid';
import type { DataGridEngine } from './engine';
import { resolveRanges, type DataGridResolvedRange } from './selection';
import { toDateValue } from './format';

/** The range selected last, resolved to view rows and visible column indexes, or null. */
export function lastSelectedRange(engine: DataGridEngine): DataGridResolvedRange | null {
    const ranges = engine.getSelection().ranges;
    if (ranges.length === 0) return null;
    return resolveRanges(engine, [ranges[ranges.length - 1] as (typeof ranges)[number]])[0] ?? null;
}

/** The data cells of a resolved range, row by row. Group and detail rows are passed over. */
export function cellsOfRange(engine: DataGridEngine, range: { rowStart: number; rowEnd: number; colStart: number; colEnd: number }): DataGridCellAddress[][] {
    const visible = engine.columns.visible();
    const rows: DataGridCellAddress[][] = [];
    for (let r = range.rowStart; r <= range.rowEnd; r++) {
        if (engine.getRowKind(r) !== 'data') continue;
        const key = engine.getKey(r);
        const row: DataGridCellAddress[] = [];
        for (let c = range.colStart; c <= range.colEnd; c++) {
            const field = visible[c];
            if (field !== undefined) row.push({ field, key });
        }
        rows.push(row);
    }
    return rows;
}

/** The result of reading typed text for a column. */
export type DataGridTextReading = { readonly ok: true; readonly value: unknown } | { readonly ok: false; readonly message: string };

/** The decimal and group separators of a locale. */
export function numberSeparators(locale?: string | null): { decimal: string; group: string } {
    try {
        const parts = new Intl.NumberFormat(locale || undefined).formatToParts(1234567.5);
        return {
            decimal: parts.find((part) => part.type === 'decimal')?.value ?? '.',
            group: parts.find((part) => part.type === 'group')?.value ?? ','
        };
    } catch {
        return { decimal: '.', group: ',' };
    }
}

/** Reads a number the way a person types it, with the separators of the locale. Returns NaN when the text is no number. */
export function parseNumberText(text: string, locale?: string | null): number {
    const { decimal, group } = numberSeparators(locale);
    let clean = text.trim().replace(/[\s\u00a0\u202f']/g, '');
    if (clean === '') return Number.NaN;
    if (clean.includes(decimal)) clean = clean.split(group).join('').replace(decimal, '.');
    else if ((group === ',' || group === '.') && clean.includes(group)) {
        // A group separator needs groups of three; one lone separator is read as a decimal point (`1,5` in a locale with a point).
        if (new RegExp(`^[+-]?\\d{1,3}(\\${group}\\d{3})+$`).test(clean)) clean = clean.split(group).join('');
        else if (clean.split(group).length === 2) clean = clean.replace(group, '.');
        else return Number.NaN;
    }
    if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(clean)) return Number.NaN;
    return Number(clean);
}

const TRUE_WORDS = new Set(['true', 'yes', 'y', '1', 'on', 'si', 'sí']);
const FALSE_WORDS = new Set(['false', 'no', 'n', '0', 'off']);

/** Reads typed text for a column by its data type. An empty text is `null` for every type. */
export function readEditText(
    text: string,
    context: {
        readonly dataType: DataGridDataType;
        readonly def: DataGridColumnDef | undefined;
        readonly locale?: string | null | undefined;
        readonly messages: Pick<DataGridLocaleText, 'invalidBoolean' | 'invalidDate' | 'invalidNumber' | 'invalidValue'>;
        readonly row: unknown;
        readonly booleanText?: readonly [string, string] | undefined;
    }
): DataGridTextReading {
    const { def, dataType, messages } = context;
    if (text.trim() === '') return { ok: true, value: null };
    if (def?.valueParser) {
        let parsed: unknown;
        try {
            parsed = (def.valueParser as (text: string, row: unknown) => unknown)(text, context.row);
        } catch {
            parsed = undefined;
        }
        return parsed === undefined ? { message: messages.invalidValue, ok: false } : { ok: true, value: parsed };
    }
    switch (dataType) {
        case 'number': {
            const value = parseNumberText(text, context.locale);
            return Number.isFinite(value) ? { ok: true, value } : { message: messages.invalidNumber, ok: false };
        }
        case 'bigint': {
            const clean = text.trim().replace(/[\s_]/g, '');
            return /^[+-]?\d+$/.test(clean) ? { ok: true, value: BigInt(clean) } : { message: messages.invalidNumber, ok: false };
        }
        case 'date': {
            const parsed = toDateValue(text);
            if (parsed) return { ok: true, value: new Date(parsed.time) };
            const loose = Date.parse(text);
            return Number.isNaN(loose) ? { message: messages.invalidDate, ok: false } : { ok: true, value: new Date(loose) };
        }
        case 'boolean': {
            const word = text.trim().toLowerCase();
            const words = context.booleanText;
            if (TRUE_WORDS.has(word) || (words && word === words[0].toLowerCase())) return { ok: true, value: true };
            if (FALSE_WORDS.has(word) || (words && word === words[1].toLowerCase())) return { ok: true, value: false };
            return { message: messages.invalidBoolean, ok: false };
        }
        default:
            return { ok: true, value: text };
    }
}

/** Checks a value that was not typed against the data type of its column. Empty values are always accepted. */
export function checkEditValue(value: unknown, dataType: DataGridDataType, messages: Pick<DataGridLocaleText, 'invalidBoolean' | 'invalidDate' | 'invalidNumber'>): string | null {
    if (value === null || value === undefined) return null;
    switch (dataType) {
        case 'number':
            return typeof value === 'number' ? (Number.isFinite(value) ? null : messages.invalidNumber) : typeof value === 'bigint' ? null : messages.invalidNumber;
        case 'bigint':
            return typeof value === 'bigint' || (typeof value === 'number' && Number.isInteger(value)) ? null : messages.invalidNumber;
        case 'date':
            return value instanceof Date ? (Number.isNaN(value.getTime()) ? messages.invalidDate : null) : messages.invalidDate;
        case 'boolean':
            return typeof value === 'boolean' ? null : messages.invalidBoolean;
        default:
            return null;
    }
}
