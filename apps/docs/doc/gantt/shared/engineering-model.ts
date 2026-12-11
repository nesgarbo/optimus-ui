import { createGanttModel, type GanttDependencyRecord } from '@openng/optimus-ui/gantt';

export const engineeringProjectId = 'delivery';
export const engineeringAnchor = '2026-11-16T08:00:00Z';
export const engineeringBaselineId = 'approved';
export const engineeringForecastBaselineId = 'forecast';

const ref = (taskId: string) => ({ projectId: engineeringProjectId, taskId });
const hours = (value: number) => ({ basis: 'working' as const, value: String(value * 3600), unit: 'second' as const });
const link = (id: string, from: string, to: string, type: GanttDependencyRecord['type'] = 'FS', lag?: GanttDependencyRecord['lag']): GanttDependencyRecord => ({
    id,
    projectId: engineeringProjectId,
    from: ref(from),
    to: ref(to),
    type,
    lag: lag ?? { kind: 'duration', value: hours(0), sign: 1, calendar: { kind: 'successor' } }
});

/*
 * Not printed in the docs; copied from the original bundle (the `engineering-delivery` model of the scenario `EngineeringPlan`). The original declares no
 * calendar and relies on a built-in `standard` calendar (Mon-Fri 08:00-17:00); the library has none (see DOC-BUGS.md), so it is declared here.
 */
const created = createGanttModel({
    id: 'engineering-delivery',
    calendars: [{ id: 'standard', name: 'Standard', zone: 'UTC', week: ([1, 2, 3, 4, 5] as const).map((day) => ({ day, shifts: [{ start: '08:00:00', end: '17:00:00', endDay: 0 as const }] })) }],
    projects: [{ id: engineeringProjectId, name: 'Engineering delivery', zone: 'UTC', anchor: engineeringAnchor, calendarId: 'standard', settings: { horizon: { start: '2026-11-09T00:00:00Z', end: '2027-01-18T00:00:00Z' } } }],
    tasks: [
        { id: 'level-0', name: 'Programme', kind: 'summary', wbs: '1' },
        { id: 'level-1', name: 'Platform', kind: 'summary', parentId: 'level-0', wbs: '1.1' },
        { id: 'level-2', name: 'Checkout', kind: 'summary', parentId: 'level-1', wbs: '1.1.1' },
        { id: 'level-3', name: 'Services', kind: 'summary', parentId: 'level-2', wbs: '1.1.1.1' },
        { id: 'level-4', name: 'Release', kind: 'summary', parentId: 'level-3', wbs: '1.1.1.1.1' },
        { id: 'design', name: 'Approved design', parentId: 'level-4', order: 0, wbs: '1.1.1.1.1.1', mode: 'manual', start: '2026-11-16T08:00:00Z', finish: '2026-11-16T16:00:00Z', duration: { value: 8, unit: 'hour' } },
        { id: 'build', name: 'Build services', parentId: 'level-4', order: 1, duration: { value: 16, unit: 'hour' } },
        { id: 'verify', name: 'Verify in parallel', parentId: 'level-4', order: 2, duration: { value: 21, unit: 'hour' }, constraint: { kind: 'start-not-before', at: '2026-11-17T09:00:00Z' } },
        {
            id: 'audit',
            name: 'Split security audit',
            parentId: 'level-4',
            order: 3,
            duration: { value: 8, unit: 'hour' },
            segments: [
                { id: 'audit-a', order: 0, duration: { value: 4, unit: 'hour' }, start: '2026-11-17T08:00:00Z', finish: '2026-11-17T12:00:00Z', locked: false, origin: { kind: 'authored' } },
                { id: 'audit-b', order: 1, duration: { value: 4, unit: 'hour' }, start: '2026-11-19T08:00:00Z', finish: '2026-11-19T12:00:00Z', locked: false, origin: { kind: 'authored' } }
            ]
        },
        { id: 'handover', name: 'Handover coverage', parentId: 'level-4', order: 4, duration: { value: 4, unit: 'hour' } },
        { id: 'ship', name: 'Release gate', parentId: 'level-4', order: 5, kind: 'milestone', duration: { value: 0, unit: 'hour' } }
    ],
    dependencies: [
        link('design-build', 'design', 'build', 'FS', { kind: 'duration', value: hours(1), sign: 1, calendar: { kind: 'successor' } }),
        link('design-verify', 'design', 'verify', 'SS', { kind: 'ratio', basis: 'predecessor-working-duration', ratio: '0.5', calendar: { kind: 'predecessor' } }),
        link('build-audit', 'build', 'audit', 'FF', { kind: 'duration', value: { basis: 'elapsed', value: String(2 * 3600), unit: 'second' }, sign: 1, calendar: { kind: 'project' } }),
        link('verify-handover', 'verify', 'handover', 'SF'),
        link('build-ship', 'build', 'ship'),
        link('verify-ship', 'verify', 'ship'),
        link('audit-ship', 'audit', 'ship')
    ]
});

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\n'));

export const engineeringModel = created.value;
