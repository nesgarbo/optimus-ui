import { computed, DestroyRef, Directive, inject, Injectable, signal, type Signal } from '@angular/core';
import type {
    GanttBaselineRecord,
    GanttCommand,
    GanttDependencyRecord,
    GanttDiagnostic,
    GanttProjectRecord,
    GanttQuantityDraft,
    GanttReadonly,
    GanttSnapshot,
    GanttTaskFormDraft,
    GanttTaskRecord,
    GanttTaskRef,
    GanttToolbarCommand,
    GanttToolbarCommandState,
    GanttTransactionResult,
    GanttView
} from '@openng/optimus-ui/types/gantt';
import { CAPTURE_PASTE_COLUMNS, captureGanttClipboard, previewGanttPaste } from './core/clipboard';
import { diagnostic } from './core/diagnostics';
import { formatInstant } from './core/time';
import { GanttFormModel, ganttFormUid } from './gantt-form';
import { civilEntry, fractionOfPercent, percentEntry, quantityOfDraft, resolveCivil } from './gantt-form-logic';

/** How a duplication treats a link to a task outside the copied subtrees: refuse the copy, leave the link out, or point it at a mapped task. */
export type GanttExternalLinkPolicy = 'reject' | 'omit' | 'map';

/** The entries of the toolbar tools: `progress` and `rescheduleAfter` are text, the others pick a record. */
export type GanttToolbarField = 'progress' | 'parent' | 'order' | 'rescheduleAfter' | 'baselineId' | 'baselineName';

/** What `run` takes: the native event of a link command, the name of a new summary. */
export interface GanttToolbarRunOptions {
    readonly jsEvent?: MouseEvent | PointerEvent | KeyboardEvent;
    readonly summaryName?: string;
}

const COMMAND_GROUP: Readonly<Record<GanttToolbarCommand, GanttToolbarCommandState['group']>> = {
    'insert-task': 'outline',
    'add-summary': 'outline',
    indent: 'outline',
    outdent: 'outline',
    'duplicate-subtree': 'outline',
    'delete-subtree': 'outline',
    'copy-cells': 'clipboard',
    'paste-cells': 'clipboard',
    'link-tasks': 'links',
    'unlink-tasks': 'links'
};
const ALL_COMMANDS = Object.keys(COMMAND_GROUP) as readonly GanttToolbarCommand[];

const keyOf = (ref: { projectId: string; taskId: string }): string => `${ref.projectId}\u0000${ref.taskId}`;
const taskKey = (task: { projectId: string; id: string }): string => `${task.projectId}\u0000${task.id}`;

type Task = GanttReadonly<GanttTaskRecord>;

/** A new task with the defaults of the project: automatic or manual as its settings say, scheduled, as soon as possible, no children. */
const newTaskRecord = (project: GanttReadonly<GanttProjectRecord>, id: string, name: string, parentId: string | null, order: number, kind: 'task' | 'summary' = 'task'): GanttTaskRecord => ({
    active: true,
    constraint: { kind: 'asap' },
    effortMode: project.settings.defaultEffortMode,
    id,
    kind,
    mode: project.settings.defaultTaskMode,
    name,
    order,
    parentId,
    placement: 'scheduled',
    priority: 500,
    projectId: project.id,
    segments: []
});

/** A rejected result for a request that never reached the store (a preview that failed). */
const refusal = (context: GanttTransactionResult['context'], diagnostics: readonly GanttDiagnostic[]): GanttTransactionResult => ({ context, diagnostics, status: 'rejected', transactionId: 'preview' });

/**
 * Toolbar state and plan commands for the current selection. Extend it inside a Gantt root.
 *
 * The commands act on the selected tasks the Grid shows: a task under a collapsed summary or hidden by the filter is skipped. Each one is a single transaction, so Undo takes it back in
 * one step.
 *
 * @group Models
 */
@Directive()
export class GanttToolbarModel extends GanttFormModel {
    private readonly destroyRef = inject(DestroyRef);
    private readonly progressEntry = signal<string | null>(null);
    private readonly parentState = signal<string | null | undefined>(undefined);
    private readonly orderState = signal('');
    private readonly rescheduleState = signal<string | null>(null);
    private readonly baselineState = signal<string | null>(null);
    private readonly baselineNameState = signal('');
    private readonly copyState = signal<'copied' | ''>('');
    private readonly externalLinksState = signal<GanttExternalLinkPolicy>('reject');
    private readonly externalMapState = signal<readonly { from: GanttTaskRef; to: GanttTaskRef }[]>([]);
    private copyTimer: ReturnType<typeof setTimeout> | undefined;

