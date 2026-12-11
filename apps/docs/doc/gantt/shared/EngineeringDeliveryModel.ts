import { createGanttModel, type GanttDependencyRecord, type GanttModel } from '@openng/optimus-ui/gantt';

export const engineeringProjectId = 'delivery';

const ref = (taskId: string) => ({ projectId: engineeringProjectId, taskId });
const link = (id: string, from: string, to: string, type: GanttDependencyRecord['type'], lag: GanttDependencyRecord['lag']): GanttDependencyRecord => ({ id, projectId: engineeringProjectId, from: ref(from), to: ref(to), type, lag });
const zeroLag = (): GanttDependencyRecord['lag'] => ({ kind: 'duration', sign: 1, value: { basis: 'working', value: '0', unit: 'second' }, calendar: { kind: 'successor' } });
const hours = (value: number, basis: 'working' | 'elapsed' = 'working') => ({ basis, value: String(value * 3600), unit: 'second' as const });

/*
 * Not printed in the docs; ported from the original bundle (the `EngineeringDeliveryModel` of the Private reporting demo). The original declares no calendar
 * and relies on a built-in `standard` calendar (Monday to Friday, 08:00-17:00); the library has none (see DOC-BUGS.md), so it is declared here.
 */
const created = createGanttModel({
    id: 'engineering-delivery',
    calendars: [{ id: 'standard', name: 'Standard', zone: 'UTC', week: ([1, 2, 3, 4, 5] as const).map((day) => ({ day, shifts: [{ start: '08:00:00', end: '17:00:00', endDay: 0 as const }] })) }],
    projects: [{ id: engineeringProjectId, name: 'Engineering delivery', zone: 'UTC', anchor: '2026-11-16T08:00:00Z', calendarId: 'standard' }],
    tasks: [
        ...['Programme', 'Platform', 'Checkout', 'Services', 'Release'].map((name, index) => ({
            id: `level-${index}`,
            parentId: index ? `level-${index - 1}` : null,
            name,
            kind: 'summary' as const,
            wbs: Array(index + 1)
                .fill('1')
                .join('.')
        })),
        { id: 'design', parentId: 'level-4', name: 'Approved design', wbs: '1.1.1.1.1.1', mode: 'manual', start: '2026-11-16T08:00:00Z', finish: '2026-11-16T16:00:00Z', duration: { value: 8, unit: 'hour' } },
        { id: 'build', parentId: 'level-4', name: 'Build services', duration: { value: 16, unit: 'hour' } },
        { id: 'verify', parentId: 'level-4', name: 'Verify in parallel', duration: { value: 21, unit: 'hour' }, constraint: { kind: 'start-not-before', at: '2026-11-17T09:00:00Z' } },
        {
            id: 'audit',
            parentId: 'level-4',
            name: 'Split security audit',
            duration: { value: 8, unit: 'hour' },
            segments: [
                { id: 'audit-a', order: 0, duration: { value: 4, unit: 'hour' }, start: '2026-11-17T08:00:00Z', finish: '2026-11-17T12:00:00Z', locked: false, origin: { kind: 'authored' } },
                { id: 'audit-b', order: 1, duration: { value: 4, unit: 'hour' }, start: '2026-11-19T08:00:00Z', finish: '2026-11-19T12:00:00Z', locked: false, origin: { kind: 'authored' } }
            ]
        },
        { id: 'handover', parentId: 'level-4', name: 'Handover coverage', duration: { value: 4, unit: 'hour' } },
        { id: 'ship', parentId: 'level-4', name: 'Release gate', kind: 'milestone', duration: { value: 0, unit: 'hour' } }
    ],
    dependencies: [
        link('design-build', 'design', 'build', 'FS', { kind: 'duration', sign: 1, value: hours(1), calendar: { kind: 'successor' } }),
        link('design-verify', 'design', 'verify', 'SS', { kind: 'ratio', ratio: '0.5', basis: 'predecessor-working-duration', calendar: { kind: 'predecessor' } }),
        link('build-audit', 'build', 'audit', 'FF', { kind: 'duration', sign: 1, value: hours(2, 'elapsed'), calendar: { kind: 'project' } }),
        link('verify-handover', 'verify', 'handover', 'SF', zeroLag()),
        ...['build', 'verify', 'audit'].map((from) => link(`${from}-ship`, from, 'ship', 'FS', zeroLag()))
    ]
} as Parameters<typeof createGanttModel>[0]);

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\n'));

export const engineeringDeliveryModel: GanttModel = created.value;
