/** Test fixtures of the interchange and output modules: a small but complete model and its snapshot. Not part of the public API. */
import type { GanttModel, GanttModelInput, GanttReadonly, GanttSnapshot } from '@openng/optimus-ui/types/gantt';
import { createGanttModel } from './model';

export function fixtureInput(): GanttModelInput {
    return {
        id: 'fixture-plan',
        name: 'Field delivery',
        currency: { currency: 'USD', fractionDigits: 2, roundAt: 'line', rounding: 'half-even' },
        calendars: [{ id: 'standard', name: 'Site shifts', zone: 'UTC', week: [1, 2, 3, 4, 5].map((day) => ({ day, shifts: [{ start: '08:00:00', end: '17:00:00', endDay: 0 }] })) }],
        projects: [{ calendarId: 'standard', id: 'delivery', name: 'Field delivery', zone: 'UTC', anchor: '2026-11-16T08:00:00Z' }],
        tasks: [
            { id: 'build', name: 'Build on site', duration: { value: 8, unit: 'hour' }, work: { value: 8, unit: 'hour' }, completion: { physical: '0.25' } },
            { id: 'inspect', name: 'Manual inspection', duration: { value: 1, unit: 'hour' }, mode: 'manual', start: '2026-11-17T08:00:00Z', finish: '2026-11-17T09:00:00Z' },
            { id: 'phase', name: '=Phase, "one"', kind: 'summary' },
            { id: 'child', name: 'Child task', parentId: 'phase', duration: { value: 2, unit: 'day' } }
        ],
        dependencies: [
            {
                id: 'build-inspect',
                projectId: 'delivery',
                from: { projectId: 'delivery', taskId: 'build' },
                to: { projectId: 'delivery', taskId: 'inspect' },
                type: 'FS',
                lag: { kind: 'duration', value: { value: 0, unit: 'hour' }, sign: 1, calendar: { kind: 'successor' } }
            }
        ],
        resources: [{ id: 'crew', name: 'Site team', scope: { kind: 'project', projectId: 'delivery' }, kind: 'work', calendarId: 'standard', zone: 'UTC', capacity: { defaultUnits: '1', periods: [] } }],
        assignments: [
            {
                id: 'build-crew',
                projectId: 'delivery',
                task: { projectId: 'delivery', taskId: 'build' },
                resource: { scope: 'project', projectId: 'delivery', resourceId: 'crew' },
                kind: 'work',
                units: '1',
                contour: { kind: 'flat' },
                participation: 'driving'
            }
        ]
    } as unknown as GanttModelInput;
}

export function fixtureModel(extra: Partial<GanttModelInput> = {}): GanttModel {
    const created = createGanttModel({ ...fixtureInput(), ...extra } as GanttModelInput);
    if (!created.ok) throw new Error(created.diagnostics.map((d) => `${d.code}: ${d.message}`).join('\n'));
    return created.value;
}

export function snapshotOf(model: GanttModel, schedule: GanttSnapshot['schedule'] = null): GanttReadonly<GanttSnapshot> {
    return { canRedo: false, canUndo: false, diagnostics: [], dirty: false, model, schedule, status: schedule ? 'ready' : 'pending' } as unknown as GanttReadonly<GanttSnapshot>;
}
