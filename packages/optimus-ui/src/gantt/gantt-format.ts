import type { GanttColumn, GanttInstant, GanttJson, GanttModel, GanttProjectRecord, GanttReadonly, GanttSnapshot, GanttTaskRecord, GanttTaskSchedule, GanttText } from '@openng/optimus-ui/types/gantt';
import { conversionsOf, formatGanttQuantity, quantitySeconds } from './core/quantity';
import { parseInstant } from './core/time';

/** Everything a formatter needs of the root: the locale, the zone and the text. */
export interface GanttFormatEnv {
    readonly locale: string;
    readonly text: Readonly<GanttText>;
    readonly zone: string;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

/** A cached `Intl.DateTimeFormat`; an unsupported locale or zone throws, like `Intl`. */
export function dateFormatter(locale: string, zone: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
    const key = `${locale}|${zone}|${JSON.stringify(options)}`;
    let formatter = formatters.get(key);
    if (!formatter) {
        formatter = new Intl.DateTimeFormat(locale, { ...options, timeZone: zone });
        formatters.set(key, formatter);
    }
    return formatter;
}

/** Whether a locale and a zone are accepted by `Intl`. */
export function validDisplay(locale: string, zone: string): boolean {
    try {
        dateFormatter(locale, zone, { year: 'numeric' }).format(0);
        return true;
    } catch {
        return false;
    }
}

/** `Nov 16, 2026, 12:00 PM`: a date and a time in the display zone. */
export function formatDateTime(ms: number, env: Pick<GanttFormatEnv, 'locale' | 'zone'>): string {
    return dateFormatter(env.locale, env.zone, { dateStyle: 'medium', timeStyle: 'short' }).format(ms);
}

/** `Nov 16, 22:00`: the date and 24 hour time of a Grid cell, without the year. */
export function formatGridDateTime(ms: number, env: Pick<GanttFormatEnv, 'locale' | 'zone'>): string {
    return dateFormatter(env.locale, env.zone, { day: 'numeric', hour: '2-digit', hourCycle: 'h23', minute: '2-digit', month: 'short' }).format(ms);
}

/** The range between two instants as `Intl` writes it (`Nov 16, 2026, 8:00 AM – 4:00 PM` when both are on the same day). */
export function formatDateRange(from: number, to: number, env: Pick<GanttFormatEnv, 'locale' | 'zone'>): string {
    return dateFormatter(env.locale, env.zone, { dateStyle: 'medium', timeStyle: 'short' }).formatRange(from, to);
}

/** `Monday, November 16, 2026`: the full date, for titles and accessible names. */
export function formatFullDate(ms: number, env: Pick<GanttFormatEnv, 'locale' | 'zone'>): string {
    return dateFormatter(env.locale, env.zone, { dateStyle: 'full' }).format(ms);
}

/** `Nov 16`: month and day. */
export function formatMonthDay(ms: number, env: Pick<GanttFormatEnv, 'locale' | 'zone'>): string {
    return dateFormatter(env.locale, env.zone, { day: 'numeric', month: 'short' }).format(ms);
}

/** `Mon, Nov 16`: weekday, month and day (the upper tier caption of a day when its cell is wide). */
export function formatWeekdayMonthDay(ms: number, env: Pick<GanttFormatEnv, 'locale' | 'zone'>): string {
    return dateFormatter(env.locale, env.zone, { day: 'numeric', month: 'short', weekday: 'short' }).format(ms);
}

/** `11/16`: numeric month and day (the upper tier caption of a day when its cell is narrow). */
export function formatNumericMonthDay(ms: number, env: Pick<GanttFormatEnv, 'locale' | 'zone'>): string {
    return dateFormatter(env.locale, env.zone, { day: 'numeric', month: 'numeric' }).format(ms);
}

/** `16`: the day of the month alone. */
export function formatDayNumber(ms: number, env: Pick<GanttFormatEnv, 'locale' | 'zone'>): string {
    return dateFormatter(env.locale, env.zone, { day: 'numeric' }).format(ms);
}

/** `Nov 2026`. */
export function formatMonthShortYear(ms: number, env: Pick<GanttFormatEnv, 'locale' | 'zone'>): string {
    return dateFormatter(env.locale, env.zone, { month: 'short', year: 'numeric' }).format(ms);
}

/** `Mon`: the short weekday. */
export function formatWeekday(ms: number, env: Pick<GanttFormatEnv, 'locale' | 'zone'>): string {
    return dateFormatter(env.locale, env.zone, { weekday: 'short' }).format(ms);
}

/** `November 2026`. */
export function formatMonthYear(ms: number, env: Pick<GanttFormatEnv, 'locale' | 'zone'>): string {
    return dateFormatter(env.locale, env.zone, { month: 'long', year: 'numeric' }).format(ms);
}

/** `Nov`. */
export function formatMonthShort(ms: number, env: Pick<GanttFormatEnv, 'locale' | 'zone'>): string {
    return dateFormatter(env.locale, env.zone, { month: 'short' }).format(ms);
}

/** `2026`. */
export function formatYear(ms: number, env: Pick<GanttFormatEnv, 'locale' | 'zone'>): string {
    return dateFormatter(env.locale, env.zone, { year: 'numeric' }).format(ms);
}

/** `14:00`: a time of day (24 hour, two digits), the caption of a lower header cell. */
export function formatClock(ms: number, env: Pick<GanttFormatEnv, 'locale' | 'zone'>): string {
    return dateFormatter(env.locale, env.zone, { hour: '2-digit', hourCycle: 'h23', minute: '2-digit' }).format(ms);
}

/** The accepted start and finish of a schedule as milliseconds, or `null` when the task has no complete dates. */
export function scheduleBounds(schedule: GanttReadonly<GanttTaskSchedule> | null): { finish: number; start: number } | null {
    if (!schedule || schedule.start === undefined || schedule.finish === undefined) return null;
    const start = parseInstant(schedule.start);
    const finish = parseInstant(schedule.finish);
    return start === null || finish === null ? null : { finish, start };
}

/** The settings of the project a task belongs to (`hoursPerDay`, `hoursPerWeek`) for quantity text. */
export function projectSettings(model: GanttReadonly<GanttModel>, projectId: string): GanttProjectRecord['settings'] | undefined {
    return model.projects.find((project) => project.id === projectId)?.settings;
}

/** A duration as text (`1.125 days`): always in days, up to three decimals, `noDuration` (`no duration`) when the schedule has none. */
export function durationText(schedule: GanttReadonly<GanttTaskSchedule> | null, task: GanttReadonly<GanttTaskRecord>, model: GanttReadonly<GanttModel>, env: GanttFormatEnv): string {
    const duration = schedule?.duration;
    if (!duration) return '';
    try {
        return formatGanttQuantity(duration, { locale: env.locale, maximumFractionDigits: 3, settings: projectSettings(model, task.projectId), text: env.text, unit: 'day' });
    } catch {
        return '';
    }
}

/** Effort as text (`8 hours`): in hours, up to three decimals, empty when the schedule has none. */
export function workText(schedule: GanttReadonly<GanttTaskSchedule> | null, task: GanttReadonly<GanttTaskRecord>, model: GanttReadonly<GanttModel>, env: GanttFormatEnv): string {
    const work = schedule?.work;
    if (!work) return '';
    try {
        return formatGanttQuantity(work, { locale: env.locale, maximumFractionDigits: 3, settings: projectSettings(model, task.projectId), text: env.text, unit: 'hour' });
    } catch {
        return '';
    }
}

/** The completion of a task, 0 to 100: physical, then duration, then work completion (own values only; the summary roll-up is the caller's). The record stores fractions from 0 to 1. */
export function ownCompletion(task: GanttReadonly<GanttTaskRecord>): number | null {
    const raw = task.completion?.physical ?? task.completion?.duration ?? task.completion?.work;
    if (raw === undefined) return null;
    const value = Number(raw) * 100;
    return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : null;
}

/** A column's value as the template and the sort see it: the text the Grid shows for `duration` and `work`, the canonical instant for `start`/`finish`, the stored value for custom fields. */
export function columnValue(column: GanttReadonly<GanttColumn>, task: GanttReadonly<GanttTaskRecord>, schedule: GanttReadonly<GanttTaskSchedule> | null, model: GanttReadonly<GanttModel>, env: GanttFormatEnv): GanttJson {
    const value = column.value;
    if (value.kind === 'custom') {
        // A column names the custom field by its id; the task stores the value under `namespace:name`.
        const field = (model.customFields ?? []).find((custom) => custom.id === value.fieldId);
        return field ? ((task.data?.[`${field.namespace}:${field.name}`] ?? null) as GanttJson) : null;
    }
    switch (value.field) {
        case 'name':
            return task.name;
        case 'start':
            return schedule?.start ?? task.start ?? null;
        case 'finish':
            return schedule?.finish ?? task.finish ?? null;
        case 'duration':
            return durationText(schedule, task, model, env) || null;
        case 'work':
            return workText(schedule, task, model, env) || null;
        case 'physicalCompletion':
            // The stored ratio as it is (`0.75`), not a percentage.
            return (task.completion?.physical ?? null) as GanttJson;
        case 'wbs':
            return task.wbs ?? null;
        case 'resources': {
            const names = model.assignments
                .filter((assignment) => assignment.task.taskId === task.id && assignment.task.projectId === task.projectId)
                .map((assignment) => model.resources.find((resource) => resource.id === assignment.resource.resourceId)?.name)
                .filter((name): name is string => !!name);
            return names.join(', ');
        }
    }
}

/** The text a Grid cell shows by default for a column value: dates in the short Grid format, `—` for an empty value, anything else as it is. */
export function cellText(column: GanttReadonly<GanttColumn>, value: GanttJson, env: GanttFormatEnv): string {
    if (value === null || value === undefined) return '\u2014';
    const field = column.value.kind === 'builtin' ? column.value.field : null;
    if ((field === 'start' || field === 'finish') && typeof value === 'string') {
        const ms = parseInstant(value);
        if (ms !== null) {
            try {
                return formatGridDateTime(ms, env);
            } catch {
                return value;
            }
        }
    }
    return typeof value === 'object' ? JSON.stringify(value) : String(value);
}

/** Compares two column values: numbers numerically, dates by instant, text with the locale collation; empty values last. */
export function compareValues(a: GanttJson, b: GanttJson, locale: string): number {
    const emptyA = a === null || a === undefined || a === '';
    const emptyB = b === null || b === undefined || b === '';
    if (emptyA || emptyB) return emptyA === emptyB ? 0 : emptyA ? 1 : -1;
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
    const textA = String(a);
    const textB = String(b);
    const instantA = parseInstant(textA);
    const instantB = parseInstant(textB);
    if (instantA !== null && instantB !== null) return instantA - instantB;
    const numberA = Number(textA);
    const numberB = Number(textB);
    if (textA.trim() !== '' && textB.trim() !== '' && Number.isFinite(numberA) && Number.isFinite(numberB)) return numberA - numberB;
    try {
        return new Intl.Collator(locale, { numeric: true, sensitivity: 'base' }).compare(textA, textB);
    } catch {
        return textA < textB ? -1 : textA > textB ? 1 : 0;
    }
}

/** The kind word of a task: Task, Summary or Milestone. */
export function kindWord(task: GanttReadonly<GanttTaskRecord>, text: Readonly<GanttText>): string {
    switch (task.kind) {
        case 'summary':
            return text.summary;
        case 'milestone':
            return text.milestone;
        case 'extension':
            return text.extensionTask;
        default:
            return text.task;
    }
}

/**
 * The accessible name of a task bar, which is also the text of its default tooltip: `Build checkout · Task · Nov 16, 2026, 8:00 AM – 4:00 PM · 1 day · scheduled`. The range is
 * written by `Intl` (the date once when both ends are on one day), the duration is in days, and only a summary carries its completion after the kind (`Summary, 70% complete`).
 */
export function taskbarLabel(task: GanttReadonly<GanttTaskRecord>, schedule: GanttReadonly<GanttTaskSchedule> | null, progress: number, model: GanttReadonly<GanttModel>, env: GanttFormatEnv): string {
    const text = env.text;
    const bounds = scheduleBounds(schedule);
    const status = text.formatTaskStatus(schedule?.status ?? 'pending');
    let kind = kindWord(task, text);
    if (task.kind === 'summary') {
        const formatted = (() => {
            try {
                return new Intl.NumberFormat(env.locale, { maximumFractionDigits: 0, style: 'percent' }).format(progress / 100);
            } catch {
                return `${Math.round(progress)}%`;
            }
        })();
        kind = text.formatSummaryProgress(kind, progress, formatted);
    }
    if (!bounds) return text.formatUnscheduledTask(task.name, status);
    const range = formatDateRange(bounds.start, bounds.finish, env);
    return text.formatTimelineTaskLabel(task.name, kind, range, durationText(schedule, task, model, env), status);
}

/** The snapshot's project record. */
export function projectOf(snapshot: GanttReadonly<GanttSnapshot>, projectId: string): GanttReadonly<GanttProjectRecord> | undefined {
    return snapshot.model.projects.find((project) => project.id === projectId);
}

/** An instant of a snapshot as milliseconds (`null` when absent or invalid). */
export function instantMs(instant: GanttInstant | undefined | null): number | null {
    return instant === undefined || instant === null ? null : parseInstant(instant);
}

/**
 * The unrounded, working-duration-weighted completion of each summary's descendants (`null` for a summary with no descendant of positive duration). Only tasks and
 * milestones that are not summaries count, weighted by their scheduled working duration; a task with no completion counts as 0.
 */
export function rollupProgress(model: GanttReadonly<GanttModel>, projectId: string, schedules: ReadonlyMap<string, GanttReadonly<GanttTaskSchedule>>): Map<string, number | null> {
    const tasks = model.tasks.filter((task) => task.projectId === projectId);
    const children = new Map<string | null, GanttReadonly<GanttTaskRecord>[]>();
    for (const task of tasks) {
        const list = children.get(task.parentId);
        if (list) list.push(task);
        else children.set(task.parentId, [task]);
    }
    const conversions = conversionsOf(projectSettings(model, projectId));
    const result = new Map<string, number | null>();
    const visit = (task: GanttReadonly<GanttTaskRecord>): { done: number; weight: number } => {
        const kids = children.get(task.id) ?? [];
        if (task.kind !== 'summary' && kids.length === 0) {
            const schedule = schedules.get(task.id);
            const duration = schedule?.duration ?? task.duration;
            const seconds = duration ? quantitySeconds(duration, conversions) : null;
            const weight = seconds === null || seconds <= 0n ? 0 : Number(seconds);
            return { done: weight * (ownCompletion(task) ?? 0), weight };
        }
        let done = 0;
        let weight = 0;
        for (const kid of kids) {
            const part = visit(kid);
            done += part.done;
            weight += part.weight;
        }
        result.set(task.id, weight > 0 ? done / weight : null);
        return { done, weight };
    };
    for (const root of children.get(null) ?? []) visit(root);
    return result;
}

/** An instant as the original writes it in `data-start` and `data-finish` of a bar: seconds precision with a `Z` (`2026-11-16T12:00:00Z`) when it has no milliseconds. */
export function plainInstant(instant: string | undefined | null): string | null {
    return instant ? instant.replace(/\.000Z$/, 'Z') : null;
}
