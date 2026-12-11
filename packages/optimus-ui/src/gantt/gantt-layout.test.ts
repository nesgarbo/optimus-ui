import type { GanttModel, GanttProjection, GanttTaskRef } from '@openng/optimus-ui/types/gantt';
import { describe, expect, it } from 'vitest';
import { createGanttModel } from './core/model';
import { createGanttStore } from './core/store';
import { ENGLISH_GANTT_TEXT } from './core/text';
import { MS_DAY } from './core/time';
import { buildAxis, ceilToScale, floorToScale, daySubdivisions, axisRange } from './gantt-axis';
import { deleteSubtreeCommands, duplicateSubtreeCommands, indentCommands, insertTaskCommands, linkBetween, linkable, outdentCommands, subtreeOf, topTargets } from './gantt-commands';
import { cellText, columnValue, durationText, rollupProgress, formatDateTime, formatGridDateTime, taskbarLabel, type GanttFormatEnv } from './gantt-format';
import { estimateTextWidth, isShortBar, layoutBar, layoutLabel, LINK_EDGES, linkHandleOffsets, lineStrokes, lineY, polylinePoints, routeDependency } from './gantt-geometry';
import { buildRows, rowAt, rowWindow, sameTask, taskKey } from './gantt-rows';

const env: GanttFormatEnv = { locale: 'en-US', text: ENGLISH_GANTT_TEXT, weekStart: 1, zone: 'UTC' } as never;
const ref = (taskId: string): GanttTaskRef => ({ projectId: 'plan', taskId });
const projection: GanttProjection = { columns: [], groupBy: [], search: '', sort: [] };

const plan = (): GanttModel => {
    const created = createGanttModel({
        id: 'layout',
        projects: [{ anchor: '2026-11-16T08:00:00Z', id: 'plan', name: 'Plan', zone: 'UTC' }],
        tasks: [
            { id: 'sum', kind: 'summary', name: 'Phase' },
            { id: 'a', name: 'Alpha', parentId: 'sum', duration: { unit: 'day', value: 2 }, completion: { duration: '0.5' }, order: 0 },
            { id: 'b', name: 'Beta', parentId: 'sum', duration: { unit: 'day', value: 2 }, order: 1 },
            { id: 'c', name: 'Gamma', duration: { unit: 'day', value: 1 }, order: 1 }
        ],
        dependencies: [{ from: { projectId: 'plan', taskId: 'a' }, id: 'd1', projectId: 'plan', to: { projectId: 'plan', taskId: 'b' }, type: 'FS' }]
    } as never);
    if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\n'));
    return created.value;
};

const calculated = async () => {
    const model = plan();
    const created = createGanttStore(model, { calculation: { kind: 'project', projectId: 'plan' } });
    if (!created.ok) throw new Error('store');
    await created.value.calculate({});
    return created.value.getSnapshot();
};

