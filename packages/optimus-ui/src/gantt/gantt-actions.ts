import type {
    GanttActions,
    GanttColumn,
    GanttCommand,
    GanttDependencyRecord,
    GanttDiagnostic,
    GanttExportContext,
    GanttId,
    GanttLinkCreateEvent,
    GanttOrigin,
    GanttProjection,
    GanttReadonly,
    GanttResult,
    GanttSnapshot,
    GanttStore,
    GanttText,
    GanttTaskRef,
    GanttTransaction,
    GanttTransactionResult,
    GanttView
} from '@openng/optimus-ui/types/gantt';
import { diagnostic, fail, ok } from './core/diagnostics';
import type { GanttRow } from './gantt-context';
import { deleteSubtreeCommands, duplicateSubtreeCommands, finishToStart, indentCommands, insertTaskCommands, linkBetween, linkable, newGanttId, outdentCommands, removeDependencyCommand, topTargets } from './gantt-commands';
import { sameTask, taskKey } from './gantt-rows';

/** What the actions need of the root that owns them. */
export interface GanttActionsHost {
    announce(message: string): void;
    closeEditor(): void;
    columns(): readonly GanttReadonly<GanttColumn>[];
    emitLinkCreate(event: GanttLinkCreateEvent): void;
    exportContext(): GanttResult<GanttReadonly<GanttExportContext>>;
    expandedKeys(): ReadonlySet<string> | undefined;
    locale(): string;
    openEditor(task: GanttTaskRef): void;
    projectId(): string;
    projection(): GanttReadonly<GanttProjection>;
    readOnly(): boolean;
    report(diagnostics: readonly GanttDiagnostic[]): void;
    revealTask(task: GanttTaskRef): void;
    rows(): readonly GanttRow[];
    selection(): readonly GanttTaskRef[];
    setExpanded(tasks: readonly GanttTaskRef[]): void;
    setProjection(value: GanttProjection): void;
    setSelection(tasks: readonly GanttTaskRef[]): void;
    setView(view: GanttView): void;
    snapshot(): GanttReadonly<GanttSnapshot>;
    store(): GanttStore | null;
    subscribeCommits(listener: (transactionId: string) => void): () => void;
    text(): Readonly<GanttText>;
    view(): GanttView;
    visible(): ReadonlySet<string>;
}

/** The native event a gesture carries into `linkCreate`. */
type NativeEvent = GanttLinkCreateEvent['jsEvent'];

/** The authoring helpers the toolbar, the row action keys and the copied widgets run; each commits one transaction. */
export interface GanttAuthoring {
    addSummary(before?: GanttTaskRef | null): Promise<GanttTransactionResult>;
    deleteSubtrees(tasks?: readonly GanttTaskRef[]): Promise<GanttTransactionResult>;
    duplicateSubtrees(tasks?: readonly GanttTaskRef[]): Promise<GanttTransactionResult>;
    indent(tasks?: readonly GanttTaskRef[]): Promise<GanttTransactionResult>;
    insertTask(before?: GanttTaskRef | null): Promise<GanttTransactionResult>;
    outdent(tasks?: readonly GanttTaskRef[]): Promise<GanttTransactionResult>;
}

const STORE_NOT_READY = 'store-unavailable';

/** The version context of a root with no source yet. */
const NO_CONTEXT: GanttTransactionResult['context'] = Object.freeze({ documentId: '', editRevision: 0, editVersion: 1 as const, settingsRevision: 0 });

/** The actions of one root: a plain class (no Angular), so it runs under vitest against a real Store. */
export class GanttActionsImpl implements GanttActions, GanttAuthoring {
    constructor(private readonly host: GanttActionsHost) {}

    // ---- helpers ------------------------------------------------------------------------------------------------------------

    private format(count: number): string {
        try {
            return new Intl.NumberFormat(this.host.locale()).format(count);
        } catch {
            return String(count);
        }
    }

    private refused(code: string, message: string, id: string = newGanttId()): GanttTransactionResult {
        const store = this.host.store();
        const context = store ? store.getVersionContext() : NO_CONTEXT;
        const diagnostics = [diagnostic(code, message, { category: 'conflict' })];
        this.host.report(diagnostics);
        return { context, diagnostics, status: 'rejected', transactionId: id };
    }

