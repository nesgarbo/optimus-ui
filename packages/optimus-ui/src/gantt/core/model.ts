/**
 * The Gantt document: `createGanttModel` (convenience input to a complete schema 1.0 model), the single normalize-and-validate pass the Store
 * reuses for every candidate, and the native JSON codec (`serializeGanttModel`, `deserializeGanttModel`, `inspectGanttDocument`).
 *
 * One pass does three things at once: it materializes omitted IDs and defaults exactly once (explicit values are never replaced), converts every
 * named quantity to decimal-string seconds with the owning project's conversions, and validates references, enums and ranges. A record that
 * is already canonical comes back as the same object, so unchanged records keep their identity across edits.
 */
import type {
    GanttAssignmentRecord,
    GanttBaselineRecord,
    GanttCalendarRecord,
    GanttDependencyRecord,
    GanttDiagnostic,
    GanttDuration,
    GanttInspection,
    GanttModel,
    GanttModelInput,
    GanttProjectRecord,
    GanttProjectSettings,
    GanttReadonly,
    GanttResourceRecord,
    GanttResult,
    GanttTaskRecord,
    GanttWork,
    Limits
} from '@openng/optimus-ui/types/gantt';
import { rulesOverlap } from './calendar';
import { DECIMAL_ONE, formatDecimal, parseDecimal } from './decimal';
import { diagnostic, fail, isBlocking, ok } from './diagnostics';
import { Conversions, DEFAULT_CONVERSIONS, TIME_UNITS, canonicalDuration, canonicalWork, conversionsOf, quantitySeconds } from './quantity';
import { MS_DAY, formatInstant, isValidZone, parseDate, parseInstant, parseLocalTime } from './time';

export const GANTT_SCHEMA_VERSION = { major: 1 as const, minor: 0 };
export const GANTT_EDIT_VERSION = 1 as const;

type Loose = Record<string, unknown>;

/** Native defaults of a project's settings (hours per day and week, participation, calendars, time zone rules). */
export function defaultProjectSettings(anchor: number): GanttProjectSettings {
    return {
        defaultEffortMode: 'fixed-duration',
        defaultTaskMode: 'auto',
        horizon: { end: formatInstant(anchor + 3650 * MS_DAY), start: formatInstant(anchor - 3650 * MS_DAY) },
        hoursPerDay: '8',
        hoursPerWeek: '40',
        lagCalendar: 'successor',
        participation: 'independent',
        physicalRollup: 'duration-weighted',
        resourceCalendars: 'intersect',
        timezoneRules: { pinned: false, provider: 'host-intl', version: 'host-unspecified' }
    };
}

