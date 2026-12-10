/**
 * The rows a server grid holds: one list per level (the top level, the rows of an open group or node). A list keeps the rows it loaded as
 * chunks (runs of neighbouring rows, one per answer), knows its total when the server gave it, and moves rows when a transaction adds or
 * removes one, so a block that was loaded stays valid.
 */
import type { DataGridKey } from '@openng/optimus-ui/types/datagrid';
import { normalizeKey } from './rows';

/** A run of rows that arrived together. */
export interface ServerChunk {
    keys: DataGridKey[];
    rows: unknown[];
    start: number;
    /** The tick of the last time the chunk was in view, for least recently used eviction. */
    used: number;
}

/** What the grid answers for a row that has not arrived: an empty object. */
export const LOADING_ITEM: Readonly<Record<string, never>> = Object.freeze({});

/** The key a row has before it arrives. */
export function placeholderKey(slot: number, prefix = ''): string {
    return `${prefix}\u0001pending:${slot}`;
}

export class DataGridServerList {
    chunks: ServerChunk[] = [];
    /** The row count the server gave, or null while it did not. */
    total: number | null = null;
    /** Whether rows may exist beyond the loaded ones (only read while `total` is null). */
    more = true;
    /** Rows shown as loading before the first answer. */
    provisional = 0;
    #byKey: Map<DataGridKey, number> | null = null;
    #tick = 0;

    constructor(readonly keyOf: (row: unknown, slot: number) => DataGridKey) {}

    /** The rows the list shows: the total, or the loaded rows with one loading row while more may follow. */
    get count(): number {
        if (this.total !== null) return this.total;
        const end = this.end();
        return Math.max(this.provisional, end + (this.more ? 1 : 0));
    }

    /** One past the last loaded row. */
    end(): number {
        const last = this.chunks[this.chunks.length - 1];
        return last ? last.start + last.rows.length : 0;
    }

    loadedRows(): number {
        let rows = 0;
        for (const chunk of this.chunks) rows += chunk.rows.length;
        return rows;
    }

    chunkAt(slot: number): ServerChunk | undefined {
        let low = 0;
        let high = this.chunks.length - 1;
        while (low <= high) {
            const middle = (low + high) >>> 1;
            const chunk = this.chunks[middle] as ServerChunk;
            if (slot < chunk.start) high = middle - 1;
            else if (slot >= chunk.start + chunk.rows.length) low = middle + 1;
            else return chunk;
        }
        return undefined;
    }

    has(slot: number): boolean {
        return this.chunkAt(slot) !== undefined;
    }

    get(slot: number): unknown {
        const chunk = this.chunkAt(slot);
        return chunk ? chunk.rows[slot - chunk.start] : undefined;
    }

    key(slot: number): DataGridKey | undefined {
        const chunk = this.chunkAt(slot);
        return chunk ? (chunk.keys[slot - chunk.start] as DataGridKey) : undefined;
    }

    /** Whether every slot of `[start, end)` is loaded. */
    covers(start: number, end: number): boolean {
        if (start >= end) return true;
        let at = start;
        for (const chunk of this.chunks) {
            const chunkEnd = chunk.start + chunk.rows.length;
            if (chunkEnd <= at) continue;
            if (chunk.start > at) return false;
            at = chunkEnd;
            if (at >= end) return true;
        }
        return at >= end;
    }

    /** Marks the chunks that overlap `[start, end)` as used now. */
    touch(start: number, end: number): void {
        this.#tick++;
        for (const chunk of this.chunks) if (chunk.start < end && chunk.start + chunk.rows.length > start) chunk.used = this.#tick;
    }

    #make(start: number, rows: unknown[]): ServerChunk {
        const keys = new Array<DataGridKey>(rows.length);
        for (let i = 0; i < rows.length; i++) keys[i] = this.keyOf(rows[i], start + i);
        return { keys, rows, start, used: ++this.#tick };
    }