    /** True while the root is read-only. The copied toolbars render no authoring control then. */
    readonly readOnly: Signal<boolean> = this.root.readOnly;
    /** Views the root can show. */
    readonly views: readonly GanttView[] = ['tasks', 'resources', 'assignments'];
    /** Project of the current single-project schedule, or undefined. */
    readonly project = computed(() => this.activeProject());
    /** Selected task records. */
    readonly selected: Signal<readonly Task[]> = computed(() => {
        const model = this.context.snapshot().model;
        const out: Task[] = [];
        for (const ref of this.context.selection()) {
            const task = model.tasks.find((record) => record.projectId === ref.projectId && record.id === ref.taskId);
            if (task) out.push(task);
        }
        return out;
    });
    /** `'copied'` after task cells reach the clipboard, otherwise empty. */
    readonly copyStatus: Signal<'copied' | ''> = this.copyState.asReadonly();
    /** Physical completion percentage for the selection. */
    readonly progress: Signal<string> = computed(() => this.progressEntry() ?? percentEntry(this.selected()[0]?.completion?.physical));
    /** Parent chosen for moving the selected task. Null is the project root. */
    readonly parentId: Signal<string | null> = computed(() => {
        const chosen = this.parentState();
        if (chosen !== undefined) return chosen;
        return this.selected()[0]?.parentId ?? null;
    });
    /** Tasks that can become the parent of the selected task. Add your own option for the project root. */
    readonly parentOptions: Signal<readonly { id: string; name: string }[]> = computed(() => {
        const first = this.selected()[0];
        if (!first) return [];
        const blocked = this.subtreeOf(first.projectId, [first.id]);
        return this.context
            .snapshot()
            .model.tasks.filter((task) => task.projectId === first.projectId && task.kind === 'summary' && !blocked.has(task.id))
            .map(({ id, name }) => ({ id, name }));
    });
    /** Tasks of the scheduled project, for relinking. */
    readonly taskOptions: Signal<readonly { id: string; name: string }[]> = computed(() => {
        const project = this.project();
        return project
            ? this.context
                  .snapshot()
                  .model.tasks.filter((task) => task.projectId === project.id)
                  .map(({ id, name }) => ({ id, name }))
            : [];
    });
    /** Baselines of the plan. */
    readonly baselineOptions: Signal<readonly { id: string; name: string }[]> = computed(() => this.context.snapshot().model.baselines.map(({ id, name }) => ({ id, name })));
    /** Name for the next captured baseline. */
    readonly baselineName: Signal<string> = this.baselineNameState.asReadonly();
    /** Baseline chosen for replacement. */
    readonly baselineId: Signal<string | null> = computed(() => this.baselineState() ?? this.baselineOptions()[0]?.id ?? null);
    /** Civil date-time after which remaining work is rescheduled. Defaults to the status date or anchor. */
    readonly rescheduleAfter: Signal<string> = computed(() => {
        const chosen = this.rescheduleState();
        if (chosen !== null) return chosen;
        const project = this.project();
        return project ? civilEntry(project.statusDate ?? project.anchor, this.zone()) : '';
    });
    /** How duplication handles links to tasks outside the selection. */
    readonly externalLinks: Signal<GanttExternalLinkPolicy> = this.externalLinksState.asReadonly();
    /** Replacement targets for external links when `externalLinks` is `'map'`. */
    readonly externalMap: Signal<readonly { from: GanttTaskRef; to: GanttTaskRef }[]> = this.externalMapState.asReadonly();
    /** Tasks outside the selected subtrees that share a link with them. */
    readonly externalTasks: Signal<readonly Task[]> = computed(() => {
        const roots = this.visibleSelected();
        if (!roots.length) return [];
        const model = this.context.snapshot().model;
        const inside = new Set<string>();
        for (const root of roots) for (const id of this.subtreeOf(root.projectId, [root.id])) inside.add(`${root.projectId}\u0000${id}`);
        const outside = new Set<string>();
        for (const dependency of model.dependencies) {
            const from = keyOf(dependency.from);
            const to = keyOf(dependency.to);
            if (inside.has(from) && !inside.has(to)) outside.add(to);
            else if (inside.has(to) && !inside.has(from)) outside.add(from);
        }
        return model.tasks.filter((task) => outside.has(taskKey(task)));
    });
    /** Outline, clipboard and link commands with their availability. While the root is read-only, only `'copy-cells'` remains, because the others change the plan. */
    readonly commands: Signal<readonly GanttToolbarCommandState[]> = computed(() => {
        const readOnly = this.root.readOnly();
        const enabled = this.enabled();
        const selected = this.visibleSelected();
        const available = (id: GanttToolbarCommand): boolean => {
            switch (id) {
                case 'insert-task':
                    return this.project() !== undefined;
                case 'paste-cells':
                    return this.project() !== undefined;
                case 'add-summary':
                case 'duplicate-subtree':
                case 'delete-subtree':
                case 'copy-cells':
                case 'unlink-tasks':
                    return selected.length > 0;
                case 'link-tasks':
                    return selected.length > 1;
                case 'indent':
                    return selected.length > 0 && selected.some((task) => this.previousSibling(task) !== undefined);
                case 'outdent':
                    return selected.length > 0 && selected.some((task) => task.parentId !== null);
            }
        };
        return ALL_COMMANDS.filter((id) => !readOnly || id === 'copy-cells').map((id) => ({ disabled: !enabled && id !== 'copy-cells' ? true : !available(id), group: COMMAND_GROUP[id], id }));
    });

