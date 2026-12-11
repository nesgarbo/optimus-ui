/**
 * Instants, civil dates, timezones and civil-time resolution for the Gantt engine.
 *
 * Internally an instant is a whole number of epoch milliseconds. Civil arithmetic uses the proleptic Gregorian calendar and never goes
 * through `Date`, so it does not depend on the host timezone. Zone offsets come from `Intl.DateTimeFormat` (the host timezone source,
 * reported as unpinned in `GanttCalculationContext.timezoneRules`).
 */
import type { GanttCivilChoice, GanttCivilTime, GanttDate, GanttInstant, GanttResult, GanttZone } from '@openng/optimus-ui/types/gantt';
import { diagnostic, fail, ok } from './diagnostics';

export const MS_SECOND = 1000;
export const MS_MINUTE = 60_000;
export const MS_HOUR = 3_600_000;
export const MS_DAY = 86_400_000;

/** Days since 1970-01-01 of a proleptic Gregorian civil date (Howard Hinnant's algorithm). */
export function daysFromCivil(year: number, month: number, day: number): number {
    const y = month <= 2 ? year - 1 : year;
    const era = Math.floor(y / 400);
    const yoe = y - era * 400;
    const doy = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
    const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
    return era * 146097 + doe - 719468;
}

/** Civil date of a day count since 1970-01-01. */
export function civilFromDays(days: number): { day: number; month: number; year: number } {
    const z = days + 719468;
    const era = Math.floor(z / 146097);
    const doe = z - era * 146097;
    const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
    const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
    const mp = Math.floor((5 * doy + 2) / 153);
    const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
    const month = mp < 10 ? mp + 3 : mp - 9;
    return { day, month, year: yoe + era * 400 + (month <= 2 ? 1 : 0) };
}

