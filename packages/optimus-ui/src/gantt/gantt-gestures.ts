import type { GanttCommand, GanttReadonly, GanttTaskRecord, GanttTaskRef, GanttText } from '@openng/optimus-ui/types/gantt';
import { formatInstant, MS_HOUR } from './core/time';
import type { GanttAxis } from './gantt-axis';

/** The two instants of a task during a gesture, in ms. */
export interface GanttSpan {
    readonly finish: number;
    readonly start: number;
}

/** The nearest boundary of the lower tier of the axis to `ms` (the snap grid of the gestures), clamped to the axis. */
export function snapMs(axis: GanttAxis, ms: number): number {
    const cells = axis.lower;
    if (cells.length === 0) return ms;
    if (ms <= cells[0].start) return cells[0].start;
    const last = cells[cells.length - 1];
    if (ms >= last.end) return last.end;
    let low = 0;
    let high = cells.length - 1;
    while (low < high) {
        const middle = (low + high + 1) >> 1;
        if (cells[middle].start <= ms) low = middle;
        else high = middle - 1;
    }
    const cell = cells[low];
    return ms - cell.start <= cell.end - ms ? cell.start : cell.end;
}

/** The boundary one snap step after (`+1`) or before (`-1`) `ms`: the next lower-tier boundary strictly beyond it. */
export function stepMs(axis: GanttAxis, ms: number, direction: 1 | -1): number {
    const cells = axis.lower;
    if (cells.length === 0) return ms;
    if (direction === 1) {
        for (const cell of cells) if (cell.end > ms) return cell.end;
        return cells[cells.length - 1].end;
    }
    for (let index = cells.length - 1; index >= 0; index -= 1) if (cells[index].start < ms) return cells[index].start;
    return cells[0].start;
}

/** A moved task: its start snapped where the pointer put it, its length kept. `inlineDelta` is the pointer travel along the inline axis, in px. */
export function moveSpan(before: GanttSpan, inlineDelta: number, axis: GanttAxis): GanttSpan {
    const startX = axis.toX(before.start);
    const start = snapMs(axis, axis.toMs(startX + inlineDelta));
    return { finish: start + (before.finish - before.start), start };
}

/** A task with one edge dragged to the pointer, snapped; `inlineX` is the pointer position along the inline axis in the timeline content. */
export function resizeSpan(before: GanttSpan, edge: 'start' | 'finish', inlineX: number, axis: GanttAxis): GanttSpan {
    const ms = snapMs(axis, axis.toMs(inlineX));
    return edge === 'finish' ? { finish: ms, start: before.start } : { finish: before.finish, start: ms };
}

/** A task with its length kept and start moved by `steps` snap steps. */
export function stepMove(before: GanttSpan, steps: 1 | -1, axis: GanttAxis): GanttSpan {
    const start = stepMs(axis, before.start, steps);
    return { finish: start + (before.finish - before.start), start };
}

/** A task with one edge moved by one snap step. */
export function stepResize(before: GanttSpan, edge: 'start' | 'finish', steps: 1 | -1, axis: GanttAxis): GanttSpan {
    return edge === 'finish' ? { finish: stepMs(axis, before.finish, steps), start: before.start } : { finish: before.finish, start: stepMs(axis, before.start, steps) };
}

/** Whether a candidate is a valid span for the kind: a task needs a finish after its start, a milestone has equal bounds. */
export function validSpan(span: GanttSpan, kind: GanttReadonly<GanttTaskRecord>['kind']): boolean {
    if (!Number.isFinite(span.start) || !Number.isFinite(span.finish)) return false;
    return kind === 'milestone' ? span.start === span.finish : span.finish > span.start;
}

/** Whether two spans are the same. */
export const sameSpan = (a: GanttSpan, b: GanttSpan): boolean => a.start === b.start && a.finish === b.finish;

/**
 * The commands a drop sends: a manual start and finish (the task becomes manual, so its dates are the ones the gesture chose). A resize of a manual task writes only the
 * edge it moved; a move, or a resize of an automatic task, writes both so the other end keeps the date the task showed.
 */
export function gestureCommands(task: GanttReadonly<GanttTaskRecord>, ref: GanttTaskRef, mode: 'move' | 'resize', edge: 'start' | 'finish' | null, before: GanttSpan, after: GanttSpan): GanttCommand[] {
    const command = (which: 'start' | 'finish', at: number): GanttCommand => ({ at: formatInstant(at), edge: which, intent: 'manual', kind: 'set-task-date', task: ref });
    if (task.kind === 'milestone') return [command('start', after.start)];
    if (mode === 'resize' && edge && task.mode === 'manual') return [command(edge, edge === 'start' ? after.start : after.finish)];
    const commands: GanttCommand[] = [];
    if (after.start !== before.start || task.mode !== 'manual' || mode === 'move') commands.push(command('start', after.start));
    if (after.finish !== before.finish || task.mode !== 'manual' || mode === 'move') commands.push(command('finish', after.finish));
    return commands;
}

/** The length of a span as text: hours under two days, else days (`8 hours`, `3 days`). */
export function elapsedText(span: GanttSpan, text: Readonly<GanttText>, locale: string): string {
    const hours = Math.max(0, (span.finish - span.start) / MS_HOUR);
    const number = (value: number): string => {
        try {
            return new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value);
        } catch {
            return String(Math.round(value * 10) / 10);
        }
    };
    if (hours < 48) {
        const value = number(hours);
        return text.formatTaskDuration(value, 'hour');
    }
    return text.formatTaskDuration(number(hours / 24), 'day');
}
