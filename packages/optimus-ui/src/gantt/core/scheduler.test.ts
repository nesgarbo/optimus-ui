import { describe, expect, it } from 'vitest';
import type { GanttCalculationContext, GanttModel, GanttModelInput, GanttSchedule, GanttTaskSchedule } from '@openng/optimus-ui/types/gantt';
import { createGanttModel } from './model';
import { calculateSchedule } from './scheduler';

const start = '2026-11-16T09:00:00Z';
const office = { id: 'office', name: 'Office', zone: 'UTC', week: ([1, 2, 3, 4, 5] as const).map((day) => ({ day, shifts: [{ start: '09:00:00', end: '17:00:00', endDay: 0 as const }] })) };
const lag0 = { kind: 'duration', sign: 1, value: { value: 0, unit: 'hour' }, calendar: { kind: 'successor' } } as const;
const dep = (id: string, from: string, to: string, type: 'FS' | 'SS' | 'FF' | 'SF' = 'FS', lag: object = lag0) =>
    ({ id, projectId: 'release', from: { projectId: 'release', taskId: from }, to: { projectId: 'release', taskId: to }, type, lag }) as never;

const build = (input: Partial<GanttModelInput>): GanttModel => {
    const result = createGanttModel({
        id: 'plan',
        projects: [{ id: 'release', name: 'Release', zone: 'UTC', calendarId: 'office', anchor: start, analysisStart: start }],
        calendars: [office],
        ...input
    } as GanttModelInput);
    if (!result.ok) throw new Error(result.diagnostics.map(({ message }) => message).join('\n'));
    return result.value;
};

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
const hours = (value?: { value: unknown }, sign = 1): number | undefined => (value ? (Number(value.value) * sign) / 3600 : undefined);

const decisions = (extra: { projects?: object[]; tasks?: object[] } = {}): GanttModel =>
    build({
        projects: (extra.projects ?? [{ id: 'release', name: 'Release', zone: 'UTC', calendarId: 'office', anchor: start, analysisStart: start }]) as never,
        tasks: (extra.tasks ?? [
            { id: 'brief', name: 'Manual briefing', mode: 'manual', start, finish: '2026-11-16T11:00:00Z' },
            { id: 'build', name: 'Build', duration: { value: 4, unit: 'hour' } },
            { id: 'review', name: 'Review', duration: { value: 4, unit: 'hour' }, deadline: '2026-11-17T10:00:00Z' },
            { id: 'audit', name: 'Parallel audit', duration: { value: 24, unit: 'hour' } }
        ]) as never,
        dependencies: [dep('brief-build', 'brief', 'build'), dep('build-review', 'build', 'review')]
    });

describe('scheduling decisions demo (forward)', () => {
    const schedule = run(decisions());
    it('places tasks from working time', () => {
        expect([task(schedule, 'build').start, task(schedule, 'build').finish]).toEqual(['2026-11-16T11:00:00Z', '2026-11-16T15:00:00Z']);
        expect([task(schedule, 'review').start, task(schedule, 'review').finish]).toEqual(['2026-11-16T15:00:00Z', '2026-11-17T11:00:00Z']);
        expect(task(schedule, 'audit').finish).toBe('2026-11-18T17:00:00Z');
    });
    it('reports slack in signed working hours', () => {
        const build = task(schedule, 'build');
        expect(hours(build.slack?.free, build.slack?.freeSign)).toBe(0);
        expect(hours(build.slack?.total, build.slack?.totalSign)).toBe(14);
        expect(hours(task(schedule, 'audit').slack?.total)).toBe(0);
    });
    it('measures the deadline as target slack, one hour late', () => {
        const target = task(schedule, 'review').targetSlack!;
        expect(target.source).toBe('deadline');
        expect(hours(target.duration.value, target.duration.sign)).toBe(-1);
        expect(schedule.diagnostics.some(({ code }) => code === 'deadline-missed')).toBe(true);
    });
    it('marks the audit driving and the manual briefing constrained', () => {
        expect(schedule.tasks.filter(({ critical }) => critical === 'driving').map(({ task: ref }) => ref.taskId)).toEqual(['audit']);
        expect(task(schedule, 'brief').critical).toBe('constrained');
        expect(task(schedule, 'brief').status).toBe('manual');
    });
    it('flags the dependencies that drive', () => {
        expect(task(schedule, 'build').drivingDependencyIds).toEqual(['brief-build']);
        expect(schedule.dependencies.map(({ status }) => status)).toEqual(['satisfied', 'satisfied']);
    });
});