    /** Puts the rows of an answer at `start`, replacing what was loaded there. */
    put(start: number, rows: readonly unknown[]): void {
        const end = start + rows.length;
        const next: ServerChunk[] = [];
        for (const chunk of this.chunks) {
            const chunkEnd = chunk.start + chunk.rows.length;
            if (chunkEnd <= start || chunk.start >= end) {
                next.push(chunk);
                continue;
            }
            if (chunk.start < start) next.push({ keys: chunk.keys.slice(0, start - chunk.start), rows: chunk.rows.slice(0, start - chunk.start), start: chunk.start, used: chunk.used });
            if (chunkEnd > end) next.push({ keys: chunk.keys.slice(end - chunk.start), rows: chunk.rows.slice(end - chunk.start), start: end, used: chunk.used });
        }
        if (rows.length > 0) next.push(this.#make(start, [...rows]));
        next.sort((a, b) => a.start - b.start);
        this.chunks = next;
        this.#byKey = null;
    }

    /** Replaces one loaded row, keeping its place. */
    replaceAt(slot: number, row: unknown): boolean {
        const chunk = this.chunkAt(slot);
        if (!chunk) return false;
        chunk.rows[slot - chunk.start] = row;
        chunk.keys[slot - chunk.start] = this.keyOf(row, slot);
        this.#byKey = null;
        return true;
    }

    /** Inserts rows at a slot: every row from there moves down. */
    insert(at: number, rows: readonly unknown[]): void {
        if (rows.length === 0) return;
        const n = rows.length;
        const next: ServerChunk[] = [];
        for (const chunk of this.chunks) {
            const chunkEnd = chunk.start + chunk.rows.length;
            if (chunk.start >= at) next.push({ ...chunk, start: chunk.start + n });
            else if (chunkEnd > at) {
                const cut = at - chunk.start;
                next.push({ keys: chunk.keys.slice(0, cut), rows: chunk.rows.slice(0, cut), start: chunk.start, used: chunk.used });
                next.push({ keys: chunk.keys.slice(cut), rows: chunk.rows.slice(cut), start: at + n, used: chunk.used });
            } else next.push(chunk);
        }
        next.push(this.#make(at, [...rows]));
        next.sort((a, b) => a.start - b.start);
        this.chunks = next;
        if (this.total !== null) this.total += n;
        this.#byKey = null;
    }

    /** Removes a loaded row: every row after it moves up. */
    removeAt(slot: number): boolean {
        const chunk = this.chunkAt(slot);
        if (!chunk) return false;
        const i = slot - chunk.start;
        chunk.rows.splice(i, 1);
        chunk.keys.splice(i, 1);
        const next: ServerChunk[] = [];
        for (const item of this.chunks) {
            if (item.start > slot) item.start -= 1;
            if (item.rows.length > 0) next.push(item);
        }
        this.chunks = next;
        if (this.total !== null) this.total = Math.max(0, this.total - 1);
        this.#byKey = null;
        return true;
    }

    /** The slot of a loaded row by key, or -1. */
    slotOfKey(key: DataGridKey): number {
        if (!this.#byKey) {
            const map = new Map<DataGridKey, number>();
            for (const chunk of this.chunks) for (let i = 0; i < chunk.keys.length; i++) map.set(normalizeKey(chunk.keys[i] as DataGridKey), chunk.start + i);
            this.#byKey = map;
        }
        return this.#byKey.get(normalizeKey(key)) ?? -1;
    }

    isKeyShared(key: DataGridKey): boolean {
        const wanted = normalizeKey(key);
        let found = 0;
        for (const chunk of this.chunks) for (const k of chunk.keys) if (normalizeKey(k) === wanted && ++found > 1) return true;
        return false;
    }

    /** Drops the least recently used chunks past `max`; chunks `keep` names stay. Returns how many went. */
    evict(max: number, keep: (chunk: ServerChunk) => boolean): number {
        if (this.chunks.length <= max) return 0;
        const candidates = this.chunks.filter((chunk) => !keep(chunk)).sort((a, b) => a.used - b.used);
        let drop = this.chunks.length - max;
        const gone = new Set<ServerChunk>();
        for (const chunk of candidates) {
            if (drop-- <= 0) break;
            gone.add(chunk);
        }
        if (gone.size === 0) return 0;
        this.chunks = this.chunks.filter((chunk) => !gone.has(chunk));
        this.#byKey = null;
        return gone.size;
    }

    clear(): void {
        this.chunks = [];
        this.#byKey = null;
    }

    reset(provisional: number): void {
        this.clear();
        this.total = null;
        this.more = true;
        this.provisional = provisional;
    }
}