/** ISO weekday (1 = Monday … 7 = Sunday) of a day count since 1970-01-01 (a Thursday). */
export const isoWeekday = (days: number): 1 | 2 | 3 | 4 | 5 | 6 | 7 => (((((days + 3) % 7) + 7) % 7) + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7;

export function isLeapYear(year: number): boolean {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
    return month === 2 ? (isLeapYear(year) ? 29 : 28) : [4, 6, 9, 11].includes(month) ? 30 : 31;
}

const pad = (value: number, width = 2): string => String(value).padStart(width, '0');

/** `YYYY-MM-DD` of a day count since 1970-01-01. */
export function formatDays(days: number): GanttDate {
    const { day, month, year } = civilFromDays(days);
    return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Day count of a `YYYY-MM-DD` date, or `null` for malformed text or an impossible date such as `2026-02-30`. */
export function parseDate(text: unknown): number | null {
    if (typeof text !== 'string') return null;
    const match = DATE_PATTERN.exec(text);
    if (!match) return null;
    const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
    if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;
    return daysFromCivil(year, month, day);
}

const INSTANT_PATTERN = /^(\d{4})-(\d{2})-(\d{2})[Tt](\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?([Zz]|[+-]\d{2}:\d{2})$/;

/** Epoch milliseconds of an RFC 3339 instant with an explicit offset and at most three fractional digits; `null` otherwise. */
export function parseInstant(text: unknown): number | null {
    if (typeof text !== 'string') return null;
    const match = INSTANT_PATTERN.exec(text.trim());
    if (!match) return null;
    const [year, month, day, hour, minute, second] = [Number(match[1]), Number(match[2]), Number(match[3]), Number(match[4]), Number(match[5]), Number(match[6])];
    if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month) || hour > 23 || minute > 59 || second > 59) return null;
    const millis = match[7] ? Number(match[7].padEnd(3, '0')) : 0;
    let offset = 0;
    if (match[8] !== 'Z' && match[8] !== 'z') {
        const sign = match[8][0] === '-' ? -1 : 1;
        const offsetHour = Number(match[8].slice(1, 3));
        const offsetMinute = Number(match[8].slice(4, 6));
        if (offsetHour > 23 || offsetMinute > 59) return null;
        offset = sign * (offsetHour * MS_HOUR + offsetMinute * MS_MINUTE);
    }
    return daysFromCivil(year, month, day) * MS_DAY + hour * MS_HOUR + minute * MS_MINUTE + second * MS_SECOND + millis - offset;
}

/** Whether `text` is a `GanttInstant`. */
export const isInstant = (text: unknown): text is GanttInstant => parseInstant(text) !== null;

/** `YYYY-MM-DDTHH:mm:ssZ` (UTC) of epoch milliseconds, with `.SSS` only when the milliseconds are not zero (the native form, like `toISOString` minus `.000`). */
export function formatInstant(ms: number): GanttInstant {
    const text = formatCivilMs(ms);
    return `${text.endsWith('.000') ? text.slice(0, -4) : text}Z`;
}

/** `YYYY-MM-DDTHH:mm:ss.SSS` of a civil-as-UTC millisecond count. */
export function formatCivilMs(civilMs: number): string {
    const days = Math.floor(civilMs / MS_DAY);
    const rest = civilMs - days * MS_DAY;
    const hour = Math.floor(rest / MS_HOUR);
    const minute = Math.floor((rest % MS_HOUR) / MS_MINUTE);
    const second = Math.floor((rest % MS_MINUTE) / MS_SECOND);
    return `${formatDays(days)}T${pad(hour)}:${pad(minute)}:${pad(second)}.${pad(rest % MS_SECOND, 3)}`;
}

/** Normalizes an instant string to the canonical UTC form, or `null` when invalid. */
export function normalizeInstant(text: unknown): GanttInstant | null {
    const ms = parseInstant(text);
    return ms === null ? null : formatInstant(ms);
}

const LOCAL_TIME_PATTERN = /^(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/;

/** Milliseconds since midnight of `HH:mm[:ss[.SSS]]`, or `null` (24:00:00 is accepted only as an end-of-day marker). */
export function parseLocalTime(text: unknown): number | null {
    if (typeof text !== 'string') return null;
    const match = LOCAL_TIME_PATTERN.exec(text);
    if (!match) return null;
    const [hour, minute, second] = [Number(match[1]), Number(match[2]), Number(match[3] ?? 0)];
    const millis = match[4] ? Number(match[4].padEnd(3, '0')) : 0;
    if (minute > 59 || second > 59) return null;
    if (hour > 24 || (hour === 24 && (minute || second || millis))) return null;
    return hour * MS_HOUR + minute * MS_MINUTE + second * MS_SECOND + millis;
}

/** `HH:mm:ss` (or with milliseconds when nonzero) of milliseconds since midnight. */
export function formatLocalTime(ms: number): string {
    const hour = Math.floor(ms / MS_HOUR);
    const minute = Math.floor((ms % MS_HOUR) / MS_MINUTE);
    const second = Math.floor((ms % MS_MINUTE) / MS_SECOND);
    const millis = ms % MS_SECOND;
    return `${pad(hour)}:${pad(minute)}:${pad(second)}${millis ? `.${pad(millis, 3)}` : ''}`;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Zones
// ---------------------------------------------------------------------------------------------------------------------------------

const formatters = new Map<string, Intl.DateTimeFormat | null>();
const offsetCache = new Map<string, Map<number, number>>();
const BUCKET_MS = 15 * MS_MINUTE;

function formatterFor(zone: string): Intl.DateTimeFormat | null {
    let formatter = formatters.get(zone);
    if (formatter !== undefined) return formatter;
    try {
        // A bare numeric offset is not a zone, even where the host Intl accepts it.
        formatter =
            /^[+-]/.test(zone) || zone.trim() !== zone || zone === ''
                ? null
                : new Intl.DateTimeFormat('en-US', { day: 'numeric', hour: 'numeric', hourCycle: 'h23', minute: 'numeric', month: 'numeric', second: 'numeric', timeZone: zone, year: 'numeric' });
    } catch {
        formatter = null;
    }
    formatters.set(zone, formatter);
    return formatter;
}

/** Whether `zone` is a valid IANA timezone name known to the host. */
export const isValidZone = (zone: unknown): zone is GanttZone => typeof zone === 'string' && formatterFor(zone) !== null;

/** Offset (zone wall clock minus UTC) in milliseconds at an instant. Throws for an unknown zone: validate first. */
export function zoneOffsetMs(zone: string, atMs: number): number {
    if (zone === 'UTC' || zone === 'Etc/UTC') return 0;
    let cache = offsetCache.get(zone);
    if (!cache) offsetCache.set(zone, (cache = new Map()));
    const bucket = Math.floor(atMs / BUCKET_MS);
    const cached = cache.get(bucket);
    if (cached !== undefined) return cached;
    const formatter = formatterFor(zone);
    if (!formatter) throw new Error(`Unknown timezone "${zone}".`);
    const probe = bucket * BUCKET_MS;
    const parts: Record<string, number> = {};
    for (const part of formatter.formatToParts(new Date(probe))) if (part.type !== 'literal') parts[part.type] = Number(part.value);
    const civil = daysFromCivil(parts['year'], parts['month'], parts['day']) * MS_DAY + (parts['hour'] % 24) * MS_HOUR + parts['minute'] * MS_MINUTE + parts['second'] * MS_SECOND;
    const offset = civil - probe;
    cache.set(bucket, offset);
    return offset;
}

/** Wall clock (as civil-as-UTC milliseconds) of an instant in a zone. */
export const instantToCivilMs = (atMs: number, zone: string): number => atMs + zoneOffsetMs(zone, atMs);

/** The instants at which a civil wall time (civil-as-UTC ms) occurs in a zone: none in a gap, two in an overlap. Ascending. */
export function civilInstants(civilMs: number, zone: string): number[] {
    const before = zoneOffsetMs(zone, civilMs - MS_DAY);
    const after = zoneOffsetMs(zone, civilMs + MS_DAY);
    const result: number[] = [];
    for (const offset of before === after ? [before] : [before, after]) {
        const candidate = civilMs - offset;
        if (zoneOffsetMs(zone, candidate) === offset && !result.includes(candidate)) result.push(candidate);
    }
    return result.sort((a, b) => a - b);
}

/** For a civil wall time in a gap, the two instants obtained by applying the offsets on either side, ascending. */
function gapInstants(civilMs: number, zone: string): number[] {
    const before = zoneOffsetMs(zone, civilMs - MS_DAY);
    const after = zoneOffsetMs(zone, civilMs + MS_DAY);
    return [civilMs - before, civilMs - after].sort((a, b) => a - b);
}

/** The instant at which the zone's offset first becomes `after`, searching `[from, to]` where the offset at `from` is `before`. */
function findTransition(zone: string, from: number, to: number, before: number): number {
    let lo = Math.floor(from / BUCKET_MS);
    let hi = Math.ceil(to / BUCKET_MS);
    while (hi - lo > 1) {
        const mid = Math.floor((lo + hi) / 2);
        if (zoneOffsetMs(zone, mid * BUCKET_MS) === before) lo = mid;
        else hi = mid;
    }
    return hi * BUCKET_MS;
}

/** Shifts a civil wall time that falls in a gap to the first valid instant after the gap (`gap: 'next-valid'`). */
export function nextValidInstant(civilMs: number, zone: string): number {
    const found = civilInstants(civilMs, zone);
    if (found.length) return found[0];
    // The wall clock jumped forward at a transition inside the day: the first valid instant is that transition.
    const before = zoneOffsetMs(zone, civilMs - MS_DAY);
    return findTransition(zone, civilMs - before - MS_DAY, civilMs - before + MS_DAY, before);
}

const CIVIL_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/;

/** Civil-as-UTC milliseconds of `YYYY-MM-DDTHH:mm[:ss[.SSS]]`, or `null` when malformed or impossible. */
export function parseCivilTime(text: unknown): number | null {
    if (typeof text !== 'string') return null;
    const match = CIVIL_PATTERN.exec(text.trim());
    if (!match) return null;
    const [year, month, day, hour, minute, second] = [Number(match[1]), Number(match[2]), Number(match[3]), Number(match[4]), Number(match[5]), Number(match[6] ?? 0)];
    if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month) || hour > 23 || minute > 59 || second > 59) return null;
    const millis = match[7] ? Number(match[7].padEnd(3, '0')) : 0;
    return daysFromCivil(year, month, day) * MS_DAY + hour * MS_HOUR + minute * MS_MINUTE + second * MS_SECOND + millis;
}

/** Formats an instant as the wall time in `zone`, always as `YYYY-MM-DDTHH:mm:ss.SSS`. */
export function toGanttCivilTime(at: GanttInstant, zone: GanttZone): GanttResult<GanttCivilTime> {
    const ms = parseInstant(at);
    if (ms === null) return fail('invalid', [diagnostic('source-invalid', `"${String(at)}" is not an RFC 3339 instant with an explicit offset.`, { category: 'format', path: '$.at' })]);
    if (!isValidZone(zone)) return fail('invalid', [invalidZone(zone)]);
    return ok(formatCivilMs(instantToCivilMs(ms, zone)));
}

export const invalidZone = (zone: unknown, path = '$.zone') => diagnostic('invalid-zone', `"${String(zone)}" is not a valid IANA timezone.`, { category: 'format', path });

function offsetToMs(offset: string): number | null {
    const match = /^([+-])(\d{2}):(\d{2})$/.exec(offset);
    if (!match || Number(match[2]) > 23 || Number(match[3]) > 59) return null;
    return (match[1] === '-' ? -1 : 1) * (Number(match[2]) * MS_HOUR + Number(match[3]) * MS_MINUTE);
}

export interface CivilCandidate {
    at: GanttInstant;
    choice: GanttCivilChoice;
    /** Wall-clock offset label at the instant, such as `GMT+2`. */
    label: string;
}

const offsetLabel = (offsetMs: number): string => {
    if (offsetMs === 0) return 'GMT';
    const sign = offsetMs < 0 ? '-' : '+';
    const abs = Math.abs(offsetMs);
    const hours = Math.floor(abs / MS_HOUR);
    const minutes = Math.floor((abs % MS_HOUR) / MS_MINUTE);
    return `GMT${sign}${hours}${minutes ? `:${pad(minutes)}` : ''}`;
};

/** The choices a civil time needs: two for an overlap, two for a gap, none when it is unambiguous. */
export function civilChoices(civil: GanttCivilTime, zone: GanttZone): readonly CivilCandidate[] {
    const civilMs = parseCivilTime(civil);
    if (civilMs === null || !isValidZone(zone)) return [];
    const found = civilInstants(civilMs, zone);
    if (found.length === 1) return [];
    const pairs = found.length === 2 ? found : gapInstants(civilMs, zone);
    if (pairs[0] === pairs[1]) return [];
    return [
        { at: formatInstant(pairs[0]), choice: { occurrence: 'earlier' }, label: offsetLabel(civilMs - pairs[0]) },
        { at: formatInstant(pairs[1]), choice: { occurrence: 'later' }, label: offsetLabel(civilMs - pairs[1]) }
    ];
}

/** Resolves a wall time in `zone` to an instant. Without `choice`, a gap or an overlap fails with a `choose-civil-time` recovery. */
export function fromGanttCivilTime(civil: GanttCivilTime, zone: GanttZone, choice?: GanttCivilChoice): GanttResult<GanttInstant> {
    const civilMs = parseCivilTime(civil);
    if (civilMs === null) return fail('invalid', [diagnostic('source-invalid', `"${String(civil)}" is not a civil time of the form YYYY-MM-DDTHH:mm[:ss[.SSS]].`, { category: 'format', path: '$.civil' })]);
    if (!isValidZone(zone)) return fail('invalid', [invalidZone(zone)]);
    const found = civilInstants(civilMs, zone);
    if (found.length === 1) {
        if (choice && 'offset' in choice) {
            const offset = offsetToMs(choice.offset);
            if (offset === null) return fail('invalid', [diagnostic('source-invalid', `"${choice.offset}" is not an offset of the form ±HH:mm.`, { category: 'format', path: '$.choice' })]);
            // An explicit offset on an unambiguous time must agree with the zone: a mismatch would silently move the task.
            if (civilMs - offset !== found[0]) return fail('invalid', [diagnostic('offset-mismatch', `The offset ${choice.offset} does not apply to ${civil} in ${zone}.`, { category: 'format', path: '$.choice' })]);
        }
        return ok(formatInstant(found[0]));
    }
    const gap = found.length === 0;
    const candidates = gap ? gapInstants(civilMs, zone) : found;
    if (!choice) {
        return fail('invalid', [
            diagnostic(gap ? 'nonexistent-civil-time' : 'ambiguous-civil-time', gap ? `${civil} does not occur in ${zone}: the clock skips it.` : `${civil} occurs twice in ${zone}: the clock repeats it.`, {
                category: 'format',
                path: '$.civil',
                recoveries: [{ action: 'edit', id: 'choose-civil-time', label: 'Choose the earlier or later time, or an explicit offset.' }]
            })
        ]);
    }
    if ('occurrence' in choice) return ok(formatInstant(choice.occurrence === 'earlier' ? candidates[0] : candidates[candidates.length - 1]));
    const offset = offsetToMs(choice.offset);
    if (offset === null) return fail('invalid', [diagnostic('source-invalid', `"${choice.offset}" is not an offset of the form ±HH:mm.`, { category: 'format', path: '$.choice' })]);
    const at = civilMs - offset;
    if (!candidates.includes(at)) return fail('invalid', [diagnostic('offset-mismatch', `The offset ${choice.offset} does not apply to ${civil} in ${zone}.`, { category: 'format', path: '$.choice' })]);
    return ok(formatInstant(at));
}