describe('scheduling decisions demo (backward and conflicting)', () => {
    it('places ALAP tasks against the finish anchor', () => {
        const model = decisions({
            projects: [{ id: 'release', name: 'Release', zone: 'UTC', calendarId: 'office', direction: 'backward', anchor: '2026-11-20T17:00:00Z', analysisStart: start }],
            tasks: [
                { id: 'brief', name: 'Manual briefing', mode: 'manual', start, finish: '2026-11-16T11:00:00Z' },
                { id: 'build', name: 'Build', duration: { value: 4, unit: 'hour' }, constraint: { kind: 'alap' } },
                { id: 'review', name: 'Review', duration: { value: 4, unit: 'hour' }, deadline: '2026-11-17T10:00:00Z', constraint: { kind: 'alap' } },
                { id: 'audit', name: 'Parallel audit', duration: { value: 24, unit: 'hour' } }
            ]
        });
        const schedule = run(model);
        expect([task(schedule, 'review').start, task(schedule, 'review').finish]).toEqual(['2026-11-20T13:00:00Z', '2026-11-20T17:00:00Z']);
        expect([task(schedule, 'build').start, task(schedule, 'build').finish]).toEqual(['2026-11-20T09:00:00Z', '2026-11-20T13:00:00Z']);
        expect(task(schedule, 'brief').start).toBe('2026-11-16T09:00:00Z');
    });
    it('reports a violated dependency when a constraint forces the start early', () => {
        const model = decisions({
            tasks: [
                { id: 'brief', name: 'Manual briefing', mode: 'manual', start, finish: '2026-11-16T11:00:00Z' },
                { id: 'build', name: 'Build', duration: { value: 4, unit: 'hour' }, constraint: { kind: 'must-start', at: start } },
                { id: 'review', name: 'Review', duration: { value: 4, unit: 'hour' } },
                { id: 'audit', name: 'Parallel audit', duration: { value: 24, unit: 'hour' } }
            ]
        });
        const schedule = run(model);
        expect(schedule.status).toBe('conflicted');
        expect(schedule.dependencies.find(({ dependencyId }) => dependencyId === 'brief-build')!.status).toBe('violated');
        expect(schedule.diagnostics.some(({ code, message }) => code === 'constraint-conflict' && message.startsWith('FS requires'))).toBe(true);
        expect(task(schedule, 'build').start).toBe('2026-11-16T09:00:00Z');
    });
});

describe('dependency types and lag', () => {
    const model = (type: 'FS' | 'SS' | 'FF' | 'SF', lag: object = lag0): GanttModel =>
        build({
            tasks: [
                { id: 'a', name: 'A', duration: { value: 8, unit: 'hour' } },
                { id: 'b', name: 'B', duration: { value: 4, unit: 'hour' } }
            ] as never,
            dependencies: [dep('d', 'a', 'b', type, lag)]
        });
    it('SS starts together', () => {
        const schedule = run(model('SS'));
        expect(task(schedule, 'b').start).toBe('2026-11-16T09:00:00Z');
    });
    it('FF finishes together', () => {
        const schedule = run(model('FF'));
        expect(task(schedule, 'b').finish).toBe('2026-11-16T17:00:00Z');
        expect(task(schedule, 'b').start).toBe('2026-11-16T13:00:00Z');
    });
    it('FS with a working-hour lag skips closed time', () => {
        const schedule = run(model('FS', { kind: 'duration', sign: 1, value: { value: 2, unit: 'hour' }, calendar: { kind: 'successor' } }));
        expect(task(schedule, 'b').start).toBe('2026-11-17T11:00:00Z');
    });
    it('an elapsed lag counts wall time', () => {
        const schedule = run(model('FS', { kind: 'duration', sign: 1, value: { value: 1, unit: 'day', basis: 'elapsed' }, calendar: { kind: 'successor' } }));
        expect(task(schedule, 'b').start).toBe('2026-11-18T09:00:00Z');
    });
    it('a lead overlaps the predecessor', () => {
        const schedule = run(model('FS', { kind: 'duration', sign: -1, value: { value: 2, unit: 'hour' }, calendar: { kind: 'successor' } }));
        expect(task(schedule, 'b').start).toBe('2026-11-16T15:00:00Z');
    });
});

