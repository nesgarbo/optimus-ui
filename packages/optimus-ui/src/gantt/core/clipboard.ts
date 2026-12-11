/**
 * Copy and paste of tasks. `captureGanttClipboard` turns a selection into a versioned inert fragment plus rectangular text (TSV);
 * `previewGanttPaste` turns a fragment or mapped TSV into one atomic, revision-bound preview that the store calculates and that the
 * caller commits or cancels. Nothing here touches the browser clipboard, a store's content or the DOM.
 */
import type {
    GanttAssignmentRecord,
    GanttClipboard,
    GanttClipboardFragment,
    GanttCommand,
    GanttDependencyRecord,
    GanttModel,
    GanttPasteColumn,
    GanttPasteOptions,
    GanttPastePreview,
    GanttPreview,
    GanttProjectRecord,
    GanttReadonly,
    GanttResult,
    GanttSnapshot,
    GanttStore,
    GanttTaskRecord,
    GanttTaskRef
} from '@openng/optimus-ui/types/gantt';
import { parseDelimited, quoteField } from './csv';
import { DECIMAL_ONE, decimalDivide, decimalMultiply } from './decimal';
import { canonicalDuration, canonicalWork, cloneJson, conversionsOf, diagnostic, failure, failed, formatDecimal, instantMs, parseDecimal, quantitySeconds, resolveLocal, run, stableId, stop, success, toInstant, unitSeconds } from './io-util';

type Rec = Record<string, unknown>;
type Model = GanttReadonly<GanttModel>;
type Task = GanttReadonly<GanttTaskRecord>;

const FORMULA_START = /^[=+\-@\t\r]/;
const keyOf = (ref: { projectId: string; taskId: string }): string => `${ref.projectId}\u0000${ref.taskId}`;
const taskKey = (task: { projectId: string; id: string }): string => `${task.projectId}\u0000${task.id}`;

/** The text columns `captureGanttClipboard` writes, in order. Paste them back with `CAPTURE_PASTE_COLUMNS`. */
export const CAPTURE_PASTE_COLUMNS: readonly GanttPasteColumn[] = [
    { field: 'name' },
    { field: 'start', intent: 'bound' },
    { field: 'finish', intent: 'bound' },
    { field: 'duration', unit: 'hour' },
    { field: 'work', unit: 'hour' },
    { field: 'physicalCompletion' }
];

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Capture                                                                                                                              */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