    constructor() {
        super();
        this.destroyRef.onDestroy(() => clearTimeout(this.copyTimer));
    }

    /** Sets one toolbar entry. */
    set<K extends GanttToolbarField>(field: K, value: string): void {
        switch (field) {
            case 'progress':
                this.progressEntry.set(value);
                break;
            case 'parent':
                this.parentState.set(value === '' ? null : value);
                break;
            case 'order':
                this.orderState.set(value);
                break;
            case 'rescheduleAfter':
                this.rescheduleState.set(value);
                this.clearCivil('rescheduleAfter');
                break;
            case 'baselineId':
                this.baselineState.set(value === '' ? null : value);
                break;
            case 'baselineName':
                this.baselineNameState.set(value);
                break;
        }
        if (this.issues().length) this.setIssues([]);
    }

    /** Sets how duplication handles links to tasks outside the selection. */
    setExternalLinks(policy: GanttExternalLinkPolicy): void {
        this.externalLinksState.set(policy);
    }

    /** Sets the replacement target of an external link. */
    mapExternal(from: GanttTaskRef, to: GanttTaskRef): void {
        this.externalMapState.update((map) => [...map.filter((entry) => keyOf(entry.from) !== keyOf(from)), { from, to }]);
    }

    protected override entryAt(path: string): string {
        return path === 'rescheduleAfter' ? this.rescheduleAfter() : '';
    }

    /** Opens the editor for the first selected task. */
    edit(): void {
        const first = this.visibleSelected()[0] ?? this.selected()[0];
        if (first) this.context.actions.edit({ projectId: first.projectId, taskId: first.id });
    }

    /**
     * Runs an outline, clipboard or link command on the selected tasks, skipping collapsed or filtered ones. `'add-summary'` needs `summaryName`.
     * `'insert-task'` adds a task above the first selected row, selects it and opens the editor.
     * `'link-tasks'` needs the `jsEvent` of the click or key that ran it, which `linkCreate` receives.
     */
    async run(id: GanttToolbarCommand, options: GanttToolbarRunOptions = {}): Promise<GanttTransactionResult | null> {
        if (id !== 'copy-cells' && this.root.readOnly()) return null;
        if (!this.enabled() && id !== 'copy-cells') return null;
        this.setIssues([]);
        const selected = this.visibleSelected();
        const refs: GanttTaskRef[] = selected.map((task) => ({ projectId: task.projectId, taskId: task.id }));
        switch (id) {
            case 'insert-task':
                return this.insertTask(selected[0]);
            case 'add-summary':
                return this.addSummary(selected, options.summaryName);
            case 'indent':
                return this.indent(selected);
            case 'outdent':
                return this.outdent(selected);
            case 'duplicate-subtree':
                return this.duplicate();
            case 'delete-subtree':
                return this.deleteSubtrees(selected);
            case 'copy-cells':
                await this.copyCells(refs);
                return null;
            case 'paste-cells':
                return this.pasteCells(refs);
            case 'link-tasks':
                if (refs.length < 2) {
                    this.addIssue('invalid-input', this.text().linkNeedsTwoTasks, 'dependency');
                    return null;
                }
                if (!options.jsEvent) {
                    this.addIssue('invalid-input', this.text().actionsUnavailable, 'dependency');
                    return null;
                }
                return this.transact(() => this.context.actions.linkTasks(refs, options.jsEvent!));
            case 'unlink-tasks':
                if (!refs.length) {
                    this.addIssue('invalid-input', this.text().noLinksToRemove, 'dependency');
                    return null;
                }
                return this.transact(() => this.context.actions.unlinkTasks(refs));
        }
    }

