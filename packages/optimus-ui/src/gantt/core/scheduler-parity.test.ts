import { describe, expect, it } from 'vitest';
import type { GanttCalculationContext, GanttModel, GanttModelInput, GanttSchedule, GanttTaskSchedule } from '@openng/optimus-ui/types/gantt';
import { createGanttModel } from './model';
import { calculateSchedule } from './scheduler';

const context = (model: GanttModel): GanttCalculationContext =>
    ({
        calculationVersion: 'test',
        epoch: 1,
        instanceId: 'i',
        requestId: 'r',
        scope: { kind: 'project', projectId: model.projects[0].id },
        source: {} as never,
        timezoneRules: { pinned: false, provider: 'host-intl', version: 'host-unspecified' }
    }) as never;
const run = (model: GanttModel): GanttSchedule => calculateSchedule(model, context(model));
const task = (schedule: GanttSchedule, id: string): GanttTaskSchedule => schedule.tasks.find(({ task: ref }) => ref.taskId === id)!;
const build = (input: GanttModelInput): GanttModel => {
    const result = createGanttModel(input);
    if (!result.ok) throw new Error(result.diagnostics.map(({ message }) => message).join('\n'));
    return result.value;
};

const shiftInput = {
    id: 'shift-resource-planning',
    projects: [
        {
            id: 'delivery',
            name: 'Night shift delivery',
            anchor: '2026-10-23T20:00:00Z',
            zone: 'Europe/Berlin',
            calendarId: 'night',
            statusDate: '2026-10-24T20:00:00Z',
            settings: { horizon: { start: '2026-10-20T00:00:00Z', end: '2026-11-10T00:00:00Z' } }
        }
    ],
    calendars: [
        {
            id: 'night',
            name: 'Berlin overnight · 22:00–06:00',
            zone: 'Europe/Berlin',
            week: ([1, 2, 3, 4, 5, 6, 7] as const).map((day) => ({ day, shifts: [{ start: '22:00:00', end: '06:00:00', endDay: 1 as const }] })),
            overrides: [{ id: 'holiday', priority: 1, rule: { kind: 'dates', start: '2026-10-26', end: '2026-10-26' }, shifts: [], reason: 'Site holiday' }]
        },
        {
            id: 'absence',
            name: 'Berlin crew absence',
            zone: 'Europe/Berlin',
            baseId: 'night',
            week: [],
            overrides: [{ id: 'absence', priority: 2, rule: { kind: 'dates', start: '2026-10-27', end: '2026-10-27' }, shifts: [], reason: 'Crew unavailable' }]
        },
        {
            id: 'new-york',
            name: 'New York overnight',
            zone: 'America/New_York',
            week: ([1, 2, 3, 4, 5, 6, 7] as const).map((day) => ({ day, shifts: [{ start: '22:00:00', end: '06:00:00', endDay: 1 as const }] }))
        }
    ],
    tasks: [
        {
            id: 'recorded',
            name: 'Recorded safety check',
            mode: 'manual',
            start: '2026-10-23T20:00:00Z',
            finish: '2026-10-23T22:00:00Z',
            duration: { value: 2, unit: 'hour' },
            actuals: {
                start: '2026-10-23T20:00:00Z',
                finish: '2026-10-23T22:00:00Z',
                duration: { value: 2, unit: 'hour' },
                remainingDuration: { value: 0, unit: 'hour' },
                segments: [{ id: 'safety-fact', range: { start: '2026-10-23T20:00:00Z', end: '2026-10-23T22:00:00Z' }, protected: true }]
            },
            completion: { physical: '1', duration: '1' }
        },
        { id: 'install', name: 'Install overnight', effortMode: 'fixed-work', work: { value: 9, unit: 'hour' }, constraint: { kind: 'must-start', at: '2026-10-24T20:00:00Z' } },
        { id: 'verify', name: 'Parallel verification', effortMode: 'fixed-work', work: { value: 8, unit: 'hour' }, constraint: { kind: 'start-not-before', at: '2026-10-24T20:00:00Z' } },
        { id: 'repair', name: 'Resume after holiday and absence', effortMode: 'fixed-work', work: { value: 8, unit: 'hour' }, constraint: { kind: 'start-not-before', at: '2026-10-26T21:00:00Z' } },
        { id: 'handover', name: 'New York handover', effortMode: 'fixed-work', work: { value: 4, unit: 'hour' }, constraint: { kind: 'start-not-before', at: '2026-10-28T21:00:00Z' } }
    ],
    resources: [
        {
            id: 'crew',
            name: 'Berlin crew',
            scope: { kind: 'document' },
            kind: 'work',
            calendarId: 'absence',
            zone: 'Europe/Berlin',
            capacity: { defaultUnits: '1', periods: [{ range: { start: '2026-10-24T22:00:00Z', end: '2026-10-25T02:00:00Z' }, units: '0.5' }] }
        },
        { id: 'remote', name: 'New York crew', scope: { kind: 'document' }, kind: 'work', calendarId: 'new-york', zone: 'America/New_York', capacity: { defaultUnits: '1', periods: [] } }
    ],
    assignments: [
        ...['install', 'verify', 'repair'].map((taskId) => ({
            id: `${taskId}-crew`,
            projectId: 'delivery',
            task: { projectId: 'delivery', taskId },
            resource: { scope: 'document' as const, resourceId: 'crew' },
            kind: 'work' as const,
            units: '1',
            work: { value: taskId === 'install' ? 9 : 8, unit: 'hour' as const },
            contour: taskId === 'install' ? { kind: 'units' as const, periods: [{ range: { start: '2026-10-24T20:00:00Z', end: '2026-10-25T05:00:00Z' }, units: '1' }] } : { kind: 'flat' as const },
            participation: 'driving' as const
        })),
        {
            id: 'handover-remote',
            projectId: 'delivery',
            task: { projectId: 'delivery', taskId: 'handover' },
            resource: { scope: 'document' as const, resourceId: 'remote' },
            kind: 'work' as const,
            units: '1',
            work: { value: 4, unit: 'hour' as const },
            contour: { kind: 'flat' as const },
            participation: 'driving' as const
        }
    ]
} as unknown as GanttModelInput;

