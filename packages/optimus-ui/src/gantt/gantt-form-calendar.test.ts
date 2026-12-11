import { Component, Directive, provideZonelessChangeDetection, signal, viewChild, type Signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import type { GanttCalendarRecord, GanttCommand, GanttEditorContext, GanttOrigin, GanttStore, GanttTaskRecord, GanttTransactionResult } from '@openng/optimus-ui/types/gantt';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGanttModel } from './core/model';
import { createGanttStore } from './core/store';
import { ENGLISH_GANTT_TEXT } from './core/text';
import { GANTT_EDITOR_CONTEXT, GANTT_ROOT, type GanttRootApi } from './gantt-context';
import { GanttCalendarEditorModel } from './gantt-form-calendar';
import { GanttCalendarEditorUI } from './gantt-ui-calendar-editor';

const shift = (start: string, end: string) => ({ end, endDay: 0 as const, start });
const workday = (day: 1 | 2 | 3 | 4 | 5) => ({ day, shifts: [shift('09:00:00', '17:00:00')] });

const plan = () => {
    const created = createGanttModel({
        id: 'calendar-editor',
        projects: [{ anchor: '2026-11-16T08:00:00Z', calendarId: 'standard', id: 'plan', name: 'Plan', zone: 'UTC' }],
        calendars: [
            { id: 'standard', name: 'Standard', week: [workday(1), workday(2), workday(3), workday(4), workday(5)], zone: 'UTC' },
            { baseId: 'standard', id: 'site', name: 'Site', week: [{ day: 5, shifts: [] }], zone: 'UTC' },
            { id: 'night', name: 'Night', week: [{ day: 1, shifts: [{ end: '06:00:00', endDay: 1, start: '22:00:00' }] }], zone: 'UTC' }
        ],
        tasks: [{ id: 'build', name: 'Build', duration: { basis: 'working', unit: 'hour', value: '2' } }]
    });
    if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\n'));
    return created.value;
};

interface Setup {
    readonly announce: ReturnType<typeof vi.fn>;
    readonly execute: ReturnType<typeof vi.fn>;
    readonly readOnly: ReturnType<typeof signal<boolean>>;
    readonly store: GanttStore;
    readonly task: ReturnType<typeof signal<Partial<GanttTaskRecord>>>;
    stored(id: string): GanttCalendarRecord;
}

/** A store over a real model and the smallest root a form model needs: the context signals, the save path of `actions.execute` and the read-only flag. */
async function setup(options: { editor?: boolean } = {}): Promise<Setup> {
    const created = createGanttStore(plan(), { calculation: { kind: 'project', projectId: 'plan' } });
    if (!created.ok) throw new Error('store');
    const store = created.value;
    await store.calculate({});
    const snapshot = signal(store.getSnapshot());
    store.subscribe(() => snapshot.set(store.getSnapshot()));
    let counter = 0;
    const execute = vi.fn((commands: readonly GanttCommand[], executeOptions?: { origin?: GanttOrigin }) => store.transact({ base: store.getVersionContext(), commands, id: `tx-${++counter}`, origin: executeOptions?.origin ?? { kind: 'user' } }));
    const announce = vi.fn();
    const readOnly = signal(false);
    const task = signal<Partial<GanttTaskRecord>>({ id: 'build', projectId: 'plan' });
    const root = {
        announce,
        context: {
            actions: { execute, settled: async (result: GanttTransactionResult) => result },
            displayZone: signal('UTC'),
            locale: signal('en-US'),
            snapshot,
            store: signal(store),
            text: signal(ENGLISH_GANTT_TEXT)
        },
        projectId: signal('plan'),
        readOnly,
        snapshot: () => snapshot()
    } as unknown as GanttRootApi;
    TestBed.configureTestingModule({
        providers: [
            provideZonelessChangeDetection(),
            provideOptimus({ theme: { preset: {} } }),
            { provide: GANTT_ROOT, useValue: root },
            ...(options.editor ? [{ provide: GANTT_EDITOR_CONTEXT, useValue: { task } as unknown as GanttEditorContext }] : [])
        ]
    });
    return { announce, execute, readOnly, store, stored: (id) => snapshot().model.calendars.find((calendar) => calendar.id === id) as GanttCalendarRecord, task };
}

@Directive({ selector: '[calendarModel]', exportAs: 'calendarModel', standalone: true })
class ModelProbe extends GanttCalendarEditorModel {}

@Component({ imports: [ModelProbe], standalone: true, template: `<div calendarModel #m="calendarModel" [calendarId]="id()"></div>` })
class ModelHost {
    readonly id = signal<string | undefined>('standard');
    readonly probe: Signal<ModelProbe> = viewChild.required<ModelProbe>('m');
}

async function open(id: string | undefined = 'standard'): Promise<{ fixture: ComponentFixture<ModelHost>; model: ModelProbe }> {
    const fixture = TestBed.createComponent(ModelHost);
    fixture.componentInstance.id.set(id);
    fixture.detectChanges();
    await fixture.whenStable();
    return { fixture, model: fixture.componentInstance.probe() };
}

afterEach(() => TestBed.resetTestingModule());

const weekdaysOf = (model: GanttCalendarEditorModel, index = 0): number[] => (model.draft()!.record.overrides[index]!.rule as unknown as { weekdays: number[] }).weekdays;