const tsvField = (text: string): string => {
    const safe = FORMULA_START.test(text) ? `'${text}` : text;
    return /[\t\n\r"]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

function hoursText(model: Model, task: Task, seconds: { basis?: 'working' | 'elapsed'; unit: never; value: never } | undefined): string {
    if (!seconds) return '';
    const project = model.projects.find((p) => p.id === task.projectId);
    const conversions = conversionsOf(project?.settings);
    const scaled = quantitySeconds(seconds as never, conversions);
    return scaled === null ? '' : formatDecimal(decimalDivide(scaled, unitSeconds('hour', 'working', conversions)));
}

function descendantsOf(model: Model, roots: readonly Task[]): Task[] {
    const byParent = new Map<string, Task[]>();
    for (const task of model.tasks) {
        const key = `${task.projectId}\u0000${task.parentId ?? ''}`;
        (byParent.get(key) ?? byParent.set(key, []).get(key)!).push(task);
    }
    const seen = new Set<string>();
    const out: Task[] = [];
    const visit = (task: Task): void => {
        if (seen.has(taskKey(task))) return;
        seen.add(taskKey(task));
        out.push(task);
        for (const child of byParent.get(`${task.projectId}\u0000${task.id}`) ?? []) visit(child);
    };
    for (const root of roots) visit(root);
    return out;
}

/**
 * Captures the selected tasks and their subtrees. The native fragment keeps the records the pasted tasks need (projects, tasks,
 * dependencies that touch them, assignments, referenced resources and calendars, custom fields); the TSV has one row per captured
 * task in authored order: name, start, finish, duration (hours), work (hours), % complete. Text that could be read as a formula is
 * escaped with a leading apostrophe. Does not read the browser, calculate or mutate.
 */
export function captureGanttClipboard(snapshot: GanttReadonly<GanttSnapshot>, selection: readonly GanttTaskRef[]): GanttResult<GanttClipboard> {
    const model = snapshot.model;
    if (!Array.isArray(selection) || selection.length === 0) return failed('clipboard-empty-selection', 'Select at least one task to copy.', { category: 'structure' });
    const index = new Map(model.tasks.map((task) => [taskKey(task), task]));
    const roots: Task[] = [];
    for (const ref of selection) {
        const task = index.get(keyOf(ref));
        if (!task) return failed('task-not-found', `Task ${ref.taskId} does not exist in project ${ref.projectId}.`, { category: 'structure', entities: [{ id: ref.taskId, kind: 'task', projectId: ref.projectId }], path: '$.selection' });
        roots.push(task);
    }
    const authored = descendantsOf(model, roots);
    const rank = new Map(model.tasks.map((task, i) => [taskKey(task), i]));
    const tasks = authored.sort((a, b) => (rank.get(taskKey(a)) as number) - (rank.get(taskKey(b)) as number));
    const inSet = new Set(tasks.map(taskKey));
    const rootSet = new Set(roots.map(taskKey));
    const topSelection = selection.filter((ref, i, all) => {
        let parent = index.get(keyOf(ref))?.parentId ?? null;
        while (parent !== null) {
            const up = index.get(keyOf({ projectId: ref.projectId, taskId: parent }));
            if (!up) break;
            if (rootSet.has(taskKey(up))) return false;
            parent = up.parentId;
        }
        return all.findIndex((other) => keyOf(other) === keyOf(ref)) === i;
    });
    const scheduleOf = new Map((snapshot.schedule?.tasks ?? []).map((entry) => [keyOf(entry.task), entry]));

    const rows = tasks.map((task) => {
        const schedule = scheduleOf.get(taskKey(task));
        const start = schedule?.start ?? task.start;
        const finish = schedule?.finish ?? task.finish;
        const percent = task.completion?.physical ?? task.completion?.duration ?? task.completion?.work;
        const scaled = percent === undefined ? null : parseDecimal(percent);
        return [task.name, start ?? '', finish ?? '', hoursText(model, task, task.duration as never), hoursText(model, task, task.work as never), scaled === null ? '' : `${formatDecimal(decimalMultiply(scaled, 100n * DECIMAL_ONE))}%`]
            .map(tsvField)
            .join('\t');
    });

    const touching = model.dependencies.filter((dep) => inSet.has(keyOf(dep.from)) || inSet.has(keyOf(dep.to)));
    const assignments = model.assignments.filter((assignment) => inSet.has(keyOf(assignment.task)));
    const resourceKeys = new Set(assignments.map((a) => `${a.resource.scope}\u0000${'projectId' in a.resource ? a.resource.projectId : ''}\u0000${a.resource.resourceId}`));
    const resources = model.resources.filter((resource) => resourceKeys.has(`${resource.scope.kind}\u0000${resource.scope.kind === 'project' ? resource.scope.projectId : ''}\u0000${resource.id}`));
    const projectIds = new Set(tasks.map((task) => task.projectId));
    const projects = model.projects.filter((project) => projectIds.has(project.id));
    const calendarIds = new Set<string>();
    const needCalendar = (id: string | undefined): void => {
        let at = id;
        while (at && !calendarIds.has(at)) {
            calendarIds.add(at);
            at = model.calendars.find((calendar) => calendar.id === at)?.baseId;
        }
    };
    for (const task of tasks) needCalendar(task.calendarId);
    for (const project of projects) needCalendar(project.calendarId);
    for (const resource of resources) needCalendar(resource.calendarId);
    const calendars = model.calendars.filter((calendar) => calendarIds.has(calendar.id));

    const fragmentModel = cloneJson({
        ...(model as unknown as Rec),
        assignments,
        baselines: [],
        calendars,
        costs: [],
        dependencies: touching,
        extensions: [],
        externalIds: [],
        levelingDecisions: [],
        projects,
        provenance: [],
        rateTables: [],
        resources,
        scenarios: [],
        tasks,
        versions: []
    }) as unknown as GanttModel;
    const fragment: GanttClipboardFragment = Object.freeze({ model: Object.freeze(fragmentModel) as Model, selection: Object.freeze(topSelection.map((ref) => ({ projectId: ref.projectId, taskId: ref.taskId }))), version: 1 });
    return success({ native: fragment, tsv: rows.join('\n') });
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Paste                                                                                                                                */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

interface Plan {
    commands: GanttCommand[];
    idMap: GanttPastePreview['idMap'];
}

const emptyIdMap = (): { assignments: { from: never; to: never }[]; dependencies: { from: never; to: never }[]; segments: { from: string; task: GanttTaskRef; to: string }[]; tasks: { from: GanttTaskRef; to: GanttTaskRef }[] } => ({
    assignments: [],
    dependencies: [],
    segments: [],
    tasks: []
});

/** A unique id: the wanted one when free, otherwise `-copy`, `-copy-2`, ... */
function uniqueId(wanted: string, taken: Set<string>): string {
    let id = taken.has(wanted) ? `${wanted}-copy` : wanted;
    for (let n = 2; taken.has(id); n++) id = `${wanted}-copy-${n}`;
    taken.add(id);
    return id.length > 256 ? stableId('paste', wanted, String(taken.size)) : id;
}

function planNative(model: Model, fragment: GanttClipboardFragment, options: GanttPasteOptions): Plan {
    const project = model.projects.find((p) => p.id === options.projectId);
    if (!project) stop('paste-project-missing', `Project ${options.projectId} does not exist.`, { path: '$.projectId' });
    const source = fragment.model;
    const parentId = options.parentId ?? null;
    if (parentId !== null && !model.tasks.some((task) => task.projectId === project.id && task.id === parentId)) stop('paste-parent-missing', `Parent task ${parentId} does not exist in project ${project.id}.`, { path: '$.parentId' });
    const policy = options.externalLinks ?? 'reject';
    const tasks = [...source.tasks];
    const inFragment = new Set(tasks.map(taskKey));
    const takenTasks = new Set(model.tasks.filter((t) => t.projectId === project.id).map((t) => t.id));
    const ids = new Map<string, string>();
    for (const task of tasks) ids.set(taskKey(task), uniqueId(task.id, takenTasks));
    const idMap = emptyIdMap();
    const commands: GanttCommand[] = [];
    const siblings = model.tasks.filter((task) => task.projectId === project.id && task.parentId === parentId);
    let nextOrder = siblings.reduce((max, task) => Math.max(max, task.order + 1), 0);
    const selected = new Set(fragment.selection.map(keyOf));
    const roots = tasks.filter((task) => selected.has(taskKey(task)) || !inFragment.has(`${task.projectId}\u0000${task.parentId ?? ''}`));
    const rootSet = new Set(roots.map(taskKey));
    const rootOrder = new Map<string, number>();
    for (const root of [...roots].sort((a, b) => a.order - b.order)) rootOrder.set(taskKey(root), nextOrder++);
    const takenSegments = new Set(model.tasks.flatMap((task) => task.segments.map((segment) => segment.id)));
    for (const task of tasks) {
        const id = ids.get(taskKey(task)) as string;
        const from = { projectId: task.projectId, taskId: task.id };
        const to = { projectId: project.id, taskId: id };
        idMap.tasks.push({ from, to });
        const copy = cloneJson(task) as unknown as Rec;
        copy['id'] = id;
        copy['projectId'] = project.id;
        copy['parentId'] = rootSet.has(taskKey(task)) ? parentId : (ids.get(`${task.projectId}\u0000${task.parentId}`) ?? parentId);
        copy['order'] = rootSet.has(taskKey(task)) ? rootOrder.get(taskKey(task)) : task.order;
        // Recorded history belongs to the source task: the copy is new planned work.
        delete copy['actuals'];
        delete copy['completion'];
        copy['segments'] = (task.segments ?? []).map((segment) => {
            const next = uniqueId(segment.id, takenSegments);
            idMap.segments.push({ from: segment.id, task: to, to: next });
            return { ...cloneJson(segment), id: next };
        });
        commands.push({ collection: 'tasks', kind: 'put', record: copy as unknown as GanttTaskRecord });
    }

    // Records the pasted tasks refer to and the destination lacks.
    const haveCalendar = new Set(model.calendars.map((c) => c.id));
    for (const calendar of source.calendars) if (!haveCalendar.has(calendar.id)) commands.push({ collection: 'calendars', kind: 'put', record: cloneJson(calendar) as never });
    const haveField = new Set(model.customFields.map((f) => f.id));
    for (const field of source.customFields) if (!haveField.has(field.id)) commands.push({ collection: 'customFields', kind: 'put', record: cloneJson(field) as never });
    const resourceId = (r: { scope: { kind: string }; id: string }): string => `${r.scope.kind}\u0000${r.id}`;
    const haveResource = new Set(model.resources.map(resourceId));
    const resourceMap = new Map<string, { resourceId: string; scope: 'document' } | { projectId: string; resourceId: string; scope: 'project' }>();
    for (const resource of source.resources) {
        const key = resourceId(resource);
        if (resource.scope.kind === 'document') {
            if (!haveResource.has(key)) commands.push({ collection: 'resources', kind: 'put', record: cloneJson(resource) as never });
            resourceMap.set(key, { resourceId: resource.id, scope: 'document' });
        } else {
            const mine = model.resources.find((r) => r.id === resource.id && r.scope.kind === 'project' && r.scope.projectId === project.id);
            if (!mine) commands.push({ collection: 'resources', kind: 'put', record: { ...cloneJson(resource), scope: { kind: 'project', projectId: project.id } } as never });
            resourceMap.set(key, { projectId: project.id, resourceId: resource.id, scope: 'project' });
        }
    }

    const takenDeps = new Set(model.dependencies.filter((d) => d.projectId === project.id).map((d) => d.id));
    const mapped = new Map((options.externalTaskMap ?? []).map((entry) => [keyOf(entry.from), entry.to]));
    const problems: ReturnType<typeof diagnostic>[] = [];
    for (const dep of source.dependencies as readonly GanttReadonly<GanttDependencyRecord>[]) {
        const endIn = (ref: { projectId: string; taskId: string }): boolean => inFragment.has(keyOf(ref));
        const resolve = (ref: { projectId: string; taskId: string }): GanttTaskRef | null => {
            if (endIn(ref)) return { projectId: project.id, taskId: ids.get(keyOf(ref)) as string };
            return mapped.get(keyOf(ref)) ?? null;
        };
        const internal = endIn(dep.from) && endIn(dep.to);
        const from = resolve(dep.from);
        const to = resolve(dep.to);
        if (!internal && policy === 'omit') continue;
        if (!from || !to) {
            const missing = !from ? dep.from : dep.to;
            problems.push(
                diagnostic('paste-external-link', `Dependency ${dep.id} links to ${missing.taskId} outside the pasted tasks${policy === 'map' ? ' and the external task map has no entry for it' : ''}.`, {
                    category: 'structure',
                    entities: [{ id: dep.id, kind: 'dependency', projectId: dep.projectId }],
                    path: `$.dependencies[${dep.id}]`,
                    recoveries: [
                        { action: 'omit', id: 'omit', label: "Set externalLinks to 'omit'" },
                        { action: 'map', id: 'map', label: "Set externalLinks to 'map' with an externalTaskMap" }
                    ]
                })
            );
            continue;
        }
        const id = uniqueId(dep.id, takenDeps);
        idMap.dependencies.push({ from: { dependencyId: dep.id, projectId: dep.projectId }, to: { dependencyId: id, projectId: project.id } } as never);
        commands.push({ collection: 'dependencies', kind: 'put', record: { ...cloneJson(dep), from, id, projectId: project.id, to } as never });
    }
    if (problems.length) throw new PlanFailure(problems);

    const takenAssignments = new Set(model.assignments.filter((a) => a.projectId === project.id).map((a) => a.id));
    for (const assignment of source.assignments as readonly GanttReadonly<GanttAssignmentRecord>[]) {
        const task = ids.get(keyOf(assignment.task));
        if (!task) continue;
        const id = uniqueId(assignment.id, takenAssignments);
        idMap.assignments.push({ from: { assignmentId: assignment.id, projectId: assignment.projectId }, to: { assignmentId: id, projectId: project.id } } as never);
        const copy = cloneJson(assignment) as unknown as Rec;
        const resource = resourceMap.get(`${assignment.resource.scope}\u0000${assignment.resource.resourceId}`);
        copy['id'] = id;
        copy['projectId'] = project.id;
        copy['task'] = { projectId: project.id, taskId: task };
        if (resource) copy['resource'] = resource;
        delete copy['actualWork'];
        delete copy['actualPeriods'];
        commands.push({ collection: 'assignments', kind: 'put', record: copy as never });
    }
    return { commands, idMap: idMap as never };
}

class PlanFailure extends Error {
    constructor(readonly diagnostics: readonly ReturnType<typeof diagnostic>[]) {
        super(diagnostics[0]?.message);
    }
}

/* ------------------------------ text ------------------------------ */

function parseCell(column: GanttPasteColumn, raw: string, project: GanttReadonly<GanttProjectRecord>, model: Model, policy: 'escape' | 'reject' | 'raw', where: string): unknown {
    let text = raw;
    const bad = (message: string): never => stop('paste-value-invalid', `${where}: ${message}`, { category: 'format', path: where });
    switch (column.field) {
        case 'name':
        case 'custom': {
            if (column.field === 'custom') break;
            if (policy === 'escape' && text.startsWith("'") && FORMULA_START.test(text.slice(1))) text = text.slice(1);
            else if (policy === 'reject' && FORMULA_START.test(text)) bad('formula-like text is rejected.');
            return text;
        }
        case 'active': {
            const lower = text.trim().toLowerCase();
            if (['true', '1', 'yes', 'y'].includes(lower)) return true;
            if (['false', '0', 'no', 'n'].includes(lower)) return false;
            return bad('enter true or false.');
        }
        case 'physicalCompletion': {
            const match = /^\s*(\d+(?:\.\d+)?)\s*%?\s*$/.exec(text);
            const scaled = match ? parseDecimal(match[1] as string) : null;
            if (scaled === null || scaled > 100n * DECIMAL_ONE) return bad('enter a percentage between 0 and 100.');
            return formatDecimal(decimalDivide(scaled, 100n * DECIMAL_ONE));
        }
        case 'duration':
        case 'work': {
            const scaled = parseDecimal(text.trim());
            if (scaled === null || scaled < 0n) return bad('enter a nonnegative exact decimal.');
            const conversions = conversionsOf(project.settings);
            const seconds = quantitySeconds({ unit: column.unit, value: formatDecimal(scaled) }, conversions);
            if (seconds === null) return bad('the unit is not supported.');
            return column.field === 'duration' ? canonicalDuration(seconds, 'working') : canonicalWork(seconds);
        }
        case 'start':
        case 'finish': {
            const trimmed = text.trim();
            let ms = instantMs(trimmed);
            if (Number.isNaN(ms)) {
                const local = resolveLocal(trimmed, project.zone);
                if (local.ok === false) return bad(local.reason === 'invalid' ? 'enter an RFC 3339 instant or a local date and time.' : `the local time is ${local.reason} in ${project.zone}.`);
                ms = local.ms;
            }
            return toInstant(ms);
        }
    }
    // custom field
    const field = model.customFields.find((f) => f.id === (column as { fieldId: string }).fieldId && f.owner === 'task');
    if (!field) return bad(`custom field ${(column as { fieldId: string }).fieldId} does not exist for tasks.`);
    switch (field.valueType) {
        case 'text':
            return text;
        case 'decimal': {
            const scaled = parseDecimal(text.trim());
            return scaled === null ? bad('enter an exact decimal.') : formatDecimal(scaled);
        }
        case 'boolean':
            return ['true', '1', 'yes'].includes(text.trim().toLowerCase()) ? true : ['false', '0', 'no'].includes(text.trim().toLowerCase()) ? false : bad('enter true or false.');
        case 'instant': {
            const ms = instantMs(text.trim());
            return Number.isNaN(ms) ? bad('enter an RFC 3339 instant.') : toInstant(ms);
        }
        case 'date':
            return /^\d{4}-\d{2}-\d{2}$/.test(text.trim()) ? text.trim() : bad('enter a YYYY-MM-DD date.');
        case 'json':
            try {
                return JSON.parse(text) as unknown;
            } catch {
                return bad('enter valid JSON.');
            }
    }
    return bad('unsupported field type.');
}

function planText(model: Model, text: string, options: GanttPasteOptions): Plan {
    const project = model.projects.find((p) => p.id === options.projectId);
    if (!project) stop('paste-project-missing', `Project ${options.projectId} does not exist.`, { path: '$.projectId' });
    const columns = options.columns;
    if (!columns || columns.length === 0) stop('paste-columns-required', 'Text paste needs columns in input order.', { path: '$.columns' });
    const policy = options.formulaPolicy ?? 'escape';
    const rows = parseDelimited(text.replace(/\r?\n$/, ''), '\t');
    if (rows.length === 0) stop('paste-empty', 'There is no text to paste.');
    const target = options.target ?? [];
    const taskIndex = new Map(model.tasks.map((task) => [taskKey(task), task]));
    for (const ref of target) if (!taskIndex.has(keyOf(ref)) || ref.projectId !== project.id) stop('task-not-found', `Target task ${ref.taskId} does not exist in project ${project.id}.`, { category: 'structure', path: '$.target' });
    if (target.length && rows.length !== 1 && rows.length !== target.length) stop('paste-shape', `${rows.length} rows cannot fill ${target.length} target tasks; paste one row or one row per target.`, { path: '$.target' });
    const commands: GanttCommand[] = [];
    const dates: { at: string; edge: 'start' | 'finish'; intent: 'bound' | 'manual'; task: GanttTaskRef }[] = [];
    const parentId = options.parentId ?? null;
    const taken = new Set(model.tasks.filter((t) => t.projectId === project.id).map((t) => t.id));
    let nextOrder = model.tasks.filter((t) => t.projectId === project.id && t.parentId === parentId).reduce((max, t) => Math.max(max, t.order + 1), 0);
    const count = target.length ? target.length : rows.length;
    for (let r = 0; r < count; r++) {
        const row = rows[target.length && rows.length === 1 ? 0 : r] as (typeof rows)[number];
        if (row.cells.length !== columns.length) stop('paste-shape', `Row ${row.line} has ${row.cells.length} cells; ${columns.length} columns were mapped.`, { path: `$.rows[${r}]` });
        const existing = target.length ? (taskIndex.get(keyOf(target[r] as GanttTaskRef)) as Task) : undefined;
        const record = (existing ? cloneJson(existing) : newTask(project, stableId('task', options.id ?? 'paste', String(r), text.slice(0, 64)), parentId, nextOrder++)) as unknown as Rec;
        if (!existing) record['id'] = uniqueId(record['id'] as string, taken);
        const ref = { projectId: project.id, taskId: record['id'] as string };
        columns.forEach((column, c) => {
            const where = `$.rows[${r}].${column.field}`;
            if ((column.field === 'start' || column.field === 'finish') && column.intent !== 'bound' && column.intent !== 'manual') stop('paste-intent-required', `${where}: dates need an explicit intent, 'bound' or 'manual'.`, { path: where });
            if ((column.field === 'duration' || column.field === 'work') && !column.unit) stop('paste-unit-required', `${where}: quantities need an explicit unit.`, { path: where });
            const cell = row.cells[c] as string;
            if (cell === '') return;
            const value = parseCell(column, cell, project, model, policy, where);
            switch (column.field) {
                case 'start':
                case 'finish':
                    dates.push({ at: value as string, edge: column.field, intent: column.intent, task: ref });
                    break;
                case 'custom': {
                    const field = model.customFields.find((f) => f.id === column.fieldId) as { namespace: string; name: string };
                    record['data'] = { ...((record['data'] as Rec | undefined) ?? {}), [`${field.namespace}:${field.name}`]: value };
                    break;
                }
                case 'physicalCompletion':
                    record['completion'] = { ...((record['completion'] as Rec | undefined) ?? {}), physical: value };
                    break;
                default:
                    record[column.field] = value;
            }
        });
        commands.push({ collection: 'tasks', kind: 'put', record: record as unknown as GanttTaskRecord });
    }
    for (const date of dates) commands.push({ at: date.at, edge: date.edge, intent: date.intent, kind: 'set-task-date', task: date.task });
    return { commands, idMap: emptyIdMap() as never };
}

function newTask(project: GanttReadonly<GanttProjectRecord>, id: string, parentId: string | null, order: number): GanttTaskRecord {
    return {
        active: true,
        constraint: { kind: 'asap' },
        effortMode: project.settings.defaultEffortMode,
        id,
        kind: 'task',
        mode: project.settings.defaultTaskMode,
        name: 'New task',
        order,
        parentId,
        placement: 'scheduled',
        priority: 500,
        projectId: project.id,
        segments: []
    };
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Preview                                                                                                                              */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/**
 * Previews one atomic paste of a native fragment or mapped TSV. Invalid cells and unresolved external links produce failed diagnostics
 * and never a partial result. The preview is revision-bound: `commit()` rechecks the complete source context in the store.
 */
export function previewGanttPaste(store: GanttStore, input: GanttClipboardFragment | string, options: GanttPasteOptions): Promise<GanttResult<GanttPastePreview>> {
    return run(async () => {
        if (!options || typeof options.projectId !== 'string') stop('paste-project-missing', 'projectId is required.', { path: '$.projectId' });
        const snapshot = store.getSnapshot();
        const model = snapshot.model;
        const policy = options.formulaPolicy;
        if (policy !== undefined && !['escape', 'reject', 'raw'].includes(policy)) stop('paste-formula-policy', "formulaPolicy must be 'escape', 'reject' or 'raw'.", { path: '$.formulaPolicy' });
        let plan: Plan;
        try {
            if (typeof input === 'string') plan = planText(model, input, options);
            else {
                if (!input || input.version !== 1 || !input.model) stop('paste-fragment-invalid', 'The clipboard fragment is not a version 1 fragment.');
                plan = planNative(model, input, options);
            }
        } catch (error) {
            if (error instanceof PlanFailure) return failure('invalid', error.diagnostics);
            throw error;
        }
        if (plan.commands.length === 0) return failed('paste-empty', 'There is nothing to paste.');
        const base = store.getVersionContext();
        const id = options.id ?? stableId('paste', base.documentId, String(base.editRevision), String(plan.commands.length), JSON.stringify(plan.idMap.tasks).slice(0, 200));
        const previewed = await store.preview({ base, calculationPolicy: 'require-feasible', commands: plan.commands, id, origin: { kind: 'api' } });
        if (previewed.ok === false) return failure(previewed.reason, previewed.diagnostics);
        const preview: GanttPreview = previewed.value;
        return success(
            Object.freeze({
                cancel: () => preview.cancel(),
                commit: () => preview.commit(),
                getProposal: () => preview.getProposal(),
                idMap: plan.idMap
            }) as GanttPastePreview,
            previewed.diagnostics
        );
    });
}