    private noop(message: string, id: string = newGanttId()): GanttTransactionResult {
        const store = this.host.store();
        const context = store ? store.getVersionContext() : NO_CONTEXT;
        this.host.announce(message);
        return { context, diagnostics: [diagnostic('noop', message, { category: 'conflict', severity: 'info' })], status: 'noop', transactionId: id };
    }

    private cancelled(message: string, id: string = newGanttId()): GanttTransactionResult {
        const store = this.host.store();
        const context = store ? store.getVersionContext() : NO_CONTEXT;
        return { context, diagnostics: [diagnostic('transaction-vetoed', message, { category: 'conflict', severity: 'info' })], status: 'cancelled', transactionId: id };
    }

    private guard(): GanttResult<GanttStore> {
        const store = this.host.store();
        if (!store) return fail('invalid', [diagnostic(STORE_NOT_READY, this.host.text().invalidStore, { category: 'capability' })]);
        return ok(store);
    }

    /** Runs commands as one transaction on the root's store; a failure is reported through `operationError` and the live region. */
    private async run(commands: readonly GanttCommand[], options?: { calculationPolicy?: GanttTransaction['calculationPolicy']; id?: GanttId; origin?: GanttOrigin }): Promise<GanttTransactionResult> {
        const text = this.host.text();
        if (this.host.readOnly()) return this.refused('read-only', text.readOnlyPlan, options?.id);
        const guard = this.guard();
        if (!guard.ok) return this.refused(STORE_NOT_READY, text.invalidStore, options?.id);
        const store = guard.value;
        const transaction: GanttTransaction = {
            base: store.getVersionContext(),
            commands,
            id: options?.id ?? newGanttId(),
            origin: options?.origin ?? { kind: 'user' }
        };
        if (options?.calculationPolicy) transaction.calculationPolicy = options.calculationPolicy;
        const result = await store.transact(transaction);
        this.afterTransaction(result);
        return result;
    }

    private afterTransaction(result: GanttTransactionResult): void {
        if (result.status === 'rejected' || result.status === 'stale') {
            const blocking = result.diagnostics.filter((item) => item.severity === 'error' || item.severity === 'fatal');
            const shown = blocking.length > 0 ? blocking : result.diagnostics;
            this.host.report(shown);
            const message = shown[0]?.message;
            this.host.announce(message ? this.host.text().formatTaskChangeFailure(message) : this.host.text().taskChangeRejected);
        }
    }

    /** The targets of a row action: the selection when it holds the focused task, else the focused task; hidden tasks are skipped. */
    private targets(tasks?: readonly GanttTaskRef[]): { skipped: number; targets: GanttTaskRef[] } {
        const visible = this.host.visible();
        const wanted = tasks ?? this.host.selection();
        const shown = wanted.filter((task) => visible.has(taskKey(task)));
        return { skipped: wanted.length - shown.length, targets: shown };
    }

    private skippedNote(skipped: number): void {
        if (skipped > 0) this.host.announce(this.host.text().formatSkippedHiddenTasks(skipped, this.format(skipped)));
    }

    // ---- GanttActions -------------------------------------------------------------------------------------------------------

    captureExportContext = (): GanttResult<GanttReadonly<GanttExportContext>> => this.host.exportContext();

    closeEditor = (): GanttResult<void> => {
        this.host.closeEditor();
        return ok(undefined);
    };

    createDependency = async (dependency: GanttDependencyRecord, jsEvent: NativeEvent): Promise<GanttTransactionResult> => {
        const store = this.host.store();
        if (!store) return this.refused(STORE_NOT_READY, this.host.text().invalidStore);
        if (this.host.readOnly()) return this.refused('read-only', this.host.text().readOnlyPlan);
        if (!this.emitLinkCreate(dependency, jsEvent)) return this.cancelled(this.host.text().dependencyDeclined);
        return this.run([{ collection: 'dependencies', kind: 'put', record: dependency }]);
    };

    edit = (task: GanttTaskRef): GanttResult<void> => {
        const text = this.host.text();
        if (this.host.readOnly()) return this.failure('read-only', text.readOnlyPlan);
        if (!this.host.snapshot().model.tasks.some((candidate) => candidate.id === task.taskId && candidate.projectId === task.projectId)) return this.failure('unknown-task', text.taskOutsideProject);
        this.host.openEditor(task);
        return ok(undefined);
    };

