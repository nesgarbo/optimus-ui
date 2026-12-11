/** The canonical `deliveryPlan` model of the Setup page (an oracle: `createGanttModel` and the codec must accept it unchanged). */
import type { GanttModel } from '@openng/optimus-ui/types/gantt';

export const deliveryPlan: GanttModel = {
    schemaVersion: { major: 1, minor: 0 },
    editVersion: 1,
    id: 'delivery-2026',
    name: 'Release delivery',
    editRevision: 0,
    settingsRevision: 0,
    projects: [
        {
            id: 'release',
            name: 'November delivery',
            direction: 'forward',
            anchor: '2026-11-16T06:00:00Z',
            calendarId: 'office',
            zone: 'Europe/Istanbul',
            statusDate: '2026-11-17T06:00:00Z',
            settings: {
                defaultTaskMode: 'auto',
                defaultEffortMode: 'fixed-duration',
                participation: 'independent',
                resourceCalendars: 'intersect',
                lagCalendar: 'successor',
                hoursPerDay: '8',
                hoursPerWeek: '40',
                physicalRollup: 'duration-weighted',
                horizon: { start: '2026-11-01T00:00:00Z', end: '2027-01-01T00:00:00Z' },
                timezoneRules: { provider: 'host-intl', version: 'host-unspecified', pinned: false }
            }
        }
    ],
    tasks: [
        {
            id: 'delivery',
            projectId: 'release',
            parentId: null,
            order: 0,
            kind: 'summary',
            name: 'Delivery',
            active: true,
            placement: 'scheduled',
            mode: 'auto',
            effortMode: 'fixed-duration',
            constraint: { kind: 'asap' },
            priority: 500,
            segments: []
        },
        {
            id: 'design',
            projectId: 'release',
            parentId: 'delivery',
            order: 0,
            kind: 'task',
            name: 'Design review',
            active: true,
            placement: 'scheduled',
            mode: 'manual',
            effortMode: 'fixed-duration',
            start: '2026-11-16T06:00:00Z',
            finish: '2026-11-16T14:00:00Z',
            duration: { basis: 'working', value: '28800', unit: 'second' },
            work: { value: '28800', unit: 'second' },
            constraint: { kind: 'asap' },
            priority: 600,
            actuals: {
                start: '2026-11-16T06:00:00Z',
                finish: '2026-11-16T14:00:00Z',
                duration: { basis: 'working', value: '28800', unit: 'second' },
                work: { value: '28800', unit: 'second' },
                remainingWork: { value: '0', unit: 'second' },
                remainingDuration: { basis: 'working', value: '0', unit: 'second' },
                segments: [{ id: 'design-done', range: { start: '2026-11-16T06:00:00Z', end: '2026-11-16T14:00:00Z' }, work: { value: '28800', unit: 'second' }, protected: true }]
            },
            completion: { duration: '1', work: '1', physical: '1' },
            segments: []
        },
        {
            id: 'build',
            projectId: 'release',
            parentId: 'delivery',
            order: 1,
            kind: 'task',
            name: 'Build package',
            active: true,
            placement: 'scheduled',
            mode: 'auto',
            effortMode: 'fixed-work',
            duration: { basis: 'working', value: '57600', unit: 'second' },
            work: { value: '57600', unit: 'second' },
            constraint: { kind: 'asap' },
            priority: 500,
            segments: [],
            completion: { physical: '0' }
        },
        {
            id: 'ship',
            projectId: 'release',
            parentId: 'delivery',
            order: 2,
            kind: 'milestone',
            name: 'Ship',
            active: true,
            placement: 'scheduled',
            mode: 'auto',
            effortMode: 'fixed-duration',
            duration: { basis: 'working', value: '0', unit: 'second' },
            deadline: '2026-11-20T14:00:00Z',
            constraint: { kind: 'asap' },
            priority: 500,
            segments: []
        }
    ],
    dependencies: [
        {
            id: 'design-build',
            projectId: 'release',
            from: { projectId: 'release', taskId: 'design' },
            to: { projectId: 'release', taskId: 'build' },
            type: 'FS',
            lag: { kind: 'duration', value: { basis: 'working', value: '0', unit: 'second' }, sign: 1, calendar: { kind: 'successor' } }
        },
        {
            id: 'build-ship',
            projectId: 'release',
            from: { projectId: 'release', taskId: 'build' },
            to: { projectId: 'release', taskId: 'ship' },
            type: 'FS',
            lag: { kind: 'duration', value: { basis: 'elapsed', value: '0', unit: 'second' }, sign: 1, calendar: { kind: 'successor' } }
        }
    ],
    calendars: [
        {
            id: 'office',
            name: 'Office 09:00 to 17:00',
            zone: 'Europe/Istanbul',
            week: [
                { day: 1, shifts: [{ start: '09:00:00', end: '17:00:00', endDay: 0 }] },
                { day: 2, shifts: [{ start: '09:00:00', end: '17:00:00', endDay: 0 }] },
                { day: 3, shifts: [{ start: '09:00:00', end: '17:00:00', endDay: 0 }] },
                { day: 4, shifts: [{ start: '09:00:00', end: '17:00:00', endDay: 0 }] },
                { day: 5, shifts: [{ start: '09:00:00', end: '17:00:00', endDay: 0 }] }
            ],
            workweeks: [],
            overrides: [],
            dst: { gap: 'next-valid', fold: 'both' }
        }
    ],
    resources: [{ id: 'ada', scope: { kind: 'document' }, kind: 'work', name: 'Ada', calendarId: 'office', zone: 'Europe/Istanbul', capacity: { defaultUnits: '1', periods: [] } }],
    assignments: [
        {
            id: 'ada-design',
            projectId: 'release',
            task: { projectId: 'release', taskId: 'design' },
            resource: { scope: 'document', resourceId: 'ada' },
            kind: 'work',
            units: '1',
            work: { value: '28800', unit: 'second' },
            actualWork: { value: '28800', unit: 'second' },
            remainingWork: { value: '0', unit: 'second' },
            actualPeriods: [{ range: { start: '2026-11-16T06:00:00Z', end: '2026-11-16T14:00:00Z' }, work: { value: '28800', unit: 'second' }, protected: true }],
            contour: { kind: 'flat' },
            participation: 'driving'
        },
        {
            id: 'ada-build',
            projectId: 'release',
            task: { projectId: 'release', taskId: 'build' },
            resource: { scope: 'document', resourceId: 'ada' },
            kind: 'work',
            units: '1',
            work: { value: '57600', unit: 'second' },
            contour: { kind: 'flat' },
            participation: 'driving'
        }
    ],
    baselines: [],
    rateTables: [],
    costs: [],
    levelingDecisions: [],
    externalIds: [],
    customFields: [],
    extensions: [],
    versions: [],
    scenarios: [],
    provenance: []
};