describe('overnight calendars and effort-driven work (shift-resource-planning)', () => {
    const schedule = run(build(shiftInput));
    const range = (id: string): string => `${task(schedule, id).start} > ${task(schedule, id).finish}`;
    it('pushes the repair past the holiday and the crew absence (resource calendar intersected)', () => {
        expect(range('repair')).toBe('2026-10-28T21:00:00Z > 2026-10-29T05:00:00Z');
    });
    it('splits the New York handover over two nights of the intersected calendars', () => {
        expect(range('handover')).toBe('2026-10-29T02:00:00Z > 2026-10-30T03:00:00Z');
    });
});
const hours = (value: number) => ({ basis: 'working' as const, unit: 'second' as const, value: String(value * 3600) });
const link = (id: string, from: string, to: string, type: 'FS' | 'SS' | 'FF' | 'SF', lag: object) => ({ from: { projectId: 'delivery', taskId: from }, id, lag, projectId: 'delivery', to: { projectId: 'delivery', taskId: to }, type });
const zero = { calendar: { kind: 'successor' }, kind: 'duration', sign: 1, value: hours(0) };

/** The split audit of the engineering-delivery plan: dated splits, a finish-to-finish bound from the build and an elapsed lag. */
const engineering = (shiftDays: number): GanttModelInput => {
    const design = (hour: number): string => new Date(Date.UTC(2026, 10, 16 + shiftDays, hour)).toISOString().replace('.000Z', 'Z');
    return {
        id: 'engineering',
        projects: [{ anchor: '2026-11-16T08:00:00Z', id: 'delivery', name: 'Engineering delivery', zone: 'UTC' }],
        tasks: [
            { id: 'design', mode: 'manual', name: 'Approved design', duration: { unit: 'hour', value: 8 }, finish: design(16), start: design(8) },
            { id: 'build', name: 'Build services', duration: { unit: 'hour', value: 16 } },
            {
                duration: { unit: 'hour', value: 8 },
                id: 'audit',
                name: 'Split security audit',
                segments: [
                    { duration: { unit: 'hour', value: 4 }, finish: '2026-11-17T12:00:00Z', id: 'audit-a', locked: false, order: 0, origin: { kind: 'authored' }, start: '2026-11-17T08:00:00Z' },
                    { duration: { unit: 'hour', value: 4 }, finish: '2026-11-19T12:00:00Z', id: 'audit-b', locked: false, order: 1, origin: { kind: 'authored' }, start: '2026-11-19T08:00:00Z' }
                ]
            }
        ],
        dependencies: [
            link('design-build', 'design', 'build', 'FS', { ...zero, value: hours(1) }),
            link('build-audit', 'build', 'audit', 'FF', { calendar: { kind: 'project' }, kind: 'duration', sign: 1, value: { basis: 'elapsed', unit: 'second', value: String(2 * 3600) } })
        ]
    } as unknown as GanttModelInput;
};

