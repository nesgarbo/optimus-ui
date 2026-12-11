/**
 * A zip archive writer and reader with no dependency: stored or deflated entries (raw deflate through the platform's
 * `CompressionStream` / `DecompressionStream` where there is one), CRC-32 checked, bounded in compressed and expanded bytes.
 * Pure TypeScript, usable in a Worker.
 */
import { stop } from './io-util';

export interface ZipEntry {
    readonly chunks: readonly Uint8Array[];
    readonly name: string;
}

export type ZipCompressor = (chunks: readonly Uint8Array[]) => Promise<Uint8Array>;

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

type Transform = new (format: string) => { readable: ReadableStream<Uint8Array>; writable: WritableStream<Uint8Array> };

/** A compressor that deflates with `CompressionStream`, or undefined where the platform has none. */
export function defaultCompressor(): ZipCompressor | undefined {
    const Stream = (globalThis as { CompressionStream?: Transform }).CompressionStream;
    if (!Stream) return undefined;
    return async (chunks) => {
        const stream = new Stream('deflate-raw');
        const writer = stream.writable.getWriter();
        void (async () => {
            for (const chunk of chunks) await writer.write(chunk as Uint8Array<ArrayBuffer>);
            await writer.close();
        })().catch(() => undefined);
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

const dosStamp = (date: Date): { date: number; time: number } => ({
    date: (Math.max(0, date.getUTCFullYear() - 1980) << 9) | ((date.getUTCMonth() + 1) << 5) | date.getUTCDate(),
    time: (date.getUTCHours() << 11) | (date.getUTCMinutes() << 5) | (date.getUTCSeconds() >> 1)
});

const encoder = new TextEncoder();

/** Writes a zip archive. Entries are stored, or deflated with `compress` (which returns raw deflate bytes). The time stamp is UTC. */
export async function writeZip(entries: readonly ZipEntry[], compress?: ZipCompressor, now: Date = new Date(), yieldTo?: () => Promise<void> | void): Promise<Uint8Array> {
    const stamp = dosStamp(now);
    const parts: Uint8Array[] = [];
    const central: Uint8Array[] = [];
    let offset = 0;
    for (const entry of entries) {
        const name = encoder.encode(entry.name);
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

export interface ZipItem {
    readonly crc: number;
    readonly dataAt: number;
    readonly method: number;
    readonly name: string;
    readonly packed: number;
    readonly size: number;
}

const notArchive = (detail: string): never => stop('archive-invalid', `The file is not a valid zip archive: ${detail}.`, { path: '$' });

/** Reads the central directory of a zip archive. Throws an `archive-invalid` diagnostic for bytes that are not one. */
export function readZipDirectory(bytes: Uint8Array): Map<string, ZipItem> {
    if (bytes.length < 22) return notArchive('too short');
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let end = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65_535); i--) {
        if (view.getUint32(i, true) === 0x06054b50) {
            end = i;
            break;
        }
    }
    if (end < 0) return notArchive('no end of central directory');
    const count = view.getUint16(end + 10, true);
    let at = view.getUint32(end + 16, true);
    const out = new Map<string, ZipItem>();
    const decoder = new TextDecoder();
    for (let i = 0; i < count; i++) {
        if (at + 46 > bytes.length || view.getUint32(at, true) !== 0x02014b50) return notArchive('damaged directory');
        const nameLength = view.getUint16(at + 28, true);
        const extra = view.getUint16(at + 30, true);
        const comment = view.getUint16(at + 32, true);
        const local = view.getUint32(at + 42, true);
        const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength));
        if (local + 30 > bytes.length || view.getUint32(local, true) !== 0x04034b50) return notArchive('damaged entry header');
        const dataAt = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
        if (out.has(name)) return notArchive(`duplicate entry ${name}`);
        out.set(name, { crc: view.getUint32(at + 16, true), dataAt, method: view.getUint16(at + 10, true), name, packed: view.getUint32(at + 20, true), size: view.getUint32(at + 24, true) });
        at += 46 + nameLength + extra + comment;
    }
    return out;
}

async function inflate(data: Uint8Array, limit: number): Promise<Uint8Array> {
    const Stream = (globalThis as { DecompressionStream?: Transform }).DecompressionStream;
    if (!Stream) return stop('archive-unsupported', 'This platform cannot inflate zip entries (no DecompressionStream).', {}, 'unsupported');
    const stream = new Stream('deflate-raw');
    const writer = stream.writable.getWriter();
    writer
        .write(data as Uint8Array<ArrayBuffer>)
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
                return stop('limit-exceeded', 'An archive entry expands beyond its recorded size.', {}, 'invalid');
            }
            parts.push(value);
        }
    } catch (error) {
        if (error && typeof error === 'object' && 'diagnostics' in error) throw error;
        return notArchive('an entry cannot be inflated');
    }
    return concat(parts);
}

/** Reads one entry of a zip archive, checked against its recorded size and CRC-32. */
export async function readZipEntry(bytes: Uint8Array, item: ZipItem, limit = Number.POSITIVE_INFINITY): Promise<Uint8Array> {
    if (item.size > limit) stop('limit-exceeded', `The entry ${item.name} expands to ${item.size} bytes; the limit is ${limit}.`, { path: '$.maxExpandedBytes' });
    const packed = bytes.subarray(item.dataAt, item.dataAt + item.packed);
    if (packed.length !== item.packed) return notArchive(`entry ${item.name} is truncated`);
    const data = item.method === 0 ? packed : item.method === 8 ? await inflate(packed, Math.min(limit, item.size + 1)) : null;
    if (!data) return notArchive(`entry ${item.name} uses an unsupported method`);
    if (data.length !== item.size || crc32(data) !== item.crc) return stop('archive-damaged', `The entry ${item.name} does not match its recorded size or CRC-32.`, { path: '$' });
    return data;
}