describe('GanttCalendarEditorModel: the draft', () => {
    it('opens a copy of the calendar and keeps the stored record apart', async () => {
        await setup();
        const { model } = await open('standard');
        expect(model.draft()?.record.id).toBe('standard');
        expect(model.draft()?.numbers).toEqual({});
        expect(model.draft()?.record).toEqual(model.record());
        expect(model.draft()?.record).not.toBe(model.record());
        expect(model.days).toEqual([1, 2, 3, 4, 5, 6, 7]);
        expect(model.recurrence).toEqual(['dates', 'weekly', 'yearly']);
        model.field('name', 'Renamed');
        expect(model.draft()?.record.name).toBe('Renamed');
        expect(model.record()?.name).toBe('Standard');
    });

    it('has no draft for an unknown calendar and saves nothing', async () => {
        const root = await setup();
        const { model } = await open('missing');
        expect(model.draft()).toBeNull();
        expect(model.record()).toBeUndefined();
        expect(await model.save()).toBeNull();
        expect(root.execute).not.toHaveBeenCalled();
    });

    it('follows the calendar it is pointed at and starts a new draft', async () => {
        await setup();
        const { fixture, model } = await open('standard');
        model.field('name', 'Edited');
        fixture.componentInstance.id.set('night');
        fixture.detectChanges();
        expect(model.draft()?.record.id).toBe('night');
        expect(model.draft()?.record.name).toBe('Night');
    });

    it('offers the calendars that can be the base, not itself and not one that inherits from it', async () => {
        await setup();
        const { fixture, model } = await open('standard');
        expect(model.calendars().map((calendar) => calendar.id)).toEqual(['night']);
        fixture.componentInstance.id.set('site');
        fixture.detectChanges();
        expect(model.calendars()).toEqual([
            { id: 'standard', name: 'Standard' },
            { id: 'night', name: 'Night' }
        ]);
    });

    it('falls back to the calendar of the edited task, then of its project, inside the editor', async () => {
        const root = await setup({ editor: true });
        root.task.set({ calendarId: 'night', id: 'build', projectId: 'plan' });
        const { model } = await open('');
        expect(model.draft()?.record.id).toBe('night');
        root.task.set({ id: 'build', projectId: 'plan' });
        expect(model.draft()?.record.id).toBe('standard');
    });

    it('prefers an explicit calendar over the editor', async () => {
        const root = await setup({ editor: true });
        root.task.set({ calendarId: 'night', id: 'build', projectId: 'plan' });
        const { model } = await open('site');
        expect(model.draft()?.record.id).toBe('site');
    });
});

describe('GanttCalendarEditorModel: the weekly schedule', () => {
    it('closes a day and opens it again with an empty shift to fill in', async () => {
        await setup();
        const { model } = await open();
        expect(model.visibleShifts('week', 0, 1)).toEqual([shift('09:00:00', '17:00:00')]);
        expect(model.setWorking('week', 0, 1, false)).toBeNull();
        expect(model.shifts('week', 0, 1)).toEqual([]);
        expect(model.visibleShifts('week', 0, 1)).toEqual([]);
        expect(model.setWorking('week', 0, 1, true)).toBe(0);
        expect(model.shifts('week', 0, 1)).toEqual([{ end: '', endDay: 0, start: '' }]);
        // A day that already has hours stays as it is.
        expect(model.setWorking('week', 0, 2, true)).toBeNull();
        expect(model.shifts('week', 0, 2)).toEqual([shift('09:00:00', '17:00:00')]);
        // Saturday had no rule at all.
        expect(model.shifts('week', 0, 6)).toEqual([]);
        expect(model.setWorking('week', 0, 6, true)).toBe(0);
        expect(model.week('week').find((weekday) => weekday.day === 6)?.shifts).toHaveLength(1);
    });

    it('adds, updates and removes shifts, and reads times typed as HH:mm', async () => {
        await setup();
        const { model } = await open();
        const index = model.addShift('week', 0, 6);
        expect(index).toBe(0);
        expect(model.addShift('week', 0, 6)).toBe(1);
        model.updateShift('week', 0, 6, 0, 'start', '08:30');
        model.updateShift('week', 0, 6, 0, 'end', '12:00:15');
        expect(model.shifts('week', 0, 6)[0]).toEqual({ end: '12:00:15', endDay: 0, start: '08:30:00' });
        model.updateShift('week', 0, 6, 0, 'endDay', '1');
        expect(model.shifts('week', 0, 6)[0]?.endDay).toBe(1);
        model.updateShift('week', 0, 6, 0, 'endDay', '0');
        expect(model.shifts('week', 0, 6)[0]?.endDay).toBe(0);
        model.removeShift('week', 0, 6, 1);
        expect(model.shifts('week', 0, 6)).toHaveLength(1);
        model.removeShift('week', 0, 6, 0);
        expect(model.shifts('week', 0, 6)).toEqual([]);
    });

    it('orders the clocks and says why a shift is wrong', async () => {
        const root = await setup();
        const { model } = await open();
        model.addShift('week', 0, 6);
        const empty = model.shifts('week', 0, 6)[0]!;
        expect(model.clockOrder(empty)).toBeNaN();
        // Incomplete is not shown as invalid until a save fails.
        expect(model.shiftIssue(empty)?.code).toBe('invalid-shift');
        expect(model.shiftInvalid(empty)).toBe(false);
        model.updateShift('week', 0, 6, 0, 'start', '08:00');
        model.updateShift('week', 0, 6, 0, 'end', '07:00');
        const backwards = model.shifts('week', 0, 6)[0]!;
        expect(model.clockOrder(backwards)).toBe(-3_600_000);
        expect(model.shiftIssue(backwards)?.message).toBe(ENGLISH_GANTT_TEXT.invalidShift);
        expect(model.shiftInvalid(backwards)).toBe(true);
        // The same clocks with the end on the next day are a 23 hour shift.
        model.updateShift('week', 0, 6, 0, 'endDay', '1');
        expect(model.shiftIssue(model.shifts('week', 0, 6)[0]!)).toBeNull();
        // 24 hours is the limit, a minute more is not allowed.
        model.updateShift('week', 0, 6, 0, 'end', '08:00');
        expect(model.shiftIssue(model.shifts('week', 0, 6)[0]!)).toBeNull();
        model.updateShift('week', 0, 6, 0, 'end', '08:01');
        expect(model.shiftIssue(model.shifts('week', 0, 6)[0]!)).not.toBeNull();
        // A start at 24:00 is not a start.
        model.updateShift('week', 0, 6, 0, 'start', '24:00');
        model.updateShift('week', 0, 6, 0, 'end', '24:00');
        expect(model.shiftIssue(model.shifts('week', 0, 6)[0]!)).not.toBeNull();
        expect(root.execute).not.toHaveBeenCalled();
    });

    it('copies the shifts of a weekday to Monday through Friday', async () => {
        await setup();
        const { model } = await open();
        model.updateShift('week', 0, 1, 0, 'start', '08:00');
        model.updateShift('week', 0, 1, 0, 'end', '12:00');
        const second = model.addShift('week', 0, 1);
        model.updateShift('week', 0, 1, second, 'start', '13:00');
        // The new shift is still incomplete: nothing to copy yet.
        expect(model.canCopyDay(1)).toBe(false);
        model.copyDayToWeekdays(1);
        expect(model.shifts('week', 0, 2)).toEqual([shift('09:00:00', '17:00:00')]);
        model.updateShift('week', 0, 1, second, 'end', '17:00');
        expect(model.canCopyDay(1)).toBe(true);
        expect(model.canCopyDay(6)).toBe(false);
        model.copyDayToWeekdays(1);
        for (const day of [2, 3, 4, 5] as const) expect(model.shifts('week', 0, day)).toEqual([shift('08:00:00', '12:00:00'), shift('13:00:00', '17:00:00')]);
        expect(model.shifts('week', 0, 6)).toEqual([]);
        // Copying from a weekend day reaches Monday to Friday, not the day itself.
        model.updateShift('week', 0, 6, model.addShift('week', 0, 6), 'start', '10:00');
        model.updateShift('week', 0, 6, 0, 'end', '14:00');
        model.copyDayToWeekdays(6);
        expect(model.shifts('week', 0, 3)).toEqual([shift('10:00:00', '14:00:00')]);
        expect(model.shifts('week', 0, 7)).toEqual([]);
    });
});

