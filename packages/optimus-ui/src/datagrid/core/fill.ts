/**
 * `fillHandlePlugin()`: the fill handle (drag, double click) and the fill keys (`Mod+D` down, `Mod+R` right). Cells copy their values or
 * continue a series: numbers by their step, dates by days, text that holds a number by that number. The writes go through `editingPlugin()`
 * as one change with the origin `fill`.
 */
import type { DataGridBlockResult, DataGridEditingApi, DataGridFillHandleApi, DataGridFillRange, DataGridKey, DataGridPlugin } from '@openng/optimus-ui/types/datagrid';
import type { DataGridEngine } from './engine';
import { defineDataGridPlugin } from './plugin';
import { lastSelectedRange } from './cell-utils';
import { resolveRanges } from './selection';
import { deepEqual } from './util';

/** Rows a double click on the handle reads below the range. */
export const AUTO_FILL_LIMIT = 100_000;

interface TextNumber {
    readonly digits: number;
    readonly prefix: string;
    readonly suffix: string;
    readonly value: number;
}

const TEXT_NUMBER = /^(.*?)(\d+)(\D*)$/s;

/** Splits a text that holds a number: `Item 007 b` is prefix `Item `, 7 with 3 digits, suffix ` b`. */
export function readTextNumber(text: string): TextNumber | null {
    const match = TEXT_NUMBER.exec(text);
    if (!match) return null;
    const digits = (match[2] as string).length;
    const value = Number(match[2]);
    if (!Number.isSafeInteger(value)) return null;
    return { digits: (match[2] as string).startsWith('0') && digits > 1 ? digits : 0, prefix: match[1] as string, suffix: match[3] as string, value };
}

function writeTextNumber(base: TextNumber, value: number): string {
    const sign = value < 0 ? '-' : '';
    const abs = String(Math.abs(value));
    return `${base.prefix}${sign}${base.digits ? abs.padStart(base.digits, '0') : abs}${base.suffix}`;
}

function sameDayTime(a: Date, b: Date): boolean {
    return a.getHours() === b.getHours() && a.getMinutes() === b.getMinutes() && a.getSeconds() === b.getSeconds() && a.getMilliseconds() === b.getMilliseconds();
}

const isMidnight = (d: Date): boolean => d.getHours() === 0 && d.getMinutes() === 0 && d.getSeconds() === 0 && d.getMilliseconds() === 0;

/** Whole days between two dates at the same time of day, counted on the calendar so a daylight saving change does not shift them. */
function calendarDays(a: Date, b: Date): number {
    return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86_400_000);
}

function addDays(date: Date, days: number): Date {
    const next = new Date(date.getTime());
    next.setDate(next.getDate() + days);
    return next;
}

/**
 * The values that continue a run of source values for `count` more cells. `backwards` continues before the first value (a fill up or left).
 * `ctrl` flips the single cell rule: one number or one date steps with it held, one text with a number steps without it.
 */