describe('axis', () => {
    const start = Date.UTC(2026, 10, 16);
    it('builds whole day cells with a month and day tier', () => {
        const axis = buildAxis({ cellWidth: 96, env, rangeEnd: start + 3 * MS_DAY, rangeStart: start + 3600_000, reverse: false, scale: 'day' });
        expect(axis.start).toBe(start);
        expect(axis.lower.length).toBeGreaterThanOrEqual(3);
        expect(axis.lower.every((cell, index) => index === 0 || cell.start === axis.lower[index - 1].end)).toBe(true);
        expect(axis.width).toBeCloseTo(
            axis.lower.reduce((sum, cell) => sum + cell.width, 0),
            5
        );
        expect(axis.toMs(axis.toX(start + MS_DAY / 2))).toBeCloseTo(start + MS_DAY / 2, -2);
    });

    it('mirrors pixel positions when time runs in reverse', () => {
        const forward = buildAxis({ cellWidth: 96, env, rangeEnd: start + 3 * MS_DAY, rangeStart: start, reverse: false, scale: 'day' });
        const reverse = buildAxis({ cellWidth: 96, env, rangeEnd: start + 3 * MS_DAY, rangeStart: start, reverse: true, scale: 'day' });
        expect(forward.toX(start)).toBe(0);
        expect(reverse.toX(start)).toBe(reverse.width);
        expect(reverse.toX(start + MS_DAY)).toBeCloseTo(forward.width - forward.toX(start + MS_DAY), 5);
    });

    it('ends at the first day past the last finish, with one more when it ends on a boundary', () => {
        const axis = buildAxis({ cellWidth: 96, env, rangeEnd: start + 2 * MS_DAY + 10 * 3_600_000, rangeStart: start, reverse: false, scale: 'day' });
        expect(axis.lower.length).toBe(3 * 2);
        expect(axis.upper.length).toBe(3);
        expect(buildAxis({ cellWidth: 96, env, rangeEnd: start + 2 * MS_DAY, rangeStart: start, reverse: false, scale: 'day' }).upper.length).toBe(3);
        expect(buildAxis({ cellWidth: 96, env, rangeEnd: start + 2 * MS_DAY - 1, rangeStart: start, reverse: false, scale: 'day' }).upper.length).toBe(2);
    });

    it('puts the cells that fill the viewport before the range in reverse time', () => {
        const axis = buildAxis({ cellWidth: 100, env, minWidth: 500, rangeEnd: start + 3_600_000, rangeStart: start, reverse: true, scale: 'day' });
        expect(axis.upper.length).toBe(5);
        expect(axis.start).toBe(start - 4 * MS_DAY);
    });

    it('fills a minimum width and flags nonworking cells', () => {
        const axis = buildAxis({ cellWidth: 48, env, isNonworking: (s) => new Date(s).getUTCDay() === 0 || new Date(s).getUTCDay() === 6, minWidth: 1000, rangeEnd: start + MS_DAY, rangeStart: start, reverse: false, scale: 'day' });
        expect(axis.width).toBeGreaterThanOrEqual(1000);
        expect(axis.lower.some((cell) => cell.nonworking)).toBe(true);
    });

    it('splits a wide day into cells of at least 48 px', () => {
        expect(daySubdivisions(48)).toBe(1);
        expect(daySubdivisions(96)).toBe(2);
        expect(daySubdivisions(480)).toBe(8);
        expect(daySubdivisions(48 * 24)).toBe(24);
    });

    it('floors and ceils to week and month', () => {
        const wed = Date.UTC(2026, 10, 18, 10);
        expect(floorToScale(wed, 'week', 'UTC')).toBe(Date.UTC(2026, 10, 16));
        expect(ceilToScale(wed, 'week', 'UTC')).toBe(Date.UTC(2026, 10, 23));
        expect(floorToScale(wed, 'month', 'UTC')).toBe(Date.UTC(2026, 10, 1));
        expect(ceilToScale(Date.UTC(2026, 10, 1), 'month', 'UTC')).toBe(Date.UTC(2026, 10, 1));
        expect(ceilToScale(wed, 'month', 'UTC')).toBe(Date.UTC(2026, 11, 1));
    });

    it('chooses a range from dates or the anchor alone', () => {
        expect(axisRange([], start)).toEqual({ end: start, start });
        expect(axisRange([start + 5, start, start + 9], 0)).toEqual({ end: start + 9, start });
    });
});

