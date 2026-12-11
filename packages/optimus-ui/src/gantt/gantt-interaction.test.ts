import type { GanttSelectionMode, GanttTaskRef } from '@openng/optimus-ui/types/gantt';
import { describe, expect, it } from 'vitest';
import { MS_DAY } from './core/time';
import { buildAxis } from './gantt-axis';
import type { GanttRow } from './gantt-context';
import { gridChord, gridNavigate, PAGE_ROWS, timelineNavigate, type GanttKeyPress } from './gantt-navigation';
import { elapsedText, gestureCommands, moveSpan, resizeSpan, sameSpan, snapMs, stepMove, stepMs, stepResize, validSpan } from './gantt-gestures';
import { GanttSelectionPicker } from './gantt-selection';
import { ENGLISH_GANTT_TEXT } from './core/text';

const ref = (taskId: string): GanttTaskRef => ({ projectId: 'p', taskId });
const rows = (count: number): GanttRow[] =>
    Array.from({ length: count }, (_, index) => ({ expanded: undefined, height: 36, index, level: 1, posInSet: index + 1, ref: ref(`t${index}`), schedule: null, setSize: count, task: {} as never, top: index * 36 }));

function picker(mode: GanttSelectionMode, count = 6) {
    let selection: readonly GanttTaskRef[] = [];
    const list = rows(count);
    const instance = new GanttSelectionPicker({ mode: () => mode, rows: () => list, selection: () => selection, set: (next) => (selection = next) });
    return { instance, ids: () => selection.map((item) => item.taskId) };
}

describe('GanttSelectionPicker', () => {
    it('selects one task on click in single mode and ignores modifiers', () => {
        const { instance, ids } = picker('single');
        instance.click(ref('t1'), { ctrl: false, shift: false });
        instance.click(ref('t3'), { ctrl: true, shift: true });
        expect(ids()).toEqual(['t3']);
    });

    it('toggles with ctrl and ranges with shift in multiple mode', () => {
        const { instance, ids } = picker('multiple');
        instance.click(ref('t1'), { ctrl: false, shift: false });
        instance.click(ref('t3'), { ctrl: true, shift: false });
        expect(ids()).toEqual(['t1', 't3']);
        instance.click(ref('t1'), { ctrl: true, shift: false });
        expect(ids()).toEqual(['t3']);
        instance.click(ref('t5'), { ctrl: false, shift: true });
        expect(ids()).toEqual(['t3', 't4', 't5']);
        instance.click(ref('t0'), { ctrl: false, shift: true });
        expect(ids()).toEqual(['t0', 't1', 't2', 't3']);
    });

    it('does nothing in none mode', () => {
        const { instance, ids } = picker('none');
        instance.click(ref('t1'), { ctrl: false, shift: false });
        instance.enter(ref('t1'));
        expect(instance.space(ref('t1'))).toBe(false);
        expect(instance.selectAll()).toBe(false);
        expect(instance.clear()).toBe(false);
        expect(ids()).toEqual([]);
    });

    it('Space toggles in multiple mode and selects in single mode', () => {
        const multiple = picker('multiple');
        expect(multiple.instance.space(ref('t2'))).toBe(true);
        expect(multiple.ids()).toEqual(['t2']);
        expect(multiple.instance.space(ref('t2'))).toBe(true);
        expect(multiple.ids()).toEqual([]);
        const single = picker('single');
        expect(single.instance.space(ref('t2'))).toBe(false);
        expect(single.ids()).toEqual(['t2']);
    });

    it('extends from the anchor, selects all and clears', () => {
        const { instance, ids } = picker('multiple');
        instance.enter(ref('t2'));
        instance.extendTo(ref('t4'));
        expect(ids()).toEqual(['t2', 't3', 't4']);
        instance.extendTo(ref('t1'));
        expect(ids()).toEqual(['t1', 't2']);
        expect(instance.selectAll()).toBe(true);
        expect(ids()).toHaveLength(6);
        expect(instance.isSelected(ref('t5'))).toBe(true);
        expect(instance.keys().size).toBe(6);
        expect(instance.clear()).toBe(true);
        expect(ids()).toEqual([]);
        expect(instance.clear()).toBe(false);
    });

    it('does not extend or select all in single mode', () => {
        const { instance, ids } = picker('single');
        instance.enter(ref('t0'));
        instance.extendTo(ref('t3'));
        expect(instance.selectAll()).toBe(false);
        expect(ids()).toEqual(['t0']);
    });
});

const press = (key: string, extra: Partial<GanttKeyPress> = {}): GanttKeyPress => ({ alt: false, ctrl: false, key, shift: false, ...extra });
const at = (row: number, col: number, rtl = false) => ({ col, cols: 4, row, rows: 30, rtl });

