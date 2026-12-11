import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { createGanttModel } from '@openng/optimus-ui/gantt';

const created = createGanttModel({
    id: 'plan-appearance',
    projects: [{ id: 'delivery', name: 'Site delivery', zone: 'UTC', anchor: '2026-11-16T08:00:00Z' }],
    tasks: [
        { id: 'survey', name: 'Survey site', duration: { value: 12, unit: 'hour' } },
        { id: 'install', name: 'Install kit', duration: { value: 16, unit: 'hour' } },
        { id: 'handover', name: 'Handover', kind: 'milestone', duration: { value: 0, unit: 'hour' }, constraint: { kind: 'must-start', at: '2026-11-16T15:00:00Z' } }
    ]
});

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\\n'));

export const siteDeliveryPlan = created.value;`
};