    execute = (commands: readonly GanttCommand[], options?: { calculationPolicy?: 'require-feasible' | 'allow-conflicted'; id?: GanttId; origin?: GanttOrigin }): Promise<GanttTransactionResult> => this.run(commands, options);

    getAvailability = (actionId: string): { diagnostics: readonly GanttDiagnostic[]; enabled: boolean } => {
        const text = this.host.text();
        const snapshot = this.host.snapshot();
        const no = (message: string, code = 'unavailable') => ({ diagnostics: [diagnostic(code, message, { category: 'capability', severity: 'info' })], enabled: false });
        const yes = { diagnostics: [] as GanttDiagnostic[], enabled: true };
        if (!this.host.store()) return no(text.invalidStore, STORE_NOT_READY);
        const readOnlyAllowed = actionId === 'copy-cells' || actionId === 'view';
        if (this.host.readOnly() && !readOnlyAllowed) return no(text.readOnlyPlan, 'read-only');
        const { targets } = this.targets();
        switch (actionId) {
            case 'undo':
                return snapshot.canUndo ? yes : no(text.undo);
            case 'redo':
                return snapshot.canRedo ? yes : no(text.redo);
            case 'link-tasks':
                return targets.filter((task) => linkable(snapshot.model, task)).length >= 2 ? yes : no(text.linkNeedsTwoTasks);
            case 'unlink-tasks':
                return targets.length >= 1 ? yes : no(text.noLinksToRemove);
            case 'edit':
                return this.host.selection().length >= 1 ? yes : no(text.invalidTaskSelection);
            case 'indent':
            case 'outdent':
            case 'duplicate-subtree':
            case 'delete-subtree':
                return targets.length >= 1 ? yes : no(text.invalidTaskSelection);
            default:
                return yes;
        }
    };

    linkTasks = async (tasks: readonly GanttTaskRef[], jsEvent: NativeEvent): Promise<GanttTransactionResult> => {
        const text = this.host.text();
        const store = this.host.store();
        if (!store) return this.refused(STORE_NOT_READY, text.invalidStore);
        if (this.host.readOnly()) return this.refused('read-only', text.readOnlyPlan);
        const model = this.host.snapshot().model;
        const { skipped, targets } = this.targets(tasks);
        this.skippedNote(skipped);
        const candidates = targets.filter((task) => linkable(model, task));
        if (candidates.length < 2) return this.noop(text.linkNeedsTwoTasks);
        const records: GanttDependencyRecord[] = [];
        for (let index = 0; index + 1 < candidates.length; index += 1) {
            const from = candidates[index];
            const to = candidates[index + 1];
            if (from.projectId !== to.projectId || sameTask(from, to)) continue;
            if (linkBetween(model, from, to) || records.some((record) => sameTask(record.from, from) && sameTask(record.to, to))) continue;
            records.push(finishToStart(from, to));
        }
        if (records.length === 0) return this.noop(text.tasksAlreadyLinked);
        for (const record of records) if (!this.emitLinkCreate(record, jsEvent)) return this.cancelled(text.dependencyDeclined);
        const result = await this.run(records.map((record) => ({ collection: 'dependencies' as const, kind: 'put' as const, record })));
        if (result.status === 'committed' || result.status === 'pending') this.host.announce(text.formatLinksCreated(records.length, this.format(records.length)));
        return result;
    };

    private emitLinkCreate(dependency: GanttDependencyRecord, jsEvent: NativeEvent): boolean {
        const store = this.host.store();
        let prevented = false;
        const event: GanttLinkCreateEvent = {
            context: store ? store.getVersionContext() : NO_CONTEXT,
            defaultPrevented: false,
            dependency,
            jsEvent,
            preventDefault: () => {
                prevented = true;
                event.defaultPrevented = true;
            },
            view: this.host.view()
        };
        this.host.emitLinkCreate(event);
        return !prevented;
    }

    redo = async (): Promise<GanttTransactionResult> => this.history('redo');
    undo = async (): Promise<GanttTransactionResult> => this.history('undo');

    private async history(direction: 'undo' | 'redo'): Promise<GanttTransactionResult> {
        const store = this.host.store();
        if (!store) return this.refused(STORE_NOT_READY, this.host.text().invalidStore);
        if (this.host.readOnly()) return this.refused('read-only', this.host.text().readOnlyPlan);
        const id = newGanttId();
        const result = await (direction === 'undo' ? store.undo({ id }) : store.redo({ id }));
        this.afterTransaction(result);
        return result;
    }

