import { createGanttModel, type GanttCommand, type GanttDependencyRecord, type GanttStore } from '@openng/optimus-ui/gantt';
import { fireInspection, handover, lateInspection, permitActivities, permitLinks, permitProject } from '@/doc/gantt/shared/fixed-date-permit-handover/fixture';

const { id: projectId, start, statutoryFinish, office, weekdays, closures } = permitProject;
const calendarId = 'permit-office';

export const permitRef = (taskId: string) => ({ projectId, taskId });

const created = createGanttModel({
    id: 'fixed-date-permit-handover',
    projects: [{ id: projectId, name: 'Occupancy permit', zone: 'UTC', direction: 'backward', anchor: statutoryFinish, analysisStart: start, calendarId }],
    calendars: [
        {
            id: calendarId,
            name: 'Permit office hours',
            zone: 'UTC',
            week: weekdays.map((day) => ({ day, shifts: [{ ...office, endDay: 0 }] })),
            overrides: closures.map(({ id, date, reason }) => ({ id, priority: 1, rule: { kind: 'dates', start: date, end: date }, shifts: [], reason }))
        }
    ],
    tasks: permitActivities.map(({ id, name, hours }) => ({
        id,
        name,
        kind: id === handover ? 'milestone' : 'task',
        duration: { value: hours, unit: 'hour' },
        constraint: id === handover ? { kind: 'must-finish', at: statutoryFinish } : { kind: 'alap' }
    })),
    dependencies: permitLinks.map<GanttDependencyRecord>(({ from, to, lag }) => ({
        id: from + ':' + to,
        projectId,
        from: permitRef(from),
        to: permitRef(to),
        type: 'FS',
        lag: { kind: 'duration', sign: 1, value: { value: lag?.hours ?? 0, unit: 'hour', basis: lag?.basis ?? 'working' }, calendar: { kind: 'project' } }
    }))
});

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join(' '));

export const permitModel = created.value;

export function planDirection(store: GanttStore, direction: 'forward' | 'backward'): GanttCommand[] {
    const { projects, tasks } = store.getSnapshot().model;
    const backward = direction === 'backward';

    return [
        { kind: 'put', collection: 'projects', record: { ...projects[0], direction, anchor: backward ? statutoryFinish : start } },
        ...tasks.filter(({ id }) => id !== handover).map<GanttCommand>((task) => ({ kind: 'put', collection: 'tasks', record: { ...task, constraint: { kind: backward ? 'alap' : 'asap' } } }))
    ];
}

export function delayFireInspection(store: GanttStore): GanttCommand {
    const task = store.getSnapshot().model.tasks.find(({ id }) => id === fireInspection)!;

    return { kind: 'put', collection: 'tasks', record: { ...task, mode: 'manual', constraint: { kind: 'asap' }, ...lateInspection } };
}
