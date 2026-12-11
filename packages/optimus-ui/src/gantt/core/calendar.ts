/**
 * Working calendars: weekly shifts, dated workweeks and prioritized overrides, resolved to working intervals on the instant axis.
 *
 * Precedence for a civil date, in the calendar's zone: the highest-priority applicable override replaces everything; otherwise the
 * highest-priority applicable dated workweek (a weekday it omits is closed); otherwise the regular week, where a derived calendar
 * (`baseId`) replaces only the weekdays it lists. An empty shift list closes the day. A shift may end on the following date.
 *
 * DST policy is fixed to `{ gap: 'next-valid', fold: 'both' }`: a civil time in a gap moves to the first valid instant after it, and a
 * shift covers every repetition of a repeated hour, so an overnight shift across a clock change keeps its real elapsed length.
 */
import type { GanttCalendarOverride, GanttCalendarRecord, GanttCalendarRule, GanttLocalShift } from '@openng/optimus-ui/types/gantt';
import { MS_DAY, civilFromDays, civilInstants, instantToCivilMs, isoWeekday, nextValidInstant, parseDate, parseLocalTime } from './time';

export interface Interval {
    end: number;
    start: number;
}

/** How many days a search for working time scans before it concludes that a calendar has none (about ten years). */
export const MAX_SEARCH_DAYS = 3700;

/** Whether an override or workweek date rule applies to a civil date (a day count). */
export function ruleApplies(rule: GanttCalendarRule, day: number): boolean {
    switch (rule.kind) {
        case 'dates': {
            const start = parseDate(rule.start);
            const end = parseDate(rule.end);
            return start !== null && end !== null && day >= start && day <= end;
        }
        case 'weekly': {
            const start = parseDate(rule.start);
            const end = parseDate(rule.end);
            if (start === null || end === null || day < start || day > end) return false;
            if (!rule.weekdays.includes(isoWeekday(day))) return false;
            const interval = Math.max(1, Math.trunc(rule.intervalWeeks));
            const mondayOfStart = start - (isoWeekday(start) - 1);
            const mondayOfDay = day - (isoWeekday(day) - 1);
            return Math.round((mondayOfDay - mondayOfStart) / 7) % interval === 0;
        }
        case 'yearly': {
            const start = parseDate(rule.start);
            const end = parseDate(rule.end);
            if (start === null || end === null || day < start || day > end) return false;
            const { day: dayOfMonth, month } = civilParts(day);
            return dayOfMonth === rule.day && month === rule.month;
        }
        default:
            return false;
    }
}

function civilParts(day: number): { day: number; month: number } {
    const { day: dayOfMonth, month } = civilFromDays(day);
    return { day: dayOfMonth, month };
}

/** The first and last civil days an override rule can apply to (`null` for an extension rule or an invalid range). */
export function ruleSpan(rule: GanttCalendarRule): { end: number; start: number } | null {
    if (rule.kind === 'extension') return null;
    const start = parseDate(rule.start);
    const end = parseDate(rule.end);
    return start === null || end === null ? null : { end, start };
}

/** Whether two rules both apply to at least one civil date (bounded to the first 40 years of their shared span). */
export function rulesOverlap(a: GanttCalendarRule, b: GanttCalendarRule): boolean {
    const spanA = ruleSpan(a);
    const spanB = ruleSpan(b);
    if (!spanA || !spanB) return false;
    const start = Math.max(spanA.start, spanB.start);
    const end = Math.min(spanA.end, spanB.end, start + 366 * 40);
    for (let day = start; day <= end; day++) if (ruleApplies(a, day) && ruleApplies(b, day)) return true;
    return false;
}

export interface ParsedShift {
    endDay: 0 | 1;
    endMs: number;
    startMs: number;
}

function parseShifts(shifts: readonly GanttLocalShift[]): ParsedShift[] {
    const parsed: ParsedShift[] = [];
    for (const shift of shifts) {
        const startMs = parseLocalTime(shift.start);
        const endMs = parseLocalTime(shift.end);
        if (startMs === null || endMs === null) continue;
        parsed.push({ endDay: shift.endDay, endMs, startMs });
    }
    return parsed;
}

interface CalendarSource {
    overrides: readonly GanttCalendarOverride[];
    week: Map<number, ParsedShift[]>;
    workweeks: readonly { end: string; id: string; priority: number; start: string; week: readonly { day: number; shifts: readonly GanttLocalShift[] }[] }[];
}

/** A resolved working calendar. Build every calendar of a model with `buildCalendars`. */
export class WorkCalendar {
    readonly id: string;
    readonly zone: string;
    private readonly source: CalendarSource;
    private readonly dayCache = new Map<number, Interval[]>();
    private readonly pieceCache = new Map<number, Interval[]>();

    constructor(id: string, zone: string, source: CalendarSource) {
        this.id = id;
        this.zone = zone;
        this.source = source;
    }

