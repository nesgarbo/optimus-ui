import { createGanttModel } from '@openng/optimus-ui/gantt';

export const authoringProjectId = 'delivery';
export const authoringRange = { start: '2026-11-16T00:00:00Z', end: '2026-11-20T00:00:00Z' };
export const authoringResource = { scope: 'project' as const, projectId: authoringProjectId, resourceId: 'team' };

/*
 * Copied from the original bundle (`authoring-plan` model of the scenario `AuthoringPlan`). The original declares no calendar and relies on a built-in
 * `standard` calendar (Mon-Fri 08:00-17:00); the library has none (see DOC-BUGS.md), so it is declared here.
 */
const created = createGanttModel({
    id: 'authoring-plan',
    calendars: [{ id: 'standard', name: 'Standard', zone: 'UTC', week: ([1, 2, 3, 4, 5] as const).map((day) => ({ day, shifts: [{ start: '08:00:00', end: '17:00:00', endDay: 0 as const }] })) }],
    projects: [{ id: 'delivery', name: 'Delivery plan', zone: 'UTC', anchor: '2026-11-16T08:00:00Z', statusDate: '2026-11-17T08:00:00Z', calendarId: 'standard' }],
    tasks: [
        { id: 'release', name: 'Autumn release', kind: 'summary' },
        { id: 'design', parentId: 'release', name: 'Design review', duration: { value: 4, unit: 'hour' } },
        { id: 'build', parentId: 'release', name: 'Build checkout', duration: { value: 8, unit: 'hour' } },
        { id: 'verify', parentId: 'release', name: 'Verify delivery', duration: { value: 4, unit: 'hour' } },
        { id: 'api-review', parentId: 'release', name: 'API review', duration: { value: 2, unit: 'hour' } },
        { id: 'documentation', parentId: 'release', name: 'Release documentation', duration: { value: 3, unit: 'hour' } },
        { id: 'acceptance', parentId: 'release', name: 'Customer acceptance', duration: { value: 4, unit: 'hour' } },
        { id: 'launch', parentId: 'release', name: 'Launch', kind: 'milestone', duration: { value: 0, unit: 'hour' } }
    ],
    dependencies: [
        ['design', 'build'],
        ['build', 'verify'],
        ['build', 'api-review'],
        ['design', 'documentation'],
        ['verify', 'acceptance'],
        ['api-review', 'acceptance'],
        ['acceptance', 'launch'],
        ['documentation', 'launch']
    ].map(([from, to]) => ({
        id: `${from}-${to}`,
        projectId: 'delivery',
        from: { projectId: 'delivery', taskId: from },
        to: { projectId: 'delivery', taskId: to },
        type: 'FS' as const,
        lag: { kind: 'duration' as const, value: { value: 0, unit: 'hour' as const }, sign: 1 as const, calendar: { kind: 'successor' as const } }
    })),
    resources: [{ id: 'team', name: 'Delivery team', scope: { kind: 'project', projectId: 'delivery' }, kind: 'work', calendarId: 'standard', zone: 'UTC', capacity: { defaultUnits: '2', periods: [] } }],
    assignments: ['design', 'build', 'verify', 'api-review', 'documentation', 'acceptance'].map((taskId) => ({
        id: `assignment-${taskId}`,
        projectId: 'delivery',
        task: { projectId: 'delivery', taskId },
        resource: { scope: 'project' as const, projectId: 'delivery', resourceId: 'team' },
        kind: 'work' as const,
        units: '1',
        contour: { kind: 'flat' as const },
        participation: 'driving' as const
    }))
});

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\n'));

export const authoringModel = created.value;