export function continueSeries(source: readonly unknown[], count: number, options: { backwards?: boolean; ctrl?: boolean } = {}): unknown[] {
    const n = source.length;
    if (n === 0 || count <= 0) return [];
    const back = options.backwards === true;
    const out: unknown[] = [];
    const copyCycle = (): unknown[] => {
        for (let i = 0; i < count; i++) out.push(back ? source[(((n - 1 - i) % n) + n) % n] : source[i % n]);
        return out;
    };
    const step = (base: number, delta: number, i: number): number => base + (back ? -(i + 1) : i + 1) * delta;
    const anchor = back ? 0 : n - 1;
    if (n >= 2 && source.every((v) => typeof v === 'number' && Number.isFinite(v))) {
        const numbers = source as number[];
        const delta = (numbers[1] as number) - (numbers[0] as number);
        if (numbers.every((v, i) => i === 0 || Math.abs(v - (numbers[i - 1] as number) - delta) < 1e-9 * Math.max(1, Math.abs(delta)))) {
            for (let i = 0; i < count; i++) out.push(roundStep(step(numbers[anchor] as number, delta, i)));
            return out;
        }
        return copyCycle();
    }
    if (n === 1 && typeof source[0] === 'number' && Number.isFinite(source[0])) {
        if (!options.ctrl) return copyCycle();
        for (let i = 0; i < count; i++) out.push(roundStep(step(source[0] as number, 1, i)));
        return out;
    }
    if (source.every((v) => v instanceof Date && !Number.isNaN(v.getTime()))) {
        const dates = source as Date[];
        const midnight = dates.every(isMidnight);
        if (dates.every((d) => sameDayTime(d, dates[0] as Date))) {
            if (n === 1) {
                if (!options.ctrl) return copyCycle();
                for (let i = 0; i < count; i++) out.push(addDays(dates[0] as Date, back ? -(i + 1) : i + 1));
                return out;
            }
            const delta = calendarDays(dates[0] as Date, dates[1] as Date);
            if (dates.every((d, i) => i === 0 || calendarDays(dates[i - 1] as Date, d) === delta)) {
                for (let i = 0; i < count; i++) out.push(addDays(dates[anchor] as Date, (back ? -(i + 1) : i + 1) * delta));
                return out;
            }
            return copyCycle();
        }
        if (n >= 2 && !midnight) {
            const delta = (dates[1] as Date).getTime() - (dates[0] as Date).getTime();
            if (dates.every((d, i) => i === 0 || d.getTime() - (dates[i - 1] as Date).getTime() === delta)) {
                for (let i = 0; i < count; i++) out.push(new Date((dates[anchor] as Date).getTime() + (back ? -(i + 1) : i + 1) * delta));
                return out;
            }
        }
        return copyCycle();
    }
    if (source.every((v) => typeof v === 'string')) {
        const parts = (source as string[]).map(readTextNumber);
        if (parts.every((p): p is TextNumber => p !== null)) {
            const list = parts as TextNumber[];
            const first = list[0] as TextNumber;
            if (list.every((p) => p.prefix === first.prefix && p.suffix === first.suffix)) {
                if (n === 1) {
                    if (options.ctrl) return copyCycle();
                    for (let i = 0; i < count; i++) out.push(writeTextNumber(first, step(first.value, 1, i)));
                    return out;
                }
                const delta = (list[1] as TextNumber).value - first.value;
                if (list.every((p, i) => i === 0 || p.value - (list[i - 1] as TextNumber).value === delta)) {
                    const base = list[anchor] as TextNumber;
                    const digits = Math.max(...list.map((p) => p.digits));
                    for (let i = 0; i < count; i++) out.push(writeTextNumber({ ...base, digits }, step(base.value, delta, i)));
                    return out;
                }
            }
        }
    }
    return copyCycle();
}

/** Keeps a stepped number free of floating point noise: 0.1 + 0.2 is 0.3. */
function roundStep(value: number): number {
    return Number.isInteger(value) ? value : Number(value.toPrecision(15));
}