    /** Sets the physical completion of every selected task, skipping collapsed or filtered ones. Resolves null when the entry is invalid. */
    async bulkProgress(): Promise<GanttTransactionResult | null> {
        if (!this.enabled()) return null;
        this.setIssues([]);
        const percent = fractionOfPercent(this.progress());
        if (percent.kind === 'invalid') {
            this.addIssue('invalid-input', this.text().invalidPercent, 'physical');
            return null;
        }
        const tasks = this.visibleSelected();
        if (!tasks.length) return null;
        const commands: GanttCommand[] = tasks.map((task) => {
            const completion: { duration?: string; physical?: string; work?: string } = { ...task.completion };
            if (percent.kind === 'fraction') completion.physical = percent.value;
            else delete completion.physical;
            const { completion: _dropped, ...rest } = task as GanttTaskRecord;
            return { collection: 'tasks', kind: 'put', record: (Object.keys(completion).length ? { ...rest, completion } : rest) as GanttTaskRecord };
        });
        const result = await this.submit(commands);
        if (result && (result.status === 'committed' || result.status === 'noop')) this.progressEntry.set(null);
        return result;
    }

    /** Reschedules the remaining work of the selection after `rescheduleAfter`, skipping collapsed or filtered tasks. */
    async reschedule(): Promise<GanttTransactionResult | null> {
        if (!this.enabled()) return null;
        this.setIssues([]);
        const project = this.project();
        const tasks = this.visibleSelected();
        if (!project || !tasks.length) return null;
        const after = resolveCivil(this.rescheduleAfter(), this.zone(), this.choiceAt('rescheduleAfter'), 'rescheduleAfter');
        if (after.kind !== 'instant') {
            this.setIssues(after.kind === 'invalid' ? [after.diagnostic] : [diagnostic('invalid-input', this.text().invalidDecimal, { path: '$.draft.rescheduleAfter' })]);
            return null;
        }
        return this.submit([{ after: after.at, kind: 'reschedule-remaining', projectId: project.id, tasks: tasks.map((task) => ({ projectId: task.projectId, taskId: task.id })) }]);
    }

