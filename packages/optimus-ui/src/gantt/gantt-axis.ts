import { MS_DAY, MS_HOUR, civilFromDays, daysFromCivil, instantToCivilMs, isoWeekday, nextValidInstant } from './core/time';
import { formatClock, formatDayNumber, formatFullDate, formatMonthDay, formatMonthShortYear, formatMonthYear, formatNumericMonthDay, formatWeekday, formatWeekdayMonthDay, formatYear, type GanttFormatEnv } from './gantt-format';

export type GanttScale = 'day' | 'week' | 'month';

/** A cell of the lower tier. */
export interface GanttAxisCell {
    readonly caption: string;
    /** End of the interval, exclusive (ms). */
    readonly end: number;
    readonly nonworking: boolean;
    /** Start of the interval (ms). */
    readonly start: number;
    readonly title: string;
    readonly width: number;
    /** Offset in px from the inline start of the axis, in displayed order (mirrored when the time runs in reverse). */
    readonly x: number;
}

/** A group of the upper tier. */
export interface GanttAxisGroup {
    readonly caption: string;
    /** A group of a day has `role="group"` and an accessible name. */
    readonly day: boolean;
    readonly end: number;
    readonly start: number;
    readonly title: string;
    readonly width: number;
    readonly x: number;
}

/** The time axis of the Timeline: two tiers of cells and the mapping between instants and pixels. */
export interface GanttAxis {
    readonly cellWidth: number;
    readonly end: number;
    readonly lower: readonly GanttAxisCell[];
    readonly reverse: boolean;
    readonly scale: GanttScale;
    readonly start: number;
    readonly upper: readonly GanttAxisGroup[];
    /** Total width in px. */
    readonly width: number;
    /** The instant at a pixel offset from the inline start. */
    toMs(x: number): number;
    /** The pixel offset from the inline start of an instant (extrapolated outside the range). */
    toX(ms: number): number;
}

export interface GanttAxisOptions {
    readonly cellWidth: number;
    readonly env: GanttFormatEnv;
    /** The instants of the range: it is widened to whole intervals. */
    readonly rangeEnd: number;
    readonly rangeStart: number;
    readonly reverse: boolean;
    readonly scale: GanttScale;
    /** Whether `[start, end)` has no working time in the project calendar. */
    isNonworking?(start: number, end: number): boolean;
    /** The least width of the axis (the viewport): cells are added after the range (before it in reverse time) until it is filled. */
    readonly minWidth?: number;
}

const MIN_SUBCELL = 48;
const DIVISORS = [24, 12, 8, 6, 4, 3, 2, 1];

/** How many cells a day of `cellWidth` px is split into: the most (of 1, 2, 3, 4, 6, 8, 12, 24) that keeps each at least 48 px. */
export function daySubdivisions(cellWidth: number): number {
    for (const count of DIVISORS) if (cellWidth / count >= MIN_SUBCELL) return count;
    return 1;
}

/** The civil day number (days since 1970-01-01 on the wall clock) of an instant in a zone. */
export const civilDay = (ms: number, zone: string): number => Math.floor(instantToCivilMs(ms, zone) / MS_DAY);

/** The instant at which a civil wall time occurs (the first valid one after a gap, the earlier of an overlap). */
export const civilInstant = (civilMs: number, zone: string): number => nextValidInstant(civilMs, zone);

/** The start of the civil day `day`. */
export const dayStart = (day: number, zone: string): number => civilInstant(day * MS_DAY, zone);

/** Monday on or before a civil day. */
export const weekStartDay = (day: number): number => day - (isoWeekday(day) - 1);

/** The first day of the month that holds a civil day. */
export function monthStartDay(day: number): number {
    const civil = civilFromDays(day);
    return daysFromCivil(civil.year, civil.month, 1);
}

/** The first day of the month after the one that holds a civil day. */
export function nextMonthStartDay(day: number): number {
    const civil = civilFromDays(day);
    return civil.month === 12 ? daysFromCivil(civil.year + 1, 1, 1) : daysFromCivil(civil.year, civil.month + 1, 1);
}