describe('GanttCalendarEditorModel: a derived calendar', () => {
    it('shows the inherited shifts and goes back to them', async () => {
        await setup();
        const { model } = await open('site');
        expect(model.week('week').map((weekday) => weekday.day)).toEqual([5]);
        expect(model.isInherited('week', 0, 1)).toBe(true);
        expect(model.isInherited('week', 0, 5)).toBe(false);
        expect(model.canInherit('week', 0, 5)).toBe(true);
        expect(model.canInherit('week', 0, 1)).toBe(false);
        expect(model.shifts('week', 0, 1)).toEqual([]);
        expect(model.visibleShifts('week', 0, 1)).toEqual([shift('09:00:00', '17:00:00')]);
        expect(model.visibleShifts('week', 0, 5)).toEqual([]);
        model.restoreBase(5);
        expect(model.week('week')).toEqual([]);
        expect(model.visibleShifts('week', 0, 5)).toEqual([shift('09:00:00', '17:00:00')]);
        expect(model.canInherit('week', 0, 5)).toBe(false);
    });

    it('replaces an inherited weekday when it is closed or gets a shift', async () => {
        await setup();
        const { model } = await open('site');
        model.setWorking('week', 0, 2, false);
        expect(model.isInherited('week', 0, 2)).toBe(false);
        expect(model.visibleShifts('week', 0, 2)).toEqual([]);
        // Adding to an inherited day starts from the inherited shifts.
        expect(model.addShift('week', 0, 3)).toBe(1);
        expect(model.shifts('week', 0, 3)).toEqual([shift('09:00:00', '17:00:00'), { end: '', endDay: 0, start: '' }]);
        model.restoreBase(2);
        expect(model.visibleShifts('week', 0, 2)).toEqual([shift('09:00:00', '17:00:00')]);
    });

    it('is not derived once the base is cleared', async () => {
        await setup();
        const { model } = await open('site');
        model.field('baseId', 'night');
        expect(model.draft()?.record.baseId).toBe('night');
        expect(model.visibleShifts('week', 0, 1)).toEqual([{ end: '06:00:00', endDay: 1, start: '22:00:00' }]);
        model.field('baseId', '');
        expect(model.draft()?.record.baseId).toBeUndefined();
        expect(model.isInherited('week', 0, 1)).toBe(false);
        expect(model.visibleShifts('week', 0, 1)).toEqual([]);
    });
});