    /** Captures a baseline of the scheduled project. */
    async captureBaseline(name: string): Promise<GanttTransactionResult | null> {
        if (!this.enabled()) return null;
        this.setIssues([]);
        const project = this.project();
        const label = name.trim();
        if (!project || label === '') return null;
        const taken = new Set(this.context.snapshot().model.baselines.map(({ id }) => id));
        const base =
            label
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-+|-+$/g, '') || 'baseline';
        let id = base;
        for (let index = 2; taken.has(id); index++) id = `${base}-${index}`;
        const result = await this.submit([{ at: formatInstant(Date.now()), id, kind: 'capture-baseline', name: label, projectId: project.id }]);
        if (result && result.status === 'committed') this.baselineNameState.set('');
        return result;
    }

    /** Replaces a baseline with the current schedule. It keeps its name unless you pass one. */
    async replaceBaseline(record: GanttReadonly<GanttBaselineRecord>, name?: string): Promise<GanttTransactionResult | null> {
        if (!this.enabled()) return null;
        this.setIssues([]);
        const snapshot = this.context.snapshot();
        const project = this.project();
        if (!project || !snapshot.schedule) return null;
        const scheduled = new Map(snapshot.schedule.tasks.map((entry) => [keyOf(entry.task), entry]));
        const next: GanttBaselineRecord = {
            ...(record as GanttBaselineRecord),
            assignments: snapshot.model.assignments.filter(({ projectId }) => projectId === project.id),
            calendars: snapshot.model.calendars,
            capturedAt: formatInstant(Date.now()),
            context: this.context.store().getVersionContext(),
            costs: snapshot.model.costs,
            name: name?.trim() || record.name,
            projectSettings: [{ projectId: project.id, settings: project.settings }],
            tasks: snapshot.model.tasks
                .filter(({ projectId }) => projectId === project.id)
                .map((task) => {
                    const entry = scheduled.get(taskKey(task));
                    return {
                        ...(entry?.duration ? { duration: entry.duration } : {}),
                        ...(entry?.finish ? { finish: entry.finish } : {}),
                        segments: task.segments,
                        ...(entry?.start ? { start: entry.start } : {}),
                        task: { projectId: task.projectId, taskId: task.id },
                        ...(entry?.work ? { work: entry.work } : {})
                    };
                })
        };
        return this.submit([{ expectedCapturedAt: record.capturedAt, kind: 'replace-baseline', record: next }]);
    }

    /** Moves the first selected task that is not collapsed or filtered under a parent, last among its children. */
    async moveTo(parentId: string | null): Promise<GanttTransactionResult | null> {
        if (!this.enabled()) return null;
        this.setIssues([]);
        const task = this.visibleSelected()[0];
        if (!task) return null;
        const siblings = this.context.snapshot().model.tasks.filter((record) => record.projectId === task.projectId && record.parentId === parentId && record.id !== task.id);
        return this.submit([{ kind: 'move-task', order: siblings.length, parentId, task: { projectId: task.projectId, taskId: task.id } }]);
    }

    /** Duplicates the selected subtrees into the scheduled project. Collapsed or filtered tasks are skipped. */
    async duplicate(): Promise<GanttTransactionResult | null> {
        if (!this.enabled()) return null;
        this.setIssues([]);
        const project = this.project();
        const selected = this.visibleSelected();
        if (!project || !selected.length) return null;
        const refs: GanttTaskRef[] = selected.map((task) => ({ projectId: task.projectId, taskId: task.id }));
        const snapshot = this.context.snapshot();
        const captured = captureGanttClipboard(snapshot as GanttReadonly<GanttSnapshot>, refs);
        if (!captured.ok) {
            this.setIssues(captured.diagnostics);
            return null;
        }
        const store = this.context.store();
        return this.transact(async () => {
            const preview = await previewGanttPaste(store, captured.value.native, {
                externalLinks: this.externalLinksState(),
                externalTaskMap: this.externalMapState(),
                parentId: selected[0]?.parentId ?? null,
                projectId: project.id
            });
            if (!preview.ok) return refusal(store.getVersionContext(), preview.diagnostics);
            return preview.value.commit();
        });
    }

    // ------------------------------------------------------------------------------------------------------------------------------------------
    // Commands
    // ------------------------------------------------------------------------------------------------------------------------------------------

    private async insertTask(above: Task | undefined): Promise<GanttTransactionResult | null> {
        const project = this.project();
        if (!project) return null;
        const model = this.context.snapshot().model;
        const parentId = above?.parentId ?? null;
        const siblings = model.tasks.filter((task) => task.projectId === project.id && task.parentId === parentId).sort((a, b) => a.order - b.order);
        const order = above ? above.order : siblings.length;
        const taken = new Set(model.tasks.filter((task) => task.projectId === project.id).map(({ id }) => id));
        let index = taken.size + 1;
        while (taken.has(`task-${index}`)) index++;
        const id = `task-${index}`;
        const commands: GanttCommand[] = siblings.filter((task) => task.order >= order).map((task) => ({ collection: 'tasks', kind: 'put', record: { ...(task as GanttTaskRecord), order: task.order + 1 } }));
        commands.push({ collection: 'tasks', kind: 'put', record: newTaskRecord(project, id, this.text().newTask, parentId, order) });
        const result = await this.submit(commands);
        if (result && result.status === 'committed') {
            const ref: GanttTaskRef = { projectId: project.id, taskId: id };
            this.context.actions.select([ref]);
            this.context.actions.edit(ref);
        }
        return result;
    }

    private async addSummary(selected: readonly Task[], name: string | undefined): Promise<GanttTransactionResult | null> {
        const label = name?.trim();
        const first = selected[0];
        const project = this.project();
        if (!first || !label || !project) return null;
        const model = this.context.snapshot().model;
        const taken = new Set(model.tasks.filter((task) => task.projectId === first.projectId).map(({ id }) => id));
        const base =
            label
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-+|-+$/g, '') || 'summary';
        let id = base;
        for (let index = 2; taken.has(id); index++) id = `${base}-${index}`;
        const siblings = model.tasks.filter((task) => task.projectId === first.projectId && task.parentId === first.parentId);
        const commands: GanttCommand[] = [{ collection: 'tasks', kind: 'put', record: newTaskRecord(project, id, label, first.parentId, siblings.length, 'summary') }];
        commands.push({ kind: 'move-task', order: first.order, parentId: first.parentId, task: { projectId: first.projectId, taskId: id } });
        this.topLevel(selected).forEach((task, order) => commands.push({ kind: 'move-task', order, parentId: id, task: { projectId: task.projectId, taskId: task.id } }));
        return this.submit(commands);
    }

    private async indent(selected: readonly Task[]): Promise<GanttTransactionResult | null> {
        const model = this.context.snapshot().model;
        const commands: GanttCommand[] = [];
        const children = new Map<string, number>();
        const count = (task: Task): number => children.get(taskKey(task)) ?? model.tasks.filter((record) => record.projectId === task.projectId && record.parentId === task.id).length;
        const chosen = new Set(selected.map(taskKey));
        for (const task of this.topLevel(selected)) {
            const previous = this.previousSibling(task, chosen);
            if (!previous || previous.kind === 'milestone') continue;
            if (previous.kind === 'task') {
                const { duration: _duration, work: _work, ...rest } = previous as GanttTaskRecord;
                commands.push({ collection: 'tasks', kind: 'put', record: { ...rest, kind: 'summary' } as GanttTaskRecord });
            }
            const order = count(previous);
            children.set(taskKey(previous), order + 1);
            commands.push({ kind: 'move-task', order, parentId: previous.id, task: { projectId: task.projectId, taskId: task.id } });
        }
        return commands.length ? this.submit(commands) : null;
    }

    private async outdent(selected: readonly Task[]): Promise<GanttTransactionResult | null> {
        const model = this.context.snapshot().model;
        const commands: GanttCommand[] = [];
        const placed = new Map<string, number>();
        for (const task of this.topLevel(selected)) {
            const parent = task.parentId === null ? undefined : model.tasks.find((record) => record.projectId === task.projectId && record.id === task.parentId);
            if (!parent) continue;
            const uncles = model.tasks.filter((record) => record.projectId === task.projectId && record.parentId === parent.parentId).sort((a, b) => a.order - b.order);
            const base = uncles.findIndex((record) => record.id === parent.id) + 1;
            const shift = placed.get(taskKey(parent)) ?? 0;
            placed.set(taskKey(parent), shift + 1);
            commands.push({ kind: 'move-task', order: base + shift, parentId: parent.parentId, task: { projectId: task.projectId, taskId: task.id } });
        }
        return commands.length ? this.submit(commands) : null;
    }

    private async deleteSubtrees(selected: readonly Task[]): Promise<GanttTransactionResult | null> {
        const model = this.context.snapshot().model;
        const commands: GanttCommand[] = [];
        const removed = new Set<string>();
        for (const task of this.topLevel(selected)) for (const id of this.subtreeOf(task.projectId, [task.id])) removed.add(`${task.projectId}\u0000${id}`);
        if (!removed.size) return null;
        const links = (dependency: GanttReadonly<GanttDependencyRecord>) => removed.has(keyOf(dependency.from)) || removed.has(keyOf(dependency.to));
        for (const dependency of model.dependencies) if (links(dependency)) commands.push({ collection: 'dependencies', key: { id: dependency.id, kind: 'entity', projectId: dependency.projectId }, kind: 'remove' });
        for (const assignment of model.assignments) if (removed.has(keyOf(assignment.task))) commands.push({ collection: 'assignments', key: { id: assignment.id, kind: 'entity', projectId: assignment.projectId }, kind: 'remove' });
        // Children before parents, so no step leaves a reference to a task that is already gone.
        const depth = (task: Task): number => {
            let level = 0;
            for (let at: Task | undefined = task; at && at.parentId !== null; level++) at = model.tasks.find((record) => record.projectId === at!.projectId && record.id === at!.parentId);
            return level;
        };
        const doomed = model.tasks.filter((task) => removed.has(taskKey(task))).sort((a, b) => depth(b) - depth(a));
        for (const task of doomed) commands.push({ collection: 'tasks', key: { id: task.id, kind: 'entity', projectId: task.projectId }, kind: 'remove' });
        const result = await this.submit(commands);
        if (result && result.status === 'committed') this.context.actions.select([]);
        return result;
    }

    private async copyCells(refs: readonly GanttTaskRef[]): Promise<void> {
        const captured = captureGanttClipboard(this.context.snapshot() as GanttReadonly<GanttSnapshot>, refs);
        if (!captured.ok) {
            this.setIssues(captured.diagnostics);
            return;
        }
        const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard;
        try {
            if (!clipboard) throw new Error('no clipboard');
            await clipboard.writeText(captured.value.tsv);
            this.copyState.set('copied');
            clearTimeout(this.copyTimer);
            this.copyTimer = setTimeout(() => this.copyState.set(''), 2000);
        } catch {
            this.setIssues([diagnostic('clipboard-denied', this.text().clipboardDenied, { category: 'capability' })]);
        }
    }

    private async pasteCells(refs: readonly GanttTaskRef[]): Promise<GanttTransactionResult | null> {
        const project = this.project();
        if (!project) return null;
        const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard;
        let text: string;
        try {
            if (!clipboard) throw new Error('no clipboard');
            text = await clipboard.readText();
        } catch {
            this.setIssues([diagnostic('clipboard-denied', this.text().clipboardDenied, { category: 'capability' })]);
            return null;
        }
        const store = this.context.store();
        return this.transact(async () => {
            const preview = await previewGanttPaste(store, text, { columns: CAPTURE_PASTE_COLUMNS, projectId: project.id, target: refs.filter((ref) => ref.projectId === project.id) });
            if (!preview.ok) return refusal(store.getVersionContext(), preview.diagnostics);
            return preview.value.commit();
        });
    }

    // ------------------------------------------------------------------------------------------------------------------------------------------
    // Selection helpers
    // ------------------------------------------------------------------------------------------------------------------------------------------

    /** The selected tasks the Grid shows: a task under a collapsed summary or hidden by the filter is skipped. */
    private visibleSelected(): readonly Task[] {
        const rows = this.root.rows();
        if (!rows.length) return this.selected();
        const shown = new Set(rows.map((row) => keyOf(row.ref)));
        return this.selected().filter((task) => shown.has(taskKey(task)));
    }

    /** The selected tasks that have no selected ancestor, in outline order. */
    private topLevel(selected: readonly Task[]): readonly Task[] {
        const chosen = new Set(selected.map(taskKey));
        const model = this.context.snapshot().model;
        const hasChosenAncestor = (task: Task): boolean => {
            for (let parentId = task.parentId; parentId !== null;) {
                if (chosen.has(`${task.projectId}\u0000${parentId}`)) return true;
                const parent = model.tasks.find((record) => record.projectId === task.projectId && record.id === parentId);
                parentId = parent?.parentId ?? null;
            }
            return false;
        };
        return selected.filter((task) => !hasChosenAncestor(task)).sort((a, b) => (a.parentId === b.parentId ? a.order - b.order : 0));
    }

    private previousSibling(task: Task, skip: ReadonlySet<string> = new Set()): Task | undefined {
        const siblings = this.context
            .snapshot()
            .model.tasks.filter((record) => record.projectId === task.projectId && record.parentId === task.parentId && record.order < task.order && !skip.has(taskKey(record)))
            .sort((a, b) => b.order - a.order);
        return siblings[0];
    }

    /** The ids of the tasks under `ids` in a project, the tasks included. */
    private subtreeOf(projectId: string, ids: readonly string[]): Set<string> {
        const model = this.context.snapshot().model;
        const out = new Set(ids);
        for (let grown = true; grown;) {
            grown = false;
            for (const task of model.tasks) {
                if (task.projectId === projectId && task.parentId !== null && out.has(task.parentId) && !out.has(task.id)) {
                    out.add(task.id);
                    grown = true;
                }
            }
        }
        return out;
    }
}

