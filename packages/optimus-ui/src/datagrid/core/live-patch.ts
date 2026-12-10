/**
 * Patches of a sorted or filtered row index for rows that changed in place (a transaction): instead of sorting or filtering every row again,
 * the changed rows are taken out, put in their place by a binary search, and merged with the rows that did not change. A transaction of a
 * thousand rows on a million sorted rows costs one pass over the order and a few thousand comparisons.
 */
import type { DataGridColumnDef, DataGridComparator, DataGridDataType, DataGridProcessContext, DataGridRowDelta, DataGridSortMeta, RowIndex } from '@openng/optimus-ui/types/datagrid';
import { toTime } from './format';
import { createRowIndex } from './rows';
import { isEmptyValue } from './util';

/** What the sort knows about a field. */
export interface PatchSortField {
    readonly dataType: DataGridDataType;
    readonly def: DataGridColumnDef | undefined;
}

/** Compares two source rows by a sort the way `sortRowIndex` orders them: empty values by `nullOrder`, ties by source row. */
export function makeRowComparator(ctx: DataGridProcessContext, sort: readonly DataGridSortMeta[], infoOf: (field: string) => PatchSortField): (a: number, b: number) => number {
    const fields = sort.map((item) => ({ ...infoOf(item.field), field: item.field, order: item.order }));
    const nullOrder = ctx.nullOrder;
    const read = (row: number, field: string): unknown => ctx.source.getValue(row, field);
    return (a, b) => {
        for (const item of fields) {
            const va = read(a, item.field);
            const vb = read(b, item.field);
            const ea = isEmptyValue(va) || (item.dataType !== 'string' && item.dataType !== 'bigint' && Number.isNaN(toNumberKey(va, item.dataType)));
            const eb = isEmptyValue(vb) || (item.dataType !== 'string' && item.dataType !== 'bigint' && Number.isNaN(toNumberKey(vb, item.dataType)));
            let result: number;
            if (ea || eb) {
                if (ea && eb) continue;
                const emptyFirst = nullOrder === 'first' && item.order === 1;
                result = ea ? (emptyFirst ? -1 : 1) : emptyFirst ? 1 : -1;
                if (result !== 0) return result;
                continue;
            }
            if (item.def?.comparator) result = (item.def.comparator as DataGridComparator)(va, vb);
            else if (item.dataType === 'number' || item.dataType === 'date' || item.dataType === 'boolean') {
                const x = toNumberKey(va, item.dataType);
                const y = toNumberKey(vb, item.dataType);
                result = x < y ? -1 : x > y ? 1 : 0;
            } else if (item.dataType === 'bigint') {
                const x = toBig(va);
                const y = toBig(vb);
                result = x < y ? -1 : x > y ? 1 : 0;
            } else {
                const x = va instanceof Date ? String(va.getTime()) : String(va);
                const y = vb instanceof Date ? String(vb.getTime()) : String(vb);
                result = x === y ? 0 : ctx.collation.compare(x, y);
            }
            if (item.order === -1) result = -result;
            if (result !== 0) return result;
        }
        return a - b;
    };
}

function toNumberKey(value: unknown, dataType: DataGridDataType): number {
    if (dataType === 'date') return toTime(value);
    if (dataType === 'boolean') return value ? 1 : 0;
    return typeof value === 'number' ? value : Number(value);
}

function toBig(value: unknown): bigint {
    try {
        return typeof value === 'bigint' ? value : BigInt(value as number);
    } catch {
        return 0n;
    }
}

/** The result of a patch: the new index and the rows a hold kept where they were. */
export interface SortPatch {
    readonly held: number[];
    readonly result: RowIndex;
}

/**
 * Patches `previous`, the sorted rows of the input before a transaction, for the rows the transaction touched. Returns null when the patch
 * does not apply (the caller sorts every row again).
 */
export function patchSortedIndex(ctx: DataGridProcessContext, previous: RowIndex, sort: readonly DataGridSortMeta[], infoOf: (field: string) => PatchSortField, delta: DataGridRowDelta): SortPatch | null {
    const rowCount = ctx.source.rowCount;
    const input = ctx.input;
    const sortChanged = sort.some((item) => delta.fields.has(item.field) || infoOf(item.field).def?.valueGetter !== undefined);
    const inInput = new Uint8Array(rowCount);
    for (let i = 0; i < input.length; i++) inInput[input.order[i] as number] = 1;
    const inPrevious = new Uint8Array(rowCount);
    for (let i = 0; i < previous.length; i++) {
        const row = previous.order[i] as number;
        if (row < rowCount) inPrevious[row] = 1;
    }
    const place: number[] = [];
    const leave: number[] = [];
    const reposition: number[] = [];
    for (const slot of delta.slots) {
        const now = inInput[slot] === 1;
        const was = inPrevious[slot] === 1;
        if (now && !was) place.push(slot);
        else if (!now && was) leave.push(slot);
        else if (now && was && sortChanged) reposition.push(slot);
    }
    if (place.length === 0 && leave.length === 0 && reposition.length === 0) return { held: [], result: previous };
    let held: number[] = [];
    let move = reposition;
    if (reposition.length > 0 && delta.release !== true && ctx.liveHold?.active()) {
        held = reposition;
        ctx.liveHold.pend(held);
        move = [];
    }
    const insert = [...place, ...move];
    const skip = new Uint8Array(rowCount);
    for (const slot of insert) skip[slot] = 1;
    for (const slot of leave) skip[slot] = 1;
    let kept = 0;
    for (let i = 0; i < previous.length; i++) if (!skip[previous.order[i] as number]) kept++;
    const rest = new Uint32Array(kept);
    let write = 0;
    for (let i = 0; i < previous.length; i++) {
        const row = previous.order[i] as number;
        if (!skip[row]) rest[write++] = row;
    }
    const compare = makeRowComparator(ctx, sort, infoOf);
    insert.sort(compare);
    const total = rest.length + insert.length;
    const out = new Uint32Array(total);
    let from = 0;
    let to = 0;
    let low = 0;
    for (const slot of insert) {
        // The first position in `rest` (from the last one found) whose row sorts after `slot`.
        let lo = low;
        let hi = rest.length;
        while (lo < hi) {
            const middle = (lo + hi) >>> 1;
            if (compare(rest[middle] as number, slot) < 0) lo = middle + 1;
            else hi = middle;
        }
        if (lo > from) {
            out.set(rest.subarray(from, lo), to);
            to += lo - from;
            from = lo;
        }
        out[to++] = slot;
        low = lo;
    }
    if (from < rest.length) {
        out.set(rest.subarray(from), to);
    }
    return { held, result: createRowIndex(out, total) };
}

/** Merges two ascending lists of rows into one ascending list. */
export function mergeAscending(a: Uint32Array, aLength: number, b: ArrayLike<number>, bLength: number): Uint32Array {
    const out = new Uint32Array(aLength + bLength);
    let i = 0;
    let j = 0;
    let k = 0;
    while (i < aLength && j < bLength) out[k++] = (a[i] as number) <= (b[j] as number) ? (a[i++] as number) : (b[j++] as number);
    while (i < aLength) out[k++] = a[i++] as number;
    while (j < bLength) out[k++] = b[j++] as number;
    return out;
}