describe('GanttCalendarEditorModel: dated working weeks', () => {
    it('adds a copy of the standard week, edits it and saves it', async () => {
        const root = await setup();
        const { model } = await open('site');
        model.addWorkweek();
        const added = model.draft()!.record.workweeks[0]!;
        expect(added.priority).toBe(1);
        expect(added.start).toBe('');
        expect(added.week.map((weekday) => weekday.day)).toEqual([1, 2, 3, 4, 5, 6, 7]);
        // The derived week copies what it inherits and what it closes.
        expect(added.week[0]?.shifts).toEqual([shift('09:00:00', '17:00:00')]);
        expect(added.week[4]?.shifts).toEqual([]);
        expect(model.week('workweek', 0)).toHaveLength(7);
        // Dates left empty: the Store rejects them and the editor keeps the draft.
        const rejected = await model.save();
        expect(rejected?.status).toBe('rejected');
        expect(model.messages().length).toBeGreaterThan(0);
        model.workweek(0, 'start', '2026-12-24');
        model.workweek(0, 'end', '2026-12-24');
        model.setWorking('workweek', 0, 4, false);
        model.number('workweek', 0, 'priority', '7');
        expect(model.numberValue('workweek', 0, 'priority', 1)).toBe('7');
        const saved = await model.save();
        expect(saved?.status).toBe('committed');
        expect(model.issues()).toEqual([]);
        const stored = root.stored('site').workweeks[0]!;
        expect(stored).toMatchObject({ end: '2026-12-24', priority: 7, start: '2026-12-24' });
        expect(stored.week.find((weekday) => weekday.day === 4)?.shifts).toEqual([]);
        expect(stored.week.find((weekday) => weekday.day === 2)?.shifts).toEqual([shift('09:00:00', '17:00:00')]);
        expect(model.draft()?.numbers).toEqual({});
        model.removeWorkweek(0);
        expect(model.draft()?.record.workweeks).toEqual([]);
        expect((await model.save())?.status).toBe('committed');
        expect(root.stored('site').workweeks).toEqual([]);
    });

    it('keeps the raw entries of the workweeks that stay when one is removed', async () => {
        await setup();
        const { model } = await open();
        model.addWorkweek();
        model.addWorkweek();
        model.addWorkweek();
        expect(model.draft()!.record.workweeks.map((workweek) => workweek.priority)).toEqual([1, 2, 3]);
        model.number('workweek', 0, 'priority', 'x');
        model.number('workweek', 1, 'priority', '20');
        model.number('workweek', 2, 'priority', '30');
        model.removeWorkweek(0);
        expect(model.draft()?.numbers).toEqual({ 'workweek.0.priority': '20', 'workweek.1.priority': '30' });
        expect(model.numberValue('workweek', 0, 'priority', 2)).toBe('20');
        expect(model.numberValue('workweek', 1, 'priority', 3)).toBe('30');
        expect(model.numberValue('workweek', 5, 'priority', 9)).toBe('9');
    });
});

describe('GanttCalendarEditorModel: exceptions', () => {
    it('adds a date exception that closes its dates, and saves it', async () => {
        const root = await setup();
        const { model } = await open();
        model.addOverride();
        expect(model.draft()!.record.overrides[0]).toMatchObject({ priority: 1, reason: '', rule: { end: '', kind: 'dates', start: '' }, shifts: [] });
        model.override(0, 'reason', 'Christmas');
        model.rule(0, 'start', '2026-12-25');
        model.rule(0, 'end', '2026-12-25');
        const saved = await model.save();
        expect(saved?.status).toBe('committed');
        expect(root.stored('standard').overrides[0]).toMatchObject({ priority: 1, reason: 'Christmas', rule: { end: '2026-12-25', kind: 'dates', start: '2026-12-25' }, shifts: [] });
        expect(root.execute).toHaveBeenCalledTimes(1);
        const [commands, options] = root.execute.mock.calls[0]!;
        expect(commands).toHaveLength(1);
        expect(commands[0]).toMatchObject({ collection: 'calendars', kind: 'put', record: { id: 'standard' } });
        expect(options.origin).toEqual({ kind: 'user' });
    });

    it('gives an exception its own shifts', async () => {
        const root = await setup();
        const { model } = await open();
        model.addOverride();
        model.rule(0, 'start', '2026-12-24');
        model.rule(0, 'end', '2026-12-24');
        model.addOverrideShift(0);
        model.addOverrideShift(0);
        expect(model.shifts('override', 0, 1)).toHaveLength(2);
        model.overrideShift(0, 0, 'start', '09:00');
        model.overrideShift(0, 0, 'end', '13:00');
        model.overrideShift(0, 1, 'start', '23:00');
        model.overrideShift(0, 1, 'end', '01:00');
        model.overrideShift(0, 1, 'endDay', '1');
        expect(model.shiftInvalid(model.shifts('override', 0, 1)[1]!)).toBe(false);
        model.removeOverrideShift(0, 1);
        expect(model.visibleShifts('override', 0, 1)).toEqual([shift('09:00:00', '13:00:00')]);
        expect(model.week('override', 0)).toEqual([]);
        expect((await model.save())?.status).toBe('committed');
        expect(root.stored('standard').overrides[0]?.shifts).toEqual([shift('09:00:00', '13:00:00')]);
    });

    it('switches the recurrence kind and keeps the entries of the other kinds', async () => {
        const root = await setup();
        const { model } = await open();
        model.addOverride();
        model.rule(0, 'start', '2026-12-01');
        model.rule(0, 'end', '2027-03-31');
        model.rule(0, 'kind', 'weekly');
        expect(model.draft()!.record.overrides[0]?.rule).toMatchObject({ intervalWeeks: 1, kind: 'weekly', weekdays: [1] });
        model.toggleDay(0, 3);
        expect(weekdaysOf(model)).toEqual([1, 3]);
        model.toggleDay(0, 1);
        expect(weekdaysOf(model)).toEqual([3]);
        model.rule(0, 'kind', 'yearly');
        expect(model.draft()!.record.overrides[0]?.rule).toMatchObject({ day: 1, kind: 'yearly', month: 1, weekdays: [3] });
        model.toggleDay(0, 5);
        expect(weekdaysOf(model)).toEqual([3]);
        model.rule(0, 'kind', 'weekly');
        expect(weekdaysOf(model)).toEqual([3]);
        model.rule(0, 'kind', 'nonsense');
        expect(model.draft()!.record.overrides[0]?.rule.kind).toBe('weekly');
        model.number('rule', 0, 'intervalWeeks', '2');
        expect((await model.save())?.status).toBe('committed');
        expect(root.stored('standard').overrides[0]?.rule).toEqual({ end: '2027-03-31', intervalWeeks: 2, kind: 'weekly', start: '2026-12-01', weekdays: [3] });
        model.rule(0, 'kind', 'yearly');
        model.number('rule', 0, 'month', '12');
        model.number('rule', 0, 'day', '25');
        expect((await model.save())?.status).toBe('committed');
        expect(root.stored('standard').overrides[0]?.rule).toEqual({ day: 25, end: '2027-03-31', kind: 'yearly', month: 12, start: '2026-12-01' });
    });

    it('removes an exception and its raw entries', async () => {
        await setup();
        const { model } = await open();
        model.addOverride();
        model.addOverride();
        model.number('override', 1, 'priority', '9');
        model.number('rule', 1, 'month', '4');
        model.number('override', 0, 'priority', '5');
        model.removeOverride(0);
        expect(model.draft()!.record.overrides).toHaveLength(1);
        expect(model.draft()?.numbers).toEqual({ 'override.0.priority': '9', 'rule.0.month': '4' });
    });
});

