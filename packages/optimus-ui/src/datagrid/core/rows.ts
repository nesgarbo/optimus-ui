/**
 * The rows of the grid: the source that holds them by slot, the row index every pipeline stage passes on, and the helpers over both.
 */
import type { ColumnVector, DataGridAggregateContext, DataGridAggregation, DataGridDataKey, DataGridKey, DataGridRowIndexExtras, DataGridRowReader, RowIndex } from '@openng/optimus-ui/types/datagrid';
import { bindStructure, structureBaseOf } from './row-structure';
import { isEmptyValue, isKey, readPath } from './util';

let rowIndexVersion = 0;

/** Makes a row index. Every index made gets a new `version`, so a stage that returns the one it had keeps the caches after it. */
export function createRowIndex(order: Uint32Array, length: number = order.length, extras: DataGridRowIndexExtras = {}): RowIndex {
    const index: Mutable<RowIndex> = {
        length,
        order,
        version: ++rowIndexVersion,
        ...(extras.depths ? { depths: extras.depths } : {}),
        ...(extras.has ? { has: extras.has } : {}),
        ...(extras.pinned ? { pinned: extras.pinned } : {}),
        ...(extras.pinnedBottom ? { pinnedBottom: extras.pinnedBottom } : {})
    };
    if (extras.structure) index.structure = bindStructure(extras.structure, index);
    return index;
}

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

/**
 * Makes the row index that follows `from` with other rows (a page, the frozen rows added, the detail panels): the structure of the groups
 * or the tree is bound again to the new view rows. Pass the depths the new rows have; rows without a depth are plain data rows.
 */
export function deriveIndex(from: RowIndex, order: Uint32Array, length: number, extras: DataGridRowIndexExtras = {}): RowIndex {
    const base = extras.structure ?? structureBaseOf(from.structure);
    return createRowIndex(order, length, { ...extras, ...(base ? { structure: base } : {}) });
}

/** The identity order of `count` slots: slot 0, 1, 2... */
export function identityRowIndex(count: number): RowIndex {
    const order = new Uint32Array(count);
    for (let i = 0; i < count; i++) order[i] = i;
    return createRowIndex(order, count);
}

/** Whether a value is a row index a stage may return. */
export function isRowIndex(value: unknown): value is RowIndex {
    if (value === null || typeof value !== 'object') return false;
    const index = value as RowIndex;
    return index.order instanceof Uint32Array && typeof index.length === 'number' && index.length >= 0 && index.length <= index.order.length && typeof index.version === 'number';
}

/** The rows of an index as an array of slots. */
export function rowIndexToArray(index: RowIndex): number[] {
    return Array.from(index.order.subarray(0, index.length));
}

/** Reads a value of a row by slot and field. The engine supplies the reader, so a column's `valueGetter` applies. */
export type DataGridValueReader = (row: unknown, field: string) => unknown;

/** What the source needs to know about the data. */
export interface DataGridRowSourceInit {
    readonly dataKey: DataGridDataKey | undefined;
    readonly items: readonly unknown[];
    readonly read: (slot: number, field: string) => unknown;
}

/**
 * What the engine needs of a row store. `DataGridRowSource` (array rows) is one; a columnar source, a server block cache and the live
 * data copy are others. A store may answer a value itself (`readValue`) when it has no row objects.
 */
export interface DataGridRowStore extends DataGridRowReader {
    isKeyShared(key: DataGridKey): boolean;
    keys?(): readonly DataGridKey[];
    /** Whether the row at a slot has arrived (server data); a store that has every row leaves it out. */
    isLoaded?(row: number): boolean;
    /** The vector of a field (columnar source), or undefined. */
    vector?(field: string): ColumnVector | undefined;
    /** Whether the store reads this field from a vector, without a row object. */
    hasColumn?(field: string): boolean;
    /** The value of a field from its vector. */
    readColumn?(row: number, field: string): unknown;
}

/**
 * The rows the grid holds, by slot. A slot is the position of a row in the array of `data`. Keys are read once when the source is made;
 * the index from a key to its slot is built the first time a key is looked up.
 */
export class DataGridRowSource implements DataGridRowStore {
    #items: readonly unknown[];
    #own = false;
    readonly #dataKey: DataGridDataKey | undefined;
    readonly #keys: DataGridKey[];
    readonly #read: (slot: number, field: string) => unknown;
    #byKey: Map<DataGridKey, number> | null = null;
    #shared: Set<DataGridKey> | null = null;

    constructor(init: DataGridRowSourceInit) {
        this.#items = init.items;
        this.#dataKey = init.dataKey;
        this.#read = init.read;
        const keys = new Array<DataGridKey>(init.items.length);
        const dataKey = init.dataKey;
        for (let i = 0; i < keys.length; i++) {
            const item = init.items[i];
            let key: unknown;
            if (dataKey === undefined) key = i;
            else if (typeof dataKey === 'function') key = (dataKey as (row: unknown) => unknown)(item);
            else key = readPath(item, dataKey);
            keys[i] = isKey(key) ? key : i;
        }
        this.#keys = keys;
    }

    get rowCount(): number {
        return this.#items.length;
    }

    getItem(row: number): unknown {
        return this.#items[row];
    }

