/**
 * Locale rules of the grid: collation for text, the text a cell shows, and the reading of dates and numbers that sort and filter share.
 */
import type { DataGridCollation, DataGridCollationOptions, DataGridColumnDef, DataGridDataType, DataGridFormatKind } from '@openng/optimus-ui/types/datagrid';
import { isEmptyValue } from './util';

/** Collation of a locale. Texts the collator calls equal are told apart by UTF-16 code unit, so the order is total. */
export function createCollation(locale?: string | null, options: DataGridCollationOptions = {}): DataGridCollation {
    let collator: Intl.Collator;
    let used = locale || '';
    try {
        collator = new Intl.Collator(locale || undefined, { caseFirst: options.caseFirst, numeric: options.numeric });
    } catch {
        collator = new Intl.Collator(undefined, { caseFirst: options.caseFirst, numeric: options.numeric });
        used = '';
    }
    return {
        locale: used || collator.resolvedOptions().locale,
        compare(a, b) {
            const result = collator.compare(a, b);
            if (result !== 0) return result;
            return a < b ? -1 : a > b ? 1 : 0;
        }
    };
}

/** Folds a text for matching: lower case in the locale and without accents. */
export function foldText(text: string, locale?: string | null): string {
    let lower: string;
    try {
        lower = text.toLocaleLowerCase(locale || undefined);
    } catch {
        lower = text.toLowerCase();
    }
    return lower.normalize('NFD').replace(/\p{M}+/gu, '');
}

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/;

/** A date or time a filter or a sort reads. `day` says the value names a whole calendar day (no time of day). */
export interface DataGridDateValue {
    /** Epoch ms of the start of the day for a day, of the moment otherwise. */
    readonly time: number;
    readonly day: boolean;
}