describe('GanttCalendarEditorModel: checks before the save', () => {
    it('does not submit a shift that is not complete, and marks it invalid', async () => {
        const root = await setup();
        const { model } = await open();
        expect(model.setWorking('week', 0, 6, true)).toBe(0);
        expect(model.shiftInvalid(model.shifts('week', 0, 6)[0]!)).toBe(false);
        expect(await model.save()).toBeNull();
        expect(root.execute).not.toHaveBeenCalled();
        expect(model.messages()).toEqual([ENGLISH_GANTT_TEXT.invalidShift]);
        expect(model.issues()[0]).toMatchObject({ code: 'invalid-shift', path: '$.draft.week.6.shifts.0' });
        expect(model.shiftInvalid(model.shifts('week', 0, 6)[0]!)).toBe(true);
        model.updateShift('week', 0, 6, 0, 'start', '10:00');
        model.updateShift('week', 0, 6, 0, 'end', '14:00');
        expect((await model.save())?.status).toBe('committed');
        expect(model.issues()).toEqual([]);
        expect(root.stored('standard').week.find((weekday) => weekday.day === 6)?.shifts).toEqual([shift('10:00:00', '14:00:00')]);
    });

    it('does not submit shifts of one day that overlap, and sorts the ones that do not', async () => {
        const root = await setup();
        const { model } = await open();
        const late = model.addShift('week', 0, 1);
        model.updateShift('week', 0, 1, late, 'start', '16:00');
        model.updateShift('week', 0, 1, late, 'end', '18:00');
        expect(await model.save()).toBeNull();
        expect(model.issues()[0]).toMatchObject({ code: 'shift-overlap', path: '$.draft.week.1.shifts' });
        model.updateShift('week', 0, 1, late, 'start', '05:00');
        model.updateShift('week', 0, 1, late, 'end', '08:00');
        expect((await model.save())?.status).toBe('committed');
        expect(root.stored('standard').week[0]?.shifts).toEqual([shift('05:00:00', '08:00:00'), shift('09:00:00', '17:00:00')]);
    });

    it('does not submit an entry that is not a whole number', async () => {
        const root = await setup();
        const { model } = await open();
        model.addWorkweek();
        model.number('workweek', 0, 'priority', '1.5');
        expect(await model.save()).toBeNull();
        expect(root.execute).not.toHaveBeenCalled();
        expect(model.messages()).toEqual([ENGLISH_GANTT_TEXT.invalidWholeNumber]);
        model.number('workweek', 0, 'priority', ' 4 ');
        model.workweek(0, 'start', '2026-12-01');
        model.workweek(0, 'end', '2026-12-02');
        expect((await model.save())?.status).toBe('committed');
        expect(root.stored('standard').workweeks[0]?.priority).toBe(4);
    });

    it('does not submit while the root is read-only', async () => {
        const root = await setup();
        const { model } = await open();
        root.readOnly.set(true);
        expect(model.enabled()).toBe(false);
        expect(await model.save()).toBeNull();
        expect(root.execute).not.toHaveBeenCalled();
    });
});

