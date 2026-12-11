import { createGanttModel, createGanttStore, type GanttCommand, type GanttDependencyRecord, type GanttModel, type GanttReadonly, type GanttStore } from '@openng/optimus-ui/gantt';
import { acceptanceTest, forecastHours, restartActivities, restartGate, restartLinks, restartProject, signedPlans } from '@/doc/gantt/shared/packaging-line-restart/fixture';

const { id: projectId, start, deadline, shift, weekdays } = restartProject;
const calendarId = 'line-4-shifts';

export const restartRef = (taskId: string) => ({ projectId, taskId });

function restartModel(acceptanceHours: number) {
    const created = createGanttModel({
        id: 'packaging-line-restart',
        projects: [{ id: projectId, name: 'Line 4 restart', zone: 'UTC', anchor: start, calendarId }],
        calendars: [{ id: calendarId, name: 'Day shift', zone: 'UTC', week: weekdays.map((day) => ({ day, shifts: [{ ...shift, endDay: 0 }] })) }],
        tasks: restartActivities.map(({ id, name, hours }) => ({
            id,
            name,
            kind: id === restartGate ? 'milestone' : 'task',
            duration: { value: id === acceptanceTest ? acceptanceHours : hours, unit: 'hour' },
            deadline: id === restartGate ? deadline : undefined
        })),
        dependencies: restartLinks.map<GanttDependencyRecord>(({ from, to, type, workingLagHours = 0 }) => ({
            id: from + ':' + to,
            projectId,
            from: restartRef(from),
            to: restartRef(to),
            type: type ?? 'FS',
            lag: { kind: 'duration', sign: 1, value: { value: workingLagHours, unit: 'hour', basis: 'working' }, calendar: { kind: 'project' } }
        }))
    });

    if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join(' '));

    return created.value;
}

function openRestartStore(model: GanttReadonly<GanttModel>): GanttStore {
    const created = createGanttStore(model, { mode: 'managed', calculation: { kind: 'project', projectId } });

    if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join(' '));

    return created.value;
}

export function acceptanceDuration(store: GanttStore, value: number): GanttCommand {
    const task = store.getSnapshot().model.tasks.find(({ id }) => id === acceptanceTest)!;

    return { kind: 'put', collection: 'tasks', record: { ...task, duration: { value, unit: 'hour', basis: 'working' } } };
}

export async function openPackagingForecast(): Promise<GanttStore> {
    const history = openRestartStore(restartModel(signedPlans[0].acceptanceHours));

    try {
        const transact = async (id: string, command: GanttCommand) => {
            const result = await history.transact({ id, base: history.getVersionContext(), origin: { kind: 'api' }, commands: [command] });

            if (result.status !== 'committed') throw new Error(result.diagnostics.map(({ message }) => message).join(' ') || result.status);
        };

        const initial = await history.calculate({});

        if (!initial.ok) throw new Error(initial.diagnostics.map(({ message }) => message).join(' '));

        for (const plan of signedPlans) {
            if (plan !== signedPlans[0]) await transact('revise-' + plan.id, acceptanceDuration(history, plan.acceptanceHours));

            await transact('capture-' + plan.id, { kind: 'capture-baseline', id: plan.id, name: plan.name, projectId, at: plan.at });
        }

        await transact('open-current-forecast', acceptanceDuration(history, forecastHours));

        return openRestartStore(history.getSnapshot().model);
    } finally {
        history.dispose();
    }
}