/** Start of the calendar day of a time, in the local zone. */
export function startOfDay(time: number): number {
    const date = new Date(time);
    return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** Start of the day after the one of a time. */
export function startOfNextDay(time: number): number {
    const date = new Date(time);
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
}

/**
 * Reads a value as a date. A `Date` at local midnight and a text without a time are a day; a `Date` with a time of day and a text with a
 * time or a zone are a moment. A text that does not read as a date gives null.
 */
export function toDateValue(value: unknown): DataGridDateValue | null {
    if (value instanceof Date) {
        const time = value.getTime();
        if (Number.isNaN(time)) return null;
        const midnight = value.getHours() === 0 && value.getMinutes() === 0 && value.getSeconds() === 0 && value.getMilliseconds() === 0;
        return { time, day: midnight };
    }
    if (typeof value === 'number') return Number.isNaN(value) ? null : { time: value, day: false };
    if (typeof value !== 'string') return null;
    const text = value.trim();
    const iso = ISO_DAY.exec(text);
    if (iso) {
        const date = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
        if (date.getMonth() !== Number(iso[2]) - 1) return null;
        return { time: date.getTime(), day: true };
    }
    if (!ISO_DATE_TIME.test(text) && !/^\d{1,2}[/.-]\d{1,2}[/.-]\d{4}$/.test(text) && !/[A-Za-z]{3,}.*\d{4}|\d{4}.*[A-Za-z]{3,}/.test(text)) return null;
    const time = Date.parse(text);
    if (Number.isNaN(time)) return null;
    return { time, day: false };
}

/** The time of a cell value for sorting and comparing: epoch ms, or NaN when the value is no date. */
export function toTime(value: unknown): number {
    if (value instanceof Date) return value.getTime();
    if (typeof value === 'number') return value;
    if (typeof value === 'string') {
        const parsed = toDateValue(value);
        if (parsed) return parsed.time;
        return Date.parse(value);
    }
    return Number.NaN;
}

/** The data type a column of a value has when its definition names none. */
export function inferDataType(value: unknown): DataGridDataType {
    if (typeof value === 'number') return 'number';
    if (typeof value === 'bigint') return 'bigint';
    if (typeof value === 'boolean') return 'boolean';
    if (value instanceof Date) return 'date';
    return 'string';
}

/** What `createFormatter` needs from the grid. */
export interface DataGridFormatterSettings {
    readonly booleanText: () => readonly [string, string];
    readonly locale: () => string | undefined;
    readonly timeZone: () => string | null | undefined;
}

type NumberOptions = Intl.NumberFormatOptions;
type DateOptions = Intl.DateTimeFormatOptions;

/** Writes the values of columns as text, through `format` and `Intl` or a `valueFormatter`. Formatters are made once per column and locale. */
export class DataGridFormatter {
    readonly #settings: DataGridFormatterSettings;
    readonly #cache = new Map<string, Intl.NumberFormat | Intl.DateTimeFormat>();
    readonly #failed = new Set<string>();
    readonly #onError: (field: string, error: unknown) => void;

    constructor(settings: DataGridFormatterSettings, onError: (field: string, error: unknown) => void = () => undefined) {
        this.#settings = settings;
        this.#onError = onError;
    }

    /** Forgets the made formatters, after the locale or the time zone changed. */
    reset(): void {
        this.#cache.clear();
    }

    /** The text of a value for a column. A formatter that throws gives the text the column would have without it, reported once. */
    format(def: DataGridColumnDef | undefined, value: unknown, dataType: DataGridDataType | undefined, kind: DataGridFormatKind = 'cell', row?: unknown): string {
        if (def?.valueFormatter) {
            try {
                return def.valueFormatter(isEmptyValue(value) ? null : value, kind === 'cell' ? row : undefined, { kind });
            } catch (error) {
                if (!this.#failed.has(def.field)) {
                    this.#failed.add(def.field);
                    this.#onError(def.field, error);
                }
            }
        }
        return this.plain(def, value, dataType);
    }

    /** The text of a value from its type and the `format` of the column, ignoring any `valueFormatter`. */
    plain(def: DataGridColumnDef | undefined, value: unknown, dataType: DataGridDataType | undefined): string {
        if (isEmptyValue(value)) return '';
        const type = dataType ?? inferDataType(value);
        switch (type) {
            case 'boolean': {
                const [yes, no] = this.#settings.booleanText();
                return value ? yes : no;
            }
            case 'number':
            case 'bigint':
                if (typeof value !== 'number' && typeof value !== 'bigint') {
                    const n = Number(value);
                    return Number.isNaN(n) ? String(value) : this.#number(def, n);
                }
                return this.#number(def, value);
            case 'date': {
                const time = toTime(value);
                if (Number.isNaN(time)) return String(value);
                return this.#date(def, new Date(time));
            }
            default:
                if (value instanceof Date) return this.#date(def, value);
                return String(value);
        }
    }

    #number(def: DataGridColumnDef | undefined, value: number | bigint): string {
        const locale = this.#settings.locale();
        const options = (def?.format ?? undefined) as NumberOptions | undefined;
        const key = `n|${locale ?? ''}|${JSON.stringify(options ?? null)}`;
        let formatter = this.#cache.get(key) as Intl.NumberFormat | undefined;
        if (!formatter) {
            try {
                formatter = new Intl.NumberFormat(locale || undefined, options);
            } catch {
                formatter = new Intl.NumberFormat(undefined);
            }
            this.#cache.set(key, formatter);
        }
        return formatter.format(value);
    }

    #date(def: DataGridColumnDef | undefined, value: Date): string {
        const locale = this.#settings.locale();
        const zone = this.#settings.timeZone();
        const options = { ...((def?.format ?? undefined) as DateOptions | undefined) };
        if (zone && !options.timeZone) options.timeZone = zone;
        const key = `d|${locale ?? ''}|${JSON.stringify(options)}`;
        let formatter = this.#cache.get(key) as Intl.DateTimeFormat | undefined;
        if (!formatter) {
            try {
                formatter = new Intl.DateTimeFormat(locale || undefined, options);
            } catch {
                formatter = new Intl.DateTimeFormat(undefined);
            }
            this.#cache.set(key, formatter);
        }
        return formatter.format(value);
    }
}