    reveal = (task: GanttTaskRef): GanttResult<void> => {
        const text = this.host.text();
        if (task.projectId !== this.host.projectId()) return this.failure('outside-project', text.taskOutsideProject);
        if (!this.host.visible().has(taskKey(task))) return this.failure('not-visible', text.taskNotVisible);
        this.host.revealTask(task);
        return ok(undefined);
    };

    select = (tasks: readonly GanttTaskRef[]): GanttResult<void> => {
        const text = this.host.text();
        const model = this.host.snapshot().model;
        const known = new Set(model.tasks.map((task) => taskKey({ projectId: task.projectId, taskId: task.id })));
        if (tasks.some((task) => !known.has(taskKey(task)))) return this.failure('invalid-selection', text.formatInvalidTaskRefs('selection'));
        this.host.setSelection(tasks);
        return ok(undefined);
    };

    setExpanded = (tasks: readonly GanttTaskRef[]): GanttResult<void> => {
        const text = this.host.text();
        const model = this.host.snapshot().model;
        const known = new Set(model.tasks.map((task) => taskKey({ projectId: task.projectId, taskId: task.id })));
        if (tasks.some((task) => !known.has(taskKey(task)))) return this.failure('invalid-expanded', text.formatInvalidTaskRefs('expanded'));
        this.host.setExpanded(tasks);
        return ok(undefined);
    };

    setProjection = (value: GanttProjection): GanttResult<void> => {
        const problem = this.projectionProblem(value);
        if (problem) return this.failure('invalid-projection', this.host.text().formatInvalidProjection(problem));
        this.host.setProjection(value);
        return ok(undefined);
    };

    setView = (view: GanttView): GanttResult<void> => {
        if (view !== 'tasks' && view !== 'resources' && view !== 'assignments') return this.failure('invalid-view', this.host.text().invalidView);
        this.host.setView(view);
        return ok(undefined);
    };

    settled = (result: GanttTransactionResult, options?: { signal?: AbortSignal }): Promise<GanttTransactionResult | null> => {
        if (result.status !== 'pending') return Promise.resolve(result);
        return new Promise((resolve) => {
            let off: (() => void) | null = null;
            const done = (value: GanttTransactionResult | null): void => {
                off?.();
                options?.signal?.removeEventListener('abort', onAbort);
                resolve(value);
            };
            const onAbort = (): void => done(null);
            if (options?.signal?.aborted) return done(null);
            options?.signal?.addEventListener('abort', onAbort);
            off = this.host.subscribeCommits((transactionId) => {
                if (transactionId === result.transactionId) done({ ...result, diagnostics: [], status: 'committed' });
            });
        });
    };

    unlinkTasks = async (tasks: readonly GanttTaskRef[]): Promise<GanttTransactionResult> => {
        const text = this.host.text();
        const store = this.host.store();
        if (!store) return this.refused(STORE_NOT_READY, text.invalidStore);
        if (this.host.readOnly()) return this.refused('read-only', text.readOnlyPlan);
        const model = this.host.snapshot().model;
        const { skipped, targets } = this.targets(tasks);
        this.skippedNote(skipped);
        const keys = new Set(targets.map(taskKey));
        const doomed: GanttDependencyRecord[] = (model.dependencies as readonly GanttDependencyRecord[]).filter((dependency) =>
            targets.length === 1 ? keys.has(taskKey(dependency.from)) || keys.has(taskKey(dependency.to)) : keys.has(taskKey(dependency.from)) && keys.has(taskKey(dependency.to))
        );
        if (doomed.length === 0) return this.noop(text.noLinksToRemove);
        const result = await this.run(doomed.map(removeDependencyCommand));
        if (result.status === 'committed' || result.status === 'pending') this.host.announce(text.formatLinksRemoved(doomed.length, this.format(doomed.length)));
        return result;
    };

    // ---- authoring ----------------------------------------------------------------------------------------------------------

    insertTask = async (before?: GanttTaskRef | null): Promise<GanttTransactionResult> => this.insert(before ?? null, 'task');
    addSummary = async (before?: GanttTaskRef | null): Promise<GanttTransactionResult> => this.insert(before ?? null, 'summary');

