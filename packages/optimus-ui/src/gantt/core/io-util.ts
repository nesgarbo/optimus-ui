/**
 * Shared plumbing of the interchange and output modules: results and diagnostics, bounded operations (limits, deadline, abort, progress),
 * exact decimals, civil time in an IANA zone, SHA-256, XML escaping, loss review and the import candidate. Pure TypeScript.
 */
import type { GanttArtifact, GanttCommand, GanttDiagnostic, GanttExternalId, GanttImportCandidate, GanttModel, GanttModelInput, GanttReadonly, GanttResult, GanttSnapshot, GanttVersionContext } from '@openng/optimus-ui/types/gantt';
import { decimalFromNumber, decimalMultiply, formatDecimal as formatScaled, parseDecimal as parseScaled } from './decimal';
export { decimalDivide } from './decimal';
import { diagnostic as baseDiagnostic, fail, ok, type DiagnosticInit, type FailureReason } from './diagnostics';

export type Loss = GanttImportCandidate['losses'][number];
export type Progress = (progress: { completed: number; stage: string; total?: number }) => void;

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Results and diagnostics                                                                                                              */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

export type { DiagnosticInit };

/** A diagnostic with the defaults of the interchange modules: an error in the `format` category. */
export function diagnostic(code: string, message: string, init: DiagnosticInit = {}): GanttDiagnostic {
    return baseDiagnostic(code, message, { category: 'format', ...init });
}

export const success = ok;
export const failure = fail;
export type { FailureReason };
export const failed = <T = never>(code: string, message: string, init: DiagnosticInit = {}, reason: FailureReason = 'invalid'): GanttResult<T> => fail(reason, [diagnostic(code, message, init)]);

/** Thrown inside an operation to stop it with a result; `run` turns it into the failed `GanttResult`. */
export class OperationError extends Error {
    constructor(
        readonly reason: FailureReason,
        readonly diagnostics: readonly GanttDiagnostic[]
    ) {
        super(diagnostics[0]?.message ?? 'The operation failed.');
    }
}

export function stop(code: string, message: string, init: DiagnosticInit = {}, reason: FailureReason = 'invalid'): never {
    throw new OperationError(reason, [diagnostic(code, message, init)]);
}

/** Runs an operation that may throw `OperationError` and returns its result; any other throw becomes a `failed` result. */
export async function run<T>(operation: () => Promise<GanttResult<T>> | GanttResult<T>): Promise<GanttResult<T>> {
    try {
        return await operation();
    } catch (error) {
        if (error instanceof OperationError) return failure(error.reason, error.diagnostics);
        return failed('operation-failed', error instanceof Error ? error.message : String(error), {}, 'failed');
    }
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Limits, deadline, cancellation and progress                                                                                          */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

export const MIB = 1024 * 1024;

export interface BoundOptions {
    readonly deadlineMs?: number;
    readonly maxDepth?: number;
    readonly maxExtensionBytes?: number;
    readonly maxRecords?: number;
    readonly maxSourceBytes?: number;
    readonly onProgress?: Progress;
    readonly signal?: AbortSignal;
}

export interface Bounds {
    readonly maxDepth: number;
    readonly maxExtensionBytes: number;
    readonly maxRecords: number;
    readonly maxSourceBytes: number;
    /** Throws when the signal aborted or the deadline passed. */
    check(): void;
    progress(stage: string, completed: number, total?: number): void;
}

const DEFAULT_BOUNDS = { maxDepth: 64, maxExtensionBytes: 8 * MIB, maxRecords: 1_000_000, maxSourceBytes: 64 * MIB } as const;
const DEFAULT_DEADLINE_MS = 60_000;

/** A positive safe integer limit, honoured exactly. An invalid value throws a diagnostic naming the option. */
export function limit(options: object, name: string, fallback: number): number {
    const value = (options as Record<string, unknown>)[name];
    if (value === undefined) return fallback;
    if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0) stop('invalid-limit', `${name} must be a positive safe integer.`, { path: `$.${name}` });
    return value;
}

