/**
 * Columnar sources: one typed array per column instead of row objects, so ten million rows fit in browser memory. `createColumnarSource`
 * validates the vectors once; `DataGridColumnarStore` is the row store the engine reads them through (no row objects: a cell is read from
 * its vector, and a row object is a pooled proxy made on demand); `buildKeyLookup` finds a row by key without scanning; `rowProxyPlugin`
 * sizes the pool of proxies.
 */
import type {
    ColumnarSource,
    ColumnarSourceOptions,
    ColumnVector,
    DataGridColumnarSourceHandle,
    DataGridDataKey,
    DataGridDataType,
    DataGridKey,
    DataGridKeyLookup,
    DataGridPlugin,
    DataGridRowProxyApi,
    DataGridRowProxyOptions
} from '@openng/optimus-ui/types/datagrid';
import type { DataGridEngine } from './engine';
import { defineDataGridPlugin } from './plugin';
import { normalizeKey, type DataGridRowStore } from './rows';

/** The data type a vector holds. */
export function vectorDataType(vector: ColumnVector): DataGridDataType {
    return vector.type === 'string' ? 'string' : vector.type;
}

/** Whether the row of a vector holds no value: its bit in `nulls` is set. */
export function isNullAt(vector: ColumnVector, row: number): boolean {
    const nulls = vector.nulls;
    return nulls !== undefined && ((nulls[row >>> 5] as number) >>> (row & 31)) % 2 === 1;
}

/** The value a vector holds at a row, as the grid reads a cell: a number, a bigint, a boolean, a `Date`, a text or `null`. */
export function vectorValueAt(vector: ColumnVector, row: number): unknown {
    if (isNullAt(vector, row)) return null;
    switch (vector.type) {
        case 'number':
            return vector.values[row];
        case 'bigint':
            return vector.values[row];
        case 'boolean':
            return vector.values[row] !== 0;
        case 'date': {
            const time = vector.values[row] as number;
            return Number.isNaN(time) ? null : new Date(time);
        }
        default:
            return vector.dictionary[vector.codes[row] as number];
    }
}

function checkVector(field: string, rowCount: number, vector: ColumnVector, validateCodes: boolean): void {
    if (!vector || typeof vector !== 'object') throw new TypeError(`DataGrid: the column "${field}" of a columnar source is not a vector.`);
    if (!['number', 'bigint', 'boolean', 'date', 'string'].includes(vector.type)) {
        throw new TypeError(`DataGrid: the column "${field}" of a columnar source has the unknown type "${String((vector as { type: unknown }).type)}".`);
    }
    const length = vector.type === 'string' ? (vector.codes as ArrayLike<number> | undefined)?.length : (vector.values as ArrayLike<number> | undefined)?.length;
    if (length === undefined) throw new TypeError(`DataGrid: the column "${field}" of a columnar source has no ${vector.type === 'string' ? 'codes' : 'values'} array.`);
    if (length !== rowCount) throw new RangeError(`DataGrid: the column "${field}" of a columnar source holds ${length} entries and the source has ${rowCount} rows.`);
    if (vector.nulls !== undefined && vector.nulls.length < Math.ceil(rowCount / 32)) {
        throw new RangeError(`DataGrid: the nulls of the column "${field}" hold ${vector.nulls.length} entries and ${Math.ceil(rowCount / 32)} are needed (one bit a row).`);
    }
    if (vector.type === 'string' && validateCodes) {
        const size = vector.dictionary.length;
        const codes = vector.codes;
        for (let i = 0; i < codes.length; i++) {
            if ((codes[i] as number) >= size) throw new RangeError(`DataGrid: row ${i} of the column "${field}" has the code ${codes[i]}, which is outside its dictionary of ${size} texts.`);
        }
    }
}