describe('keyboard navigation', () => {
    it('moves between grid cells and clamps at the edges', () => {
        expect(gridNavigate(at(3, 1), press('ArrowDown'))).toEqual({ col: 1, row: 4 });
        expect(gridNavigate(at(29, 1), press('ArrowDown'))).toEqual({ col: 1, row: 29 });
        expect(gridNavigate(at(3, 1), press('ArrowUp'))).toEqual({ col: 1, row: 2 });
        expect(gridNavigate(at(0, 1), press('ArrowUp'))).toEqual({ header: true });
        expect(gridNavigate(at(3, 0), press('ArrowLeft'))).toEqual({ col: 0, row: 3 });
        expect(gridNavigate(at(3, 3), press('ArrowRight'))).toEqual({ col: 3, row: 3 });
    });

    it('mirrors horizontal arrows in RTL', () => {
        expect(gridNavigate(at(3, 1, true), press('ArrowRight'))).toEqual({ col: 0, row: 3 });
        expect(gridNavigate(at(3, 1, true), press('ArrowLeft'))).toEqual({ col: 2, row: 3 });
    });

    it('handles Home, End and Page keys', () => {
        expect(gridNavigate(at(5, 2), press('Home'))).toEqual({ col: 0, row: 5 });
        expect(gridNavigate(at(5, 2), press('End'))).toEqual({ col: 3, row: 5 });
        expect(gridNavigate(at(5, 2), press('Home', { ctrl: true }))).toEqual({ col: 0, row: 0 });
        expect(gridNavigate(at(5, 2), press('End', { ctrl: true }))).toEqual({ col: 3, row: 29 });
        expect(gridNavigate(at(5, 2), press('PageDown'))).toEqual({ col: 2, row: 5 + PAGE_ROWS });
        expect(gridNavigate(at(5, 2), press('PageUp'))).toEqual({ col: 2, row: 0 });
    });

    it('leaves Alt chords, Ctrl+Up/Down and other keys alone', () => {
        expect(gridNavigate(at(5, 2), press('ArrowDown', { alt: true }))).toBeNull();
        expect(gridNavigate(at(5, 2), press('ArrowDown', { ctrl: true }))).toBeNull();
        expect(gridNavigate(at(5, 2), press('a'))).toBeNull();
        expect(gridNavigate({ col: 0, cols: 0, row: 0, rows: 0, rtl: false }, press('ArrowDown'))).toBeNull();
    });

    it('navigates timeline rows', () => {
        expect(timelineNavigate(3, 10, press('ArrowDown'))).toBe(4);
        expect(timelineNavigate(9, 10, press('ArrowDown'))).toBe(9);
        expect(timelineNavigate(0, 10, press('ArrowUp'))).toBe(0);
        expect(timelineNavigate(3, 10, press('Home', { ctrl: true }))).toBe(0);
        expect(timelineNavigate(3, 10, press('End', { ctrl: true }))).toBe(9);
        expect(timelineNavigate(3, 10, press('PageDown'))).toBe(9);
        expect(timelineNavigate(3, 10, press('ArrowRight'))).toBe(3);
        expect(timelineNavigate(3, 10, press('x'))).toBeNull();
        expect(timelineNavigate(3, 10, press('ArrowDown', { alt: true }))).toBeNull();
    });

    it('maps the row-structure chords, mirrored in RTL', () => {
        const chord = (key: string, extra: Partial<{ alt: boolean; code: string; ctrl: boolean; shift: boolean }>, rtl = false) => gridChord({ alt: false, ctrl: false, key, shift: false, ...extra }, rtl);
        expect(chord('ArrowLeft', { alt: true })).toBe('collapse');
        expect(chord('ArrowRight', { alt: true })).toBe('expand');
        expect(chord('ArrowLeft', { alt: true }, true)).toBe('expand');
        expect(chord('ArrowRight', { alt: true, shift: true })).toBe('indent');
        expect(chord('ArrowLeft', { alt: true, shift: true })).toBe('outdent');
        expect(chord('ArrowRight', { alt: true, shift: true }, true)).toBe('outdent');
        expect(chord('=', { alt: true, shift: true })).toBe('expand');
        expect(chord('-', { alt: true, shift: true })).toBe('collapse');
        expect(chord('*', { alt: true, shift: true })).toBe('expand-all');
        expect(chord('ArrowUp', { ctrl: true })).toBe('collapse-all');
        expect(chord('ArrowDown', { ctrl: true })).toBe('expand-all');
        expect(chord('ArrowDown', {})).toBeNull();
    });
});