describe('bar geometry', () => {
    const start = Date.UTC(2026, 10, 16);
    const axis = buildAxis({ cellWidth: 96, env, rangeEnd: start + 6 * MS_DAY, rangeStart: start, reverse: false, scale: 'day' });
    const input = { axis, finish: start + 2 * MS_DAY, kind: 'task' as const, progress: 50, rowHeight: 36, segments: [], start: start + MS_DAY };

    it('sizes a bar at two thirds of the row', () => {
        const layout = layoutBar(input);
        expect(layout.height).toBe(24);
        expect(layout.top).toBe(6);
        expect(layout.left).toBeCloseTo(axis.toX(start + MS_DAY), 5);
        expect(layout.width).toBeCloseTo(axis.cellWidth, 5);
    });

    it('centers a milestone on its date', () => {
        const layout = layoutBar({ ...input, finish: start + MS_DAY, kind: 'milestone' });
        expect(layout.width).toBe(layout.height);
        expect(layout.left + layout.width / 2).toBeCloseTo(axis.toX(start + MS_DAY), 5);
    });

    it('splits progress across segments', () => {
        const layout = layoutBar({
            ...input,
            finish: start + 3 * MS_DAY,
            progress: 50,
            segments: [
                { finish: start + 2 * MS_DAY, id: 's1', start: start + MS_DAY },
                { finish: start + 3 * MS_DAY, id: 's2', start: start + 2 * MS_DAY }
            ]
        });
        expect(layout.segments).toHaveLength(2);
        expect(layout.segments[0].progress).toBeCloseTo(100, 5);
        expect(layout.segments[1].progress).toBeCloseTo(0, 5);
    });

    it('keeps a task as wide as it is high and never calls a milestone short', () => {
        const narrow = layoutBar({ ...input, finish: start + MS_DAY + 3_600_000, progress: 0 });
        expect(narrow.width).toBe(24);
        expect(isShortBar(narrow, 'task')).toBe(true);
        expect(isShortBar(layoutBar({ ...input, finish: start + 3 * MS_DAY }), 'task')).toBe(false);
        const milestone = layoutBar({ ...input, finish: start + MS_DAY, kind: 'milestone' });
        expect(milestone.width).toBe(24);
        expect(isShortBar(milestone, 'milestone')).toBe(false);
        // A summary follows its dates exactly.
        expect(layoutBar({ ...input, finish: start + MS_DAY + 3_600_000, kind: 'summary' }).width).toBeCloseTo(4, 5);
        // A row of 20 px still gives a 20 px least width.
        expect(layoutBar({ ...input, finish: start + MS_DAY + 3_600_000, progress: 0, rowHeight: 24 }).width).toBe(20);
    });

    const labelInput = (layout: ReturnType<typeof layoutBar>, text: string, extra: Partial<Parameters<typeof layoutLabel>[0]> = {}) => ({
        handles: true,
        kind: 'task' as const,
        layout,
        meter: estimateTextWidth,
        plain: true,
        rem: 16,
        rowHeight: 36,
        rowTop: 0,
        strokes: [],
        text,
        viewport: { end: 2000, start: 0 },
        ...extra
    });

    it('puts the label inside when it fits and beside the handles otherwise', () => {
        const layout = layoutBar(input);
        expect(layoutLabel(labelInput(layout, 'Hi')).placement).toBe('inside');
        const outside = layoutLabel(labelInput(layout, 'A very long label that does not fit at all in the bar'));
        expect(outside.placement).toBe('outside');
        // After the bar, the 8 px gap and the 20 px handle, then the 6 px of padding less the box's own.
        expect(outside.offset).toBe(layout.width + 8 + 20 + (6 - Math.min(6, layout.width * 0.1)));
        expect(outside.recovered).toBe(false);
        // In reverse time the later side is the one before the bar.
        const reversed = layoutLabel(labelInput({ ...layout, left: 600, timeDirection: 'reverse' }, 'A very long label that does not fit at all in the bar'));
        expect(reversed.placement).toBe('outside');
        expect(reversed.offset).toBeLessThan(0);
    });

    it('recovers a label next to the bar when it does not fit past the handles', () => {
        const layout = layoutBar(input);
        const label = 'A label that is long';
        const need = Math.ceil(estimateTextWidth(label, 14)) + 12;
        // Only enough room before the viewport's end for the label when it sits right after the bar.
        const end = layout.left + layout.width + 6 + need;
        const recovered = layoutLabel(labelInput(layout, label, { viewport: { end, start: 0 } }));
        expect(recovered.recovered).toBe(true);
        expect(recovered.placement).toBe('outside');
        expect(recovered.hidden).toBe(false);
        expect(recovered.offset).toBe(layout.width + (6 - Math.min(6, layout.width * 0.1)));
    });

    it('keeps the label clear of a dependency line and hides one with no room at all', () => {
        const layout = layoutBar(input);
        const stroke = { bottom: 30, left: layout.left + layout.width + 40, right: layout.left + layout.width + 50, top: 5 };
        const label = 'A very long label that does not fit at all in the bar';
        const clear = layoutLabel(labelInput(layout, label, { strokes: [stroke] }));
        expect(clear.placement).toBe('outside');
        expect(clear.offset + layout.left).toBeGreaterThanOrEqual(Math.ceil(stroke.right));
        const nowhere = layoutLabel(labelInput(layout, label, { viewport: { end: layout.left + 40, start: layout.left } }));
        expect(nowhere.hidden).toBe(true);
    });

    it('places link handles 8 px beside the bar', () => {
        const layout = layoutBar(input);
        const handles = linkHandleOffsets(layout, 36);
        expect(handles.finish).toBe(layout.left + layout.width + 8);
        expect(handles.start).toBe(layout.left - 8 - 20);
    });

    it('routes dependencies like the original', () => {
        const from = { paintEnd: 80, paintStart: 20 };
        const to = { paintEnd: 180, paintStart: 130 };
        // Finish to start with room: straight down at the exit.
        expect(routeDependency('FS', from, to, { between: 72, from: 54, to: 90 }, false)).toEqual([
            [80, 54],
            [92, 54],
            [92, 90],
            [130, 90]
        ]);
        // Finish to start without room: round through the row's facing edge.
        expect(routeDependency('FS', from, { paintEnd: 100, paintStart: 70 }, { between: 72, from: 54, to: 90 }, false)).toEqual([
            [80, 54],
            [92, 54],
            [92, 72],
            [58, 72],
            [58, 90],
            [70, 90]
        ]);
        // Start to start always goes round (the same side on both ends).
        expect(routeDependency('SS', from, to, { between: 72, from: 54, to: 90 }, false)).toEqual([
            [20, 54],
            [8, 54],
            [8, 72],
            [118, 72],
            [118, 90],
            [130, 90]
        ]);
        expect(routeDependency('FF', from, to, { between: 72, from: 54, to: 90 }, false)).toEqual([
            [80, 54],
            [92, 54],
            [92, 72],
            [192, 72],
            [192, 90],
            [180, 90]
        ]);
        expect(LINK_EDGES.FS).toEqual(['finish', 'start']);
        expect(LINK_EDGES.SF).toEqual(['start', 'finish']);
        expect(
            polylinePoints(
                [
                    [0, 1],
                    [2, 3]
                ],
                10,
                false
            )
        ).toBe('0,1 2,3');
        expect(
            polylinePoints(
                [
                    [0, 1],
                    [2, 3]
                ],
                10,
                true
            )
        ).toBe('10,1 8,3');
        expect(
            lineStrokes([
                [0, 10],
                [20, 10],
                [20, 30]
            ])
        ).toEqual([
            { bottom: 14, left: -5, right: 25, top: 6 },
            { bottom: 34, left: 15, right: 25, top: 6 }
        ]);
        // A summary's line is the lower third of its row's bar.
        expect(lineY('summary', 36, 36)).toBe(36 + 18 + 8);
        expect(lineY('task', 36, 36)).toBe(54);
    });
});

