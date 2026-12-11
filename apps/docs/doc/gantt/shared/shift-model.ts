import { createGanttModel } from '@openng/optimus-ui/gantt';

const created = createGanttModel({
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
});

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\n'));

export const shiftModel = created.value;