/** The entries of the add-task dialog. */
export type GanttTaskCreateFields = { readonly [K in keyof GanttTaskFormDraft]?: GanttTaskFormDraft[K] };

/**
 * Add-task dialog state. Add it to the `providers` of the dialog component, inside a Gantt root, and inject it.
 *
 * It adds one task at the end of the project root: the name, an optional start (a wall time in the display zone) and an optional working duration.
 *
 * @group Models
 */
@Injectable()
export class GanttTaskCreateModel extends GanttFormModel {
    private readonly fieldState = signal<GanttTaskCreateFields | undefined>(undefined);
    private invoker: HTMLButtonElement | undefined;

    /** Unique id for the dialog form. */
    readonly id = `gantt-task-create-${ganttFormUid()}`;
    /** Field values a new draft starts with. */
    readonly defaults: Readonly<GanttTaskCreateFields> = { duration: { basis: 'working', unit: 'day', value: '1' }, name: '', start: null };
    /** Current field values, or undefined while closed. */
    readonly fields: Signal<Readonly<GanttTaskCreateFields> | undefined> = this.fieldState.asReadonly();
    /** Whether the dialog is open. */
    readonly visible: Signal<boolean> = computed(() => this.fieldState() !== undefined);
    /** Whether the root can add a task to the scheduled project. */
    readonly available: Signal<boolean> = computed(() => !this.root.readOnly() && this.activeProject() !== undefined);
    /** True while the task is being submitted. */
    readonly saving: Signal<boolean> = this.busy;
    /** Whether the current fields can be saved. */
    readonly canSave: Signal<boolean> = computed(() => this.available() && this.enabled() && (this.fieldState()?.name ?? '').trim() !== '');