describe('rows', () => {
    it('builds the tree with levels, sizes and expansion', async () => {
        const snapshot = await calculated();
        const input = { columns: [], env, expanded: undefined, model: snapshot.model, projectId: 'plan', projection, rowHeight: 36, schedule: snapshot.schedule ?? null };
        const { rows, height } = buildRows(input as never);
        expect(rows.map((row) => row.ref.taskId)).toEqual(['sum', 'a', 'b', 'c']);
        expect(rows.map((row) => row.level)).toEqual([1, 2, 2, 1]);
        expect(rows[0].expanded).toBe(true);
        expect(rows[1].expanded).toBeUndefined();
        expect(rows[1].posInSet).toBe(1);
        expect(rows[1].setSize).toBe(2);
        expect(height).toBe(4 * 36);
        expect(rows[3].top).toBe(3 * 36);
    });

    it('hides the children of a collapsed summary', async () => {
        const snapshot = await calculated();
        const { rows } = buildRows({ columns: [], env, expanded: new Set<string>(), model: snapshot.model, projectId: 'plan', projection, rowHeight: 36, schedule: snapshot.schedule ?? null } as never);
        expect(rows.map((row) => row.ref.taskId)).toEqual(['sum', 'c']);
        expect(rows[0].expanded).toBe(false);
    });

    it('keeps the ancestors of a search match', async () => {
        const snapshot = await calculated();
        const { rows } = buildRows({ columns: [], env, expanded: undefined, model: snapshot.model, projectId: 'plan', projection: { ...projection, search: 'alpha' }, rowHeight: 36, schedule: snapshot.schedule ?? null } as never);
        expect(rows.map((row) => row.ref.taskId)).toEqual(['sum', 'a']);
    });

    it('applies a row-height function and falls back for invalid values', async () => {
        const snapshot = await calculated();
        const { rows } = buildRows({ columns: [], env, expanded: undefined, model: snapshot.model, projectId: 'plan', projection, rowHeight: (task: { id: string }) => (task.id === 'a' ? 50 : -1), schedule: null } as never);
        expect(rows.find((row) => row.ref.taskId === 'a')?.height).toBe(50);
        expect(rows.find((row) => row.ref.taskId === 'b')?.height).toBe(36);
    });

    it('finds rows by offset and windows them with overscan', async () => {
        const snapshot = await calculated();
        const { rows } = buildRows({ columns: [], env, expanded: undefined, model: snapshot.model, projectId: 'plan', projection, rowHeight: 36, schedule: null } as never);
        expect(rowAt(rows, 0)).toBe(0);
        expect(rowAt(rows, 36)).toBe(1);
        expect(rowAt(rows, 10_000)).toBe(4);
        expect(rowWindow(rows, 0, 40, 0, true)).toEqual({ end: 2, start: 0 });
        expect(rowWindow(rows, 72, 36, 1, true)).toEqual({ end: 4, start: 1 });
        expect(rowWindow(rows, 72, 36, 1, false)).toEqual({ end: 4, start: 0 });
    });

    it('compares and keys task references', () => {
        expect(sameTask(ref('a'), ref('a'))).toBe(true);
        expect(sameTask(ref('a'), ref('b'))).toBe(false);
        expect(sameTask(null, ref('a'))).toBe(false);
        expect(taskKey(ref('a'))).not.toBe(taskKey(ref('b')));
    });
});