const START = Date.UTC(2026, 10, 16);
const axis = buildAxis({ cellWidth: 96, env: { locale: 'en-US', text: ENGLISH_GANTT_TEXT, weekStart: 1, zone: 'UTC' } as never, rangeEnd: START + 10 * MS_DAY, rangeStart: START, reverse: false, scale: 'day' });

describe('gesture math', () => {
    it('snaps to the nearest lower-tier boundary and clamps to the axis', () => {
        const cell = axis.lower[0];
        expect(snapMs(axis, cell.start + 1)).toBe(cell.start);
        expect(snapMs(axis, cell.end - 1)).toBe(cell.end);
        expect(snapMs(axis, axis.start - MS_DAY)).toBe(axis.lower[0].start);
        expect(snapMs(axis, axis.end + MS_DAY)).toBe(axis.lower[axis.lower.length - 1].end);
    });

    it('steps one boundary beyond the instant', () => {
        const first = axis.lower[0];
        expect(stepMs(axis, first.start, 1)).toBe(first.end);
        expect(stepMs(axis, first.end, -1)).toBe(first.start);
        expect(stepMs(axis, axis.end + MS_DAY, 1)).toBe(axis.lower[axis.lower.length - 1].end);
        expect(stepMs(axis, axis.start - 1, -1)).toBe(axis.lower[0].start);
    });

    it('moves a span keeping its length', () => {
        const before = { finish: START + 2 * MS_DAY, start: START + MS_DAY };
        const after = moveSpan(before, axis.cellWidth * 2, axis);
        expect(after.finish - after.start).toBe(MS_DAY);
        expect(after.start).toBeGreaterThan(before.start);
        expect(sameSpan(moveSpan(before, 0, axis), before)).toBe(true);
    });

    it('resizes one edge to the pointer', () => {
        const before = { finish: START + 2 * MS_DAY, start: START + MS_DAY };
        const finish = resizeSpan(before, 'finish', axis.toX(START + 5 * MS_DAY), axis);
        expect(finish.start).toBe(before.start);
        expect(finish.finish).toBe(START + 5 * MS_DAY);
        expect(resizeSpan(before, 'start', axis.toX(START), axis)).toEqual({ finish: before.finish, start: START });
    });

    it('steps by keyboard', () => {
        const before = { finish: START + 2 * MS_DAY, start: START + MS_DAY };
        expect(stepMove(before, 1, axis).finish - stepMove(before, 1, axis).start).toBe(MS_DAY);
        expect(stepMove(before, 1, axis).start).toBeGreaterThan(before.start);
        expect(stepResize(before, 'finish', -1, axis).finish).toBeLessThan(before.finish);
        expect(stepResize(before, 'start', 1, axis).start).toBeGreaterThan(before.start);
    });

    it('validates spans by kind', () => {
        expect(validSpan({ finish: 2, start: 1 }, 'task')).toBe(true);
        expect(validSpan({ finish: 1, start: 1 }, 'task')).toBe(false);
        expect(validSpan({ finish: 1, start: 1 }, 'milestone')).toBe(true);
        expect(validSpan({ finish: 2, start: 1 }, 'milestone')).toBe(false);
        expect(validSpan({ finish: Number.NaN, start: 1 }, 'task')).toBe(false);
    });

    it('writes manual dates on drop', () => {
        const before = { finish: START + 2 * MS_DAY, start: START + MS_DAY };
        const after = { finish: START + 3 * MS_DAY, start: START + 2 * MS_DAY };
        const target = ref('a');
        const auto = gestureCommands({ kind: 'task', mode: 'auto' } as never, target, 'move', null, before, after);
        expect(auto.map((command) => (command as { edge: string }).edge)).toEqual(['start', 'finish']);
        expect(auto.every((command) => (command as { intent: string }).intent === 'manual')).toBe(true);
        const manualResize = gestureCommands({ kind: 'task', mode: 'manual' } as never, target, 'resize', 'finish', before, { ...before, finish: START + 4 * MS_DAY });
        expect(manualResize).toHaveLength(1);
        expect((manualResize[0] as { edge: string }).edge).toBe('finish');
        const milestone = gestureCommands({ kind: 'milestone', mode: 'auto' } as never, target, 'move', null, before, after);
        expect(milestone).toHaveLength(1);
        expect((milestone[0] as { kind: string }).kind).toBe('set-task-date');
    });

    it('describes the length of a span', () => {
        expect(elapsedText({ finish: 8 * 3600_000, start: 0 }, ENGLISH_GANTT_TEXT, 'en-US')).toContain('8');
        expect(elapsedText({ finish: 3 * MS_DAY, start: 0 }, ENGLISH_GANTT_TEXT, 'en-US')).toContain('3');
    });
});
