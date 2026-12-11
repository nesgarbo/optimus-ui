import { describe, expect, it } from 'vitest';
import type { GanttCalculationContext, GanttModel, GanttModelInput, GanttSnapshot } from '@openng/optimus-ui/types/gantt';
import { createGanttModel } from './model';
import { queryGanttLoad, queryGanttVariance } from './queries';
import { calculateSchedule } from './scheduler';

const make = (input: Partial<GanttModelInput>): GanttModel => {
    const result = createGanttModel({ id: 'plan', projects: [{ id: 'studio', name: 'Studio', zone: 'UTC', anchor: '2026-11-16T08:00:00Z' }], ...input } as GanttModelInput);
    if (!result.ok) throw new Error(result.diagnostics.map(({ message }) => message).join('\n'));
    return result.value;
};
const snapshotOf = (model: GanttModel): GanttSnapshot => {
    const context = {
        calculationVersion: 't',
        epoch: 1,
        instanceId: 'i',
        requestId: 'r',
        scope: { kind: 'project', projectId: model.projects[0].id },
        source: {},
        timezoneRules: { pinned: false, provider: 'host-intl', version: 'host-unspecified' }
    } as unknown as GanttCalculationContext;
    return { canRedo: false, canUndo: false, diagnostics: [], dirty: false, model, schedule: calculateSchedule(model, context), status: 'ready' };
};
const design = (finish: string) => ({ id: 'design', name: 'Design', mode: 'manual' as const, start: '2026-11-16T08:00:00Z', finish });

describe('queryGanttVariance (the baselines demo)', () => {
    const baselineOf = (model: GanttModel, snapshot: GanttSnapshot) => ({
        assignments: [],
        calendars: [],
        capturedAt: '2026-11-16T08:00:00Z',
        context: { documentId: model.id, editRevision: 0, editVersion: 1 as const, settingsRevision: 0 },
        costs: [],
        id: 'approved',
        name: 'Approved',
        projectSettings: [],
        tasks: snapshot.schedule!.tasks.map((entry) => ({ duration: entry.duration, finish: entry.finish, segments: [], start: entry.start, task: entry.task, work: entry.work }))
    });
    it('is zero when nothing moved and one day (86400 s) after a one-day delay', () => {
        const original = make({ tasks: [design('2026-11-17T17:00:00Z')] });
        const approved = baselineOf(original, snapshotOf(original));
        const moved = make({ baselines: [approved], tasks: [design('2026-11-18T17:00:00Z')] } as never);
        const same = make({ baselines: [approved], tasks: [design('2026-11-17T17:00:00Z')] } as never);
        const delayed = queryGanttVariance(snapshotOf(moved), 'approved');
        const unchanged = queryGanttVariance(snapshotOf(same), 'approved');
        expect(unchanged.ok && unchanged.value.tasks[0].finish).toEqual({ sign: 1, value: { basis: 'elapsed', unit: 'second', value: '0' } });
        expect(delayed.ok && delayed.value.tasks[0].finish).toEqual({ sign: 1, value: { basis: 'elapsed', unit: 'second', value: '86400' } });
        expect(delayed.ok && delayed.value.tasks[0].start?.value.value).toBe('0');
        expect(delayed.ok && delayed.value.tasks[0].status).toBe('comparable');
    });
    it('rejects an unknown baseline and marks missing tasks', () => {
        const model = make({ tasks: [design('2026-11-17T17:00:00Z')] });
        expect(queryGanttVariance(snapshotOf(model), 'nope').ok).toBe(false);
        const approved = baselineOf(model, snapshotOf(model));
        const added = make({ baselines: [approved], tasks: [design('2026-11-17T17:00:00Z'), { id: 'extra', name: 'Extra', duration: { value: 1, unit: 'day' } }] } as never);
        const result = queryGanttVariance(snapshotOf(added), 'approved');
        expect(result.ok && result.value.tasks.map(({ status }) => status)).toEqual(['comparable', 'missing-baseline']);
    });
});

describe('queryGanttLoad', () => {
    const model = make({
        resources: [{ id: 'ana', name: 'Ana', scope: { kind: 'document' } }] as never,
        tasks: [
            { id: 'a', name: 'A', duration: { value: 2, unit: 'day' } },
            { id: 'b', name: 'B', duration: { value: 1, unit: 'day' } }
        ] as never,
        assignments: ['a', 'b'].map((id) => ({ id: `as-${id}`, kind: 'work', projectId: 'studio', task: { projectId: 'studio', taskId: id }, resource: { resourceId: 'ana', scope: 'document' }, units: '1' })) as never
    });
    const range = { start: '2026-11-16T00:00:00Z', end: '2026-11-18T00:00:00Z' };
    it('buckets demand against calendar capacity and flags overload', () => {
        const result = queryGanttLoad(snapshotOf(model), { bucket: 'day', range, zone: 'UTC' });
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        expect(result.value.buckets).toHaveLength(2);
        const [monday, tuesday] = result.value.buckets;
        expect(monday.capacity.value).toBe(String(9 * 3600));
        expect(monday.demand.value).toBe(String(17 * 3600));
        expect(monday.peakUnits).toBe('2');
        expect(monday.overloads).toHaveLength(1);
        expect(tuesday.demand.value).toBe(String(7 * 3600));
        expect(tuesday.overloads).toHaveLength(0);
    });
    it('aggregates a week bucket and rejects invalid zones', () => {
        const week = queryGanttLoad(snapshotOf(model), { bucket: 'week', range, zone: 'UTC' });
        expect(week.ok && week.value.buckets).toHaveLength(1);
        expect(queryGanttLoad(snapshotOf(model), { bucket: 'day', range, zone: 'Nope/Zone' }).ok).toBe(false);
    });
});