/** The plugin. */
export function fillHandlePlugin(): DataGridPlugin<undefined, DataGridFillHandleApi> {
    return defineDataGridPlugin<undefined, DataGridFillHandleApi>(
        'fillHandle',
        (context) => {
            const engine = context.engine as DataGridEngine;
            const none: DataGridBlockResult = { applied: 0, rejected: 0, skipped: 0 };

            const requireEditing = (): DataGridEditingApi | undefined => {
                const editing = engine.use('editing');
                if (!editing) engine.warnMissingPlugin('editing', 'editingPlugin', 'the fill handle');
                return editing;
            };
            const keyAt = (row: number): DataGridKey | undefined => (engine.getRowKind(row) === 'data' ? engine.getKey(row) : undefined);
            const fieldAt = (col: number): string | undefined => engine.columns.visible()[col];

            /** The data rows between two view rows. Group and detail rows are passed over. */
            const dataRows = (from: number, to: number): number[] => {
                const rows: number[] = [];
                for (let r = Math.min(from, to); r <= Math.max(from, to); r++) if (engine.getRowKind(r) === 'data') rows.push(r);
                return rows;
            };

            const select = (range: DataGridFillRange): void => {
                const startKey = keyAt(range.rowStart);
                const endKey = keyAt(range.rowEnd);
                const startField = fieldAt(range.colStart);
                const endField = fieldAt(range.colEnd);
                if (startKey === undefined || endKey === undefined || startField === undefined || endField === undefined) return;
                engine.setSelection({ all: false, keys: new Set(), ranges: [{ end: { field: endField, rowKey: endKey }, start: { field: startField, rowKey: startKey } }] });
            };

            const valueAt = (row: number, col: number): unknown => {
                const field = fieldAt(col);
                return field === undefined ? undefined : engine.getValue(row, field);
            };

            const fillRange: DataGridFillHandleApi['fillRange'] = (source, extent, fillOptions = {}) => {
                const editing = requireEditing();
                if (!editing) return none;
                const down = extent.rowEnd > source.rowEnd;
                const up = extent.rowStart < source.rowStart;
                const right = extent.colEnd > source.colEnd;
                const left = extent.colStart < source.colStart;
                if (!down && !up && !right && !left) return none;
                const targets: Array<{ field: string; key: DataGridKey; value: unknown }> = [];
                const sourceRows = dataRows(source.rowStart, source.rowEnd);
                const vertical = down || up;
                if (vertical) {
                    const newRows = down ? dataRows(source.rowEnd + 1, extent.rowEnd) : dataRows(extent.rowStart, source.rowStart - 1);
                    for (let col = source.colStart; col <= source.colEnd; col++) {
                        const field = fieldAt(col);
                        if (field === undefined) continue;
                        const values = continueSeries(
                            sourceRows.map((r) => valueAt(r, col)),
                            newRows.length,
                            { backwards: up, ctrl: fillOptions.ctrl === true }
                        );
                        const order = up ? [...newRows].reverse() : newRows;
                        order.forEach((row, i) => targets.push({ field, key: engine.getKey(row), value: values[i] }));
                    }
                } else {
                    const cols = right ? range(source.colEnd + 1, extent.colEnd) : range(extent.colStart, source.colStart - 1);
                    for (const row of sourceRows) {
                        const values = continueSeries(
                            range(source.colStart, source.colEnd).map((c) => valueAt(row, c)),
                            cols.length,
                            { backwards: left, ctrl: fillOptions.ctrl === true }
                        );
                        const order = left ? [...cols].reverse() : cols;
                        order.forEach((col, i) => {
                            const field = fieldAt(col);
                            if (field !== undefined) targets.push({ field, key: engine.getKey(row), value: values[i] });
                        });
                    }
                }
                const first = sourceRows[0];
                const sourceKey = first === undefined ? undefined : engine.getKey(first);
                const sourceField = fieldAt(source.colStart);
                if (sourceKey === undefined || sourceField === undefined || targets.length === 0) return none;
                const result = editing.fill({ field: sourceField, key: sourceKey }, targets);
                select({ colEnd: Math.max(source.colEnd, extent.colEnd), colStart: Math.min(source.colStart, extent.colStart), rowEnd: Math.max(source.rowEnd, extent.rowEnd), rowStart: Math.min(source.rowStart, extent.rowStart) });
                return result;
            };

            const fillSelection: DataGridFillHandleApi['fillSelection'] = (direction, given) => {
                const resolved = given ?? lastSelectedRange(engine);
                if (!resolved) return none;
                const range: DataGridFillRange = { colEnd: resolved.colEnd, colStart: resolved.colStart, rowEnd: resolved.rowEnd, rowStart: resolved.rowStart };
                if (direction === 'down') {
                    const rows = dataRows(range.rowStart, range.rowEnd);
                    if (rows.length === 0) return none;
                    // The first row goes into the rows below it; a range one row tall takes the row above.
                    if (rows.length === 1) {
                        const above = previousDataRow(range.rowStart);
                        if (above === undefined) return none;
                        return copyBlock(range, 'down', above);
                    }
                    return copyBlock(range, 'down');
                }
                const columns = range.colEnd - range.colStart + 1;
                if (columns === 1) {
                    if (range.colStart === 0) return none;
                    return copyBlock(range, 'right', range.colStart - 1);
                }
                return copyBlock(range, 'right');
            };

            const previousDataRow = (row: number): number | undefined => {
                for (let r = row - 1; r >= 0; r--) if (engine.getRowKind(r) === 'data') return r;
                return undefined;
            };

            /** Ctrl+D and Ctrl+R: the first row (column) of the range, or the row above (column to the left) `from`, is copied into the others. */
            const copyBlock = (range: DataGridFillRange, direction: 'down' | 'right', from?: number): DataGridBlockResult => {
                const editing = requireEditing();
                if (!editing) return none;
                const targets: Array<{ field: string; key: DataGridKey; value: unknown }> = [];
                const rows = dataRows(range.rowStart, range.rowEnd);
                let sourceRow = rows[0] as number;
                let sourceCol = range.colStart;
                if (direction === 'down') {
                    const first = from ?? (rows[0] as number);
                    sourceRow = first;
                    for (const row of from === undefined ? rows.slice(1) : rows)
                        for (let col = range.colStart; col <= range.colEnd; col++) {
                            const field = fieldAt(col);
                            if (field !== undefined) targets.push({ field, key: engine.getKey(row), value: valueAt(first, col) });
                        }
                } else {
                    const first = from ?? range.colStart;
                    sourceCol = first;
                    for (const row of rows)
                        for (let col = from === undefined ? range.colStart + 1 : range.colStart; col <= range.colEnd; col++) {
                            const field = fieldAt(col);
                            if (field !== undefined) targets.push({ field, key: engine.getKey(row), value: valueAt(row, first) });
                        }
                }
                const sourceField = fieldAt(sourceCol);
                if (sourceField === undefined || targets.length === 0) return none;
                const result = editing.fill({ field: sourceField, key: engine.getKey(sourceRow) }, targets);
                select(range);
                return result;
            };

            const autoFillExtent: DataGridFillHandleApi['autoFillExtent'] = (source, limit = AUTO_FILL_LIMIT) => {
                const hasValue = (row: number, col: number): boolean => {
                    const value = valueAt(row, col);
                    return value !== null && value !== undefined && value !== '';
                };
                const count = engine.getRowCount();
                const pick = (col: number): boolean => col >= 0 && col < engine.columns.visible().length && hasValue(source.rowEnd + 1, col) && engine.getRowKind(source.rowEnd + 1) === 'data';
                const left = source.colStart - 1;
                const right = source.colEnd + 1;
                // The column left of the range, or the right one when the left is empty at the row below.
                const neighbor = pick(left) ? left : pick(right) ? right : -1;
                if (neighbor < 0) return null;
                let end = source.rowEnd;
                for (let r = source.rowEnd + 1; r < count && r - source.rowEnd <= limit; r++) {
                    if (engine.getRowKind(r) !== 'data' || !hasValue(r, neighbor)) break;
                    end = r;
                }
                return end === source.rowEnd ? null : { colEnd: source.colEnd, colStart: source.colStart, rowEnd: end, rowStart: source.rowStart };
            };

            const api: DataGridFillHandleApi = { autoFillExtent, enabled: true, fillRange, fillSelection };
            const fillKey = (direction: 'down' | 'right') => (): boolean => {
                const result = api.fillSelection(direction);
                return result.applied > 0;
            };
            context.registerCommand('fillHandle.down', fillKey('down'), { description: 'Copy the first row of the selected range into the rows below.' });
            context.registerCommand('fillHandle.right', fillKey('right'), { description: 'Copy the first column of the selected range into the columns to its right.' });
            void resolveRanges;
            void deepEqual;
            return api;
        },
        {
            contributes: { commands: ['fillHandle.down', 'fillHandle.right'], keymap: { body: { 'Mod+D': 'fillHandle.down', 'Mod+R': 'fillHandle.right' } } },
            modes: ['client', 'server', 'infinite']
        }
    );
}

function range(from: number, to: number): number[] {
    const out: number[] = [];
    for (let i = from; i <= to; i++) out.push(i);
    return out;
}