describe('format', () => {
    it('rolls progress up weighted by duration', async () => {
        const snapshot = await calculated();
        const schedules = new Map((snapshot.schedule?.tasks ?? []).map((item) => [item.task.taskId, item]));
        const rollup = rollupProgress(snapshot.model, 'plan', schedules as never);
        expect(rollup.get('sum')).toBeCloseTo(25, 5);
        expect(rollup.has('a')).toBe(false);
    });

    it('formats instants in the display zone', () => {
        const text = formatDateTime(Date.UTC(2026, 10, 16, 12), env);
        expect(text).toContain('Nov');
        expect(text).toContain('2026');
        expect(formatDateTime(Date.UTC(2026, 10, 16, 23), { ...env, zone: 'Asia/Tokyo' })).toContain('17');
    });

    it('labels a task bar', async () => {
        const snapshot = await calculated();
        const task = snapshot.model.tasks.find((item) => item.id === 'a')!;
        const schedule = snapshot.schedule?.tasks.find((item) => item.task.taskId === 'a') ?? null;
        expect(taskbarLabel(task, schedule, 50, snapshot.model, env)).toContain('Alpha');
    });
});

describe('structure commands', () => {
    it('collects subtrees and top-level targets', () => {
        const model = plan();
        expect(
            subtreeOf(model, ref('sum'))
                .map((task) => task.id)
                .sort()
        ).toEqual(['a', 'b', 'sum']);
        expect(topTargets(model, [ref('sum'), ref('a'), ref('c')]).map((target) => target.taskId)).toEqual(['sum', 'c']);
    });

    it('inserts a task above another and shifts the later siblings', () => {
        const { commands, ref: created } = insertTaskCommands(plan(), { before: ref('b'), id: 'new', name: 'New', projectId: 'plan' });
        expect(created.taskId).toBe('new');
        const records = commands.map((command) => (command as { record: { id: string; order: number; parentId: string | null } }).record);
        expect(records.find((record) => record.id === 'new')).toMatchObject({ order: 1, parentId: 'sum' });
        expect(records.find((record) => record.id === 'b')?.order).toBe(2);
    });

    it('indents under the previous sibling and refuses the first sibling', () => {
        const model = plan();
        const indent = indentCommands(model, [ref('b')]);
        expect(indent.moved).toEqual([ref('b')]);
        expect(indent.commands[0]).toMatchObject({ kind: 'move-task', parentId: 'a' });
        expect(indent.commands.some((command) => command.kind === 'put')).toBe(true);
        expect(indentCommands(model, [ref('a')]).moved).toEqual([]);
    });

    it('outdents after the old parent', () => {
        const outdent = outdentCommands(plan(), [ref('a')]);
        expect(outdent.commands[0]).toMatchObject({ kind: 'move-task', order: 1, parentId: null });
        expect(outdentCommands(plan(), [ref('c')]).moved).toEqual([]);
    });

    it('deletes and duplicates whole subtrees', () => {
        const model = plan();
        const removed = deleteSubtreeCommands(model, [ref('sum')]);
        expect(removed.count).toBe(3);
        const copy = duplicateSubtreeCommands(model, [ref('sum')]);
        expect(copy.created).toHaveLength(1);
        expect(copy.commands.filter((command) => command.kind === 'put').length).toBeGreaterThanOrEqual(3);
    });

    it('knows links between tasks and which tasks can be linked', () => {
        const model = plan();
        expect(linkBetween(model, ref('a'), ref('b'))?.id).toBe('d1');
        expect(linkBetween(model, ref('b'), ref('a'))).toBeUndefined();
        expect(linkable(model, ref('a'))).toBe(true);
        expect(linkable(model, ref('sum'))).toBe(false);
    });
});