    protected override entryAt(path: string): string {
        return path === 'start' ? (this.fieldState()?.start ?? '') : '';
    }

    /** Opens the dialog for an invoking button. Returns false when it is already open or unavailable. */
    open(invoker: HTMLButtonElement): boolean {
        if (this.visible() || !this.available()) return false;
        this.invoker = invoker;
        this.moveOn();
        this.resetCivil();
        this.pinZone();
        this.setIssues([]);
        this.fieldState.set({ ...this.defaults });
        return true;
    }

    /** Sets one field while editing. A duration entry keeps its basis and unit. */
    update(field: keyof GanttTaskCreateFields, value: string): void {
        const current = this.fieldState();
        if (!current) return;
        if (field === 'duration') {
            const duration: GanttQuantityDraft = { ...(current.duration ?? this.defaults.duration!), value };
            this.fieldState.set({ ...current, duration });
        } else if (field === 'start') {
            this.clearCivil('start');
            this.fieldState.set({ ...current, start: value === '' ? null : value });
        } else this.fieldState.set({ ...current, [field]: value });
        if (this.issues().length) this.setIssues([]);
    }

    /** Closes the dialog unless a submission is in flight. */
    dismiss(): void {
        if (this.busy()) return;
        this.moveOn();
        this.setIssues([]);
        this.fieldState.set(undefined);
    }

