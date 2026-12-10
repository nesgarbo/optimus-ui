/**
 * Helpers the transactions of client data (`liveDataPlugin`) and of server data (`serverPlugin`) share: the key of a row, the key a `remove`
 * entry names, the cells that differ between two versions of a row, and the empty result.
 */
import type { DataGridCellChange, DataGridDataKey, DataGridKey, DataGridTransactionResult } from '@openng/optimus-ui/types/datagrid';
import { normalizeKey } from './rows';
import { isKey, readPath } from './util';

export const EMPTY_TRANSACTION_RESULT: DataGridTransactionResult = Object.freeze({ added: [], cells: [], removed: [], skipped: 0 });

/** The key function of a `dataKey`: a field path, a function, or the position when there is none. */
export function keyReader(dataKey: DataGridDataKey | undefined): (row: unknown, position: number) => DataGridKey {
    if (dataKey === undefined) return (_row, position) => position;
    if (typeof dataKey === 'function') {
        return (row, position) => {
            const key = (dataKey as (row: unknown) => unknown)(row);
            return isKey(key) ? key : position;
        };
    }
    return (row, position) => {
        const key = readPath(row, dataKey);
        return isKey(key) ? key : position;
    };
}

/** The key a `remove` entry names: a key itself, or a row object that carries it. */
export function removeKey(entry: unknown, reader: (row: unknown, position: number) => DataGridKey): DataGridKey | undefined {
    if (isKey(entry)) return normalizeKey(entry);
    if (entry !== null && typeof entry === 'object') {
        const key = reader(entry, -1);
        return key === -1 ? undefined : normalizeKey(key);
    }
    return undefined;
}

function sameValue(a: unknown, b: unknown): boolean {
    if (Object.is(a, b)) return true;
    if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
    return false;
}

/** The cells whose value differs between the row before and the row after. A field only the row after has counts as a change from `undefined`. */
export function diffCells(key: DataGridKey, before: unknown, after: unknown, fields?: Iterable<string>): DataGridCellChange[] {
    const out: DataGridCellChange[] = [];
    const names = fields ? [...fields] : [...new Set([...Object.keys((before ?? {}) as object), ...Object.keys((after ?? {}) as object)])];
    for (const field of names) {
        const oldValue = readPath(before, field);
        const value = readPath(after, field);
        if (!sameValue(oldValue, value)) out.push({ field, key, oldValue, value });
    }
    return out;
}

/** Merges the results of two transactions applied one after the other. */
export function mergeTransactionResults(a: DataGridTransactionResult, b: DataGridTransactionResult): DataGridTransactionResult {
    return { added: [...a.added, ...b.added], cells: [...a.cells, ...b.cells], removed: [...a.removed, ...b.removed], skipped: a.skipped + b.skipped };
}
