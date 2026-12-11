/**
 * Read-only queries over an accepted snapshot: baseline variance and time-bucketed resource load.
 */
import type { GanttLoadResult, GanttRange, GanttResourceRecord, GanttResourceRef, GanttResult, GanttSignedDuration, GanttSignedWork, GanttSnapshot, GanttVarianceResult } from '@openng/optimus-ui/types/gantt';
import { WorkCalendar, buildCalendars } from './calendar';
import { DECIMAL_ONE, decimalDivide, formatDecimal, millisecondsToDecimal, parseDecimal } from './decimal';
import { diagnostic, fail, ok } from './diagnostics';
import { canonicalDuration, canonicalWork } from './quantity';
import { capacityAt } from './scheduler';
import { MS_DAY, civilFromDays, civilInstants, daysFromCivil, formatInstant, instantToCivilMs, isValidZone, isoWeekday, nextValidInstant, parseInstant } from './time';

const sign = (value: bigint): 1 | -1 => (value < 0n ? -1 : 1);
const abs = (value: bigint): bigint => (value < 0n ? -value : value);

const signedDuration = (seconds: bigint, basis: 'working' | 'elapsed'): GanttSignedDuration => ({ sign: sign(seconds), value: canonicalDuration(abs(seconds), basis) });
const signedWork = (seconds: bigint): GanttSignedWork => ({ sign: sign(seconds), value: canonicalWork(abs(seconds)) });

/** Signed current-minus-baseline differences per task. Elapsed instants are reported in seconds; working values use the quantity's own basis. */
export function queryGanttVariance(snapshot: GanttSnapshot, baselineId: string): GanttResult<GanttVarianceResult> {
    const baseline = snapshot.model.baselines.find(({ id }) => id === baselineId);
    if (!baseline) return fail('invalid', [diagnostic('invalid-reference', `Baseline "${baselineId}" does not exist.`, { path: '$.baselines', entities: [{ id: baselineId, kind: 'baseline' }] })]);
    const model = snapshot.model;
    const context = { documentId: model.id, editRevision: model.editRevision, editVersion: model.editVersion, settingsRevision: model.settingsRevision } as GanttVarianceResult['context'];
    const current = new Map((snapshot.schedule?.tasks ?? []).map((entry) => [`${entry.task.projectId}\u0000${entry.task.taskId}`, entry]));
    const captured = new Map(baseline.tasks.map((entry) => [`${entry.task.projectId}\u0000${entry.task.taskId}`, entry]));
    const tasks: GanttVarianceResult['tasks'][number][] = [];
    const seen = new Set<string>();
    const diff = (a: string | undefined, b: string | undefined): GanttSignedDuration | undefined => {
        const left = parseInstant(a);
        const right = parseInstant(b);
        return left === null || right === null ? undefined : signedDuration(millisecondsToDecimal(left - right), 'elapsed');
    };
    const entries = [...baseline.tasks.map(({ task }) => task), ...model.tasks.filter(({ id, projectId }) => !captured.has(`${projectId}\u0000${id}`)).map(({ id, projectId }) => ({ projectId, taskId: id }))];
    for (const ref of entries) {
        const id = `${ref.projectId}\u0000${ref.taskId}`;
        if (seen.has(id)) continue;
        seen.add(id);
        const now = current.get(id);
        const then = captured.get(id);
        if (!then) {
            tasks.push({ status: 'missing-baseline', task: ref });
            continue;
        }
        if (!now || !model.tasks.some((task) => task.id === ref.taskId && task.projectId === ref.projectId)) {
            tasks.push({ status: 'missing-current', task: ref });
            continue;
        }
        const row: GanttVarianceResult['tasks'][number] & { duration?: GanttSignedDuration; finish?: GanttSignedDuration; start?: GanttSignedDuration; work?: GanttSignedWork } = { status: 'comparable', task: ref };
        row.start = diff(now.start, then.start);
        row.finish = diff(now.finish, then.finish);
        if (now.duration && then.duration && (now.duration.basis ?? 'working') === (then.duration.basis ?? 'working')) {
            const a = parseDecimal(now.duration.value);
            const b = parseDecimal(then.duration.value);
            if (a !== null && b !== null) row.duration = signedDuration(a - b, now.duration.basis ?? 'working');
        }
        if (now.work && then.work) {
            const a = parseDecimal(now.work.value);
            const b = parseDecimal(then.work.value);
            if (a !== null && b !== null) row.work = signedWork(a - b);
        }
        if (row.start === undefined || row.finish === undefined) row.status = 'unresolved';
        tasks.push(row);
    }
    return ok({ baselineId, context, tasks });
}

// -------------------------------------------------------------------------------------------------------------------------------------
// Resource load
// -------------------------------------------------------------------------------------------------------------------------------------

const civilToInstant = (civilMs: number, zone: string): number => civilInstants(civilMs, zone)[0] ?? nextValidInstant(civilMs, zone);

/** The civil-aligned bucket boundaries covering `[start, end)` in `zone`. */
function bucketsOf(range: { end: number; start: number }, bucket: 'day' | 'week' | 'month', zone: string): { end: number; start: number }[] {
    const out: { end: number; start: number }[] = [];
    const first = Math.floor(instantToCivilMs(range.start, zone) / MS_DAY);
    let day = first;
    if (bucket === 'week') day -= isoWeekday(day) - 1;
    if (bucket === 'month') {
        const { month, year } = civilFromDays(day);
        day = daysFromCivil(year, month, 1);
    }
    const next = (days: number): number => {
        if (bucket === 'day') return days + 1;
        if (bucket === 'week') return days + 7;
        const { month, year } = civilFromDays(days);
        return month === 12 ? daysFromCivil(year + 1, 1, 1) : daysFromCivil(year, month + 1, 1);
    };
    for (let guard = 0; guard < 20000; guard++) {
        const following = next(day);
        const start = civilToInstant(day * MS_DAY, zone);
        const end = civilToInstant(following * MS_DAY, zone);
        if (start >= range.end) break;
        out.push({ end, start });
        day = following;
    }
    return out;
}