    /** The shifts that apply on a civil date (a day count), after override, workweek and week precedence. */
    shiftsOn(day: number): ParsedShift[] {
        let best: GanttCalendarOverride | undefined;
        for (const override of this.source.overrides) if (ruleApplies(override.rule, day) && (!best || override.priority > best.priority)) best = override;
        if (best) return parseShifts(best.shifts);
        let workweek: CalendarSource['workweeks'][number] | undefined;
        for (const candidate of this.source.workweeks) {
            const start = parseDate(candidate.start);
            const end = parseDate(candidate.end);
            if (start !== null && end !== null && day >= start && day <= end && (!workweek || candidate.priority > workweek.priority)) workweek = candidate;
        }
        const weekday = isoWeekday(day);
        if (workweek) return parseShifts(workweek.week.find((entry) => entry.day === weekday)?.shifts ?? []);
        return this.source.week.get(weekday) ?? [];
    }

    /** Working intervals of the shifts that START on a civil date. They can extend past midnight. */
    intervalsStartingOn(day: number): Interval[] {
        const cached = this.dayCache.get(day);
        if (cached) return cached;
        const out: Interval[] = [];
        for (const shift of this.shiftsOn(day)) {
            const startCivil = day * MS_DAY + shift.startMs;
            const endCivil = (day + shift.endDay) * MS_DAY + shift.endMs;
            if (endCivil <= startCivil) continue;
            const startFound = civilInstants(startCivil, this.zone);
            const endFound = civilInstants(endCivil, this.zone);
            const start = startFound.length ? startFound[0] : nextValidInstant(startCivil, this.zone);
            const end = endFound.length ? endFound[endFound.length - 1] : nextValidInstant(endCivil, this.zone);
            if (end > start) out.push({ end, start });
        }
        out.sort((a, b) => a.start - b.start);
        this.dayCache.set(day, out);
        return out;
    }

    /** First instant of a civil date. */
    midnight(day: number): number {
        return nextValidInstant(day * MS_DAY, this.zone);
    }

    /** Working pieces inside one civil date: the union of that date's shifts and the previous date's overnight tail, clipped to the date. */
    piecesOn(day: number): Interval[] {
        const cached = this.pieceCache.get(day);
        if (cached) return cached;
        const lo = this.midnight(day);
        const hi = this.midnight(day + 1);
        const all = [...this.intervalsStartingOn(day - 1), ...this.intervalsStartingOn(day)].sort((a, b) => a.start - b.start);
        const out: Interval[] = [];
        for (const interval of all) {
            const start = Math.max(interval.start, lo);
            const end = Math.min(interval.end, hi);
            if (end <= start) continue;
            const last = out[out.length - 1];
            if (last && start <= last.end) last.end = Math.max(last.end, end);
            else out.push({ end, start });
        }
        this.pieceCache.set(day, out);
        return out;
    }

    private dayOf(at: number): number {
        return Math.floor(instantToCivilMs(at, this.zone) / MS_DAY);
    }

    /** Whether `at` lies inside working time (an interval's end is not inside). */
    isWorking(at: number): boolean {
        for (const piece of this.piecesOn(this.dayOf(at))) if (at >= piece.start && at < piece.end) return true;
        return false;
    }

    /** Whether `at` is the end of working time that precedes it. */
    isWorkingEnd(at: number): boolean {
        const day = this.dayOf(at);
        for (const offset of [0, -1]) for (const piece of this.piecesOn(day + offset)) if (piece.end === at) return true;
        return false;
    }

    /** The earliest working instant at or after `at`, or `null` when the calendar has no working time ahead. */
    nextWorkStart(at: number): number | null {
        const first = this.dayOf(at);
        for (let day = first; day <= first + MAX_SEARCH_DAYS; day++) {
            for (const piece of this.piecesOn(day)) if (piece.end > at) return Math.max(piece.start, at);
        }
        return null;
    }

    /** The latest instant at or before `at` that ends working time, or `null` when the calendar has none behind. */
    prevWorkEnd(at: number): number | null {
        const first = this.dayOf(at);
        for (let day = first; day >= first - MAX_SEARCH_DAYS; day--) {
            const pieces = this.piecesOn(day);
            for (let index = pieces.length - 1; index >= 0; index--) if (pieces[index].start < at) return Math.min(pieces[index].end, at);
        }
        return null;
    }

    /** Finish of `ms` of working time that starts at the first working instant at or after `start`; `null` when the calendar runs out. */
    addWorking(start: number, ms: number): number | null {
        const from = this.nextWorkStart(start);
        if (from === null) return null;
        let remaining = ms;
        if (remaining <= 0) return from;
        const first = this.dayOf(from);
        for (let day = first; day <= first + MAX_SEARCH_DAYS * 2; day++) {
            for (const piece of this.piecesOn(day)) {
                if (piece.end <= from) continue;
                const begin = Math.max(piece.start, from);
                const available = piece.end - begin;
                if (remaining <= available) return begin + remaining;
                remaining -= available;
            }
        }
        return null;
    }