describe('GanttCalendarEditorModel: the save', () => {
    it('sends one put of the calendar and reports a noop for an unchanged one', async () => {
        const root = await setup();
        const { model } = await open();
        const busy: boolean[] = [];
        const pending = model.save();
        busy.push(model.busy());
        const result = await pending;
        busy.push(model.busy());
        expect(busy).toEqual([true, false]);
        expect(result?.status).toBe('noop');
        expect(root.execute).toHaveBeenCalledTimes(1);
        expect(model.issues()).toEqual([]);
    });

    it('commits a name, a zone and a base calendar', async () => {
        const root = await setup();
        const { model } = await open();
        model.field('name', 'Office');
        model.field('zone', 'Europe/Madrid');
        model.field('baseId', 'night');
        expect((await model.save())?.status).toBe('committed');
        expect(root.stored('standard')).toMatchObject({ baseId: 'night', name: 'Office', zone: 'Europe/Madrid' });
        expect(model.record()?.name).toBe('Office');
    });

    it('keeps the draft and its issues when the Store rejects the calendar', async () => {
        const root = await setup();
        const { model } = await open();
        model.addOverride();
        model.addOverride();
        for (const index of [0, 1]) {
            model.rule(index, 'start', '2026-12-25');
            model.rule(index, 'end', '2026-12-25');
        }
        model.number('override', 1, 'priority', '1');
        const before = JSON.stringify(root.stored('standard'));
        const result = await model.save();
        expect(result?.status).toBe('rejected');
        expect(result?.diagnostics.map((item) => item.code)).toContain('calendar-overlap');
        expect(model.issues().map((item) => item.code)).toContain('calendar-overlap');
        expect(model.messages().length).toBeGreaterThan(0);
        expect(JSON.stringify(root.stored('standard'))).toBe(before);
        expect(model.draft()!.record.overrides).toHaveLength(2);
        expect(model.busy()).toBe(false);
        // Fix the priority and save again: the rejection is gone.
        model.number('override', 1, 'priority', '2');
        expect((await model.save())?.status).toBe('committed');
        expect(model.issues()).toEqual([]);
    });

    it('rejects an unknown zone', async () => {
        const root = await setup();
        const { model } = await open();
        model.field('zone', 'Nowhere/Land');
        const result = await model.save();
        expect(result?.status).toBe('rejected');
        expect(model.issues().map((item) => item.code)).toContain('invalid-zone');
        expect(root.stored('standard').zone).toBe('UTC');
    });

    it('shows every wrong shift as invalid once a save was rejected', async () => {
        const root = await setup();
        const { model } = await open();
        model.field('zone', 'Nowhere/Land');
        await model.save();
        expect(model.issues().length).toBeGreaterThan(0);
        model.addShift('week', 0, 6);
        expect(model.shiftInvalid(model.shifts('week', 0, 6)[0]!)).toBe(true);
        expect(root.execute).toHaveBeenCalledTimes(1);
    });
});

