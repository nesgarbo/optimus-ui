import { createGanttModel, type GanttColumn } from '@openng/optimus-ui/gantt';

/*
 * Not printed in the docs. The original declares no calendar and relies on a built-in `standard` calendar (Monday to Friday, 08:00-17:00 without a break);
 * the library has none, and its default project calendar has a lunch break (see DOC-BUGS.md and PARITY-LIB.md), so the calendar is declared here.
 */
const created = createGanttModel({
    id: 'field-persistence',
    calendars: [{ id: 'standard', name: 'Standard', zone: 'UTC', week: ([1, 2, 3, 4, 5] as const).map((day) => ({ day, shifts: [{ start: '08:00:00', end: '17:00:00', endDay: 0 as const }] })) }],
    projects: [{ id: 'delivery', name: 'Field delivery', zone: 'UTC', anchor: '2026-11-16T08:00:00Z', statusDate: '2026-11-17T08:00:00Z', calendarId: 'standard' }],
    customFields: [{ id: 'site', namespace: 'field', name: 'site', owner: 'task', valueType: 'text', required: false }],
    dependencies: [
        {
            id: 'survey-install',
            projectId: 'delivery',
            from: { projectId: 'delivery', taskId: 'survey' },
            to: { projectId: 'delivery', taskId: 'install' },
            type: 'FS',
            lag: { kind: 'duration', value: { value: 0, unit: 'hour' }, sign: 1, calendar: { kind: 'successor' } }
        }
    ],
    tasks: [
        {
            id: 'survey',
            name: 'Survey site',
            duration: { value: 8, unit: 'hour' },
            work: { value: 16, unit: 'hour' },
            completion: { physical: '0.75', work: '0.25' },
            data: { 'field:site': 'İstanbul · 東京' }
        },
        { id: 'install', name: 'Install equipment', duration: { value: 16, unit: 'hour' }, data: { 'field:site': 'Berlin' } }
    ]
});

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\n'));

export const fieldModel = created.value;
export const fieldColumns = [
    { id: 'name', header: 'Task', width: 200, value: { kind: 'builtin', field: 'name' } },
    { id: 'site', header: 'Site', width: 180, value: { kind: 'custom', fieldId: 'site' } },
    { id: 'physical', header: 'Physical completion', width: 160, value: { kind: 'builtin', field: 'physicalCompletion' } },
    { id: 'work', header: 'Work', width: 120, value: { kind: 'builtin', field: 'work' } }
] satisfies readonly GanttColumn[];