const refKey = (ref: GanttResourceRef): string => `${ref.scope}\u0000${ref.scope === 'project' ? ref.projectId : ''}\u0000${ref.resourceId}`;
const refOf = (resource: GanttResourceRecord): GanttResourceRef => (resource.scope.kind === 'document' ? { resourceId: resource.id, scope: 'document' } : { projectId: resource.scope.projectId, resourceId: resource.id, scope: 'project' });

/** Time-bucketed demand and capacity of work resources from the accepted schedule. Buckets are aligned to civil boundaries of `zone`. */
export function queryGanttLoad(snapshot: GanttSnapshot, options: { bucket: 'day' | 'week' | 'month'; range: GanttRange; resources?: readonly GanttResourceRef[]; zone: string }): GanttResult<GanttLoadResult> {
    if (!isValidZone(options.zone)) return fail('invalid', [diagnostic('invalid-zone', `"${options.zone}" is not a valid IANA timezone.`, { category: 'format', path: '$.zone' })]);
    const schedule = snapshot.schedule;
    if (!schedule) return fail('stale', [diagnostic('schedule-unavailable', 'No accepted schedule is available to query load from.', { category: 'schedule' })]);
    const start = parseInstant(options.range.start);
    const end = parseInstant(options.range.end);
    if (start === null || end === null || end <= start) return fail('invalid', [diagnostic('invalid-range', 'The load range must be a non-empty instant range.', { category: 'format', path: '$.range' })]);
    const model = snapshot.model;
    const calendars = buildCalendars(model.calendars as never);
    const fallback = [...calendars.values()][0] as WorkCalendar;
    const wanted = options.resources ? new Set(options.resources.map(refKey)) : null;
    const resources = model.resources.filter((resource) => resource.kind === 'work' && (!wanted || wanted.has(refKey(refOf(resource)))));
    const buckets = bucketsOf({ end, start }, options.bucket, options.zone);
    const result: GanttLoadResult['buckets'][number][] = [];
    for (const resource of resources) {
        const ref = refOf(resource);
        const key = refKey(ref);
        const periods: { end: number; start: number; units: bigint }[] = [];
        for (const entry of schedule.assignments) {
            const assignment = model.assignments.find(({ id, projectId }) => id === entry.assignment.assignmentId && projectId === entry.assignment.projectId);
            if (!assignment || assignment.kind !== 'work' || refKey(assignment.resource) !== key) continue;
            for (const period of entry.periods) periods.push({ end: parseInstant(period.range.end)!, start: parseInstant(period.range.start)!, units: parseDecimal(period.units) ?? 0n });
        }
        const calendar = (resource.calendarId ? calendars.get(resource.calendarId) : undefined) ?? fallback;
        const hostCalendars = { calendars, projectCalendar: fallback };
        for (const slot of buckets) {
            const from = Math.max(slot.start, start);
            const to = Math.min(slot.end, end);
            if (to <= from) continue;
            const edges = new Set<number>([from, to]);
            for (const period of periods) for (const at of [period.start, period.end]) if (at > from && at < to) edges.add(at);
            for (const period of resource.capacity?.periods ?? []) for (const at of [parseInstant(period.range.start)!, parseInstant(period.range.end)!]) if (at > from && at < to) edges.add(at);
            for (const piece of calendar.piecesBetween(from, to)) {
                if (piece.start > from) edges.add(piece.start);
                if (piece.end < to) edges.add(piece.end);
            }
            const sorted = [...edges].sort((a, b) => a - b);
            let demand = 0n;
            let capacity = 0n;
            let peak = 0n;
            const overloads: GanttRange[] = [];
            let open: { end: number; start: number } | null = null;
            for (let index = 0; index + 1 < sorted.length; index++) {
                const a = sorted[index];
                const b = sorted[index + 1];
                const middle = Math.floor((a + b) / 2);
                let units = 0n;
                for (const period of periods) if (period.start <= middle && period.end > middle) units += period.units;
                const limit = capacityAt(hostCalendars, resource, middle);
                const span = millisecondsToDecimal(b - a);
                demand += (units * span) / DECIMAL_ONE;
                capacity += (limit * span) / DECIMAL_ONE;
                if (units > peak) peak = units;
                if (units > limit) {
                    if (open && open.end === a) open.end = b;
                    else {
                        open = { end: b, start: a };
                        overloads.push(open as never);
                    }
                }
            }
            result.push({
                capacity: canonicalWork(capacity),
                demand: canonicalWork(demand),
                overloads: overloads.map((range) => ({ end: formatInstant(range.end as never), start: formatInstant(range.start as never) })) as never,
                peakUnits: formatDecimal(peak),
                range: { end: formatInstant(to), start: formatInstant(from) },
                resource: ref
            });
        }
    }
    void decimalDivide;
    return ok({ bucket: options.bucket, buckets: result, context: schedule.context, diagnostics: schedule.diagnostics, status: schedule.status === 'complete' ? 'complete' : 'partial', zone: options.zone });
}