describe('GanttCalendarEditorUI', () => {
    @Component({ imports: [GanttCalendarEditorUI], standalone: true, template: `<gantt-calendar-editor-ui [calendarId]="id()" [embedded]="embedded()" />` })
    class UiHost {
        readonly id = signal<string | undefined>('standard');
        readonly embedded = signal(true);
    }

    let fixture: ComponentFixture<UiHost>;
    let root: Setup;
    const el = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const all = (selector: string): HTMLElement[] => [...el().querySelectorAll<HTMLElement>(selector)];
    const flush = async (): Promise<void> => {
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    };
    const mount = async (embedded = true, id: string | undefined = 'standard'): Promise<void> => {
        fixture = TestBed.createComponent(UiHost);
        fixture.componentInstance.embedded.set(embedded);
        fixture.componentInstance.id.set(id);
        await flush();
    };

    beforeEach(async () => {
        root = await setup();
    });

    it('renders the weekly table, the tabs and the footer of the original', async () => {
        await mount();
        expect(el().querySelector('gantt-editor-styles-ui')).not.toBeNull();
        expect(el().querySelector('.gantt-calendar-editor > .gantt-calendar-pages > p-tabs.gantt-calendar-pages.gantt-calendar-layout')).not.toBeNull();
        expect(all('p-tab.gantt-calendar-native-tab').map((tab) => tab.textContent?.trim())).toEqual(['Weekly schedule', 'Dated working weeks', 'Exceptions', 'Calendar details']);
        expect(el().querySelector('p-tablist.gantt-calendar-rail')).not.toBeNull();
        expect(el().querySelector('p-tabpanels.gantt-calendar-native-section-panels')).not.toBeNull();
        expect(el().querySelector('.gantt-calendar-context')?.textContent?.trim()).toBe('Standard · UTC');
        expect(el().querySelector('h2.gantt-calendar-heading')).toBeNull();
        expect(el().querySelector('p-tabpanel.gantt-calendar-content.gantt-calendar-nested')).not.toBeNull();
        expect(el().querySelector('fieldset.gantt-calendar-fieldset[aria-label="Weekly shifts"] table.gantt-calendar-week[aria-label="Weekly shifts"]')).not.toBeNull();
        expect(all('.gantt-calendar-week thead th').map((cell) => cell.textContent?.trim())).toEqual(['Day', 'Work', 'Hours', 'Add shift']);
        const rows = all('.gantt-calendar-week tbody tr');
        expect(rows.map((row) => row.getAttribute('data-calendar-day'))).toEqual(['1', '2', '3', '4', '5', '6', '7']);
        expect(rows[0]!.querySelector('th[scope=row]')?.textContent?.trim()).toBe('Monday');
        expect(rows[0]!.querySelector('p-toggleswitch input[role=switch]')?.getAttribute('aria-label')).toBe('Monday working');
        expect(rows[0]!.querySelector('p-toggleswitch input')?.getAttribute('aria-checked')).toBe('true');
        const button = rows[0]!.querySelector('.gantt-calendar-hours button.gantt-calendar-shift-button');
        expect(button?.textContent?.trim()).toBe('09:00–17:00');
        expect(button?.getAttribute('aria-label')).toBe('Edit Monday shift 1, 09:00–17:00');
        expect(rows[0]!.querySelector('button.gantt-calendar-add-shift')?.getAttribute('aria-label')).toBe('Add shift on Monday');
        expect(rows[0]!.querySelector('button.gantt-calendar-add-shift')?.getAttribute('data-calendar-add-shift')).toBe('1');
        expect(rows[5]!.querySelector('.gantt-calendar-hours .gantt-editor-hint')?.textContent?.trim()).toBe('Closed');
        expect(rows[5]!.querySelector('p-toggleswitch input')?.getAttribute('aria-checked')).toBe('false');
        expect(el().querySelector('.gantt-calendar-footer.gantt-calendar-nested > .gantt-editor-actions > button.gantt-editor-action')?.textContent?.trim()).toBe('Save calendar');
        expect(el().querySelector('.gantt-calendar-shift-editor')).toBeNull();
    });

    it('shows the section heading and the plain spacing when it is not embedded', async () => {
        await mount(false);
        expect(el().querySelector('h2.gantt-calendar-heading')?.textContent?.trim()).toBe('Weekly schedule');
        expect(el().querySelector('.gantt-calendar-nested')).toBeNull();
    });

    it('says so when there is no calendar', async () => {
        await mount(true, 'missing');
        expect(el().querySelector('.gantt-calendar-empty')?.textContent?.trim()).toBe('No calendar to edit.');
        expect(el().querySelector('p-tabs')).toBeNull();
    });

    it('opens the shift editor, edits a shift and removes it', async () => {
        await mount();
        el().querySelector<HTMLElement>('tr[data-calendar-day="1"] .gantt-calendar-shift-button')!.click();
        await flush();
        const editor = el().querySelector('.gantt-calendar-shift-editor')!;
        expect(editor.getAttribute('aria-label')).toBe('Edit Monday shift 1');
        const [start, end] = [...editor.querySelectorAll<HTMLInputElement>('input[type=time]')];
        expect(start!.value).toBe('09:00:00');
        expect(end!.value).toBe('17:00:00');
        start!.value = '08:15';
        start!.dispatchEvent(new Event('change'));
        await flush();
        expect(el().querySelector('tr[data-calendar-day="1"] .gantt-calendar-shift-button')?.textContent?.trim()).toBe('08:15–17:00');
        expect(editor.querySelector('.gantt-calendar-shift-error')).toBeNull();
        end!.value = '06:00';
        end!.dispatchEvent(new Event('change'));
        await flush();
        expect(el().querySelector('.gantt-calendar-shift-error')?.textContent?.trim()).toBe(ENGLISH_GANTT_TEXT.invalidShift);
        expect(el().querySelector('tr[data-calendar-day="1"] .gantt-calendar-shift-button')?.getAttribute('aria-invalid')).toBe('true');
        expect(el().querySelector('.gantt-calendar-overnight')?.textContent?.trim()).toBe('Ends the next day');
        [...editor.querySelectorAll<HTMLButtonElement>('button')].find((button) => button.textContent?.includes('Remove shift'))!.click();
        await flush();
        expect(el().querySelector('.gantt-calendar-shift-editor')).toBeNull();
        expect(el().querySelector('tr[data-calendar-day="1"] .gantt-calendar-hours .gantt-editor-hint')?.textContent?.trim()).toBe('Closed');
    });

    it('opens a working day with an empty shift and adds shifts with the plus button', async () => {
        await mount();
        el().querySelector<HTMLElement>('tr[data-calendar-day="6"] p-toggleswitch')!.click();
        await flush();
        expect(el().querySelector('tr[data-calendar-day="6"] .gantt-calendar-shift-button')?.textContent?.trim()).toBe('--:--' + '–' + '--:--');
        expect(el().querySelector('.gantt-calendar-shift-editor')?.getAttribute('aria-label')).toBe('Edit Saturday shift 1');
        el().querySelector<HTMLElement>('[data-calendar-add-shift="7"]')!.click();
        await flush();
        expect(el().querySelector('.gantt-calendar-shift-editor')?.getAttribute('aria-label')).toBe('Edit Sunday shift 1');
        expect(all('tr[data-calendar-day="6"] .gantt-calendar-shift-button')).toHaveLength(1);
        // Done closes the editor.
        [...el().querySelectorAll<HTMLButtonElement>('.gantt-calendar-shift-editor button')].find((button) => button.textContent?.trim() === 'Done')!.click();
        await flush();
        expect(el().querySelector('.gantt-calendar-shift-editor')).toBeNull();
    });

    it('asks before it copies a day to the weekdays', async () => {
        await mount();
        el().querySelector<HTMLElement>('tr[data-calendar-day="1"] .gantt-calendar-shift-button')!.click();
        await flush();
        const buttons = (): HTMLButtonElement[] => [...el().querySelectorAll<HTMLButtonElement>('.gantt-calendar-shift-editor button')];
        expect(el().querySelector('.gantt-calendar-shift-options')).not.toBeNull();
        expect(el().querySelector('.gantt-calendar-copy-confirmation')).toBeNull();
        buttons()
            .find((button) => button.textContent?.trim() === 'Copy to weekdays')!
            .click();
        await flush();
        expect(el().querySelector('.gantt-calendar-copy-confirmation')?.textContent).toContain('Monday');
        buttons()
            .find((button) => button.textContent?.trim() === 'Cancel')!
            .click();
        await flush();
        expect(el().querySelector('.gantt-calendar-copy-confirmation')).toBeNull();
        buttons()
            .find((button) => button.textContent?.trim() === 'Copy to weekdays')!
            .click();
        await flush();
        buttons()
            .find((button) => button.textContent?.trim() === 'Replace')!
            .click();
        await flush();
        expect(el().querySelector('.gantt-calendar-copy-confirmation')).toBeNull();
        expect(root.announce).toHaveBeenCalled();
    });

    it('offers the base calendar for a derived day', async () => {
        await mount(true, 'site');
        const friday = (): Element | null => el().querySelector('tr[data-calendar-day="5"]');
        expect(el().querySelector('tr[data-calendar-day="1"] .gantt-calendar-shift-button')?.textContent?.trim()).toBe('09:00–17:00');
        expect(el().querySelector('tr[data-calendar-day="1"] .gantt-calendar-hours')?.textContent).toContain('Base calendar');
        expect(friday()?.querySelector('.gantt-calendar-hours')?.textContent?.trim()).toBe('Closed');
        // Open Friday: toggling it on adds an empty shift; "Use base calendar" brings the inherited hours back.
        friday()!.querySelector<HTMLElement>('.gantt-calendar-add-shift')!.click();
        await flush();
        [...el().querySelectorAll<HTMLButtonElement>('.gantt-calendar-shift-editor button')].find((button) => button.textContent?.trim() === 'Use base calendar')!.click();
        await flush();
        expect(friday()?.querySelector('.gantt-calendar-shift-button')?.textContent?.trim()).toBe('09:00–17:00');
        expect(friday()?.querySelector('.gantt-calendar-hours')?.textContent).toContain('Base calendar');
    });

    it('sends the calendar with Save calendar, and a save with no change announces nothing', async () => {
        await mount();
        el().querySelector<HTMLButtonElement>('button.gantt-editor-action')!.click();
        await vi.waitFor(() => expect(root.execute).toHaveBeenCalledTimes(1));
        await flush();
        expect(root.announce).not.toHaveBeenCalled();
        expect(el().querySelector('.gantt-editor-message-list')).toBeNull();
    });

    it('closes a day, saves it and announces a committed save', async () => {
        await mount();
        el().querySelector<HTMLElement>('tr[data-calendar-day="2"] p-toggleswitch')!.click();
        await flush();
        expect(el().querySelector('tr[data-calendar-day="2"] .gantt-calendar-hours .gantt-editor-hint')?.textContent?.trim()).toBe('Closed');
        el().querySelector<HTMLButtonElement>('button.gantt-editor-action')!.click();
        await vi.waitFor(() => expect(root.announce).toHaveBeenCalledWith(ENGLISH_GANTT_TEXT.saved));
        expect(root.stored('standard').week.find((weekday) => weekday.day === 2)?.shifts).toEqual([]);
    });

    it('lists what stopped the save above the button', async () => {
        await mount();
        el().querySelector<HTMLElement>('tr[data-calendar-day="6"] p-toggleswitch')!.click();
        await flush();
        el().querySelector<HTMLButtonElement>('button.gantt-editor-action')!.click();
        await vi.waitFor(() => expect(el().querySelector('.gantt-editor-message-list')).not.toBeNull());
        await flush();
        expect(root.execute).not.toHaveBeenCalled();
        expect(el().querySelector('.gantt-editor-message-list li')?.textContent?.trim()).toBe(ENGLISH_GANTT_TEXT.invalidShift);
        expect(el().querySelector('button.gantt-editor-action')?.getAttribute('aria-describedby')).toBeTruthy();
    });

    it('adds a dated working week and an exception from their tabs', async () => {
        await mount();
        const tab = async (name: string): Promise<void> => {
            all('p-tab')
                .find((item) => item.textContent?.trim() === name)!
                .click();
            await flush();
        };
        const click = async (label: string): Promise<void> => {
            [...el().querySelectorAll<HTMLButtonElement>('button')].find((button) => button.textContent?.trim() === label)!.click();
            await flush();
        };
        await tab('Dated working weeks');
        expect(el().querySelector('.gantt-calendar-content:not([hidden]) .gantt-editor-hint')?.textContent).toContain('No dated working weeks');
        await click('Add dated working week');
        expect(el().querySelectorAll('.gantt-calendar-week').length).toBe(2);
        expect(el().querySelector('.gantt-calendar-content:not([hidden]) input[type=date]')).not.toBeNull();
        await click('Dated working weeks');
        expect(el().querySelector('.gantt-calendar-content:not([hidden]) .gantt-calendar-record')?.textContent).toContain('Priority 1');
        await tab('Exceptions');
        expect(el().querySelector('.gantt-calendar-content:not([hidden]) .gantt-editor-hint')?.textContent).toContain('No calendar exceptions');
        await click('Add exception');
        const detail = el().querySelector('.gantt-calendar-content:not([hidden])')!;
        expect(detail.querySelectorAll('input[type=date]')).toHaveLength(2);
        expect(detail.querySelector('p-select')).not.toBeNull();
        expect(detail.textContent).toContain('No shifts: these dates are closed.');
        await click('Add shift');
        expect(el().querySelectorAll('.gantt-calendar-content:not([hidden]) .gantt-calendar-shift-editor')).toHaveLength(1);
        await click('Remove exception');
        expect(el().querySelector('.gantt-calendar-content:not([hidden]) .gantt-editor-hint')?.textContent).toContain('No calendar exceptions');
        await tab('Calendar details');
        const inputs = [...el().querySelectorAll<HTMLInputElement>('.gantt-calendar-content:not([hidden]) input[type=text]')];
        expect(inputs.map((input) => input.value)).toContain('Standard');
        expect(inputs.map((input) => input.value)).toContain('UTC');
    });
});