/** The start of the interval of `scale` that holds `ms`. */
export function floorToScale(ms: number, scale: GanttScale, zone: string): number {
    const day = civilDay(ms, zone);
    return dayStart(scale === 'day' ? day : scale === 'week' ? weekStartDay(day) : monthStartDay(day), zone);
}

/** The next interval boundary of `scale` strictly after the interval that holds `ms`. */
export function nextBoundary(ms: number, scale: GanttScale, zone: string): number {
    const day = civilDay(ms, zone);
    return dayStart(scale === 'day' ? day + 1 : scale === 'week' ? weekStartDay(day) + 7 : nextMonthStartDay(day), zone);
}

/** The first boundary at or after `ms`. */
export function ceilToScale(ms: number, scale: GanttScale, zone: string): number {
    const floor = floorToScale(ms, scale, zone);
    return floor >= ms ? floor : nextBoundary(ms, scale, zone);
}

/** Builds the axis of a Timeline. */
export function buildAxis(options: GanttAxisOptions): GanttAxis {
    const { cellWidth, env, scale, reverse } = options;
    const zone = env.zone;
    const minWidth = options.minWidth ?? 0;
    const minCells = minWidth > 0 ? Math.ceil(minWidth / cellWidth) : 0;
    let start = floorToScale(options.rangeStart, scale, zone);
    // In reverse time the cells that fill the viewport go before the range (they end on the right).
    if (reverse && minCells > 1) {
        let back = floorToScale(options.rangeEnd, scale, zone);
        for (let step = 1; step < minCells; step += 1) back = floorToScale(back - 1, scale, zone);
        if (back < start) start = back;
    }

    // Whole intervals of the scale from `start` until one is past the range's end (and the axis fills the viewport), like the original: a range that ends exactly on a
    // boundary still gets the interval that starts there.
    const intervals: { end: number; start: number }[] = [];
    let cursor = start;
    for (let guard = 0; guard < 200000; guard += 1) {
        const next = nextBoundary(cursor, scale, zone);
        intervals.push({ end: next, start: cursor });
        cursor = next;
        if (cursor > options.rangeEnd && intervals.length >= minCells) break;
    }
    const end = cursor;

    const raw: { caption: string; end: number; nonworking: boolean; start: number; title: string; width: number; x: number }[] = [];
    const groups: { caption: string; day: boolean; end: number; start: number; title: string; width: number; x: number }[] = [];
    const nonworking = (from: number, to: number): boolean => (options.isNonworking ? options.isNonworking(from, to) : false);
    let x = 0;

    if (scale === 'day') {
        const parts = daySubdivisions(cellWidth);
        for (const interval of intervals) {
            const day = civilDay(interval.start, zone);
            const bounds: number[] = [interval.start];
            for (let part = 1; part < parts; part += 1) bounds.push(civilInstant(day * MS_DAY + (part * 24 * MS_HOUR) / parts, zone));
            bounds.push(interval.end);
            const span = interval.end - interval.start;
            const groupX = x;
            for (let part = 0; part < parts; part += 1) {
                const from = bounds[part];
                const to = bounds[part + 1];
                const width = span > 0 ? (cellWidth * (to - from)) / span : cellWidth / parts;
                const clock = formatClock(from, env);
                raw.push({ caption: parts === 1 ? formatWeekday(from, env) : clock, end: to, nonworking: nonworking(from, to), start: from, title: parts === 1 ? '00:00' : clock, width, x });
                x += width;
            }
            groups.push({
                // The caption of a day shortens with its cell: weekday and date from 112 px, the date from 56, month and day numbers from 40, the day alone below.
                caption: cellWidth >= 112 ? formatWeekdayMonthDay(interval.start, env) : cellWidth >= 56 ? formatMonthDay(interval.start, env) : cellWidth >= 40 ? formatNumericMonthDay(interval.start, env) : formatDayNumber(interval.start, env),
                day: true,
                end: interval.end,
                start: interval.start,
                title: formatFullDate(interval.start, env),
                width: cellWidth,
                x: groupX
            });
        }
    } else {
        // The upper tier groups the cells by month (week scale) or year (month scale); a group is captioned in full ("November 2026") when the groups are wide
        // enough (160 px, the first and last aside), else in short ("Nov 2026").
        interface Span {
            end: number;
            full: string;
            key: string;
            short: string;
            start: number;
            width: number;
            x: number;
        }
        let current: Span | null = null;
        const spans: Span[] = [];
        for (const interval of intervals) {
            raw.push({
                caption: scale === 'week' ? formatMonthDay(interval.start, env) : formatMonthShortYear(interval.start, env),
                end: interval.end,
                nonworking: false,
                start: interval.start,
                title: scale === 'week' ? formatMonthDay(interval.start, env) : formatMonthShortYear(interval.start, env),
                width: cellWidth,
                x
            });
            const full = scale === 'week' ? formatMonthYear(interval.start, env) : formatYear(interval.start, env);
            if (current && current.key === full) {
                current.end = interval.end;
                current.width += cellWidth;
            } else {
                current = { end: interval.end, full, key: full, short: scale === 'week' ? formatMonthShortYear(interval.start, env) : full, start: interval.start, width: cellWidth, x };
                spans.push(current);
            }
            x += cellWidth;
        }
        const inner = spans.length > 2 ? spans.slice(1, -1) : spans;
        const widths = inner.map((span) => span.width);
        const roomy = (spans.length > 2 ? Math.min(...widths) : Math.max(0, ...widths)) >= 160;
        for (const span of spans) groups.push({ caption: roomy ? span.full : span.short, day: false, end: span.end, start: span.start, title: span.full, width: span.width, x: span.x });
    }

    const width = x;
    const place = <T extends { width: number; x: number }>(item: T): T => (reverse ? { ...item, x: width - item.x - item.width } : item);
    const lower: GanttAxisCell[] = raw.map(place);
    const upper: GanttAxisGroup[] = groups.map(place);

    // Mapping between instants and the pixel offset in time order (before mirroring).
    const forward = raw;
    const find = (ms: number): number => {
        let low = 0;
        let high = forward.length - 1;
        while (low < high) {
            const middle = (low + high + 1) >> 1;
            if (forward[middle].start <= ms) low = middle;
            else high = middle - 1;
        }
        return low;
    };
    const toForwardX = (ms: number): number => {
        const cell = forward[find(ms)];
        const span = cell.end - cell.start;
        return cell.x + (span > 0 ? ((ms - cell.start) / span) * cell.width : 0);
    };
    const toForwardMs = (px: number): number => {
        let low = 0;
        let high = forward.length - 1;
        while (low < high) {
            const middle = (low + high + 1) >> 1;
            if (forward[middle].x <= px) low = middle;
            else high = middle - 1;
        }
        const cell = forward[low];
        return cell.start + (cell.width > 0 ? ((px - cell.x) / cell.width) * (cell.end - cell.start) : 0);
    };

    return {
        cellWidth,
        end,
        lower,
        reverse,
        scale,
        start,
        toMs: (px) => toForwardMs(reverse ? width - px : px),
        toX: (ms) => (reverse ? width - toForwardX(ms) : toForwardX(ms)),
        upper,
        width
    };
}

/** The range of instants a Timeline shows: the least and the greatest of the project's dates (`dates`), or just `fallbackStart` (the project's anchor) when there are none. */
export function axisRange(dates: readonly number[], fallbackStart: number): { end: number; start: number } {
    if (dates.length === 0) return { end: fallbackStart, start: fallbackStart };
    let start = Infinity;
    let end = -Infinity;
    for (const date of dates) {
        if (date < start) start = date;
        if (date > end) end = date;
    }
    return { end, start };
}