export function createBounds(options: BoundOptions = {}): Bounds {
    const deadlineMs = options.deadlineMs ?? DEFAULT_DEADLINE_MS;
    if (typeof deadlineMs !== 'number' || !Number.isFinite(deadlineMs) || deadlineMs <= 0) stop('invalid-limit', 'deadlineMs must be a positive finite number.', { path: '$.deadlineMs' });
    const started = Date.now();
    const { signal, onProgress } = options;
    return {
        maxDepth: limit(options, 'maxDepth', DEFAULT_BOUNDS.maxDepth),
        maxExtensionBytes: limit(options, 'maxExtensionBytes', DEFAULT_BOUNDS.maxExtensionBytes),
        maxRecords: limit(options, 'maxRecords', DEFAULT_BOUNDS.maxRecords),
        maxSourceBytes: limit(options, 'maxSourceBytes', DEFAULT_BOUNDS.maxSourceBytes),
        check(): void {
            if (signal?.aborted) stop('cancelled', 'The operation was cancelled.', { category: 'format', severity: 'info' }, 'cancelled');
            if (Date.now() - started > deadlineMs) stop('deadline-exceeded', `The operation exceeded its ${deadlineMs} ms deadline.`, {}, 'failed');
        },
        progress(stage, completed, total): void {
            onProgress?.(total === undefined ? { completed, stage } : { completed, stage, total });
        }
    };
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Exact decimals (30 significant, 9 fractional digits)                                                                                 */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

const SCALE = 1_000_000_000n;

/** Parses an exact decimal string into a scaled integer; null for text that is not a decimal. */
export const parseDecimal = (text: string): bigint | null => parseScaled(text.trim());
export const formatDecimal = (value: bigint): string => formatScaled(value);

/** The scaled decimal of a quantity value (`number` or decimal string); null when it is neither. */
export function quantityDecimal(value: unknown): bigint | null {
    if (typeof value === 'string') return parseDecimal(value);
    if (typeof value === 'number') return decimalFromNumber(value);
    return null;
}

export const mulDecimal = decimalMultiply;
export const decimalOf = (integer: number | bigint): bigint => BigInt(integer) * SCALE;

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Quantities in seconds (the engine's own conversions)                                                                                 */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

export { canonicalDuration, canonicalWork, conversionsOf, DEFAULT_CONVERSIONS, quantitySeconds, unitSeconds, type Conversions } from './quantity';

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Civil time in an IANA zone                                                                                                           */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterOf(zone: string): Intl.DateTimeFormat {
    let format = formatters.get(zone);
    if (!format) {
        format = new Intl.DateTimeFormat('en-US', { calendar: 'gregory', day: '2-digit', hour: '2-digit', hour12: false, minute: '2-digit', month: '2-digit', numberingSystem: 'latn', second: '2-digit', timeZone: zone, year: 'numeric' });
        formatters.set(zone, format);
    }
    return format;
}

export function isValidZone(zone: unknown): zone is string {
    if (typeof zone !== 'string' || zone === '') return false;
    try {
        formatterOf(zone);
        return true;
    } catch {
        return false;
    }
}

export interface CivilTime {
    readonly day: number;
    readonly hour: number;
    readonly minute: number;
    readonly month: number;
    readonly second: number;
    readonly year: number;
}

/** The wall-clock fields of an epoch millisecond in a zone. */
export function civilOf(ms: number, zone: string): CivilTime {
    const parts = formatterOf(zone).formatToParts(new Date(ms));
    const get = (type: string): number => Number(parts.find((part) => part.type === type)?.value ?? 0);
    return { day: get('day'), hour: get('hour') % 24, minute: get('minute'), month: get('month'), second: get('second'), year: get('year') };
}

const civilMs = (c: CivilTime): number => Date.UTC(c.year, c.month - 1, c.day, c.hour, c.minute, c.second);

/** The offset of a zone at an epoch millisecond, in milliseconds east of UTC. */
export const offsetAt = (ms: number, zone: string): number => civilMs(civilOf(Math.floor(ms / 1000) * 1000, zone)) - Math.floor(ms / 1000) * 1000;

export type LocalResolution = { readonly ok: true; readonly ms: number } | { readonly ok: false; readonly reason: 'ambiguous' | 'nonexistent' | 'invalid' };

/** The instant of a project-local timestamp `YYYY-MM-DDTHH:mm:ss(.fff)`. Ambiguous and nonexistent local times are reported, never guessed. */
export function resolveLocal(text: string, zone: string): LocalResolution {
    const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?$/.exec(text.trim());
    if (!match) return { ok: false, reason: 'invalid' };
    const fields: CivilTime = { day: Number(match[3]), hour: Number(match[4] ?? 0), minute: Number(match[5] ?? 0), month: Number(match[2]), second: Number(match[6] ?? 0), year: Number(match[1]) };
    const millis = match[7] ? Number(match[7].padEnd(3, '0')) : 0;
    const guess = civilMs(fields);
    const back = new Date(guess);
    if (back.getUTCDate() !== fields.day || back.getUTCMonth() !== fields.month - 1 || fields.hour > 23 || fields.minute > 59 || fields.second > 59) return { ok: false, reason: 'invalid' };
    const offsets = new Set([offsetAt(guess - 86_400_000, zone), offsetAt(guess + 86_400_000, zone), offsetAt(guess, zone)]);
    const hits = new Set<number>();
    for (const offset of offsets) {
        const candidate = guess - offset;
        const seen = civilOf(candidate, zone);
        if (civilMs(seen) === guess) hits.add(candidate);
    }
    if (hits.size === 0) return { ok: false, reason: 'nonexistent' };
    if (hits.size > 1) return { ok: false, reason: 'ambiguous' };
    return { ms: [...hits][0]! + millis, ok: true };
}

const pad = (n: number, width = 2): string => String(n).padStart(width, '0');

/** `YYYY-MM-DDTHH:mm:ss` of an instant in a zone (project-local, no offset). */
export function formatLocal(ms: number, zone: string): string {
    const c = civilOf(ms, zone);
    return `${pad(c.year, 4)}-${pad(c.month)}-${pad(c.day)}T${pad(c.hour)}:${pad(c.minute)}:${pad(c.second)}`;
}

/** Parses an RFC 3339 instant to epoch milliseconds; NaN when invalid. */
export const instantMs = (instant: string): number => (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(instant) ? Date.parse(instant) : Number.NaN);

/** The native instant form: UTC with a `Z`, milliseconds only when present. */
export function toInstant(ms: number): string {
    const iso = new Date(ms).toISOString();
    return iso.endsWith('.000Z') ? `${iso.slice(0, -5)}Z` : iso;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* SHA-256 and identities                                                                                                               */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
    0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
]);

/** SHA-256 of bytes, synchronous and dependency free. */
export function sha256(bytes: Uint8Array): Uint8Array {
    const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
    const padded = new Uint8Array(((bytes.length + 9 + 63) >> 6) << 6);
    padded.set(bytes);
    padded[bytes.length] = 0x80;
    const view = new DataView(padded.buffer);
    view.setUint32(padded.length - 8, Math.floor((bytes.length * 8) / 0x100000000));
    view.setUint32(padded.length - 4, (bytes.length * 8) >>> 0);
    const w = new Uint32Array(64);
    const rotr = (x: number, n: number): number => (x >>> n) | (x << (32 - n));
    for (let at = 0; at < padded.length; at += 64) {
        for (let i = 0; i < 16; i++) w[i] = view.getUint32(at + i * 4);
        for (let i = 16; i < 64; i++) {
            const s0 = rotr(w[i - 15] as number, 7) ^ rotr(w[i - 15] as number, 18) ^ ((w[i - 15] as number) >>> 3);
            const s1 = rotr(w[i - 2] as number, 17) ^ rotr(w[i - 2] as number, 19) ^ ((w[i - 2] as number) >>> 10);
            w[i] = ((w[i - 16] as number) + s0 + (w[i - 7] as number) + s1) >>> 0;
        }
        let [a, b, c, d, e, f, g, hh] = h as unknown as [number, number, number, number, number, number, number, number];
        for (let i = 0; i < 64; i++) {
            const t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + (K[i] as number) + (w[i] as number)) >>> 0;
            const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
            hh = g;
            g = f;
            f = e;
            e = (d + t1) >>> 0;
            d = c;
            c = b;
            b = a;
            a = (t1 + t2) >>> 0;
        }
        h[0] = (h[0]! + a) >>> 0;
        h[1] = (h[1]! + b) >>> 0;
        h[2] = (h[2]! + c) >>> 0;
        h[3] = (h[3]! + d) >>> 0;
        h[4] = (h[4]! + e) >>> 0;
        h[5] = (h[5]! + f) >>> 0;
        h[6] = (h[6]! + g) >>> 0;
        h[7] = (h[7]! + hh) >>> 0;
    }
    const out = new Uint8Array(32);
    const outView = new DataView(out.buffer);
    for (let i = 0; i < 8; i++) outView.setUint32(i * 4, h[i] as number);
    return out;
}

