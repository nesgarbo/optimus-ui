import type { GanttCommand, GanttDependencyRecord, GanttId, GanttModel, GanttReadonly, GanttTaskRecord, GanttTaskRef } from '@openng/optimus-ui/types/gantt';
import { sameTask, taskKey } from './gantt-rows';

/** A new random identity (a version 4 UUID where `crypto` has one). */
export function newGanttId(): string {
    const crypto = (globalThis as { crypto?: Crypto }).crypto;
    if (crypto?.randomUUID) return crypto.randomUUID();
    return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

type Task = GanttReadonly<GanttTaskRecord>;

/** The tasks of one project by parent, in authored order. */
export function childrenIndex(model: GanttReadonly<GanttModel>, projectId: string): Map<GanttId | null, Task[]> {
    const tasks = model.tasks.filter((task) => task.projectId === projectId);
    const known = new Set(tasks.map((task) => task.id));
    const index = new Map<GanttId | null, Task[]>();
    for (const task of tasks) {
        const parent = task.parentId !== null && known.has(task.parentId) ? task.parentId : null;
        const list = index.get(parent);
        if (list) list.push(task);
        else index.set(parent, [task]);
    }
    for (const list of index.values()) list.sort((a, b) => a.order - b.order);
    return index;
}

const find = (model: GanttReadonly<GanttModel>, ref: GanttTaskRef): Task | undefined => model.tasks.find((task) => task.id === ref.taskId && task.projectId === ref.projectId);

/** Every task under `ref`, depth first, `ref` first. */
export function subtreeOf(model: GanttReadonly<GanttModel>, ref: GanttTaskRef): Task[] {
    const index = childrenIndex(model, ref.projectId);
    const root = find(model, ref);
    if (!root) return [];
    const out: Task[] = [];
    const walk = (task: Task): void => {
        out.push(task);
        for (const child of index.get(task.id) ?? []) walk(child);
    };
    walk(root);
    return out;
}

/** Keeps the targets that are not under another target (they move with it), in the order given. */
export function topTargets(model: GanttReadonly<GanttModel>, targets: readonly GanttTaskRef[]): GanttTaskRef[] {
    const keys = new Set(targets.map(taskKey));
    const parentOf = new Map(model.tasks.map((task) => [taskKey({ projectId: task.projectId, taskId: task.id }), task.parentId]));
    return targets.filter((target) => {
        let parent = parentOf.get(taskKey(target)) ?? null;
        while (parent !== null && parent !== undefined) {
            const key = taskKey({ projectId: target.projectId, taskId: parent });
            if (keys.has(key)) return false;
            parent = parentOf.get(key) ?? null;
        }
        return true;
    });
}

/** The commands that insert a task above `before` (under its parent), or at the end of the root tasks. */
export function insertTaskCommands(model: GanttReadonly<GanttModel>, options: { before: GanttTaskRef | null; id?: string; kind?: 'task' | 'summary'; name: string; projectId: string }): { commands: GanttCommand[]; ref: GanttTaskRef } {
    const index = childrenIndex(model, options.projectId);
    const anchor = options.before ? find(model, options.before) : undefined;
    const parentId = anchor ? anchor.parentId : null;
    const siblings = index.get(parentId) ?? [];
    const position = anchor ? siblings.findIndex((task) => task.id === anchor.id) : siblings.length;
    const id = options.id ?? newGanttId();
    const ref: GanttTaskRef = { projectId: options.projectId, taskId: id };
    const commands: GanttCommand[] = [];
    siblings.forEach((task, at) => {
        if (at >= position) commands.push({ collection: 'tasks', kind: 'put', record: { ...task, order: at + 1 } as GanttTaskRecord });
    });
    const base = { id, name: options.name, order: Math.max(0, position), parentId, projectId: options.projectId };
    commands.push({
        collection: 'tasks',
        kind: 'put',
        record: (options.kind === 'summary' ? { ...base, kind: 'summary' } : { ...base, duration: { unit: 'day', value: '1' }, kind: 'task' }) as unknown as GanttTaskRecord
    });
    return { commands, ref };
}

/** Why a row action did nothing. */
export type GanttOutlineRefusal = 'none-movable';

/** Indents each target under the row above it at the same level; a target that gains children becomes a summary. */
export function indentCommands(model: GanttReadonly<GanttModel>, targets: readonly GanttTaskRef[]): { commands: GanttCommand[]; moved: GanttTaskRef[] } {
    const commands: GanttCommand[] = [];
    const moved: GanttTaskRef[] = [];
    // The structure as it will be after each command: a tree edited in memory, so two targets in a row indent in sequence.
    const parent = new Map<string, GanttId | null>();
    const kids = new Map<string, GanttId[]>();
    const kidsKey = (projectId: string, id: GanttId | null) => `${projectId}\u0000${id ?? ''}`;
    const projects = new Set(targets.map((target) => target.projectId));
    for (const projectId of projects) {
        for (const [id, list] of childrenIndex(model, projectId))
            kids.set(
                kidsKey(projectId, id),
                list.map((task) => task.id)
            );
        for (const task of model.tasks) if (task.projectId === projectId) parent.set(taskKey({ projectId, taskId: task.id }), task.parentId);
    }
    const becomes = new Set<string>();
    for (const target of topTargets(model, targets)) {
        const task = find(model, target);
        if (!task) continue;
        const parentId = parent.get(taskKey(target)) ?? null;
        const siblings = kids.get(kidsKey(target.projectId, parentId)) ?? [];
        const at = siblings.indexOf(target.taskId);
        if (at <= 0) continue;
        const newParent = siblings[at - 1];
        const newSiblings = kids.get(kidsKey(target.projectId, newParent)) ?? [];
        commands.push({ kind: 'move-task', order: newSiblings.length, parentId: newParent, task: target });
        siblings.splice(at, 1);
        kids.set(kidsKey(target.projectId, parentId), siblings);
        kids.set(kidsKey(target.projectId, newParent), [...newSiblings, target.taskId]);
        parent.set(taskKey(target), newParent);
        becomes.add(taskKey({ projectId: target.projectId, taskId: newParent }));
        moved.push(target);
    }
    for (const key of becomes) {
        const [projectId, taskId] = key.split('\u0000');
        const task = find(model, { projectId, taskId });
        if (task && task.kind !== 'summary') commands.push({ collection: 'tasks', kind: 'put', record: { ...task, kind: 'summary' } as GanttTaskRecord });
    }
    return { commands, moved };
}

/** Outdents each target so it sits right after its old parent; the rows below it stay with that parent. */
export function outdentCommands(model: GanttReadonly<GanttModel>, targets: readonly GanttTaskRef[]): { commands: GanttCommand[]; moved: GanttTaskRef[] } {
    const commands: GanttCommand[] = [];
    const moved: GanttTaskRef[] = [];
    for (const target of topTargets(model, targets)) {
        const task = find(model, target);
        if (!task || task.parentId === null) continue;
        const parent = find(model, { projectId: target.projectId, taskId: task.parentId });
        if (!parent) continue;
        const grand = childrenIndex(model, target.projectId).get(parent.parentId) ?? [];
        const at = grand.findIndex((candidate) => candidate.id === parent.id);
        commands.push({ kind: 'move-task', order: at + 1, parentId: parent.parentId, task: target });
        moved.push(target);
    }
    return { commands, moved };
}

/** The commands that delete tasks with their subtasks, links and assignments. */
export function deleteSubtreeCommands(model: GanttReadonly<GanttModel>, targets: readonly GanttTaskRef[]): { commands: GanttCommand[]; count: number } {
    const doomed = new Map<string, Task>();
    for (const target of topTargets(model, targets)) for (const task of subtreeOf(model, target)) doomed.set(taskKey({ projectId: task.projectId, taskId: task.id }), task);
    const commands: GanttCommand[] = [];
    for (const dependency of model.dependencies) {
        if (doomed.has(taskKey(dependency.from)) || doomed.has(taskKey(dependency.to))) commands.push({ collection: 'dependencies', key: { id: dependency.id, kind: 'entity', projectId: dependency.projectId }, kind: 'remove' });
    }
    for (const assignment of model.assignments) {
        if (doomed.has(taskKey(assignment.task))) commands.push({ collection: 'assignments', key: { id: assignment.id, kind: 'entity', projectId: assignment.projectId }, kind: 'remove' });
    }
    // Leaves first: a remove of a parent with a child still present is refused by the store.
    const depth = (task: Task): number => {
        let level = 0;
        let parent = task.parentId;
        while (parent !== null) {
            level += 1;
            parent = model.tasks.find((candidate) => candidate.id === parent && candidate.projectId === task.projectId)?.parentId ?? null;
        }
        return level;
    };
    for (const task of [...doomed.values()].sort((a, b) => depth(b) - depth(a))) commands.push({ collection: 'tasks', key: { id: task.id, kind: 'entity', projectId: task.projectId }, kind: 'remove' });
    return { commands, count: doomed.size };
}

/** The commands that copy a task with its subtree as siblings right after it (new IDs, dependencies inside the subtree and assignments kept). */
export function duplicateSubtreeCommands(model: GanttReadonly<GanttModel>, targets: readonly GanttTaskRef[]): { commands: GanttCommand[]; created: GanttTaskRef[] } {
    const commands: GanttCommand[] = [];
    const created: GanttTaskRef[] = [];
    for (const target of topTargets(model, targets)) {
        const subtree = subtreeOf(model, target);
        if (subtree.length === 0) continue;
        const ids = new Map(subtree.map((task) => [task.id, newGanttId()]));
        const root = subtree[0];
        const siblings = childrenIndex(model, target.projectId).get(root.parentId) ?? [];
        const at = siblings.findIndex((task) => task.id === root.id);
        siblings.forEach((task, position) => {
            if (position > at) commands.push({ collection: 'tasks', kind: 'put', record: { ...task, order: position + 1 } as GanttTaskRecord });
        });
        for (const task of subtree) {
            const copy = { ...task, id: ids.get(task.id)!, name: task === root ? `${task.name} (copy)` : task.name, order: task === root ? at + 1 : task.order, parentId: task === root ? root.parentId : (ids.get(task.parentId ?? '') ?? null) };
            commands.push({ collection: 'tasks', kind: 'put', record: copy as unknown as GanttTaskRecord });
        }
        for (const dependency of model.dependencies) {
            const from = ids.get(dependency.from.taskId);
            const to = ids.get(dependency.to.taskId);
            if (from && to && dependency.from.projectId === target.projectId && dependency.to.projectId === target.projectId) {
                commands.push({ collection: 'dependencies', kind: 'put', record: { ...dependency, from: { projectId: target.projectId, taskId: from }, id: newGanttId(), to: { projectId: target.projectId, taskId: to } } as GanttDependencyRecord });
            }
        }
        for (const assignment of model.assignments) {
            const to = ids.get(assignment.task.taskId);
            if (to && assignment.task.projectId === target.projectId) commands.push({ collection: 'assignments', kind: 'put', record: { ...assignment, id: newGanttId(), task: { projectId: target.projectId, taskId: to } } });
        }
        created.push({ projectId: target.projectId, taskId: ids.get(root.id)! });
    }
    return { commands, created };
}

/** The result of looking for the links a pair of tasks already have. */
export function linkBetween(model: GanttReadonly<GanttModel>, from: GanttTaskRef, to: GanttTaskRef): GanttDependencyRecord | undefined {
    return model.dependencies.find((dependency) => sameTask(dependency.from, from) && sameTask(dependency.to, to)) as GanttDependencyRecord | undefined;
}

/** Whether a task can be an end of a new link: tasks and milestones, never summaries. */
export function linkable(model: GanttReadonly<GanttModel>, ref: GanttTaskRef): boolean {
    const task = find(model, ref);
    return !!task && task.kind !== 'summary';
}

/** A finish-to-start dependency with no lag, successor project as `projectId`. */
export function finishToStart(from: GanttTaskRef, to: GanttTaskRef, id: string = newGanttId()): GanttDependencyRecord {
    return { from, id, lag: { calendar: { kind: 'successor' }, kind: 'duration', sign: 1, value: { unit: 'hour', value: '0' } }, projectId: to.projectId, to, type: 'FS' } as unknown as GanttDependencyRecord;
}

/** The command that removes a dependency. */
export const removeDependencyCommand = (dependency: GanttReadonly<GanttDependencyRecord>): GanttCommand => ({ collection: 'dependencies', key: { id: dependency.id, kind: 'entity', projectId: dependency.projectId }, kind: 'remove' });