/** A new random identity (a version 4 UUID). */
export function newId(): string {
    const crypto = (globalThis as { crypto?: Crypto }).crypto;
    if (crypto?.randomUUID) return crypto.randomUUID();
    const bytes = new Uint8Array(16);
    if (crypto?.getRandomValues) crypto.getRandomValues(bytes);
    else for (let index = 0; index < 16; index++) bytes[index] = Math.floor(Math.random() * 256);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const CONTROL = /[\u0000-\u001f\u007f-\u009f]/;

/** A stable, case-sensitive identity: 1 to 256 Unicode code points without control characters. */
export function isGanttId(value: unknown): value is string {
    if (typeof value !== 'string' || CONTROL.test(value)) return false;
    const length = [...value].length;
    return length >= 1 && length <= 256;
}

const isObject = (value: unknown): value is Loose => typeof value === 'object' && value !== null && !Array.isArray(value);

function deepEqual(a: unknown, b: unknown): boolean {
    if (a === b) return true;
    if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
    if (Array.isArray(a)) {
        if (!Array.isArray(b) || a.length !== b.length) return false;
        for (let index = 0; index < a.length; index++) if (!deepEqual(a[index], b[index])) return false;
        return true;
    }
    if (Array.isArray(b)) return false;
    const keysA = Object.keys(a).filter((key) => (a as Loose)[key] !== undefined);
    const keysB = Object.keys(b).filter((key) => (b as Loose)[key] !== undefined);
    if (keysA.length !== keysB.length) return false;
    for (const key of keysA) if (!deepEqual((a as Loose)[key], (b as Loose)[key])) return false;
    return true;
}

/** Returns `original` when `next` has identical content, so unchanged records keep their identity. */
export function stable<T>(original: unknown, next: T): T {
    return original !== undefined && deepEqual(original, next) ? (original as T) : next;
}

/** Deep structural equality of JSON-like values (undefined properties are ignored). */
export const jsonEqual = deepEqual;

class Context {
    readonly diagnostics: GanttDiagnostic[] = [];
    readonly projectConversions = new Map<string, Conversions>();
    readonly projectSettings = new Map<string, GanttProjectSettings>();
    /** Records declared but dropped by their own diagnostics (`calendar:<id>`, `project:<id>`): a dependent reference stays silent instead of cascading. */
    readonly rejected = new Set<string>();
    readonly materialize: boolean;
    constructor(materialize: boolean) {
        this.materialize = materialize;
    }
    error(code: string, message: string, path: string, entities: readonly { id: string; kind: string; projectId?: string }[] = [], category: GanttDiagnostic['category'] = 'structure'): void {
        this.diagnostics.push(diagnostic(code, message, { category, entities, path, recoveries: [{ action: 'edit', id: 'edit-record', label: 'Edit the record.' }] }));
    }
    invalid(message: string, path: string, entities: readonly { id: string; kind: string; projectId?: string }[] = []): void {
        this.error('invalid-input', message, path, entities);
    }
    /** Whether a reference to `projectId` fails only because that project was rejected (or, with no id, because some project was). */
    cascaded(projectId: unknown): boolean {
        if (typeof projectId === 'string') return this.rejected.has(`project:${projectId}`);
        for (const key of this.rejected) if (key.startsWith('project:')) return true;
        return false;
    }
    conversions(projectId: unknown): Conversions {
        return (typeof projectId === 'string' ? this.projectConversions.get(projectId) : undefined) ?? DEFAULT_CONVERSIONS;
    }
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Scalars and quantities
// ---------------------------------------------------------------------------------------------------------------------------------

function instantAt(ctx: Context, value: unknown, path: string, entities: readonly { id: string; kind: string; projectId?: string }[] = []): string | undefined {
    const ms = parseInstant(value);
    if (ms === null) {
        ctx.invalid(`"${String(value)}" is not an RFC 3339 instant with an explicit offset and at most milliseconds.`, path, entities);
        return undefined;
    }
    // A valid instant keeps the exact text the author wrote: explicit values are never replaced.
    return value as string;
}

function decimalAt(ctx: Context, value: unknown, path: string, entities: readonly { id: string; kind: string; projectId?: string }[] = [], range?: { max?: bigint; min?: bigint }): string | undefined {
    const parsed = typeof value === 'number' ? null : parseDecimal(value);
    if (parsed === null || (range?.min !== undefined && parsed < range.min) || (range?.max !== undefined && parsed > range.max)) {
        ctx.invalid(`${JSON.stringify(value)} is not a ${range?.min === 0n && range.max === DECIMAL_ONE ? 'decimal fraction from 0 to 1' : 'supported decimal (at most 30 significant and 9 fractional digits)'}.`, path, entities);
        return undefined;
    }
    return formatDecimal(parsed);
}

function durationAt(ctx: Context, projectId: unknown, value: unknown, path: string, entities: readonly { id: string; kind: string; projectId?: string }[] = [], options: { negative?: boolean } = {}): GanttDuration | undefined {
    if (!isObject(value) || !TIME_UNITS.includes(value['unit'] as never) || (value['basis'] !== undefined && value['basis'] !== 'working' && value['basis'] !== 'elapsed')) {
        ctx.invalid('A duration needs a value, a unit (second, minute, hour, day or week) and an optional basis (working or elapsed).', path, entities);
        return undefined;
    }
    const seconds = quantitySeconds({ basis: value['basis'] as 'working' | 'elapsed' | undefined, unit: value['unit'] as never, value: value['value'] as never }, ctx.conversions(projectId));
    if (seconds === null) {
        ctx.invalid(`${JSON.stringify(value['value'])} is not a supported duration value: use a finite number or an exact decimal string.`, `${path}.value`, entities);
        return undefined;
    }
    if (seconds < 0n && !options.negative) {
        ctx.invalid('A duration cannot be negative.', `${path}.value`, entities);
        return undefined;
    }
    return canonicalDuration(seconds, (value['basis'] as 'working' | 'elapsed' | undefined) ?? 'working');
}

function workAt(ctx: Context, projectId: unknown, value: unknown, path: string, entities: readonly { id: string; kind: string; projectId?: string }[] = []): GanttWork | undefined {
    if (!isObject(value) || !TIME_UNITS.includes(value['unit'] as never)) {
        ctx.invalid('Work needs a value and a unit (second, minute, hour, day or week).', path, entities);
        return undefined;
    }
    const seconds = quantitySeconds({ unit: value['unit'] as never, value: value['value'] as never }, ctx.conversions(projectId));
    if (seconds === null || seconds < 0n) {
        ctx.invalid(`${JSON.stringify(value['value'])} is not a supported work value: use a nonnegative finite number or exact decimal string.`, `${path}.value`, entities);
        return undefined;
    }
    return canonicalWork(seconds);
}

function rangeAt(ctx: Context, value: unknown, path: string, entities: readonly { id: string; kind: string; projectId?: string }[] = []): { end: string; start: string } | undefined {
    if (!isObject(value)) {
        ctx.invalid('A range needs a start and an end instant.', path, entities);
        return undefined;
    }
    const start = instantAt(ctx, value['start'], `${path}.start`, entities);
    const end = instantAt(ctx, value['end'], `${path}.end`, entities);
    if (start === undefined || end === undefined) return undefined;
    if (parseInstant(end)! <= parseInstant(start)!) {
        ctx.invalid('A range must end after it starts.', path, entities);
        return undefined;
    }
    return { end, start };
}

function oneOf<T extends string>(ctx: Context, value: unknown, allowed: readonly T[], path: string, fallback?: T, entities: readonly { id: string; kind: string; projectId?: string }[] = []): T | undefined {
    if (value === undefined && fallback !== undefined) return fallback;
    if (!allowed.includes(value as T)) {
        ctx.invalid(`${JSON.stringify(value)} is not one of ${allowed.map((item) => `"${item}"`).join(', ')}.`, path, entities);
        return undefined;
    }
    return value as T;
}

function idAt(ctx: Context, value: unknown, path: string, kind: string, generate: boolean): string | undefined {
    if (value === undefined && generate && ctx.materialize) return newId();
    if (!isGanttId(value)) {
        ctx.error('invalid-id', 'An ID must be a string of 1 to 256 Unicode code points without control characters.', path, [], 'structure');
        return undefined;
    }
    void kind;
    return value;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Calendars
// ---------------------------------------------------------------------------------------------------------------------------------

function shiftsAt(ctx: Context, shifts: unknown, path: string, entities: readonly { id: string; kind: string }[]): GanttCalendarRecord['week'][number]['shifts'] | undefined {
    if (!Array.isArray(shifts)) {
        ctx.invalid('Shifts must be a list; an empty list closes the day.', path, entities);
        return undefined;
    }
    const out: { end: string; endDay: 0 | 1; start: string }[] = [];
    const spans: { end: number; start: number }[] = [];
    let valid = true;
    shifts.forEach((shift: unknown, index) => {
        const at = `${path}[${index}]`;
        if (!isObject(shift)) {
            ctx.invalid('A shift needs a start, an end and endDay.', at, entities);
            valid = false;
            return;
        }
        const start = parseLocalTime(shift['start']);
        const end = parseLocalTime(shift['end']);
        const endDay = shift['endDay'] === undefined ? 0 : shift['endDay'];
        if (start === null || start >= MS_DAY || end === null || (endDay !== 0 && endDay !== 1)) {
            ctx.invalid('A shift runs from HH:mm:ss[.SSS] to a time on the same (endDay 0) or following (endDay 1) date.', at, entities);
            valid = false;
            return;
        }
        const length = end + (endDay as number) * MS_DAY - start;
        if (length <= 0 || length > MS_DAY) {
            ctx.invalid('A shift must end after it starts and last at most 24 hours.', at, entities);
            valid = false;
            return;
        }
        spans.push({ end: end + (endDay as number) * MS_DAY, start });
        out.push({ end: shift['end'] as string, endDay: endDay as 0 | 1, start: shift['start'] as string });
    });
    const sorted = [...spans].sort((a, b) => a.start - b.start);
    for (let index = 1; index < sorted.length; index++) {
        if (sorted[index].start < sorted[index - 1].end) {
            ctx.invalid('Shifts of one day must not overlap.', path, entities);
            valid = false;
            break;
        }
    }
    return valid ? out : undefined;
}

function weekAt(ctx: Context, week: unknown, path: string, entities: readonly { id: string; kind: string }[]): GanttCalendarRecord['week'] | undefined {
    if (!Array.isArray(week)) {
        ctx.invalid('A week must be a list of weekday rules.', path, entities);
        return undefined;
    }
    const seen = new Set<number>();
    const out: GanttCalendarRecord['week'][number][] = [];
    let valid = true;
    week.forEach((entry: unknown, index) => {
        const at = `${path}[${index}]`;
        if (!isObject(entry) || ![1, 2, 3, 4, 5, 6, 7].includes(entry['day'] as number)) {
            ctx.invalid('A weekday rule needs an ISO day from 1 (Monday) to 7 (Sunday).', at, entities);
            valid = false;
            return;
        }
        if (seen.has(entry['day'] as number)) {
            ctx.invalid(`Weekday ${entry['day']} is defined twice.`, at, entities);
            valid = false;
        }
        seen.add(entry['day'] as number);
        const shifts = shiftsAt(ctx, entry['shifts'], `${at}.shifts`, entities);
        if (!shifts) valid = false;
        else out.push({ day: entry['day'] as 1, shifts });
    });
    return valid ? out : undefined;
}

function ruleAt(ctx: Context, rule: unknown, path: string, entities: readonly { id: string; kind: string }[]): GanttCalendarRecord['overrides'][number]['rule'] | undefined {
    if (!isObject(rule)) {
        ctx.invalid('An override needs a rule.', path, entities);
        return undefined;
    }
    if (rule['kind'] === 'extension') return rule as never;
    const start = parseDate(rule['start']);
    const end = parseDate(rule['end']);
    if (start === null || end === null || end < start) {
        ctx.invalid('A rule needs YYYY-MM-DD start and end dates, and the end cannot precede the start.', path, entities);
        return undefined;
    }
    if (rule['kind'] === 'dates') return { end: rule['end'] as string, kind: 'dates', start: rule['start'] as string };
    if (rule['kind'] === 'weekly') {
        const weekdays = rule['weekdays'];
        if (
            !Number.isInteger(rule['intervalWeeks']) ||
            (rule['intervalWeeks'] as number) < 1 ||
            !Array.isArray(weekdays) ||
            !weekdays.length ||
            weekdays.some((day) => ![1, 2, 3, 4, 5, 6, 7].includes(day)) ||
            new Set(weekdays).size !== weekdays.length
        ) {
            ctx.invalid('A weekly rule needs intervalWeeks of at least 1 and a list of distinct ISO weekdays.', path, entities);
            return undefined;
        }
        return { end: rule['end'] as string, intervalWeeks: rule['intervalWeeks'] as number, kind: 'weekly', start: rule['start'] as string, weekdays: weekdays as number[] };
    }
    if (rule['kind'] === 'yearly') {
        const month = rule['month'] as number;
        const day = rule['day'] as number;
        if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(day) || day < 1 || day > [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1]) {
            ctx.invalid('A yearly rule needs a valid month and day.', path, entities);
            return undefined;
        }
        return { day, end: rule['end'] as string, kind: 'yearly', month, start: rule['start'] as string };
    }
    ctx.invalid(`Unsupported rule kind ${JSON.stringify(rule['kind'])}.`, path, entities);
    return undefined;
}

function normalizeCalendars(ctx: Context, raw: unknown): GanttCalendarRecord[] {
    const out: GanttCalendarRecord[] = [];
    if (raw === undefined) return out;
    if (!Array.isArray(raw)) {
        ctx.invalid('calendars must be a list.', '$.calendars');
        return out;
    }
    const seen = new Set<string>();
    raw.forEach((item: unknown, index) => {
        const path = `$.calendars[${index}]`;
        if (!isObject(item)) return ctx.invalid('A calendar must be an object.', path);
        const id = idAt(ctx, item['id'], `${path}.id`, 'calendar', false);
        if (id === undefined) return;
        const ent = [{ id, kind: 'calendar' }];
        if (seen.has(id)) return ctx.error('duplicate-id', 'Duplicate identity in its declared scope.', `${path}.id`, ent);
        seen.add(id);
        if (typeof item['name'] !== 'string') return ctx.invalid('A calendar needs a name.', `${path}.name`, ent);
        if (!isValidZone(item['zone'])) return ctx.error('invalid-zone', `"${String(item['zone'])}" is not a valid IANA timezone.`, `${path}.zone`, ent, 'format');
        const week = weekAt(ctx, item['week'] ?? [], `${path}.week`, ent);
        const dst = item['dst'] ?? { fold: 'both', gap: 'next-valid' };
        if (!isObject(dst) || dst['fold'] !== 'both' || dst['gap'] !== 'next-valid') return ctx.invalid('The DST policy must be { gap: "next-valid", fold: "both" }.', `${path}.dst`, ent);
        const workweeks: GanttCalendarRecord['workweeks'][number][] = [];
        const workweekIds = new Set<string>();
        let valid = week !== undefined;
        (Array.isArray(item['workweeks']) ? item['workweeks'] : item['workweeks'] === undefined ? [] : null)?.forEach((entry: unknown, position: number) => {
            const at = `${path}.workweeks[${position}]`;
            if (!isObject(entry) || !isGanttId(entry['id'])) {
                valid = false;
                return ctx.invalid('A workweek needs an id, start and end dates, a priority and a week.', at, ent);
            }
            if (workweekIds.has(entry['id'])) {
                valid = false;
                return ctx.error('duplicate-id', 'Duplicate identity in its declared scope.', at, ent);
            }
            workweekIds.add(entry['id']);
            const start = parseDate(entry['start']);
            const end = parseDate(entry['end']);
            if (start === null || end === null || end < start || !Number.isInteger(entry['priority'])) {
                valid = false;
                return ctx.invalid('A workweek needs YYYY-MM-DD start and end dates (end not before start) and an integer priority.', at, ent);
            }
            const entryWeek = weekAt(ctx, entry['week'], `${at}.week`, ent);
            if (!entryWeek) valid = false;
            else workweeks.push({ end: entry['end'] as string, id: entry['id'], priority: entry['priority'] as number, start: entry['start'] as string, week: entryWeek });
        });
        if (!Array.isArray(item['workweeks'] ?? [])) {
            valid = false;
            ctx.invalid('workweeks must be a list.', `${path}.workweeks`, ent);
        }
        for (let a = 0; a < workweeks.length; a++) {
            for (let b = a + 1; b < workweeks.length; b++) {
                if (workweeks[a].priority === workweeks[b].priority && parseDate(workweeks[a].start)! <= parseDate(workweeks[b].end)! && parseDate(workweeks[b].start)! <= parseDate(workweeks[a].end)!) {
                    valid = false;
                    ctx.error('calendar-overlap', 'Equal-priority workweeks overlap.', `${path}.workweeks`, ent);
                }
            }
        }
        const overrides: GanttCalendarRecord['overrides'][number][] = [];
        const overrideIds = new Set<string>();
        (Array.isArray(item['overrides']) ? item['overrides'] : item['overrides'] === undefined ? [] : null)?.forEach((entry: unknown, position: number) => {
            const at = `${path}.overrides[${position}]`;
            if (!isObject(entry) || !isGanttId(entry['id']) || !Number.isInteger(entry['priority'])) {
                valid = false;
                return ctx.invalid('An override needs an id, an integer priority, a reason, a rule and shifts.', at, ent);
            }
            if (overrideIds.has(entry['id'])) {
                valid = false;
                return ctx.error('duplicate-id', 'Duplicate identity in its declared scope.', at, ent);
            }
            overrideIds.add(entry['id']);
            const rule = ruleAt(ctx, entry['rule'], `${at}.rule`, ent);
            const shifts = shiftsAt(ctx, entry['shifts'] ?? [], `${at}.shifts`, ent);
            if (!rule || !shifts) valid = false;
            else overrides.push({ id: entry['id'], priority: entry['priority'] as number, reason: typeof entry['reason'] === 'string' ? entry['reason'] : '', rule, shifts });
        });
        if (!Array.isArray(item['overrides'] ?? [])) {
            valid = false;
            ctx.invalid('overrides must be a list.', `${path}.overrides`, ent);
        }
        for (let a = 0; a < overrides.length; a++) {
            for (let b = a + 1; b < overrides.length; b++) {
                if (overrides[a].priority === overrides[b].priority && rulesOverlap(overrides[a].rule, overrides[b].rule)) {
                    valid = false;
                    ctx.error('calendar-overlap', 'Equal-priority applicable calendar rules overlap.', `${path}.overrides`, ent);
                }
            }
        }
        if (!valid) {
            ctx.rejected.add(`calendar:${id}`);
            return;
        }
        const record: GanttCalendarRecord = { dst: { fold: 'both', gap: 'next-valid' }, id, name: item['name'], overrides, week: week!, workweeks, zone: item['zone'] };
        if (item['baseId'] !== undefined) (record as { baseId?: string }).baseId = item['baseId'] as string;
        out.push(stable(item, record));
    });
    // Inheritance: every base exists and the chain is acyclic.
    const ids = new Map(out.map((calendar) => [calendar.id, calendar]));
    for (const calendar of out) {
        if (calendar.baseId === undefined) continue;
        if (!ids.has(calendar.baseId)) ctx.error('invalid-reference', `Calendar "${calendar.id}" inherits unknown calendar "${calendar.baseId}".`, '$.calendars', [{ id: calendar.id, kind: 'calendar' }]);
        else {
            const seen = new Set<string>([calendar.id]);
            for (let current = ids.get(calendar.baseId); current; current = current.baseId ? ids.get(current.baseId) : undefined) {
                if (seen.has(current.id)) {
                    ctx.error('calendar-cycle', `Calendar "${calendar.id}" inherits itself through "${current.id}".`, '$.calendars', [{ id: calendar.id, kind: 'calendar' }]);
                    break;
                }
                seen.add(current.id);
            }
        }
    }
    return out;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------------------------------------------------------------

function normalizeSettings(ctx: Context, raw: unknown, anchor: number, path: string, entities: readonly { id: string; kind: string }[]): GanttProjectSettings | undefined {
    const defaults = defaultProjectSettings(anchor);
    const input = isObject(raw) ? raw : {};
    if (raw !== undefined && !isObject(raw)) {
        ctx.invalid('settings must be an object.', path, entities);
        return undefined;
    }
    const before = ctx.diagnostics.length;
    const merged = (ctx.materialize ? { ...defaults, ...definedOnly(input) } : input) as Loose;
    const hoursPerDay = decimalAt(ctx, merged['hoursPerDay'], `${path}.hoursPerDay`, entities, { min: 1n });
    const hoursPerWeek = decimalAt(ctx, merged['hoursPerWeek'], `${path}.hoursPerWeek`, entities, { min: 1n });
    const hoursPerMonth = merged['hoursPerMonth'] === undefined ? undefined : decimalAt(ctx, merged['hoursPerMonth'], `${path}.hoursPerMonth`, entities, { min: 1n });
    if (hoursPerDay !== undefined && parseDecimal(hoursPerDay)! > 24n * DECIMAL_ONE) ctx.invalid('hoursPerDay cannot exceed 24.', `${path}.hoursPerDay`, entities);
    const horizon = rangeAt(ctx, merged['horizon'], `${path}.horizon`, entities);
    const rules = merged['timezoneRules'];
    if (!isObject(rules) || typeof rules['provider'] !== 'string' || typeof rules['version'] !== 'string' || typeof rules['pinned'] !== 'boolean')
        ctx.invalid('timezoneRules needs a provider, a version and a pinned flag.', `${path}.timezoneRules`, entities);
    const settings: GanttProjectSettings = {
        defaultEffortMode: oneOf(ctx, merged['defaultEffortMode'], ['fixed-duration', 'fixed-work', 'fixed-units'], `${path}.defaultEffortMode`, undefined, entities)!,
        defaultTaskMode: oneOf(ctx, merged['defaultTaskMode'], ['auto', 'manual'], `${path}.defaultTaskMode`, undefined, entities)!,
        horizon: horizon!,
        hoursPerDay: hoursPerDay!,
        hoursPerWeek: hoursPerWeek!,
        lagCalendar: oneOf(ctx, merged['lagCalendar'], ['successor', 'predecessor', 'project'], `${path}.lagCalendar`, undefined, entities)!,
        participation: oneOf(ctx, merged['participation'], ['independent', 'crew'], `${path}.participation`, undefined, entities)!,
        physicalRollup: oneOf(ctx, merged['physicalRollup'], ['none', 'duration-weighted'], `${path}.physicalRollup`, undefined, entities)!,
        resourceCalendars: oneOf(ctx, merged['resourceCalendars'], ['intersect', 'bypass'], `${path}.resourceCalendars`, undefined, entities)!,
        timezoneRules: rules as GanttProjectSettings['timezoneRules']
    };
    if (hoursPerMonth !== undefined) settings.hoursPerMonth = hoursPerMonth;
    return ctx.diagnostics.length > before ? undefined : settings;
}

function definedOnly(value: Loose): Loose {
    const out: Loose = {};
    for (const [key, item] of Object.entries(value)) if (item !== undefined) out[key] = item;
    return out;
}

/** The built-in `standard` calendar: Monday to Friday, one continuous 08:00 to 17:00 shift (nine working hours a day), weekends closed. */
export function standardCalendar(zone: string): GanttCalendarRecord {
    return {
        dst: { fold: 'both', gap: 'next-valid' },
        id: 'standard',
        name: 'Standard',
        overrides: [],
        week: ([1, 2, 3, 4, 5, 6, 7] as const).map((day) => ({ day, shifts: day <= 5 ? [{ end: '17:00:00', endDay: 0 as const, start: '08:00:00' }] : [] })),
        workweeks: [],
        zone
    } as GanttCalendarRecord;
}

function isStandardCalendar(calendar: GanttCalendarRecord, zone: string): boolean {
    if (calendar.name !== 'Standard' || calendar.zone !== zone || calendar.baseId !== undefined || calendar.workweeks.length || calendar.overrides.length || calendar.dst.gap !== 'next-valid' || calendar.dst.fold !== 'both') return false;
    return standardCalendar(zone).week.every((expected) => {
        const found = calendar.week.find((entry) => entry.day === expected.day);
        if (expected.shifts.length === 0) return !found || found.shifts.length === 0;
        return found?.shifts.length === 1 && found.shifts[0].start.replace(/\.0+$/, '') === '08:00:00' && found.shifts[0].end.replace(/\.0+$/, '') === '17:00:00' && found.shifts[0].endDay === 0;
    });
}

function normalizeProjects(ctx: Context, raw: unknown, calendars: GanttCalendarRecord[], calendarsGiven: boolean): GanttProjectRecord[] {
    const out: GanttProjectRecord[] = [];
    if (!Array.isArray(raw) || raw.length === 0) {
        ctx.invalid('A model needs at least one project.', '$.projects');
        return out;
    }
    const seen = new Set<string>();
    raw.forEach((item: unknown, index) => {
        const path = `$.projects[${index}]`;
        if (!isObject(item)) return ctx.invalid('A project must be an object.', path);
        const id = idAt(ctx, item['id'], `${path}.id`, 'project', false);
        if (id === undefined) return;
        const ent = [{ id, kind: 'project' }];
        if (seen.has(id)) return ctx.error('duplicate-id', 'Duplicate identity in its declared scope.', `${path}.id`, ent);
        seen.add(id);
        if (typeof item['name'] !== 'string') return ctx.invalid('A project needs a name.', `${path}.name`, ent);
        if (!isValidZone(item['zone'])) return ctx.error('invalid-zone', `"${String(item['zone'])}" is not a valid IANA timezone.`, `${path}.zone`, ent, 'format');
        const anchor = instantAt(ctx, item['anchor'], `${path}.anchor`, ent);
        if (anchor === undefined) return;
        const settings = normalizeSettings(ctx, item['settings'], parseInstant(anchor)!, `${path}.settings`, ent);
        if (!settings) return;
        let calendarId = item['calendarId'] as string | undefined;
        if (calendarId === undefined && ctx.materialize) {
            // The original synthesizes `standard` (Monday to Friday, one continuous 08:00 to 17:00 shift in the project zone) when the model supplies no
            // calendars at all, and otherwise demands a compatible `standard` calendar in the project zone.
            if (!calendarsGiven && !calendars.some((calendar) => calendar.id === 'standard')) calendars.push(standardCalendar(item['zone']));
            const standard = calendars.find((calendar) => calendar.id === 'standard');
            if (!standard || !isStandardCalendar(standard, item['zone'])) {
                return ctx.error('invalid-reference', 'Omitted calendarId requires a compatible standard calendar in the project zone. Supply distinct calendars and explicit IDs for multiple zones.', `${path}.calendarId`, ent);
            }
            calendarId = 'standard';
        }
        if (typeof calendarId === 'string' && ctx.rejected.has(`calendar:${calendarId}`)) return;
        if (typeof calendarId !== 'string' || !calendars.some((calendar) => calendar.id === calendarId)) return ctx.error('invalid-reference', `Project "${id}" uses unknown calendar "${String(calendarId)}".`, `${path}.calendarId`, ent);
        const direction = oneOf(ctx, item['direction'], ['forward', 'backward'], `${path}.direction`, ctx.materialize ? 'forward' : undefined, ent);
        const record: GanttProjectRecord = { anchor, calendarId, direction: direction!, id, name: item['name'], settings, zone: item['zone'] };
        if (item['businessId'] !== undefined) record.businessId = item['businessId'] as string;
        if (item['analysisStart'] !== undefined) record.analysisStart = instantAt(ctx, item['analysisStart'], `${path}.analysisStart`, ent);
        if (item['statusDate'] !== undefined) record.statusDate = instantAt(ctx, item['statusDate'], `${path}.statusDate`, ent);
        if (item['target'] !== undefined) {
            const target = item['target'];
            const at = isObject(target) ? instantAt(ctx, target['at'], `${path}.target.at`, ent) : undefined;
            if (!isObject(target) || at === undefined || (target['binding'] !== 'soft' && target['binding'] !== 'hard')) ctx.invalid('A target needs an instant and a binding (soft or hard).', `${path}.target`, ent);
            else record.target = { at, binding: target['binding'] };
        }
        ctx.projectConversions.set(id, conversionsOf(settings));
        ctx.projectSettings.set(id, settings);
        out.push(stable(item, record));
    });
    for (const item of raw) if (isObject(item) && typeof item['id'] === 'string' && !out.some((project) => project.id === item['id'])) ctx.rejected.add(`project:${item['id']}`);
    return out;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Resources, tasks, dependencies and assignments
// ---------------------------------------------------------------------------------------------------------------------------------

function normalizeResources(ctx: Context, raw: unknown, calendarIds: ReadonlySet<string>, projectIds: ReadonlySet<string>): GanttResourceRecord[] {
    const out: GanttResourceRecord[] = [];
    if (raw === undefined) return out;
    if (!Array.isArray(raw)) {
        ctx.invalid('resources must be a list.', '$.resources');
        return out;
    }
    const seen = new Set<string>();
    raw.forEach((item: unknown, index) => {
        const path = `$.resources[${index}]`;
        if (!isObject(item)) return ctx.invalid('A resource must be an object.', path);
        const id = idAt(ctx, item['id'], `${path}.id`, 'resource', false);
        if (id === undefined) return;
        const ent = [{ id, kind: 'resource' }];
        const scope = item['scope'] === undefined && ctx.materialize ? { kind: 'document' } : item['scope'];
        if (isObject(scope) && scope['kind'] === 'project' && ctx.cascaded(scope['projectId'])) return;
        if (!isObject(scope) || (scope['kind'] !== 'document' && scope['kind'] !== 'project') || (scope['kind'] === 'project' && !projectIds.has(scope['projectId'] as string))) {
            return ctx.error('invalid-reference', 'A resource scope is the document or an existing project.', `${path}.scope`, ent);
        }
        const key = `${scope['kind'] === 'project' ? scope['projectId'] : ''}\u0000${id}`;
        if (seen.has(key)) return ctx.error('duplicate-id', 'Duplicate identity in its declared scope.', `${path}.id`, ent);
        seen.add(key);
        if (typeof item['name'] !== 'string') return ctx.invalid('A resource needs a name.', `${path}.name`, ent);
        const kind = oneOf(ctx, item['kind'], ['work', 'material', 'cost', 'extension'], `${path}.kind`, ctx.materialize ? 'work' : undefined, ent);
        if (!kind) return;
        const record: GanttResourceRecord = { id, kind, name: item['name'], scope: scope as never };
        if (item['calendarId'] !== undefined) {
            if (!calendarIds.has(item['calendarId'] as string)) return ctx.error('invalid-reference', `Resource "${id}" uses unknown calendar "${String(item['calendarId'])}".`, `${path}.calendarId`, ent);
            record.calendarId = item['calendarId'] as string;
        }
        if (item['zone'] !== undefined) {
            if (!isValidZone(item['zone'])) return ctx.error('invalid-zone', `"${String(item['zone'])}" is not a valid IANA timezone.`, `${path}.zone`, ent, 'format');
            record.zone = item['zone'];
        }
        if (item['businessId'] !== undefined) record.businessId = item['businessId'] as string;
        if (item['group'] !== undefined) record.group = item['group'] as string;
        if (item['materialUnit'] !== undefined) record.materialUnit = item['materialUnit'] as string;
        if (item['extension'] !== undefined) record.extension = item['extension'] as never;
        if (item['rateTableIds'] !== undefined) record.rateTableIds = item['rateTableIds'] as string[];
        const capacity = item['capacity'] === undefined && ctx.materialize && kind === 'work' ? { defaultUnits: '1', periods: [] } : item['capacity'];
        if (capacity !== undefined) {
            if (!isObject(capacity) || !Array.isArray(capacity['periods'])) return ctx.invalid('capacity needs defaultUnits and a list of periods.', `${path}.capacity`, ent);
            const defaultUnits = decimalAt(ctx, capacity['defaultUnits'], `${path}.capacity.defaultUnits`, ent, { min: 0n });
            const periods: { range: { end: string; start: string }; units: string }[] = [];
            const before = ctx.diagnostics.length;
            capacity['periods'].forEach((period: unknown, position: number) => {
                const at = `${path}.capacity.periods[${position}]`;
                if (!isObject(period)) return ctx.invalid('A capacity period needs a range and units.', at, ent);
                const range = rangeAt(ctx, period['range'], `${at}.range`, ent);
                const units = decimalAt(ctx, period['units'], `${at}.units`, ent, { min: 0n });
                if (range && units !== undefined) periods.push({ range, units });
            });
            const sorted = [...periods].sort((a, b) => parseInstant(a.range.start)! - parseInstant(b.range.start)!);
            for (let position = 1; position < sorted.length; position++)
                if (parseInstant(sorted[position].range.start)! < parseInstant(sorted[position - 1].range.end)!) ctx.invalid('Capacity periods must not overlap.', `${path}.capacity.periods`, ent);
            if (ctx.diagnostics.length > before || defaultUnits === undefined) return;
            record.capacity = { defaultUnits, periods };
        }
        out.push(stable(item, record));
    });
    return out;
}

const CONSTRAINT_AT = ['must-start', 'must-finish', 'start-not-before', 'start-not-after', 'finish-not-before', 'finish-not-after'];

function extensionAt(ctx: Context, value: unknown, path: string, entities: readonly { id: string; kind: string }[]): unknown {
    if (!isObject(value) || typeof value['namespace'] !== 'string' || !Number.isInteger(value['version']) || typeof value['requiredForCalculation'] !== 'boolean' || !('data' in value)) {
        ctx.invalid('An extension needs a namespace, an integer version, requiredForCalculation and data.', path, entities);
        return undefined;
    }
    return value;
}

function quantityList<T>(items: unknown, path: string, ctx: Context, each: (item: unknown, at: string) => T | undefined): T[] | undefined {
    if (!Array.isArray(items)) {
        ctx.invalid('A list is required.', path);
        return undefined;
    }
    const out: T[] = [];
    let valid = true;
    items.forEach((item, index) => {
        const value = each(item, `${path}[${index}]`);
        if (value === undefined) valid = false;
        else out.push(value);
    });
    return valid ? out : undefined;
}

function normalizeActuals(ctx: Context, projectId: string, raw: unknown, path: string, ent: readonly { id: string; kind: string; projectId?: string }[]): GanttTaskRecord['actuals'] | undefined {
    if (!isObject(raw)) {
        ctx.invalid('actuals must be an object.', path, ent);
        return undefined;
    }
    const before = ctx.diagnostics.length;
    const out: NonNullable<GanttTaskRecord['actuals']> = { segments: [] };
    if (raw['start'] !== undefined) out.start = instantAt(ctx, raw['start'], `${path}.start`, ent);
    if (raw['finish'] !== undefined) out.finish = instantAt(ctx, raw['finish'], `${path}.finish`, ent);
    if (raw['duration'] !== undefined) out.duration = durationAt(ctx, projectId, raw['duration'], `${path}.duration`, ent);
    if (raw['remainingDuration'] !== undefined) out.remainingDuration = durationAt(ctx, projectId, raw['remainingDuration'], `${path}.remainingDuration`, ent);
    if (raw['work'] !== undefined) out.work = workAt(ctx, projectId, raw['work'], `${path}.work`, ent);
    if (raw['remainingWork'] !== undefined) out.remainingWork = workAt(ctx, projectId, raw['remainingWork'], `${path}.remainingWork`, ent);
    const segments = quantityList(raw['segments'] ?? [], `${path}.segments`, ctx, (segment, at) => {
        if (!isObject(segment) || !isGanttId(segment['id']) || typeof segment['protected'] !== 'boolean') {
            ctx.invalid('An actual segment needs an id, a range and a protected flag.', at, ent);
            return undefined;
        }
        const range = rangeAt(ctx, segment['range'], `${at}.range`, ent);
        const work = segment['work'] === undefined ? undefined : workAt(ctx, projectId, segment['work'], `${at}.work`, ent);
        if (!range || (segment['work'] !== undefined && !work)) return undefined;
        const value: { id: string; protected: boolean; range: { end: string; start: string }; work?: GanttWork } = { id: segment['id'], protected: segment['protected'], range };
        if (work) value.work = work;
        return value;
    });
    if (segments) out.segments = segments;
    if (out.start !== undefined && out.finish !== undefined && parseInstant(out.finish)! < parseInstant(out.start)!) ctx.invalid('The actual finish cannot precede the actual start.', `${path}`, ent);
    return ctx.diagnostics.length > before ? undefined : out;
}

function normalizeSegments(ctx: Context, projectId: string, raw: unknown, path: string, ent: readonly { id: string; kind: string; projectId?: string }[]): GanttTaskRecord['segments'] | undefined {
    const list = quantityList(raw ?? [], path, ctx, (segment, at) => {
        if (!isObject(segment) || !isGanttId(segment['id'])) {
            ctx.invalid('A segment needs an id and a duration.', at, ent);
            return undefined;
        }
        const duration = durationAt(ctx, projectId, segment['duration'], `${at}.duration`, ent);
        if (!duration) return undefined;
        const out: GanttTaskRecord['segments'][number] = {
            duration,
            id: segment['id'],
            locked: segment['locked'] === undefined ? false : (segment['locked'] as boolean),
            order: Number.isInteger(segment['order']) ? (segment['order'] as number) : 0,
            origin: (segment['origin'] as never) ?? { kind: 'authored' }
        };
        if (segment['start'] !== undefined) (out as { start?: string }).start = instantAt(ctx, segment['start'], `${at}.start`, ent);
        if (segment['finish'] !== undefined) (out as { finish?: string }).finish = instantAt(ctx, segment['finish'], `${at}.finish`, ent);
        return out;
    });
    if (!list) return undefined;
    const ids = new Set<string>();
    for (const segment of list) {
        if (ids.has(segment.id)) {
            ctx.invalid(`Segment "${segment.id}" is defined twice.`, path, ent);
            return undefined;
        }
        ids.add(segment.id);
    }
    return list.map((segment, index) => (raw && Array.isArray(raw) && isObject(raw[index]) && (raw[index] as Loose)['order'] === undefined ? { ...segment, order: index } : segment));
}

function normalizeTasks(
    ctx: Context,
    raw: unknown,
    projects: GanttProjectRecord[],
    calendarIds: ReadonlySet<string>,
    customFields: readonly { id: string; namespace: string; name: string; owner: string; required: boolean; valueType: string }[]
): GanttTaskRecord[] {
    const out: GanttTaskRecord[] = [];
    if (raw === undefined) return out;
    if (!Array.isArray(raw)) {
        ctx.invalid('tasks must be a list.', '$.tasks');
        return out;
    }
    const projectIds = new Set(projects.map((project) => project.id));
    const seen = new Set<string>();
    const orderCounters = new Map<string, number>();
    const explicitOrders = new Map<string, Set<number>>();
    // First pass: collect the explicit orders per sibling group so materialized orders skip them.
    for (const item of raw) {
        if (!isObject(item) || !Number.isInteger(item['order'])) continue;
        const projectId = (item['projectId'] ?? (projects.length === 1 ? projects[0].id : '')) as string;
        const group = `${projectId}\u0000${(item['parentId'] ?? null) as string | null}`;
        if (!explicitOrders.has(group)) explicitOrders.set(group, new Set());
        explicitOrders.get(group)!.add(item['order'] as number);
    }
    raw.forEach((item: unknown, index) => {
        const path = `$.tasks[${index}]`;
        if (!isObject(item)) return ctx.invalid('A task must be an object.', path);
        const loose = definedOnly(item);
        const id = idAt(ctx, loose['id'], `${path}.id`, 'task', true);
        if (id === undefined) return;
        let projectId = loose['projectId'];
        if (projectId === undefined && ctx.materialize && projects.length === 1) projectId = projects[0].id;
        if (ctx.cascaded(projectId)) return;
        if (typeof projectId !== 'string' || !projectIds.has(projectId)) return ctx.error('invalid-reference', `Task "${id}" belongs to unknown project "${String(projectId)}".`, `${path}.projectId`, [{ id, kind: 'task' }]);
        const ent = [{ id, kind: 'task', projectId }];
        const key = `${projectId}\u0000${id}`;
        if (seen.has(key)) return ctx.error('duplicate-id', 'Duplicate identity in its declared scope.', `${path}.id`, ent);
        seen.add(key);
        if (typeof loose['name'] !== 'string') return ctx.invalid('A task needs a name.', `${path}.name`, ent);
        const settings = ctx.projectSettings.get(projectId)!;
        const before = ctx.diagnostics.length;
        const kind = oneOf(ctx, loose['kind'], ['task', 'summary', 'milestone', 'extension'], `${path}.kind`, ctx.materialize ? 'task' : undefined, ent);
        const mode = oneOf(ctx, loose['mode'], ['auto', 'manual'], `${path}.mode`, ctx.materialize ? settings.defaultTaskMode : undefined, ent);
        const effortMode = oneOf(ctx, loose['effortMode'], ['fixed-duration', 'fixed-work', 'fixed-units'], `${path}.effortMode`, ctx.materialize ? settings.defaultEffortMode : undefined, ent);
        const placement = oneOf(ctx, loose['placement'], ['scheduled', 'unscheduled'], `${path}.placement`, ctx.materialize ? 'scheduled' : undefined, ent);
        const parentId = loose['parentId'] === undefined ? (ctx.materialize ? null : undefined) : loose['parentId'];
        if (parentId !== null && typeof parentId !== 'string') ctx.invalid('parentId must be a task ID or null.', `${path}.parentId`, ent);
        const active = loose['active'] === undefined ? (ctx.materialize ? true : undefined) : loose['active'];
        if (typeof active !== 'boolean') ctx.invalid('active must be true or false.', `${path}.active`, ent);
        const priority = loose['priority'] === undefined ? (ctx.materialize ? 500 : undefined) : loose['priority'];
        if (!Number.isInteger(priority) || (priority as number) < 0 || (priority as number) > 1000) ctx.invalid('priority must be an integer from 0 to 1000.', `${path}.priority`, ent);
        let constraint = loose['constraint'] ?? (ctx.materialize ? { kind: 'asap' } : undefined);
        if (!isObject(constraint)) ctx.invalid('A task needs a constraint.', `${path}.constraint`, ent);
        else if (constraint['kind'] === 'asap' || constraint['kind'] === 'alap') constraint = { kind: constraint['kind'] };
        else if (CONSTRAINT_AT.includes(constraint['kind'] as string)) {
            const at = instantAt(ctx, constraint['at'], `${path}.constraint.at`, ent);
            constraint = { at, kind: constraint['kind'] };
        } else if (constraint['kind'] === 'extension') {
            if (!extensionAt(ctx, constraint['value'], `${path}.constraint.value`, ent)) constraint = undefined;
        } else ctx.invalid(`Unsupported constraint kind ${JSON.stringify(constraint['kind'])}.`, `${path}.constraint.kind`, ent);
        if (before !== ctx.diagnostics.length) return;
        const group = `${projectId}\u0000${(parentId ?? null) as string | null}`;
        let order = loose['order'];
        if (order === undefined) {
            const used = explicitOrders.get(group) ?? new Set<number>();
            let next = orderCounters.get(group) ?? 0;
            while (used.has(next)) next++;
            order = next;
            orderCounters.set(group, next + 1);
        }
        if (!Number.isInteger(order) || (order as number) < 0) return ctx.invalid('order must be a nonnegative integer.', `${path}.order`, ent);
        const record: GanttTaskRecord = {
            active: active as boolean,
            constraint: constraint as never,
            effortMode: effortMode!,
            id,
            kind: kind!,
            mode: mode!,
            name: loose['name'] as string,
            order: order as number,
            parentId: parentId as string | null,
            placement: placement!,
            priority: priority as number,
            projectId,
            segments: []
        };
        if (loose['businessId'] !== undefined) record.businessId = loose['businessId'] as string;
        if (loose['wbs'] !== undefined) record.wbs = loose['wbs'] as string;
        if (loose['calendarId'] !== undefined) {
            if (!calendarIds.has(loose['calendarId'] as string)) return ctx.error('invalid-reference', `Task "${id}" uses unknown calendar "${String(loose['calendarId'])}".`, `${path}.calendarId`, ent);
            record.calendarId = loose['calendarId'] as string;
        }
        if (loose['participation'] !== undefined) record.participation = oneOf(ctx, loose['participation'], ['independent', 'crew'], `${path}.participation`, undefined, ent);
        if (loose['resourceCalendars'] !== undefined) record.resourceCalendars = oneOf(ctx, loose['resourceCalendars'], ['intersect', 'bypass'], `${path}.resourceCalendars`, undefined, ent);
        if (loose['extension'] !== undefined) record.extension = extensionAt(ctx, loose['extension'], `${path}.extension`, ent) as never;
        if (loose['duration'] !== undefined) record.duration = durationAt(ctx, projectId, loose['duration'], `${path}.duration`, ent);
        else if (ctx.materialize && kind === 'milestone') record.duration = canonicalDuration(0n, 'working');
        if (loose['work'] !== undefined) record.work = workAt(ctx, projectId, loose['work'], `${path}.work`, ent);
        if (loose['start'] !== undefined) record.start = instantAt(ctx, loose['start'], `${path}.start`, ent);
        if (loose['finish'] !== undefined) record.finish = instantAt(ctx, loose['finish'], `${path}.finish`, ent);
        if (loose['deadline'] !== undefined) record.deadline = instantAt(ctx, loose['deadline'], `${path}.deadline`, ent);
        if (record.start !== undefined && record.finish !== undefined && parseInstant(record.finish)! < parseInstant(record.start)!) ctx.invalid('The task finish cannot precede its start.', '$.dates', ent);
        if (kind === 'milestone' && record.duration !== undefined && parseDecimal(record.duration.value) !== 0n) ctx.invalid('A milestone has zero duration.', `${path}.duration`, ent);
        if (loose['completion'] !== undefined) {
            const completion = loose['completion'];
            if (!isObject(completion)) ctx.invalid('completion must be an object of fractions from 0 to 1.', `${path}.completion`, ent);
            else {
                const value: NonNullable<GanttTaskRecord['completion']> = {};
                for (const field of ['duration', 'work', 'physical'] as const) {
                    if (completion[field] !== undefined) value[field] = decimalAt(ctx, completion[field], `${path}.completion.${field}`, ent, { max: DECIMAL_ONE, min: 0n });
                }
                record.completion = value;
            }
        }
        if (loose['actuals'] !== undefined) record.actuals = normalizeActuals(ctx, projectId, loose['actuals'], `${path}.actuals`, ent);
        const segments = normalizeSegments(ctx, projectId, loose['segments'], `${path}.segments`, ent);
        if (segments) record.segments = segments;
        if (loose['data'] !== undefined) {
            const data = loose['data'];
            if (!isObject(data)) ctx.invalid('data must be an object keyed by namespace:name.', `${path}.data`, ent);
            else {
                for (const [field, value] of Object.entries(data)) {
                    const declared = customFields.find((custom) => `${custom.namespace}:${custom.name}` === field && custom.owner === 'task');
                    if (!declared) ctx.error('unknown-custom-field', `Task "${id}" uses custom field "${field}", which is not declared for tasks.`, `${path}.data.${field}`, ent);
                    else if (!customValueFits(declared.valueType, value)) ctx.invalid(`Custom field "${field}" expects a ${declared.valueType} value.`, `${path}.data.${field}`, ent);
                }
                record.data = data as never;
            }
        }
        for (const field of customFields) {
            if (field.required && field.owner === 'task' && (record.data === undefined || (record.data as Loose)[`${field.namespace}:${field.name}`] === undefined))
                ctx.error('custom-field-required', `Task "${id}" needs the required custom field "${field.namespace}:${field.name}".`, `${path}.data`, ent);
        }
        out.push(stable(item, record));
    });
    // Hierarchy.
    const byKey = new Map(out.map((task) => [`${task.projectId}\u0000${task.id}`, task]));
    const siblingOrders = new Map<string, Set<number>>();
    for (const task of out) {
        const ent = [{ id: task.id, kind: 'task', projectId: task.projectId }];
        if (task.parentId !== null) {
            const parent = byKey.get(`${task.projectId}\u0000${task.parentId}`);
            if (!parent) ctx.error('invalid-reference', `Task "${task.id}" has unknown parent "${task.parentId}" in project "${task.projectId}".`, '$.tasks', ent);
            else if (parent.kind !== 'summary') ctx.error('invalid-parent-kind', 'A task parent must be a summary.', '$.tasks', ent);
            else {
                const trail = new Set([task.id]);
                for (let current: GanttTaskRecord | undefined = parent; current; current = current.parentId === null ? undefined : byKey.get(`${task.projectId}\u0000${current.parentId}`)) {
                    if (trail.has(current.id)) {
                        ctx.error('hierarchy-cycle', `Task "${task.id}" is its own ancestor.`, '$.tasks', ent);
                        break;
                    }
                    trail.add(current.id);
                }
            }
        }
        const group = `${task.projectId}\u0000${task.parentId}`;
        if (!siblingOrders.has(group)) siblingOrders.set(group, new Set());
        const orders = siblingOrders.get(group)!;
        if (orders.has(task.order)) ctx.error('duplicate-order', `Siblings of "${task.id}" share the order ${task.order}.`, '$.tasks', ent);
        orders.add(task.order);
    }
    return out;
}

function customValueFits(type: string, value: unknown): boolean {
    switch (type) {
        case 'text':
            return typeof value === 'string';
        case 'decimal':
            return parseDecimal(value) !== null;
        case 'boolean':
            return typeof value === 'boolean';
        case 'instant':
            return parseInstant(value) !== null;
        case 'date':
            return parseDate(value) !== null;
        default:
            return true;
    }
}

const LAG_CALENDAR = ['successor', 'predecessor', 'project'];

function lagAt(ctx: Context, projectId: string, raw: unknown, path: string, ent: readonly { id: string; kind: string; projectId?: string }[], calendarIds: ReadonlySet<string>): GanttDependencyRecord['lag'] | undefined {
    if (raw === undefined && ctx.materialize) return { calendar: { kind: 'successor' }, kind: 'duration', sign: 1, value: canonicalDuration(0n, 'working') };
    if (!isObject(raw)) {
        ctx.invalid('A dependency needs a lag.', path, ent);
        return undefined;
    }
    if (raw['kind'] === 'extension') return extensionAt(ctx, raw['value'], `${path}.value`, ent) ? (raw as never) : undefined;
    const calendarRaw = raw['calendar'] ?? (ctx.materialize ? { kind: 'successor' } : undefined);
    let calendar: { kind: 'successor' | 'predecessor' | 'project' } | { calendarId: string; kind: 'named' } | undefined;
    if (isObject(calendarRaw) && LAG_CALENDAR.includes(calendarRaw['kind'] as string)) calendar = { kind: calendarRaw['kind'] as never };
    else if (isObject(calendarRaw) && calendarRaw['kind'] === 'named' && calendarIds.has(calendarRaw['calendarId'] as string)) calendar = { calendarId: calendarRaw['calendarId'] as string, kind: 'named' };
    else ctx.invalid('A lag calendar is successor, predecessor, project or a named existing calendar.', `${path}.calendar`, ent);
    if (raw['kind'] === 'duration') {
        const sign = raw['sign'] === undefined && ctx.materialize ? 1 : raw['sign'];
        if (sign !== 1 && sign !== -1) ctx.invalid('A duration lag has a sign of 1 or -1.', `${path}.sign`, ent);
        const value = durationAt(ctx, projectId, raw['value'], `${path}.value`, ent);
        return calendar && value && (sign === 1 || sign === -1) ? { calendar, kind: 'duration', sign, value } : undefined;
    }
    if (raw['kind'] === 'ratio') {
        const ratio = decimalAt(ctx, raw['ratio'], `${path}.ratio`, ent, { min: -1000n * DECIMAL_ONE, max: 1000n * DECIMAL_ONE });
        if (raw['basis'] !== 'predecessor-working-duration' && !(raw['basis'] === undefined && ctx.materialize)) ctx.invalid('A ratio lag uses the predecessor-working-duration basis.', `${path}.basis`, ent);
        return calendar && ratio !== undefined ? { basis: 'predecessor-working-duration', calendar, kind: 'ratio', ratio } : undefined;
    }
    ctx.invalid(`Unsupported lag kind ${JSON.stringify(raw['kind'])}.`, `${path}.kind`, ent);
    return undefined;
}

const taskRefAt = (ctx: Context, value: unknown, path: string, tasks: ReadonlyMap<string, GanttTaskRecord>, ent: readonly { id: string; kind: string; projectId?: string }[]): { projectId: string; taskId: string } | undefined => {
    if (!isObject(value) || typeof value['projectId'] !== 'string' || typeof value['taskId'] !== 'string') {
        ctx.invalid('A task reference is { projectId, taskId }.', path, ent);
        return undefined;
    }
    if (!tasks.has(`${value['projectId']}\u0000${value['taskId']}`)) {
        if (ctx.cascaded(value['projectId'])) return undefined;
        ctx.error('invalid-reference', `Task "${value['taskId']}" does not exist in project "${value['projectId']}".`, path, ent);
        return undefined;
    }
    return { projectId: value['projectId'], taskId: value['taskId'] };
};

function normalizeDependencies(ctx: Context, raw: unknown, projects: ReadonlySet<string>, tasks: ReadonlyMap<string, GanttTaskRecord>, calendarIds: ReadonlySet<string>): GanttDependencyRecord[] {
    const out: GanttDependencyRecord[] = [];
    if (raw === undefined) return out;
    if (!Array.isArray(raw)) {
        ctx.invalid('dependencies must be a list.', '$.dependencies');
        return out;
    }
    const seen = new Set<string>();
    raw.forEach((item: unknown, index) => {
        const path = `$.dependencies[${index}]`;
        if (!isObject(item)) return ctx.invalid('A dependency must be an object.', path);
        const id = idAt(ctx, item['id'], `${path}.id`, 'dependency', true);
        if (id === undefined) return;
        const projectId = item['projectId'] ?? (isObject(item['to']) ? item['to']['projectId'] : undefined);
        const ent = [{ id, kind: 'dependency', projectId: String(projectId) }];
        if (ctx.cascaded(projectId)) return;
        if (typeof projectId !== 'string' || !projects.has(projectId)) return ctx.error('invalid-reference', `Dependency "${id}" belongs to unknown project "${String(projectId)}".`, `${path}.projectId`, ent);
        const key = `${projectId}\u0000${id}`;
        if (seen.has(key)) return ctx.error('duplicate-id', 'Duplicate identity in its declared scope.', `${path}.id`, ent);
        seen.add(key);
        const type = oneOf(ctx, item['type'], ['FS', 'SS', 'FF', 'SF'], `${path}.type`, ctx.materialize ? 'FS' : undefined, ent);
        const to = taskRefAt(ctx, item['to'], `${path}.to`, tasks, ent);
        const externalBoundary = item['externalBoundary'];
        let from: { projectId: string; taskId: string } | undefined;
        if (isObject(item['from']) && isObject(externalBoundary) && typeof item['from']['projectId'] === 'string' && item['from']['projectId'] !== projectId && !tasks.has(`${item['from']['projectId']}\u0000${item['from']['taskId']}`))
            from = item['from'] as never;
        else from = taskRefAt(ctx, item['from'], `${path}.from`, tasks, ent);
        if (!type || !from || !to) return;
        if (to.projectId !== projectId) return ctx.invalid('A dependency belongs to the project of its successor.', `${path}.projectId`, ent);
        if (from.projectId === to.projectId && from.taskId === to.taskId) return ctx.error('dependency-self-link', 'A task cannot depend on itself.', path, ent);
        const lag = lagAt(ctx, projectId, item['lag'], `${path}.lag`, ent, calendarIds);
        if (!lag) return;
        const record: GanttDependencyRecord = { from, id, lag, projectId, to, type };
        if (externalBoundary !== undefined) {
            if (!isObject(externalBoundary) || (externalBoundary['endpoint'] !== 'from' && externalBoundary['endpoint'] !== 'to') || typeof externalBoundary['provenanceId'] !== 'string')
                return ctx.invalid('An external boundary needs an instant, an endpoint and a provenance ID.', `${path}.externalBoundary`, ent);
            const at = instantAt(ctx, externalBoundary['at'], `${path}.externalBoundary.at`, ent);
            if (at === undefined) return;
            record.externalBoundary = { at, endpoint: externalBoundary['endpoint'], provenanceId: externalBoundary['provenanceId'] };
        }
        out.push(stable(item, record));
    });
    return out;
}

function normalizeAssignments(ctx: Context, raw: unknown, tasks: ReadonlyMap<string, GanttTaskRecord>, resources: readonly GanttResourceRecord[]): GanttAssignmentRecord[] {
    const out: GanttAssignmentRecord[] = [];
    if (raw === undefined) return out;
    if (!Array.isArray(raw)) {
        ctx.invalid('assignments must be a list.', '$.assignments');
        return out;
    }
    const seen = new Set<string>();
    raw.forEach((item: unknown, index) => {
        const path = `$.assignments[${index}]`;
        if (!isObject(item)) return ctx.invalid('An assignment must be an object.', path);
        const id = idAt(ctx, item['id'], `${path}.id`, 'assignment', true);
        if (id === undefined) return;
        const taskRef = isObject(item['task']) ? item['task'] : undefined;
        const projectId = item['projectId'] ?? taskRef?.['projectId'];
        const ent = [{ id, kind: 'assignment', projectId: String(projectId) }];
        const key = `${projectId}\u0000${id}`;
        if (seen.has(key)) return ctx.error('duplicate-id', 'Duplicate identity in its declared scope.', `${path}.id`, ent);
        seen.add(key);
        const task = taskRefAt(ctx, item['task'], `${path}.task`, tasks, ent);
        if (!task) return;
        if (task.projectId !== projectId) return ctx.invalid('An assignment belongs to the project of its task.', `${path}.projectId`, ent);
        const resourceRef = item['resource'];
        if (!isObject(resourceRef) || typeof resourceRef['resourceId'] !== 'string' || (resourceRef['scope'] !== 'document' && resourceRef['scope'] !== 'project'))
            return ctx.invalid('A resource reference is { scope, resourceId } with a projectId for the project scope.', `${path}.resource`, ent);
        const resource = resources.find(
            (candidate) => candidate.id === resourceRef['resourceId'] && (resourceRef['scope'] === 'document' ? candidate.scope.kind === 'document' : candidate.scope.kind === 'project' && candidate.scope.projectId === resourceRef['projectId'])
        );
        if (!resource) return ctx.error('invalid-reference', `Resource "${resourceRef['resourceId']}" does not exist in its scope.`, `${path}.resource`, ent);
        if (resource.scope.kind === 'project' && resource.scope.projectId !== projectId) return ctx.error('resource-scope', `Project resource "${resource.id}" cannot be assigned outside its project.`, `${path}.resource`, ent);
        const kind = oneOf(ctx, item['kind'], ['work', 'material', 'cost', 'extension'], `${path}.kind`, ctx.materialize ? resource.kind : undefined, ent);
        const participation = oneOf(ctx, item['participation'], ['driving', 'report-only'], `${path}.participation`, ctx.materialize ? 'driving' : undefined, ent);
        const before = ctx.diagnostics.length;
        let contour = item['contour'] ?? (ctx.materialize ? { kind: 'flat' } : undefined);
        if (isObject(contour) && contour['kind'] === 'flat') contour = { kind: 'flat' };
        else if (isObject(contour) && contour['kind'] === 'units') {
            const periods = quantityList(contour['periods'], `${path}.contour.periods`, ctx, (period, at) => {
                if (!isObject(period)) return (ctx.invalid('A units period needs a range and units.', at, ent), undefined);
                const range = rangeAt(ctx, period['range'], `${at}.range`, ent);
                const units = decimalAt(ctx, period['units'], `${at}.units`, ent, { min: 0n });
                return range && units !== undefined ? { range, units } : undefined;
            });
            contour = periods ? { kind: 'units', periods } : undefined;
        } else if (isObject(contour) && contour['kind'] === 'work') {
            const periods = quantityList(contour['periods'], `${path}.contour.periods`, ctx, (period, at) => {
                if (!isObject(period)) return (ctx.invalid('A work period needs a range and work.', at, ent), undefined);
                const range = rangeAt(ctx, period['range'], `${at}.range`, ent);
                const work = workAt(ctx, projectId, period['work'], `${at}.work`, ent);
                return range && work ? { range, work } : undefined;
            });
            contour = periods ? { kind: 'work', periods } : undefined;
        } else if (!(isObject(contour) && contour['kind'] === 'extension')) ctx.invalid('A contour is flat, units, work or an extension.', `${path}.contour`, ent);
        if (isObject(contour) && (contour['kind'] === 'units' || contour['kind'] === 'work')) {
            const sorted = [...(contour['periods'] as { range: { start: string } }[])].sort((a, b) => parseInstant(a.range.start)! - parseInstant(b.range.start)!);
            for (let position = 1; position < sorted.length; position++) {
                const previous = sorted[position - 1] as unknown as { range: { end: string } };
                if (parseInstant(sorted[position].range.start)! < parseInstant(previous.range.end)!) ctx.invalid('Contour periods must not overlap.', `${path}.contour.periods`, ent);
            }
        }
        const units = item['units'] === undefined ? (ctx.materialize && kind === 'work' ? '1' : undefined) : decimalAt(ctx, item['units'], `${path}.units`, ent, { min: 0n });
        if (!kind || !participation || ctx.diagnostics.length > before) return;
        const record: GanttAssignmentRecord = { contour: contour as never, id, kind, participation, projectId, resource: resourceRef as never, task };
        if (units !== undefined) record.units = units;
        if (item['work'] !== undefined) record.work = workAt(ctx, projectId, item['work'], `${path}.work`, ent);
        if (item['actualWork'] !== undefined) record.actualWork = workAt(ctx, projectId, item['actualWork'], `${path}.actualWork`, ent);
        if (item['remainingWork'] !== undefined) record.remainingWork = workAt(ctx, projectId, item['remainingWork'], `${path}.remainingWork`, ent);
        if (item['actualPeriods'] !== undefined) {
            record.actualPeriods = quantityList(item['actualPeriods'], `${path}.actualPeriods`, ctx, (period, at) => {
                if (!isObject(period) || typeof period['protected'] !== 'boolean') return (ctx.invalid('An actual period needs a range, work and a protected flag.', at, ent), undefined);
                const range = rangeAt(ctx, period['range'], `${at}.range`, ent);
                const work = workAt(ctx, projectId, period['work'], `${at}.work`, ent);
                return range && work ? { protected: period['protected'], range, work } : undefined;
            });
        }
        if (item['material'] !== undefined) record.material = item['material'] as never;
        if (item['materialPeriods'] !== undefined) record.materialPeriods = item['materialPeriods'] as never;
        if (item['rateSelection'] !== undefined) record.rateSelection = item['rateSelection'] as never;
        if (item['data'] !== undefined) record.data = item['data'] as never;
        if (item['extension'] !== undefined) record.extension = item['extension'] as never;
        out.push(stable(item, record));
    });
    return out;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Pass-through collections
// ---------------------------------------------------------------------------------------------------------------------------------

function listOf<T>(ctx: Context, raw: unknown, path: string, check: (item: Loose, at: string) => boolean): T[] {
    if (raw === undefined) return [];
    if (!Array.isArray(raw)) {
        ctx.invalid(`${path.slice(2)} must be a list.`, path);
        return [];
    }
    const out: T[] = [];
    raw.forEach((item: unknown, index) => {
        if (!isObject(item)) return ctx.invalid('A record must be an object.', `${path}[${index}]`);
        if (check(item, `${path}[${index}]`)) out.push(item as T);
    });
    return out;
}

const hasId =
    (ctx: Context, collection: string, seen: Set<string>) =>
    (item: Loose, at: string): boolean => {
        if (!isGanttId(item['id'])) return (ctx.error('invalid-id', 'An ID must be a string of 1 to 256 Unicode code points without control characters.', `${at}.id`), false);
        if (seen.has(item['id'])) return (ctx.error('duplicate-id', 'Duplicate identity in its declared scope.', `${at}.id`), false);
        seen.add(item['id']);
        return true;
    };

// ---------------------------------------------------------------------------------------------------------------------------------
// The document
// ---------------------------------------------------------------------------------------------------------------------------------

interface BuildOptions {
    /** Fill omitted IDs and defaults. `false` is for candidates that must already be complete. */
    materialize: boolean;
    previous?: GanttReadonly<GanttModel>;
}

/** Normalizes and validates a model (or convenience input). Returns the complete model, or `null` with diagnostics. */
export function buildModel(input: unknown, options: BuildOptions): { diagnostics: GanttDiagnostic[]; model: GanttModel | null } {
    const ctx = new Context(options.materialize);
    if (!isObject(input)) {
        ctx.invalid('A model must be an object.', '$');
        return { diagnostics: ctx.diagnostics, model: null };
    }
    const raw = input;
    let id = raw['id'];
    if (id === undefined && options.materialize) id = newId();
    if (!isGanttId(id)) ctx.error('invalid-id', 'The model needs an ID of 1 to 256 Unicode code points without control characters.', '$.id');
    const minor = (raw['schemaVersion'] as Loose | undefined)?.['minor'];
    if (raw['schemaVersion'] !== undefined && (!isObject(raw['schemaVersion']) || raw['schemaVersion']['major'] !== 1 || !Number.isInteger(minor) || (minor as number) < 0)) {
        ctx.error('unsupported-schema', 'Only schema version 1.x is supported.', '$.schemaVersion');
    }
    if (raw['editVersion'] !== undefined && raw['editVersion'] !== 1) ctx.error('unsupported-schema', 'Only edit protocol version 1 is supported.', '$.editVersion');
    for (const field of ['editRevision', 'settingsRevision'] as const) {
        if (raw[field] !== undefined && (!Number.isInteger(raw[field]) || (raw[field] as number) < 0)) ctx.invalid(`${field} must be a nonnegative integer.`, `$.${field}`);
    }
    const calendars = normalizeCalendars(ctx, raw['calendars']);
    const projects = normalizeProjects(ctx, raw['projects'], calendars, raw['calendars'] !== undefined);
    const calendarIds = new Set(calendars.map((calendar) => calendar.id));
    const projectIds = new Set(projects.map((project) => project.id));
    const customSeen = new Set<string>();
    const customFields = listOf<GanttModel['customFields'][number]>(ctx, raw['customFields'], '$.customFields', (item, at) => {
        if (!hasId(ctx, 'Custom field', customSeen)(item, at)) return false;
        if (
            typeof item['namespace'] !== 'string' ||
            typeof item['name'] !== 'string' ||
            !['task', 'assignment'].includes(item['owner'] as string) ||
            typeof item['required'] !== 'boolean' ||
            !['text', 'decimal', 'boolean', 'instant', 'date', 'json'].includes(item['valueType'] as string)
        ) {
            ctx.invalid('A custom field needs a namespace, a name, an owner (task or assignment), required and a valueType.', at);
            return false;
        }
        return true;
    });
    const resources = normalizeResources(ctx, raw['resources'], calendarIds, projectIds);
    const tasks = normalizeTasks(ctx, raw['tasks'], projects, calendarIds, customFields);
    const taskMap = new Map(tasks.map((task) => [`${task.projectId}\u0000${task.id}`, task]));
    const dependencies = normalizeDependencies(ctx, raw['dependencies'], projectIds, taskMap, calendarIds);
    const assignments = normalizeAssignments(ctx, raw['assignments'], taskMap, resources);
    const baselineSeen = new Set<string>();
    const baselines = listOf<GanttBaselineRecord>(ctx, raw['baselines'], '$.baselines', (item, at) => {
        if (!hasId(ctx, 'Baseline', baselineSeen)(item, at)) return false;
        if (parseInstant(item['capturedAt']) === null || typeof item['name'] !== 'string' || !Array.isArray(item['tasks'])) {
            ctx.invalid('A baseline needs a name, a captured instant and its captured tasks.', at);
            return false;
        }
        return true;
    });
    const rateTables = listOf<GanttModel['rateTables'][number]>(ctx, raw['rateTables'], '$.rateTables', hasId(ctx, 'Rate table', new Set()));
    const costs = listOf<GanttModel['costs'][number]>(ctx, raw['costs'], '$.costs', hasId(ctx, 'Cost', new Set()));
    const levelingDecisions = listOf<GanttModel['levelingDecisions'][number]>(ctx, raw['levelingDecisions'], '$.levelingDecisions', hasId(ctx, 'Leveling decision', new Set()));
    const externalIds = listOf<GanttModel['externalIds'][number]>(ctx, raw['externalIds'], '$.externalIds', (item, at) => {
        if (typeof item['localId'] !== 'string' || typeof item['system'] !== 'string' || typeof item['fileId'] !== 'string' || !isObject(item['externalId'])) {
            ctx.invalid('An external ID needs a system, a file ID, an entity, a local ID and an external ID.', at);
            return false;
        }
        return true;
    });
    const extensions = listOf<GanttModel['extensions'][number]>(ctx, raw['extensions'], '$.extensions', (item, at) => !!extensionAt(ctx, item, at, []));
    const versions = listOf<GanttModel['versions'][number]>(ctx, raw['versions'], '$.versions', hasId(ctx, 'Version', new Set()));
    const scenarios = listOf<GanttModel['scenarios'][number]>(ctx, raw['scenarios'], '$.scenarios', hasId(ctx, 'Scenario', new Set()));
    const provenance = listOf<GanttModel['provenance'][number]>(ctx, raw['provenance'], '$.provenance', hasId(ctx, 'Provenance', new Set()));
    if (ctx.diagnostics.length) return { diagnostics: ctx.diagnostics, model: null };
    const previous = options.previous;
    const keep = <T>(before: readonly T[] | undefined, next: T[]): readonly T[] => (before && before.length === next.length && before.every((item, index) => item === next[index]) ? before : next);
    const model: GanttModel = {
        assignments: keep(previous?.assignments as GanttAssignmentRecord[] | undefined, assignments) as never,
        baselines: keep(previous?.baselines as GanttBaselineRecord[] | undefined, baselines) as never,
        calendars: keep(previous?.calendars as GanttCalendarRecord[] | undefined, calendars) as never,
        costs: costs as never,
        customFields: customFields as never,
        dependencies: keep(previous?.dependencies as GanttDependencyRecord[] | undefined, dependencies) as never,
        editRevision: (raw['editRevision'] as number | undefined) ?? 0,
        editVersion: 1,
        extensions: extensions as never,
        externalIds: externalIds as never,
        id: id as string,
        levelingDecisions: levelingDecisions as never,
        name: typeof raw['name'] === 'string' ? raw['name'] : (projects[0]?.name ?? 'Gantt plan'),
        projects: keep(previous?.projects as GanttProjectRecord[] | undefined, projects) as never,
        provenance: provenance as never,
        rateTables: rateTables as never,
        resources: keep(previous?.resources as GanttResourceRecord[] | undefined, resources) as never,
        scenarios: scenarios as never,
        schemaVersion: { major: 1, minor: (minor as number | undefined) ?? GANTT_SCHEMA_VERSION.minor },
        settingsRevision: (raw['settingsRevision'] as number | undefined) ?? 0,
        tasks: keep(previous?.tasks as GanttTaskRecord[] | undefined, tasks) as never,
        versions: versions as never
    };
    if (raw['currency'] !== undefined) {
        const currency = raw['currency'];
        if (!isObject(currency) || typeof currency['currency'] !== 'string' || !Number.isInteger(currency['fractionDigits']))
            return { diagnostics: [diagnostic('invalid-input', 'currency needs a currency code and fractionDigits.', { path: '$.currency' })], model: null };
        model.currency = currency as never;
    }
    return { diagnostics: ctx.diagnostics, model };
}

/** Freezes a value and everything reachable from it. */
export function deepFreeze<T>(value: T): T {
    if (typeof value !== 'object' || value === null || Object.isFrozen(value)) return value;
    Object.freeze(value);
    for (const key of Object.keys(value)) deepFreeze((value as Loose)[key]);
    return value;
}

/**
 * Copies and validates convenience input into a complete schema 1.0 document. Omitted IDs and defaults are materialized once and explicit
 * values are never replaced. An optional field set to `undefined` is treated as omitted. Durations and effort normalize exactly to
 * decimal-string seconds without scheduling.
 */
export function createGanttModel(input: GanttModelInput): GanttResult<GanttModel> {
    const built = buildModel(input, { materialize: true });
    if (!built.model) return fail('invalid', built.diagnostics);
    return ok(deepFreeze(built.model));
}

/** The error-severity diagnostics, for callers that decide on acceptance. */
export const blocking = (diagnostics: readonly GanttDiagnostic[]): GanttDiagnostic[] => diagnostics.filter(isBlocking);

// ---------------------------------------------------------------------------------------------------------------------------------
// Native JSON
// ---------------------------------------------------------------------------------------------------------------------------------

const TOP_ORDER = [
    'schemaVersion',
    'editVersion',
    'id',
    'name',
    'editRevision',
    'settingsRevision',
    'currency',
    'projects',
    'calendars',
    'resources',
    'tasks',
    'dependencies',
    'assignments',
    'baselines',
    'rateTables',
    'costs',
    'levelingDecisions',
    'externalIds',
    'customFields',
    'extensions',
    'versions',
    'scenarios',
    'provenance'
];

function sortKeys(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(sortKeys);
    if (!isObject(value)) return value;
    const out: Loose = {};
    for (const key of Object.keys(value).sort()) if (value[key] !== undefined) out[key] = sortKeys(value[key]);
    return out;
}

/** Saves the complete supported authored document in deterministic schema and collection order. */
export function serializeGanttModel(model: GanttReadonly<GanttModel>): GanttResult<string> {
    const check = buildModel(model, { materialize: false });
    if (!check.model) return fail('invalid', check.diagnostics);
    const ordered: Loose = {};
    const source = check.model as unknown as Loose;
    for (const key of TOP_ORDER) if (source[key] !== undefined) ordered[key] = sortKeys(source[key]);
    return ok(JSON.stringify(ordered, null, 2));
}

export const DEFAULT_LIMITS: Limits = { maxBytes: 64 * 1024 * 1024, maxDepth: 64, maxRecords: 1_000_000, maxStringLength: 1_000_000 };

function exceeds(value: unknown, limits: Limits): string | null {
    let records = 0;
    const walk = (item: unknown, depth: number): string | null => {
        if (depth > limits.maxDepth) return `The document nests deeper than ${limits.maxDepth} levels.`;
        if (typeof item === 'string') return item.length > limits.maxStringLength ? `A string is longer than ${limits.maxStringLength} characters.` : null;
        if (typeof item !== 'object' || item === null) return null;
        if (++records > limits.maxRecords) return `The document has more than ${limits.maxRecords} records.`;
        for (const child of Array.isArray(item) ? item : Object.values(item)) {
            const problem = walk(child, depth + 1);
            if (problem) return problem;
        }
        return null;
    };
    return walk(value, 0);
}

function parseNative(text: string, options: Partial<Limits> | undefined): GanttResult<unknown> {
    const limits: Limits = { ...DEFAULT_LIMITS, ...options };
    if (typeof text !== 'string') return fail('invalid', [diagnostic('source-invalid', 'The native document must be text.', { category: 'format' })]);
    const bytes = new TextEncoder().encode(text).length;
    if (bytes > limits.maxBytes) return fail('invalid', [diagnostic('limit-exceeded', `The document is ${bytes} bytes; the limit is ${limits.maxBytes}.`, { category: 'format' })]);
    let parsed: unknown;
    try {
        parsed = JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
    } catch (error) {
        return fail('invalid', [diagnostic('source-invalid', `The document is not valid JSON: ${(error as Error).message}`, { category: 'format' })]);
    }
    const problem = exceeds(parsed, limits);
    if (problem) return fail('invalid', [diagnostic('limit-exceeded', problem, { category: 'format' })]);
    return ok(parsed);
}

/** Loads supported native JSON atomically, retaining typed readiness data and exact quantities. */
export function deserializeGanttModel(text: string, options?: Partial<Limits>): GanttResult<GanttModel> {
    const parsed = parseNative(text, options);
    if (parsed.ok === false) return fail(parsed.reason, parsed.diagnostics);
    const value = parsed.value;
    if (!isObject(value) || !isObject(value['schemaVersion']) || value['schemaVersion']['major'] !== 1) {
        return fail('unsupported', [diagnostic('unsupported-schema', 'Only native schema version 1.x documents can be loaded; the document stays inspectable.', { category: 'format', path: '$.schemaVersion', severity: 'error' })]);
    }
    if (value['editVersion'] !== undefined && value['editVersion'] !== 1) return fail('unsupported', [diagnostic('unsupported-schema', 'Only edit protocol version 1 can be loaded.', { category: 'format', path: '$.editVersion' })]);
    for (const required of ['id', 'projects']) if (value[required] === undefined) return fail('invalid', [diagnostic('invalid-input', `The native document needs "${required}".`, { category: 'format', path: `$.${required}` })]);
    const built = buildModel(value, { materialize: false });
    if (!built.model) return fail('invalid', built.diagnostics);
    return ok(deepFreeze(built.model));
}

/** Preserves original UTF-8 source bytes for read-only inspection without an editable-model cast. */
export function inspectGanttDocument(text: string, options?: Partial<Limits>): GanttResult<GanttInspection> {
    const parsed = parseNative(text, options);
    if (parsed.ok === false) return fail(parsed.reason, parsed.diagnostics);
    const value = parsed.value;
    const diagnostics: GanttDiagnostic[] = [];
    const version = isObject(value) && isObject(value['schemaVersion']) ? value['schemaVersion'] : undefined;
    const detectedVersion = version && Number.isInteger(version['major']) && Number.isInteger(version['minor']) ? { major: version['major'] as number, minor: version['minor'] as number } : null;
    if (!detectedVersion) diagnostics.push(diagnostic('unsupported-schema', 'The document has no readable schema version; it stays read-only.', { category: 'format', path: '$.schemaVersion', severity: 'warning' }));
    else if (detectedVersion.major !== 1)
        diagnostics.push(diagnostic('unsupported-schema', `Schema version ${detectedVersion.major}.${detectedVersion.minor} is not supported; the document stays read-only.`, { category: 'format', path: '$.schemaVersion', severity: 'warning' }));
    else {
        const built = buildModel(value, { materialize: false });
        if (!built.model) diagnostics.push(...built.diagnostics.map((item) => ({ ...item, severity: 'warning' as const })));
    }
    const summary: GanttInspection['summary'] = { projectCount: isObject(value) && Array.isArray(value['projects']) ? value['projects'].length : 0, taskCount: isObject(value) && Array.isArray(value['tasks']) ? value['tasks'].length : 0 };
    if (isObject(value) && typeof value['id'] === 'string') (summary as { id?: string }).id = value['id'];
    if (isObject(value) && typeof value['name'] === 'string') (summary as { name?: string }).name = value['name'];
    return ok({ detectedVersion, diagnostics, editable: false, sourceBytes: new TextEncoder().encode(text), summary });
}