describe('a split task under a finish bound (engineering-delivery audit)', () => {
    it('keeps its dated splits while the bound is satisfied', () => {
        const schedule = run(build(engineering(0)));
        expect([task(schedule, 'audit').start, task(schedule, 'audit').finish]).toEqual(['2026-11-17T08:00:00Z', '2026-11-19T12:00:00Z']);
    });
    it('moves rigidly, keeping both splits and the gap between them', () => {
        const schedule = run(build(engineering(1)));
        expect(task(schedule, 'build').finish).toBe('2026-11-19T15:00:00Z');
        expect([task(schedule, 'audit').start, task(schedule, 'audit').finish]).toEqual(['2026-11-17T13:00:00Z', '2026-11-19T17:00:00Z']);
        expect(task(schedule, 'audit').segments.map(({ range }) => `${range.start} > ${range.end}`)).toEqual(['2026-11-17T13:00:00Z > 2026-11-17T17:00:00Z', '2026-11-19T13:00:00Z > 2026-11-19T17:00:00Z']);
    });
});

describe('the built-in standard calendar', () => {
    const model = (extra: Partial<GanttModelInput> = {}): GanttModel =>
        build({
            id: 'launch',
            projects: [{ anchor: '2026-11-16T08:00:00Z', id: 'launch', name: 'Launch', zone: 'UTC' }],
            tasks: [{ duration: { unit: 'hour', value: 17 }, id: 'survey', name: 'Survey' }],
            ...extra
        } as GanttModelInput);
    it('is a continuous Monday to Friday 08:00 to 17:00 week (nine hours a day, no lunch break)', () => {
        const value = model();
        expect(value.projects[0].calendarId).toBe('standard');
        expect(value.calendars).toEqual([expect.objectContaining({ id: 'standard', name: 'Standard', zone: 'UTC' })]);
        const schedule = run(value);
        expect([task(schedule, 'survey').start, task(schedule, 'survey').finish]).toEqual(['2026-11-16T08:00:00Z', '2026-11-17T16:00:00Z']);
    });
    it('serves resources that name it without declaring any calendar', () => {
        const value = model({
            assignments: [{ id: 'a', kind: 'work', projectId: 'launch', resource: { resourceId: 'crew', scope: 'document' }, task: { projectId: 'launch', taskId: 'survey' }, units: '2' }],
            resources: [{ calendarId: 'standard', id: 'crew', kind: 'work', name: 'Crew' }]
        } as never);
        const schedule = run(value);
        expect(schedule.overloads).toHaveLength(2);
        expect([schedule.overloads[0].capacityUnits, schedule.overloads[0].demandUnits]).toEqual(['1', '2']);
    });
    it('asks for a compatible standard calendar when other calendars are declared', () => {
        const result = createGanttModel({ calendars: [{ id: 'night', name: 'Night', week: [], zone: 'UTC' }], id: 'plan', projects: [{ anchor: '2026-11-16T08:00:00Z', id: 'p', name: 'P', zone: 'UTC' }] } as never);
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.diagnostics.map(({ message }) => message)).toEqual(['Omitted calendarId requires a compatible standard calendar in the project zone. Supply distinct calendars and explicit IDs for multiple zones.']);
    });
});

describe('an elapsed task with an assigned resource', () => {
    it('draws the resource only while the shared calendar is open, so it is not reported as overloaded at night', () => {
        const input = {
            assignments: [{ id: 'a', kind: 'work', projectId: 'p', resource: { resourceId: 'team', scope: 'document' }, task: { projectId: 'p', taskId: 'long' }, units: '1' }],
            id: 'plan',
            projects: [{ anchor: '2026-11-16T08:00:00Z', id: 'p', name: 'P', zone: 'UTC' }],
            resources: [{ calendarId: 'standard', id: 'team', kind: 'work', name: 'Team' }],
            tasks: [{ duration: { basis: 'elapsed', unit: 'day', value: 30 }, id: 'long', name: 'Long' }]
        } as unknown as GanttModelInput;
        const schedule = run(build(input));
        expect(schedule.overloads).toEqual([]);
        expect(schedule.diagnostics.some(({ code }) => code === 'capacity-overload')).toBe(false);
    });
});
