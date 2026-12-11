import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { createGanttModel, type GanttColumn, type GanttTaskRecord } from '@openng/optimus-ui/gantt';

export const projectId = 'harbor';
export const surveyTask = { projectId, taskId: 'survey' };

const leads = {
    MK: 'Mina Kaya',
    JL: 'Jon Lee',
    NR: 'Nora Ruiz'
};

const briefs = {
    survey: { lead: 'MK', status: 'In review', checkpoint: 'Confirm the ramp slope against the access plan.' },
    drill: { lead: 'JL', status: 'Scheduled', checkpoint: 'Walk the loading route with the shift leads.' },
    safety: { lead: 'NR', status: 'In progress', checkpoint: 'Log the barrier and lighting checks before sign-off.' }
} as const;

export function taskBrief(id: string) {
    const brief = briefs[id as keyof typeof briefs];

    return brief ? { ...brief, owner: leads[brief.lead] } : null;
}

export function completion(task: Pick<GanttTaskRecord, 'completion'>): number {
    return Math.round(Number(task.completion?.physical ?? 0) * 100);
}

export const taskColumn: GanttColumn = { id: 'task', header: 'Work item', width: 156, minWidth: 105, value: { kind: 'builtin', field: 'name' } };

const created = createGanttModel({
    id: 'harbor-launch',
    projects: [
        {
            id: projectId,
            name: 'Harbor opening',
            zone: 'UTC',
            anchor: '2026-11-16T08:00:00Z',
            settings: { horizon: { start: '2026-11-16T00:00:00Z', end: '2026-12-04T00:00:00Z' } }
        }
    ],
    customFields: [{ id: 'status', namespace: 'launch', name: 'status', owner: 'task', valueType: 'text', required: false }],
    tasks: [
        { id: 'dock', name: 'Dock prep', kind: 'summary' },
        { id: 'survey', name: 'Ramp survey', parentId: 'dock', duration: { value: 17, unit: 'hour' }, completion: { physical: '0.65' }, data: { 'launch:status': briefs.survey.status } },
        { id: 'drill', name: 'Crew drill', parentId: 'dock', duration: { value: 16, unit: 'hour' }, completion: { physical: '0' }, data: { 'launch:status': briefs.drill.status } },
        {
            id: 'safety',
            name: 'Safety check',
            parentId: 'dock',
            duration: { value: 16, unit: 'hour' },
            completion: { physical: '0.3' },
            constraint: { kind: 'start-not-before', at: '2026-11-17T08:00:00Z' },
            data: { 'launch:status': briefs.safety.status }
        },
        { id: 'signoff', name: 'Dock sign-off', parentId: 'dock', kind: 'milestone', duration: { value: 0, unit: 'hour' }, constraint: { kind: 'must-start', at: '2026-11-19T12:00:00Z' } }
    ],
    dependencies: [
        {
            id: 'safety-signoff',
            projectId,
            from: { projectId, taskId: 'safety' },
            to: { projectId, taskId: 'signoff' },
            type: 'FS',
            lag: { kind: 'duration', value: { value: 0, unit: 'hour' }, sign: 1, calendar: { kind: 'successor' } }
        }
    ]
});

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\\n'));

export const launchPlan = created.value;`
};