    private async insert(before: GanttTaskRef | null, kind: 'task' | 'summary'): Promise<GanttTransactionResult> {
        const text = this.host.text();
        const model = this.host.snapshot().model;
        const { commands, ref } = insertTaskCommands(model, { before, kind, name: text.newTask, projectId: this.host.projectId() });
        const result = await this.run(commands);
        if (result.status === 'committed') {
            this.host.setSelection([ref]);
            this.host.revealTask(ref);
            if (before) this.host.openEditor(ref);
        }
        return result;
    }

    indent = async (tasks?: readonly GanttTaskRef[]): Promise<GanttTransactionResult> => {
        const text = this.host.text();
        const { skipped, targets } = this.targets(tasks);
        this.skippedNote(skipped);
        const { commands, moved } = indentCommands(this.host.snapshot().model, targets);
        if (moved.length === 0) return this.noop(text.invalidOutlineDestination);
        const result = await this.run(commands);
        if (result.status === 'committed') this.host.announce(text.formatIndentedTasks(moved.length, this.format(moved.length)));
        return result;
    };

    outdent = async (tasks?: readonly GanttTaskRef[]): Promise<GanttTransactionResult> => {
        const text = this.host.text();
        const { skipped, targets } = this.targets(tasks);
        this.skippedNote(skipped);
        const { commands, moved } = outdentCommands(this.host.snapshot().model, targets);
        if (moved.length === 0) return this.noop(text.invalidOutlineDestination);
        const result = await this.run(commands);
        if (result.status === 'committed') this.host.announce(text.formatOutdentedTasks(moved.length, this.format(moved.length)));
        return result;
    };

    deleteSubtrees = async (tasks?: readonly GanttTaskRef[]): Promise<GanttTransactionResult> => {
        const text = this.host.text();
        const { skipped, targets } = this.targets(tasks);
        this.skippedNote(skipped);
        const { commands, count } = deleteSubtreeCommands(this.host.snapshot().model, targets);
        if (count === 0) return this.noop(text.invalidTaskSelection);
        const result = await this.run(commands);
        if (result.status === 'committed') {
            this.host.announce(text.formatDeletedTasks(count, this.format(count)));
            const gone = new Set(topTargets(this.host.snapshot().model, targets).map(taskKey));
            this.host.setSelection(this.host.selection().filter((task) => !gone.has(taskKey(task))));
        }
        return result;
    };

    duplicateSubtrees = async (tasks?: readonly GanttTaskRef[]): Promise<GanttTransactionResult> => {
        const text = this.host.text();
        const { skipped, targets } = this.targets(tasks);
        this.skippedNote(skipped);
        const { commands, created } = duplicateSubtreeCommands(this.host.snapshot().model, targets);
        if (created.length === 0) return this.noop(text.invalidTaskSelection);
        const result = await this.run(commands);
        if (result.status === 'committed') this.host.setSelection(created);
        return result;
    };

    // ---- validation ---------------------------------------------------------------------------------------------------------

    private failure(code: string, message: string): GanttResult<void> {
        const diagnostics = [diagnostic(code, message, { category: 'capability', severity: 'warning' })];
        this.host.report(diagnostics);
        return fail('invalid', diagnostics);
    }

    /** Why a projection is invalid (an unknown column ID, repeated or negative orders, a width that is not positive and finite), or `null`. */
    projectionProblem(value: GanttReadonly<GanttProjection>): string | null {
        const known = new Map(this.host.columns().map((column) => [column.id, column]));
        const orders = new Set<number>();
        for (const entry of value.columns) {
            const column = known.get(entry.id);
            if (!column) return `unknown column "${entry.id}"`;
            if (!Number.isInteger(entry.order) || entry.order < 0 || orders.has(entry.order)) return `invalid order for "${entry.id}"`;
            orders.add(entry.order);
            if (entry.width !== undefined && (!Number.isFinite(entry.width) || entry.width <= 0 || entry.width < (column.minWidth ?? 0))) return `invalid width for "${entry.id}"`;
        }
        for (const rule of value.sort) if (!known.has(rule.columnId)) return `unknown column "${rule.columnId}"`;
        for (const id of value.groupBy) if (!known.has(id)) return `unknown column "${id}"`;
        return null;
    }
}