describe('constraints, summaries and cycles', () => {
    it('start-not-before delays a task', () => {
        const schedule = run(build({ tasks: [{ id: 'a', name: 'A', duration: { value: 4, unit: 'hour' }, constraint: { kind: 'start-not-before', at: '2026-11-17T13:00:00Z' } }] as never }));
        expect(task(schedule, 'a').start).toBe('2026-11-17T13:00:00Z');
        expect(task(schedule, 'a').reasons).toContain('constraint');
    });
    it('a summary spans its children', () => {
        const schedule = run(
            build({
                tasks: [
                    { id: 's', name: 'S', kind: 'summary' },
                    { id: 'a', name: 'A', parentId: 's', duration: { value: 4, unit: 'hour' } },
                    { id: 'b', name: 'B', parentId: 's', duration: { value: 4, unit: 'hour' } }
                ] as never,
                dependencies: [dep('d', 'a', 'b')]
            })
        );
        expect([task(schedule, 's').start, task(schedule, 's').finish]).toEqual(['2026-11-16T09:00:00Z', '2026-11-16T17:00:00Z']);
    });
    it('a milestone has no duration', () => {
        const schedule = run(
            build({
                tasks: [
                    { id: 'a', name: 'A', duration: { value: 4, unit: 'hour' } },
                    { id: 'm', name: 'M', kind: 'milestone' }
                ] as never,
                dependencies: [dep('d', 'a', 'm')]
            })
        );
        expect(task(schedule, 'm').start).toBe('2026-11-16T13:00:00Z');
        expect(task(schedule, 'm').finish).toBe('2026-11-16T13:00:00Z');
    });
    it('hard project target missed is an error', () => {
        const schedule = run(
            build({
                projects: [{ id: 'release', name: 'Release', zone: 'UTC', calendarId: 'office', anchor: start, target: { at: '2026-11-16T12:00:00Z', binding: 'hard' } }] as never,
                tasks: [{ id: 'a', name: 'A', duration: { value: 8, unit: 'hour' } }] as never
            })
        );
        expect(schedule.diagnostics.some(({ code }) => code === 'project-target-missed')).toBe(true);
        expect(schedule.status).toBe('conflicted');
    });
    it('a manual start outside working time is kept and warned about', () => {
        const schedule = run(build({ tasks: [{ id: 'a', name: 'A', mode: 'manual', start: '2026-11-16T07:00:00Z', duration: { value: 4, unit: 'hour' } }] as never }));
        expect(task(schedule, 'a').status).toBe('manual');
        const warning = schedule.diagnostics.find(({ code }) => code === 'manual-availability')!;
        expect([warning.severity, warning.message]).toEqual(['warning', 'A fixed endpoint lies outside its permitted working intervals.']);
        expect(schedule.diagnostics.some(({ code }) => code === 'unpinned-timezone-rules')).toBe(true);
    });
    it('not-scheduled tasks stay unscheduled', () => {
        const schedule = run(build({ tasks: [{ id: 'a', name: 'A' }] as never }));
        expect(task(schedule, 'a').status).toBe('unscheduled');
        expect(schedule.status).toBe('partial');
    });
});

describe('effort and assignments', () => {
    const effort = (mode: string, extra: object, units: number) =>
        build({
            resources: [{ id: 'r1', name: 'R1', scope: { kind: 'document' } }] as never,
            tasks: [{ id: 'a', name: 'A', effortMode: mode, ...extra }] as never,
            assignments: [{ id: 'as1', kind: 'work', projectId: 'release', task: { projectId: 'release', taskId: 'a' }, resource: { resourceId: 'r1', scope: 'document' }, units: String(units) }] as never
        });
    it('fixed work: duration = work / units', () => {
        const schedule = run(effort('fixed-work', { work: { value: 16, unit: 'hour' } }, 2));
        expect(task(schedule, 'a').finish).toBe('2026-11-16T17:00:00Z');
        expect(hours(task(schedule, 'a').duration)).toBe(8);
    });
    it('fixed duration: work = duration * units', () => {
        const schedule = run(effort('fixed-duration', { duration: { value: 8, unit: 'hour' } }, 2));
        expect(hours(task(schedule, 'a').work)).toBe(16);
    });
    it('reports an overload when units exceed capacity', () => {
        const schedule = run(effort('fixed-duration', { duration: { value: 8, unit: 'hour' } }, 2));
        expect(schedule.overloads).toHaveLength(1);
        expect(schedule.overloads[0].demandUnits).toBe('2');
        expect(schedule.overloads[0].capacityUnits).toBe('1');
        expect(schedule.assignments[0].periods.length).toBeGreaterThan(0);
    });
});