/** Wraps plain vectors in the `ColumnarSource` contract and validates them once. */
export function createColumnarSource(rowCount: number, columns: Readonly<Record<string, ColumnVector>>, options: ColumnarSourceOptions = {}): DataGridColumnarSourceHandle {
    if (!Number.isInteger(rowCount) || rowCount < 0) throw new RangeError(`DataGrid: a columnar source needs a row count that is a whole number from 0, not ${String(rowCount)}.`);
    const validate = options.validateCodes !== false;
    const vectors = new Map<string, ColumnVector>();
    for (const [field, vector] of Object.entries(columns)) {
        checkVector(field, rowCount, vector, validate);
        vectors.set(field, vector);
    }
    let version = 1;
    const listeners = new Set<() => void>();
    const source = {
        column: (field: string) => vectors.get(field),
        fields: () => [...vectors.keys()],
        get rowCount() {
            return rowCount;
        },
        subscribe(listener: () => void) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        update(field: string, vector: ColumnVector) {
            checkVector(field, rowCount, vector, validate);
            vectors.set(field, vector);
            version++;
            for (const listener of [...listeners]) listener();
        },
        get version() {
            return version;
        }
    };
    return source as unknown as DataGridColumnarSourceHandle;
}

/** Whether a value has the shape of a `ColumnarSource`. */
export function isColumnarSource(value: unknown): value is ColumnarSource {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
    const candidate = value as Partial<ColumnarSource>;
    return typeof candidate.column === 'function' && typeof candidate.rowCount === 'number' && typeof candidate.version === 'number';
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Row objects                                                                                                                          */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

const PROXY_TARGETS = new WeakMap<object, { row: number }>();

/** The source row a row object of a columnar source reads, or -1 for anything else. */
export function columnarRowIndex(item: unknown): number {
    if (item === null || typeof item !== 'object') return -1;
    const target = PROXY_TARGETS.get(item as object);
    return target ? target.row : -1;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Lookup by key                                                                                                                        */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** Builds the lookup of rows by the keys of a vector: sorted keys need nothing more than a binary search, other keys a sorted list of rows (4 bytes a row), text keys the first row of every text. */
export function buildKeyLookup(vector: ColumnVector, rowCount: number): DataGridKeyLookup {
    if (vector.type === 'string') {
        const { codes, dictionary } = vector;
        const first = new Int32Array(dictionary.length).fill(-1);
        const shared = new Uint8Array(dictionary.length);
        for (let i = rowCount - 1; i >= 0; i--) {
            if (isNullAt(vector, i)) continue;
            const code = codes[i] as number;
            if (first[code] !== -1) shared[code] = 1;
            first[code] = i;
        }
        const byText = new Map<string, number>();
        for (let code = 0; code < dictionary.length; code++) if ((first[code] as number) >= 0 && !byText.has(dictionary[code] as string)) byText.set(dictionary[code] as string, code);
        return {
            bytes: first.byteLength + shared.byteLength,
            find: (key) => {
                const code = byText.get(String(key));
                return code === undefined ? -1 : (first[code] as number);
            },
            kind: 'codes'
        };
    }
    if (vector.type === 'bigint') {
        const values = vector.values;
        let increasing = true;
        for (let i = 1; i < rowCount && increasing; i++) if ((values[i] as bigint) <= (values[i - 1] as bigint)) increasing = false;
        const toBig = (key: DataGridKey): bigint | null => {
            try {
                return typeof key === 'bigint' ? key : typeof key === 'number' && Number.isInteger(key) ? BigInt(key) : null;
            } catch {
                return null;
            }
        };
        if (increasing) {
            return { bytes: 0, find: (key) => bisect(rowCount, toBig(key), (row) => values[row] as bigint), kind: 'sorted' };
        }
        const order = Uint32Array.from({ length: rowCount }, (_, i) => i).sort((a, b) => ((values[a] as bigint) < (values[b] as bigint) ? -1 : (values[a] as bigint) > (values[b] as bigint) ? 1 : a - b));
        return { bytes: order.byteLength, find: (key) => bisect(rowCount, toBig(key), (position) => values[order[position] as number] as bigint, order), kind: 'permutation' };
    }
    if (vector.type === 'boolean') {
        const first = [-1, -1];
        for (let i = rowCount - 1; i >= 0; i--) first[vector.values[i] ? 1 : 0] = i;
        return { bytes: 0, find: (key) => (key === 1 || key === 0 ? (first[key] as number) : -1), kind: 'hash' };
    }
    const values = vector.values as ArrayLike<number>;
    let increasing = true;
    for (let i = 1; i < rowCount; i++) {
        if (!((values[i] as number) > (values[i - 1] as number))) {
            increasing = false;
            break;
        }
    }
    const toNumber = (key: DataGridKey): number | null => {
        const number = typeof key === 'bigint' ? Number(key) : typeof key === 'number' ? key : Number.NaN;
        return Number.isNaN(number) ? null : number;
    };
    if (increasing) return { bytes: 0, find: (key) => bisect(rowCount, toNumber(key), (row) => values[row] as number), kind: 'sorted' };
    const order = new Uint32Array(rowCount);
    for (let i = 0; i < rowCount; i++) order[i] = i;
    order.sort((a, b) => (values[a] as number) - (values[b] as number) || a - b);
    return { bytes: order.byteLength, find: (key) => bisect(rowCount, toNumber(key), (position) => values[order[position] as number] as number, order), kind: 'permutation' };
}

/** Binary search for the first position holding `target`; returns the row (through `order` when given) or -1. */
function bisect<T extends number | bigint>(count: number, target: T | null, at: (position: number) => T, order?: Uint32Array): number {
    if (target === null) return -1;
    let low = 0;
    let high = count - 1;
    let found = -1;
    while (low <= high) {
        const middle = (low + high) >>> 1;
        const value = at(middle);
        if (value === target) {
            found = middle;
            high = middle - 1;
        } else if (value < target) low = middle + 1;
        else high = middle - 1;
    }
    if (found < 0) return -1;
    return order ? (order[found] as number) : found;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* The row store of a columnar source                                                                                                   */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** The row store the engine reads a columnar source through. */
export class DataGridColumnarStore implements DataGridRowStore {
    readonly source: ColumnarSource;
    readonly #dataKey: DataGridDataKey | undefined;
    readonly #vectors = new Map<string, ColumnVector | undefined>();
    #lookup: DataGridKeyLookup | null = null;
    #lookupVersion = -1;
    #byFunction: { map: Map<DataGridKey, number>; shared: Set<DataGridKey> } | null = null;
    #pool: { proxy: object; target: { row: number } }[] = [];
    #capacity = 256;
    #version: number;
    #unsubscribe: (() => void) | null = null;

    constructor(source: ColumnarSource, dataKey: DataGridDataKey | undefined, capacity = 256) {
        this.source = source;
        this.#dataKey = dataKey;
        this.#version = source.version;
        this.#capacity = Math.max(1, capacity);
    }

    get rowCount(): number {
        return this.source.rowCount;
    }

    get version(): number {
        return this.#version;
    }

    /** Subscribes to the source; `onChange` receives the fields whose vector was replaced. Returns what stops it. */
    follow(onChange: (fields: readonly string[]) => void): () => void {
        this.#unsubscribe?.();
        if (!this.source.subscribe) {
            this.#unsubscribe = null;
            return () => undefined;
        }
        const stop = this.source.subscribe(() => {
            const fields = this.sync();
            if (fields.length > 0) onChange(fields);
        });
        this.#unsubscribe = stop;
        return stop;
    }

    release(): void {
        this.#unsubscribe?.();
        this.#unsubscribe = null;
    }

    /** Reads the version of the source again: the fields whose vector is not the one seen before. Empty when nothing changed. */
    sync(): readonly string[] {
        if (this.source.version === this.#version) return [];
        this.#version = this.source.version;
        const changed: string[] = [];
        for (const [field, old] of this.#vectors) {
            const now = this.source.column(field);
            if (now !== old) changed.push(field);
        }
        const fields = (this.source as { fields?: () => readonly string[] }).fields?.() ?? [];
        for (const field of fields) if (!this.#vectors.has(field)) changed.push(field);
        this.#vectors.clear();
        const key = typeof this.#dataKey === 'string' ? this.#dataKey : undefined;
        if (key !== undefined && changed.includes(key)) {
            this.#lookup = null;
            this.#byFunction = null;
        }
        return changed;
    }

    vector(field: string): ColumnVector | undefined {
        if (this.#vectors.has(field)) return this.#vectors.get(field);
        const vector = this.source.column(field);
        this.#vectors.set(field, vector);
        return vector;
    }

    hasColumn(field: string): boolean {
        return this.vector(field) !== undefined;
    }

    readColumn(row: number, field: string): unknown {
        const vector = this.vector(field);
        return vector === undefined ? undefined : vectorValueAt(vector, row);
    }

    /** The row object of a row: a pooled proxy; the proxy of a row that left the window serves another row. */
    getItem(row: number): unknown {
        if (row < 0 || row >= this.rowCount) return undefined;
        const slot = row % this.#capacity;
        let entry = this.#pool[slot];
        if (!entry) {
            const target = { row };
            entry = { proxy: this.#makeProxy(target), target };
            this.#pool[slot] = entry;
            PROXY_TARGETS.set(entry.proxy, target);
        }
        entry.target.row = row;
        return entry.proxy;
    }

    #fields(): readonly string[] {
        return (this.source as { fields?: () => readonly string[] }).fields?.() ?? [];
    }

    #makeProxy(target: { row: number }): object {
        // eslint-disable-next-line @typescript-eslint/no-this-alias
        const store = this;
        const handler: ProxyHandler<{ row: number }> = {
            get(t, property) {
                if (typeof property === 'symbol') return undefined;
                if (property === 'toObject') return () => store.toObject(t.row);
                if (property === 'toJSON') return () => store.toObject(t.row);
                return store.readColumn(t.row, property);
            },
            getOwnPropertyDescriptor(t, property) {
                if (typeof property === 'string' && store.hasColumn(property)) return { configurable: true, enumerable: true, value: store.readColumn(t.row, property), writable: false };
                return undefined;
            },
            has: (_t, property) => typeof property === 'string' && store.hasColumn(property),
            ownKeys: () => [...store.#fields()],
            set: () => false
        };
        return new Proxy(target, handler);
    }

    /** A plain object with every column of a row; it outlives the window. */
    toObject(row: number): Record<string, unknown> {
        const out: Record<string, unknown> = {};
        for (const field of this.#fields()) out[field] = this.readColumn(row, field);
        return out;
    }

    resizePool(capacity: number): void {
        this.#capacity = Math.max(1, Math.floor(capacity));
        this.#pool = [];
    }

    poolCapacity(): number {
        return this.#capacity;
    }

    getKey(row: number): DataGridKey {
        const key = this.#keyAt(row);
        return key === undefined ? row : key;
    }

    #keyAt(row: number): DataGridKey | undefined {
        const dataKey = this.#dataKey;
        if (dataKey === undefined) return undefined;
        let value: unknown;
        if (typeof dataKey === 'function') value = (dataKey as (item: unknown) => unknown)(this.getItem(row));
        else value = this.readColumn(row, dataKey);
        if (value instanceof Date) value = value.getTime();
        return typeof value === 'string' || typeof value === 'number' || typeof value === 'bigint' ? value : undefined;
    }

    #keyVector(): ColumnVector | undefined {
        return typeof this.#dataKey === 'string' ? this.vector(this.#dataKey) : undefined;
    }

    /** The lookup of rows by key, built on first use. */
    lookup(): DataGridKeyLookup | null {
        const vector = this.#keyVector();
        if (!vector) return null;
        if (this.#lookup === null || this.#lookupVersion !== this.#version) {
            this.#lookup = buildKeyLookup(vector, this.rowCount);
            this.#lookupVersion = this.#version;
        }
        return this.#lookup;
    }

    /** Gives the store a lookup built elsewhere (the worker); it stays until the key column is replaced. */
    setLookup(lookup: DataGridKeyLookup): void {
        this.#lookup = lookup;
        this.#lookupVersion = this.#version;
    }

    /** Builds the lookup now (`prepareKeys`). */
    prepareKeys(): DataGridKeyLookup | null {
        return this.lookup();
    }

    #functionMap(): { map: Map<DataGridKey, number>; shared: Set<DataGridKey> } {
        if (this.#byFunction) return this.#byFunction;
        const map = new Map<DataGridKey, number>();
        const shared = new Set<DataGridKey>();
        for (let i = 0; i < this.rowCount; i++) {
            const key = normalizeKey(this.getKey(i));
            if (map.has(key)) shared.add(key);
            else map.set(key, i);
        }
        return (this.#byFunction = { map, shared });
    }

    rowOfKey(key: DataGridKey): number {
        if (this.#dataKey === undefined) {
            return typeof key === 'number' && Number.isInteger(key) && key >= 0 && key < this.rowCount ? key : -1;
        }
        const lookup = this.lookup();
        if (lookup) return lookup.find(normalizeKey(key));
        return this.#functionMap().map.get(normalizeKey(key)) ?? -1;
    }

    isKeyShared(key: DataGridKey): boolean {
        if (this.#dataKey === undefined) return false;
        const lookup = this.lookup();
        if (!lookup) return this.#functionMap().shared.has(normalizeKey(key));
        const row = lookup.find(normalizeKey(key));
        if (row < 0) return false;
        if (lookup.kind === 'sorted') return false;
        const vector = this.#keyVector() as ColumnVector;
        for (let i = 0; i < this.rowCount; i++) if (i !== row && this.#sameKeyAt(vector, i, row)) return true;
        return false;
    }

    #sameKeyAt(vector: ColumnVector, a: number, b: number): boolean {
        if (isNullAt(vector, a) || isNullAt(vector, b)) return false;
        return vector.type === 'string' ? vector.dictionary[vector.codes[a] as number] === vector.dictionary[vector.codes[b] as number] : vector.values[a] === vector.values[b];
    }

    getValue(row: number, field: string): unknown {
        return this.readColumn(row, field);
    }

    keys(): readonly DataGridKey[] {
        const out = new Array<DataGridKey>(this.rowCount);
        for (let i = 0; i < out.length; i++) out[i] = this.getKey(i);
        return out;
    }
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* The row proxy plugin                                                                                                                 */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** Row objects for a columnar source: pooled proxies. The root sizes the pool to the rows it renders. */
export function rowProxyPlugin(options?: DataGridRowProxyOptions): DataGridPlugin<DataGridRowProxyOptions, DataGridRowProxyApi> {
    return defineDataGridPlugin<DataGridRowProxyOptions, DataGridRowProxyApi>(
        'rowProxy',
        (context) => {
            const engine = context.engine as DataGridEngine;
            let capacity = Math.max(1, context.options?.capacity ?? options?.capacity ?? 256);
            const apply = (): void => {
                const store = engine.getSource() as Partial<DataGridColumnarStore>;
                store.resizePool?.(capacity);
            };
            context.columnar(apply);
            return {
                capacity: () => capacity,
                proxyOf: (slot) => engine.getItemOfRow(slot),
                resize: (next) => {
                    capacity = Math.max(1, Math.floor(next));
                    apply();
                }
            };
        },
        { modes: ['client', 'server', 'infinite'] }
    );
}

/** Whether the engine's rows come from a columnar source. */
export function isColumnarStore(store: unknown): store is DataGridColumnarStore {
    return store instanceof DataGridColumnarStore;
}
