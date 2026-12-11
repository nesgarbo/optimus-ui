import type { GanttRange, GanttResourceRef, GanttSnapshot, GanttTaskRef } from '@openng/optimus-ui/gantt';
import { queryGanttLoad } from '@openng/optimus-ui/gantt';

export function capacityWindow(snapshot: GanttSnapshot, zone: string, range: GanttRange, resource: GanttResourceRef) {
    if (snapshot.status !== 'ready') return;

    const result = queryGanttLoad(snapshot, { zone, range, resources: [resource], bucket: 'day' });

    if (!result.ok || result.value.status !== 'complete') return;

    const { buckets } = result.value;
    const booked = buckets.reduce((sum, item) => sum + Number(item.demand.value) / 3600, 0);
    const capacity = buckets.reduce((sum, item) => sum + Number(item.capacity.value) / 3600, 0);
    const overloads = buckets.flatMap((item) => item.overloads);
    const assignments = new Map(snapshot.schedule?.assignments.map((item) => [JSON.stringify([item.assignment.projectId, item.assignment.assignmentId]), item.periods]));
    const tasks = new Map<string, GanttTaskRef>();

    for (const assignment of snapshot.model.assignments) {
        const ref = assignment.resource;

        if (ref.resourceId !== resource.resourceId || ref.scope !== resource.scope || (ref.scope === 'project' && resource.scope === 'project' && ref.projectId !== resource.projectId)) continue;

        const periods = assignments.get(JSON.stringify([assignment.projectId, assignment.id]));

        if (periods?.some((period) => Number(period.work.value) > 0 && overloads.some((overload) => Date.parse(period.range.start) < Date.parse(overload.end) && Date.parse(period.range.end) > Date.parse(overload.start)))) {
            const task = assignment.task;

            tasks.set(JSON.stringify([task.projectId, task.taskId]), task);
        }
    }

    const scale = Math.max(booked, capacity, 1);

    return {
        booked,
        capacity,
        bookedShare: (booked * 100) / scale,
        capacityShare: (capacity * 100) / scale,
        overbooked: overloads.length > 0,
        tasks: [...tasks.values()]
    };
}