    /** Start of `ms` of working time that ends at the last working instant at or before `end`; `null` when the calendar runs out. */
    subtractWorking(end: number, ms: number): number | null {
        const to = this.prevWorkEnd(end);
        if (to === null) return null;
        let remaining = ms;
        if (remaining <= 0) return to;
        const first = this.dayOf(to);
        for (let day = first; day >= first - MAX_SEARCH_DAYS * 2; day--) {
            const pieces = this.piecesOn(day);
            for (let index = pieces.length - 1; index >= 0; index--) {
                const piece = pieces[index];
                if (piece.start >= to) continue;
                const finish = Math.min(piece.end, to);
                const available = finish - piece.start;
                if (remaining <= available) return finish - remaining;
                remaining -= available;
            }
        }
        return null;
    }

    /** Working milliseconds inside `[from, to)`. */
    workingBetween(from: number, to: number): number {
        if (to <= from) return 0;
        let total = 0;
        const last = this.dayOf(to);
        for (let day = this.dayOf(from); day <= last; day++) {
            for (const piece of this.piecesOn(day)) {
                const start = Math.max(piece.start, from);
                const end = Math.min(piece.end, to);
                if (end > start) total += end - start;
            }
        }
        return total;
    }

    /** Working intervals inside `[from, to)`, ascending. */
    piecesBetween(from: number, to: number): Interval[] {
        const out: Interval[] = [];
        if (to <= from) return out;
        const last = this.dayOf(to);
        for (let day = this.dayOf(from); day <= last; day++) {
            for (const piece of this.piecesOn(day)) {
                const start = Math.max(piece.start, from);
                const end = Math.min(piece.end, to);
                if (end <= start) continue;
                const last = out[out.length - 1];
                if (last && start <= last.end) last.end = Math.max(last.end, end);
                else out.push({ end, start });
            }
        }
        return out;
    }
}

/** Intersects intervals of two ascending, non-overlapping lists. */
export function intersectIntervals(a: readonly Interval[], b: readonly Interval[]): Interval[] {
    const out: Interval[] = [];
    let i = 0;
    let j = 0;
    while (i < a.length && j < b.length) {
        const start = Math.max(a[i].start, b[j].start);
        const end = Math.min(a[i].end, b[j].end);
        if (end > start) out.push({ end, start });
        if (a[i].end < b[j].end) i++;
        else j++;
    }
    return out;
}

/** The working time shared by several calendars, measured in the primary calendar's civil days (a crew that must be present together). */
export class IntersectionCalendar extends WorkCalendar {
    private readonly parts: readonly WorkCalendar[];
    private readonly intersected = new Map<number, Interval[]>();

    constructor(primary: WorkCalendar, others: readonly WorkCalendar[]) {
        super(`${primary.id}&${others.map((other) => other.id).join('&')}`, primary.zone, { overrides: [], week: new Map(), workweeks: [] });
        this.parts = [primary, ...others];
    }

    override piecesOn(day: number): Interval[] {
        const cached = this.intersected.get(day);
        if (cached) return cached;
        const lo = this.midnight(day);
        const hi = this.midnight(day + 1);
        let current = this.parts[0].piecesBetween(lo, hi);
        for (let index = 1; index < this.parts.length && current.length; index++) current = intersectIntervals(current, this.parts[index].piecesBetween(lo, hi));
        this.intersected.set(day, current);
        return current;
    }
}

/** Resolves the effective week of a calendar by walking its `baseId` chain: a child replaces only the weekdays it lists. */
function effectiveSource(record: GanttCalendarRecord, byId: ReadonlyMap<string, GanttCalendarRecord>): CalendarSource {
    const chain: GanttCalendarRecord[] = [];
    const seen = new Set<string>();
    for (let current: GanttCalendarRecord | undefined = record; current && !seen.has(current.id); current = current.baseId ? byId.get(current.baseId) : undefined) {
        seen.add(current.id);
        chain.push(current);
    }
    const week = new Map<number, ParsedShift[]>();
    const overrides: GanttCalendarOverride[] = [];
    const workweeks: CalendarSource['workweeks'][number][] = [];
    for (const calendar of [...chain].reverse()) {
        for (const entry of calendar.week) week.set(entry.day, parseShifts(entry.shifts));
        for (const override of calendar.overrides) overrides.push(override);
        for (const workweek of calendar.workweeks) workweeks.push(workweek);
    }
    return { overrides, week, workweeks };
}

/** Builds a resolved working calendar for each record. A record with an unknown zone is skipped. */
export function buildCalendars(records: readonly GanttCalendarRecord[]): Map<string, WorkCalendar> {
    const byId = new Map(records.map((record) => [record.id, record]));
    const out = new Map<string, WorkCalendar>();
    for (const record of records) out.set(record.id, new WorkCalendar(record.id, record.zone, effectiveSource(record, byId)));
    return out;
}

/** Civil day count of an instant in a zone. */
export const civilDayOf = (at: number, zone: string): number => Math.floor(instantToCivilMs(at, zone) / MS_DAY);