const encoder = new TextEncoder();
export const utf8 = (text: string): Uint8Array => encoder.encode(text);

export function hex(bytes: Uint8Array): string {
    let out = '';
    for (const byte of bytes) out += byte.toString(16).padStart(2, '0');
    return out;
}

/** A stable identity from SHA-256 over its parts: `prefix` plus the first 20 hex digits. */
export const stableId = (prefix: string, ...parts: readonly string[]): string => `${prefix}-${hex(sha256(utf8(parts.join('\u0000')))).slice(0, 20)}`;

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* XML                                                                                                                                  */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

// eslint-disable-next-line no-control-regex -- the characters XML 1.0 cannot hold
const XML_BAD = /[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g;

export const xmlEscape = (text: string): string => text.replace(XML_BAD, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Plain JSON                                                                                                                           */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** A deep inert copy through JSON; drops `undefined` members like the canonical serialization does. */
export const cloneJson = <T>(value: T): T => (value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T));

/** Canonical JSON text of a record: keys sorted at every level so equal records give equal text. */
export function canonicalJson(value: unknown): string {
    return JSON.stringify(value, (_key, v: unknown) => {
        if (v && typeof v === 'object' && !Array.isArray(v)) {
            const sorted: Record<string, unknown> = {};
            for (const key of Object.keys(v).sort()) sorted[key] = (v as Record<string, unknown>)[key];
            return sorted;
        }
        return v;
    });
}

/** Maximum nesting depth of plain JSON data. */
export function depthOf(value: unknown, depth = 1): number {
    if (!value || typeof value !== 'object') return depth;
    let max = depth;
    for (const item of Object.values(value as object)) max = Math.max(max, depthOf(item, depth + 1));
    return max;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Losses, artifacts and candidates                                                                                                     */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** A loss with the stable id `<disposition>:<slug>`; the disposition is readable from the id alone. */
export function loss(disposition: Loss['disposition'], slug: string, message: string, path: string, entities: Loss['entities'] = []): Loss {
    return { disposition, entities, id: `${disposition}:${slug}`, message, path };
}

/** Collects losses by id, keeping the first message and merging entities. */
export class LossLedger {
    readonly #losses = new Map<string, Loss>();

    add(entry: Loss): void {
        const known = this.#losses.get(entry.id);
        if (!known) {
            this.#losses.set(entry.id, entry);
            return;
        }
        const seen = new Set(known.entities.map((e) => `${e.kind}|${e.projectId ?? ''}|${e.id}`));
        const extra = entry.entities.filter((e) => !seen.has(`${e.kind}|${e.projectId ?? ''}|${e.id}`));
        if (extra.length) this.#losses.set(entry.id, { ...known, entities: [...known.entities, ...extra] });
    }

    get all(): readonly Loss[] {
        return [...this.#losses.values()];
    }
}

/** The nonexact losses that the accepted ids do not cover, as the `loss-review-required` diagnostics the review UI reads. */
export function lossReview(losses: readonly Loss[], accepted: readonly string[] | undefined): readonly GanttDiagnostic[] {
    const ok = new Set(accepted ?? []);
    return losses
        .filter((entry) => entry.disposition !== 'exact' && (entry.disposition === 'blocked' || !ok.has(entry.id)))
        .map((entry) =>
            diagnostic('loss-review-required', entry.disposition === 'blocked' ? `Blocked: ${entry.message}` : `Review required: ${entry.message}`, {
                entities: entry.entities,
                path: entry.path,
                recoveries: [{ action: 'inspect', id: entry.id, label: entry.message }],
                severity: entry.disposition === 'blocked' ? 'error' : 'warning'
            })
        );
}

export function versionContext(snapshot: GanttReadonly<GanttSnapshot>): GanttVersionContext {
    const model = snapshot.model;
    return { documentId: model.id, editRevision: model.editRevision, editVersion: 1, settingsRevision: model.settingsRevision };
}

export function artifact(snapshot: GanttReadonly<GanttSnapshot>, init: { bytes: Uint8Array; diagnostics?: readonly GanttDiagnostic[]; filename: string; losses?: readonly Loss[]; mediaType: string }): GanttArtifact {
    return {
        bytes: init.bytes,
        context: versionContext(snapshot),
        diagnostics: init.diagnostics ?? [],
        filename: init.filename,
        losses: (init.losses ?? []).filter((entry) => entry.disposition !== 'exact'),
        mediaType: init.mediaType
    };
}

/** A file-name safe stem from a document or project name. */
export const fileStem = (name: string, fallback: string): string =>
    name
        .replace(/[^\p{L}\p{N}._-]+/gu, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 80) || fallback;

/** Creates the model through the engine's factory. The builder is injected by the engine module at load time to keep this file free of cycles. */
export type ModelFactory = (input: GanttModelInput) => GanttResult<GanttModel>;

export interface CandidateInit {
    readonly diagnostics: readonly GanttDiagnostic[];
    readonly idMap: readonly GanttExternalId[];
    readonly losses: readonly Loss[];
    readonly model: GanttModel;
    readonly profile: string;
}

/**
 * The detached import candidate. `toCommands` is atomic: it returns one `replace-document` command once every nonexact loss is accepted,
 * and never lets a blocked loss through. It does not depend on the signal of the parse that produced the candidate.
 */
export function createCandidate(init: CandidateInit): GanttImportCandidate {
    const model = Object.freeze(init.model) as GanttReadonly<GanttModel>;
    const losses = Object.freeze([...init.losses]);
    return Object.freeze({
        diagnostics: Object.freeze([...init.diagnostics]),
        idMap: Object.freeze([...init.idMap]),
        losses,
        model,
        profile: init.profile,
        toCommands(options: { acceptedLossIds: readonly string[] }): GanttResult<readonly GanttCommand[]> {
            const pending = lossReview(losses, options?.acceptedLossIds);
            if (pending.length) return failure('invalid', pending);
            return success([{ kind: 'replace-document', model: init.model } satisfies GanttCommand]);
        }
    }) as GanttImportCandidate;
}