    getKey(row: number): DataGridKey {
        return this.#keys[row] as DataGridKey;
    }

    getValue(row: number, field: string): unknown {
        return this.#read(row, field);
    }

    /** The slot that holds a key, or -1. With a shared key it is the first row that holds it. */
    rowOfKey(key: DataGridKey): number {
        return this.#index().get(normalizeKey(key)) ?? -1;
    }

    /** The key a row object has at a position. */
    keyOfItem(item: unknown, position: number): DataGridKey {
        const dataKey = this.#dataKey;
        let key: unknown;
        if (dataKey === undefined) key = position;
        else if (typeof dataKey === 'function') key = (dataKey as (row: unknown) => unknown)(item);
        else key = readPath(item, dataKey);
        return isKey(key) ? key : position;
    }

    #ensureOwn(): unknown[] {
        if (!this.#own) {
            this.#items = this.#items.slice();
            this.#own = true;
        }
        return this.#items as unknown[];
    }

    /** Puts a new row object in a slot (a transaction): the source keeps its own copy of the array from the first write. */
    replaceItem(slot: number, item: unknown): void {
        const items = this.#ensureOwn();
        items[slot] = item;
        const key = this.keyOfItem(item, slot);
        const old = this.#keys[slot] as DataGridKey;
        this.#keys[slot] = key;
        if (normalizeKey(old) !== normalizeKey(key)) {
            this.#byKey = null;
            this.#shared = null;
        }
    }

    /** Adds rows after the last one. */
    append(rows: readonly unknown[]): void {
        const items = this.#ensureOwn();
        for (const item of rows) {
            const position = items.length;
            items.push(item);
            const key = this.keyOfItem(item, position);
            this.#keys.push(key);
            if (this.#byKey) {
                const normal = normalizeKey(key);
                if (this.#byKey.has(normal)) (this.#shared ??= new Set()).add(normal);
                else this.#byKey.set(normal, position);
            }
        }
    }

    /** Takes rows out; the rows after them move up. `slots` need not be sorted. */
    removeSlots(slots: ReadonlySet<number>): void {
        if (slots.size === 0) return;
        const items = this.#ensureOwn();
        let write = 0;
        for (let read = 0; read < items.length; read++) {
            if (slots.has(read)) continue;
            items[write] = items[read];
            this.#keys[write] = this.#keys[read] as DataGridKey;
            write++;
        }
        items.length = write;
        this.#keys.length = write;
        this.#byKey = null;
        this.#shared = null;
    }

    /** Whether more than one row holds this key. */
    isKeyShared(key: DataGridKey): boolean {
        this.#index();
        return this.#shared?.has(normalizeKey(key)) ?? false;
    }

    /** Keys of every slot, in slot order. */
    keys(): readonly DataGridKey[] {
        return this.#keys;
    }

    #index(): Map<DataGridKey, number> {
        if (this.#byKey) return this.#byKey;
        const map = new Map<DataGridKey, number>();
        const shared = new Set<DataGridKey>();
        for (let i = 0; i < this.#keys.length; i++) {
            const key = this.#keys[i] as DataGridKey;
            if (map.has(key)) shared.add(key);
            else map.set(key, i);
        }
        this.#shared = shared;
        return (this.#byKey = map);
    }
}

/** Keys that are equal as numbers and as bigints are the same key: `5` and `5n`. Strings stay strings. */
export function normalizeKey(key: DataGridKey): DataGridKey {
    return typeof key === 'bigint' && key >= BigInt(Number.MIN_SAFE_INTEGER) && key <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(key) : key;
}

/** Whether two keys name the same row. */
export function sameKey(a: DataGridKey, b: DataGridKey): boolean {
    return normalizeKey(a) === normalizeKey(b);
}

/** The aggregation a column falls back on when it names none: a sum for numbers, a count for anything else. */
export function defaultAggregation(dataType: string | undefined): 'sum' | 'count' {
    return dataType === 'number' || dataType === 'bigint' ? 'sum' : 'count';
}

/** Runs an aggregation over the values of a column. Empty values are left out of every function but `count`, which counts them too. */
export function aggregateValues(values: readonly unknown[], aggregation: DataGridAggregation, context: DataGridAggregateContext): unknown {
    if (typeof aggregation === 'function') return aggregation(values, context);
    switch (aggregation) {
        case 'count':
            return values.length;
        case 'first':
            return values.find((value) => !isEmptyValue(value));
        case 'last': {
            for (let i = values.length - 1; i >= 0; i--) if (!isEmptyValue(values[i])) return values[i];
            return undefined;
        }
        case 'min':
        case 'max': {
            let best: unknown;
            for (const value of values) {
                if (isEmptyValue(value)) continue;
                if (best === undefined || (aggregation === 'min' ? (value as number) < (best as number) : (value as number) > (best as number))) best = value;
            }
            return best;
        }
        case 'sum':
        case 'avg': {
            let sum = 0;
            let count = 0;
            for (const value of values) {
                if (isEmptyValue(value)) continue;
                const n = typeof value === 'bigint' ? Number(value) : Number(value);
                if (Number.isNaN(n)) continue;
                sum += n;
                count++;
            }
            if (aggregation === 'sum') return sum;
            return count === 0 ? undefined : sum / count;
        }
        default:
            return undefined;
    }
}