    /** Closes the dialog on Escape, outside text composition. */
    escape(event: KeyboardEvent): void {
        if (event.key !== 'Escape' || event.isComposing) return;
        event.preventDefault();
        this.dismiss();
    }

    /** Returns focus to the invoking button after the dialog closes. */
    restoreFocus(dialog: HTMLElement): void {
        const target = this.invoker;
        this.invoker = undefined;
        if (!target?.isConnected) return;
        // The dialog traps focus until it is gone: move focus after its own cleanup.
        void dialog;
        queueMicrotask(() => target.focus());
    }

    /** Adds the task at the end of the project root. A controlled store keeps `pending` true until it settles. */
    async save(): Promise<GanttTransactionResult | null> {
        const fields = this.fieldState();
        const project = this.activeProject();
        if (!fields || !project || !this.canSave()) return null;
        this.setIssues([]);
        const name = (fields.name ?? '').trim();
        const text = this.text();
        const issues: GanttDiagnostic[] = [];
        const duration = quantityOfDraft(fields.duration ?? this.defaults.duration!, 'duration', 'duration', text);
        if (duration.ok === false) issues.push(duration.diagnostic);
        const start = resolveCivil(fields.start ?? '', this.zone(), this.choiceAt('start'), 'start');
        if (start.kind === 'invalid') issues.push(start.diagnostic);
        if (issues.length) {
            this.setIssues(issues);
            return null;
        }
        const model = this.context.snapshot().model;
        const taken = new Set(model.tasks.filter((task) => task.projectId === project.id).map(({ id }) => id));
        let index = taken.size + 1;
        while (taken.has(`task-${index}`)) index++;
        const id = `task-${index}`;
        const order = model.tasks.filter((task) => task.projectId === project.id && task.parentId === null).length;
        const record: { -readonly [K in keyof GanttTaskRecord]: GanttTaskRecord[K] } = { ...newTaskRecord(project, id, name, null, order) };
        if (duration.ok && duration.value !== null) record.duration = duration.value as NonNullable<GanttTaskRecord['duration']>;
        const commands: GanttCommand[] = [{ collection: 'tasks', kind: 'put', record: record as GanttTaskRecord }];
        if (start.kind === 'instant') commands.push({ at: start.at, edge: 'start', intent: 'bound', kind: 'set-task-date', task: { projectId: project.id, taskId: id } });
        const result = await this.submit(commands);
        if (result && (result.status === 'committed' || result.status === 'noop')) {
            this.context.actions.select([{ projectId: project.id, taskId: id }]);
            this.moveOn();
            this.fieldState.set(undefined);
        }
        return result;
    }
}