describe('splits and actuals', () => {
    it('a split task schedules each segment and skips the gap between them', () => {
        const schedule = run(
            build({
                tasks: [
                    {
                        id: 'a',
                        name: 'A',
                        segments: [
                            { id: 's1', order: 0, duration: { value: 4, unit: 'hour' }, locked: false, origin: { kind: 'authored' } },
                            { id: 's2', order: 1, start: '2026-11-17T09:00:00Z', duration: { value: 4, unit: 'hour' }, locked: false, origin: { kind: 'authored' } }
                        ]
                    }
                ] as never
            })
        );
        const a = task(schedule, 'a');
        expect(a.segments.map(({ segmentId, range }) => [segmentId, range.start, range.end])).toEqual([
            ['s1', '2026-11-16T09:00:00Z', '2026-11-16T13:00:00Z'],
            ['s2', '2026-11-17T09:00:00Z', '2026-11-17T13:00:00Z']
        ]);
        expect(a.finish).toBe('2026-11-17T13:00:00Z');
        expect(hours(a.duration)).toBe(8);
    });
    it('finished actuals pin the task and drive successors', () => {
        const schedule = run(
            build({
                tasks: [
                    { id: 'a', name: 'A', duration: { value: 4, unit: 'hour' }, actuals: { segments: [], start: '2026-11-16T09:00:00Z', finish: '2026-11-16T15:00:00Z' } },
                    { id: 'b', name: 'B', duration: { value: 2, unit: 'hour' } }
                ] as never,
                dependencies: [dep('d', 'a', 'b')]
            })
        );
        expect(task(schedule, 'a').finish).toBe('2026-11-16T15:00:00Z');
        expect(task(schedule, 'b').start).toBe('2026-11-16T15:00:00Z');
    });
});

describe('unsupported scopes', () => {
    it('rejects non-project scope', () => {
        const model = decisions();
        const result = calculateSchedule(model, { ...context(model), scope: { kind: 'document' } } as never);
        expect(result.status).toBe('unsupported');
    });
});

describe('partial progress and splits (actuals)', () => {
    const day1 = { id: 'a1', protected: true, range: { start: '2026-11-16T09:00:00Z', end: '2026-11-16T17:00:00Z' } };
    const partial = (extra: object = {}): GanttModel =>
        build({ tasks: [{ id: 'dig', name: 'Dig', duration: { value: 16, unit: 'hour' }, actuals: { start: '2026-11-16T09:00:00Z', duration: { value: 8, unit: 'hour' }, segments: [day1], ...extra } }] as never });

    it('places only the remaining duration after the recorded interval and still reports the full duration', () => {
        const dig = task(run(partial()), 'dig');
        expect([dig.start, dig.finish]).toEqual(['2026-11-16T09:00:00Z', '2026-11-17T17:00:00Z']);
        expect(hours(dig.duration)).toBe(16);
        expect(dig.status).toBe('scheduled');
    });
    it('uses an explicit remaining duration', () => {
        const dig = task(run(partial({ remainingDuration: { value: 4, unit: 'hour' } })), 'dig');
        expect(dig.finish).toBe('2026-11-17T13:00:00Z');
    });
    it('starts the remaining work from the anchor when no interval is recorded', () => {
        const dig = task(run(build({ tasks: [{ id: 'dig', name: 'Dig', duration: { value: 16, unit: 'hour' }, actuals: { duration: { value: 8, unit: 'hour' }, segments: [] } }] as never })), 'dig');
        expect([dig.start, dig.finish]).toEqual(['2026-11-16T09:00:00Z', '2026-11-16T17:00:00Z']);
    });
    it('reshapes fixed-work tasks by the remaining work', () => {
        const model = build({
            resources: [{ id: 'ann', name: 'Ann', kind: 'work', scope: { kind: 'document' } }] as never,
            tasks: [{ id: 'dig', name: 'Dig', effortMode: 'fixed-work', work: { value: 16, unit: 'hour' }, actuals: { work: { value: 8, unit: 'hour' }, segments: [day1] } }] as never,
            assignments: [{ id: 'a', projectId: 'release', task: { projectId: 'release', taskId: 'dig' }, resource: { scope: 'document', resourceId: 'ann' }, kind: 'work', participation: 'driving', units: '1' }] as never
        });
        expect(task(run(model), 'dig').finish).toBe('2026-11-17T17:00:00Z');
    });
    it('keeps a locked split at its authored endpoints and flows an unlocked one after it', () => {
        const model = build({
            tasks: [
                {
                    id: 'dig',
                    name: 'Dig',
                    duration: { value: 16, unit: 'hour' },
                    segments: [
                        { id: 'done', order: 0, locked: true, duration: { value: 8, unit: 'hour' }, start: '2026-11-16T09:00:00Z', finish: '2026-11-16T17:00:00Z', origin: { kind: 'authored' } },
                        { id: 'rest', order: 1, locked: false, duration: { value: 8, unit: 'hour' }, start: '2026-11-18T09:00:00Z', origin: { kind: 'authored' } }
                    ]
                }
            ] as never
        });
        const dig = task(run(model), 'dig');
        expect(dig.segments.map(({ segmentId, range }) => [segmentId, range.start, range.end])).toEqual([
            ['done', '2026-11-16T09:00:00Z', '2026-11-16T17:00:00Z'],
            ['rest', '2026-11-18T09:00:00Z', '2026-11-18T17:00:00Z']
        ]);
    });
});