describe('grid and label text', () => {
    const column = (field: string, kind: 'builtin' | 'custom' = 'builtin') => ({ header: field, id: field, value: kind === 'builtin' ? { field, kind } : { fieldId: field, kind } }) as never;

    it('reads a custom field column through the declared field name, and shows an empty cell as a dash', async () => {
        const created = createGanttModel({
            id: 'fields',
            customFields: [{ id: 'team', name: 'team', namespace: 'plan', owner: 'task', required: false, valueType: 'text' }],
            projects: [{ anchor: '2026-11-16T08:00:00Z', id: 'plan', name: 'Plan', zone: 'UTC' }],
            tasks: [{ id: 'a', name: 'Alpha', duration: { unit: 'day', value: 1 }, data: { 'plan:team': 'Product' }, completion: { physical: '0.75' } }]
        } as never);
        if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\n'));
        const store = createGanttStore(created.value, { calculation: { kind: 'project', projectId: 'plan' } });
        if (!store.ok) throw new Error('store');
        await store.value.calculate({});
        const snapshot = store.value.getSnapshot();
        const task = snapshot.model.tasks[0];
        const schedule = snapshot.schedule?.tasks[0] ?? null;
        expect(columnValue(column('team', 'custom'), task, schedule, snapshot.model, env)).toBe('Product');
        expect(columnValue(column('missing', 'custom'), task, schedule, snapshot.model, env)).toBeNull();
        // The stored ratio, not a percentage.
        const ratio = columnValue(column('physicalCompletion'), task, schedule, snapshot.model, env);
        expect(cellText(column('physicalCompletion'), ratio, env)).toBe('0.75');
        expect(cellText(column('wbs'), columnValue(column('wbs'), task, schedule, snapshot.model, env), env)).toBe('\u2014');
        expect(cellText(column('team', 'custom'), 'Product', env)).toBe('Product');
    });

    it('writes Grid dates without the year, in 24 hours, and durations in days with three decimals', async () => {
        const at = Date.UTC(2026, 9, 23, 22, 0);
        expect(formatGridDateTime(at, env)).toBe('Oct 23, 22:00');
        expect(cellText(column('start'), '2026-10-23T22:00:00Z', env)).toBe('Oct 23, 22:00');
        const snapshot = await calculated();
        const task = snapshot.model.tasks.find((item) => item.id === 'a')!;
        const schedule = snapshot.schedule?.tasks.find((entry) => entry.task.taskId === 'a') ?? null;
        expect(durationText(schedule, task, snapshot.model, env)).toBe('2 days');
        expect(durationText({ ...schedule!, duration: { basis: 'working', unit: 'hour', value: 9 + 1 / 8 } } as never, task, snapshot.model, env)).toBe('1.141 days');
    });

    it('names a bar with one date for a same-day range and the completion only for a summary', async () => {
        const snapshot = await calculated();
        const pick = (id: string) => ({ schedule: snapshot.schedule?.tasks.find((entry) => entry.task.taskId === id) ?? null, task: snapshot.model.tasks.find((item) => item.id === id)! });
        const { schedule, task } = pick('a');
        const same = { ...schedule!, finish: '2026-11-16T16:00:00Z', start: '2026-11-16T08:00:00Z' } as never;
        const label = taskbarLabel(task, same, 50, snapshot.model, env);
        expect(label).toContain('Nov 16, 2026, 8:00 AM \u2013 4:00 PM');
        expect(label).not.toContain('complete');
        const summary = pick('sum');
        expect(taskbarLabel(summary.task, summary.schedule, 50, snapshot.model, env)).toContain('Summary, 50% complete');
    });
});
