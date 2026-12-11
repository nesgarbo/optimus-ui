import { computed, Directive, inject, signal, type Signal } from '@angular/core';
import type { GanttCommand, GanttDependencyFormDraft, GanttDependencyRecord, GanttLag, GanttLagCalendar, GanttReadonly, GanttTaskRecord, GanttTaskRef, GanttTransactionResult } from '@openng/optimus-ui/types/gantt';
import { DECIMAL_ONE, decimalDivide, formatDecimal, parseDecimal } from './core/decimal';
import { GANTT_EDITOR_CONTEXT } from './gantt-context';
import { GanttFormModel } from './gantt-form';

/** One link of the edited task: the dependency, whether the other task precedes or follows it, and that task. */
export type GanttDependencyLink = { readonly dependency: GanttReadonly<GanttDependencyRecord>; readonly direction: 'predecessor' | 'successor'; readonly other: GanttTaskRef };

const RELATIONSHIPS: readonly GanttDependencyRecord['type'][] = ['FS', 'SS', 'FF', 'SF'];
const LAG_UNITS: readonly GanttDependencyFormDraft['lagUnit'][] = ['hours', 'minutes', 'percent'];

const blankDraft = (): GanttDependencyFormDraft => ({ calendar: 'successor', lag: { hours: '', minutes: '', percent: '' }, lagUnit: 'hours', predecessor: '', relationship: 'FS' });

/**
 * Dependency editor state and commands for the edited task. Extend it inside `p-gantt-editor`.
 *
 * Changes apply immediately: `create` links the drafted predecessor through the root action (so a `linkCreate` veto applies) and `remove` deletes a link. Neither waits for the
 * task editor's own save.
 *
 * @group Models
 */
@Directive()
export class GanttDependencyEditorModel extends GanttFormModel {
    private readonly editorContext = inject(GANTT_EDITOR_CONTEXT, { optional: true });

    private readonly draftState = signal<GanttDependencyFormDraft>(blankDraft());
    private readonly addingState = signal(false);

    /** Task being edited, or null while no task is open. */
    readonly activeTask: Signal<GanttReadonly<GanttTaskRecord> | null> = computed(() => {
        const task = this.editorContext?.task() ?? null;
        if (task) return this.context.snapshot().model.tasks.find((record) => record.projectId === task.projectId && record.id === task.id) ?? task;
        const ref = this.context.selection()[0];
        return (ref && this.context.snapshot().model.tasks.find((record) => record.projectId === ref.projectId && record.id === ref.taskId)) ?? null;
    });
    /** Whether the add-dependency form is open. */
    readonly adding: Signal<boolean> = this.addingState.asReadonly();
    /** New dependency fields as the user entered them. */
    readonly draft: Signal<GanttDependencyFormDraft> = this.draftState.asReadonly();
    /** Relationship types a dependency can use. */
    readonly relationships: readonly GanttDependencyRecord['type'][] = RELATIONSHIPS;
    /** Lag units the form accepts. */
    readonly lagUnits: readonly GanttDependencyFormDraft['lagUnit'][] = LAG_UNITS;
    /** Calendars a lag can use by name. Add your own options for the successor, predecessor and project calendars. */
    readonly calendars: Signal<readonly { id: string; name: string }[]> = computed(() => this.context.snapshot().model.calendars.map(({ id, name }) => ({ id, name })));
    /** Dependencies that start or end at the edited task. */
    readonly links: Signal<readonly GanttDependencyLink[]> = computed(() => {
        const task = this.activeTask();
        if (!task) return [];
        const out: GanttDependencyLink[] = [];
        for (const dependency of this.context.snapshot().model.dependencies) {
            if (dependency.to.projectId === task.projectId && dependency.to.taskId === task.id) out.push({ dependency, direction: 'predecessor', other: { projectId: dependency.from.projectId, taskId: dependency.from.taskId } });
            else if (dependency.from.projectId === task.projectId && dependency.from.taskId === task.id) out.push({ dependency, direction: 'successor', other: { projectId: dependency.to.projectId, taskId: dependency.to.taskId } });
        }
        return out;
    });
    /** Candidate predecessors in the edited task's project. New links never start or end at a summary, so this list leaves summaries out and is empty while a summary is edited. */
    readonly tasks: Signal<readonly GanttReadonly<GanttTaskRecord>[]> = computed(() => {
        const task = this.activeTask();
        if (!task || task.kind === 'summary') return [];
        return this.context.snapshot().model.tasks.filter((record) => record.projectId === task.projectId && record.id !== task.id && record.kind !== 'summary');
    });

    /** Sets one new-dependency field. */
    set<K extends 'calendar' | 'predecessor' | 'lagUnit' | 'relationship'>(field: K, value: GanttDependencyFormDraft[K]): void {
        this.draftState.update((draft) => ({ ...draft, [field]: value }));
        if (this.issues().length) this.setIssues([]);
    }

    /** Sets the lag entry of the current lag unit. */
    setLag(value: string): void {
        this.draftState.update((draft) => ({ ...draft, lag: { ...draft.lag, [draft.lagUnit]: value } }));
        if (this.issues().length) this.setIssues([]);
    }

    /** Opens or closes the add-dependency form and clears its issues. */
    setAdding(open: boolean): void {
        this.addingState.set(open);
        this.setIssues([]);
        if (!open) this.draftState.set(blankDraft());
    }

    /**
     * Creates the drafted dependency through the root action with the native event, so a synchronous `linkCreate` veto applies. A self link, a summary end or a pair that is already linked
     * resolves null with a field message, and a link the plan rejects, such as a cycle, resolves rejected before `linkCreate` fires. Resolves null when nothing was submitted or the editor
     * moved on.
     */
    async create(event: MouseEvent | KeyboardEvent): Promise<GanttTransactionResult | null> {
        if (!this.enabled()) return null;
        const task = this.activeTask();
        if (!task) return null;
        this.setIssues([]);
        const record = this.recordOf(task);
        if (record === null) return null;
        const startedFor = `${task.projectId}\u0000${task.id}`;
        const result = await this.transact(() => this.context.actions.createDependency(record, event));
        const now = this.activeTask();
        if (!result || !now || `${now.projectId}\u0000${now.id}` !== startedFor) return null;
        if (result.status === 'committed') this.setAdding(false);
        return result;
    }

    /** Removes a dependency. Resolves null when the editor moved on. */
    async remove(record: GanttReadonly<GanttDependencyRecord>): Promise<GanttTransactionResult | null> {
        const task = this.activeTask();
        const startedFor = task ? `${task.projectId}\u0000${task.id}` : '';
        const commands: GanttCommand[] = [{ collection: 'dependencies', key: { id: record.id, kind: 'entity', projectId: record.projectId }, kind: 'remove' }];
        const result = await this.submit(commands);
        const now = this.activeTask();
        if (!result || (now ? `${now.projectId}\u0000${now.id}` : '') !== startedFor) return null;
        return result;
    }

    /** The name of a task of the plan, or its id. */
    taskName(ref: GanttTaskRef): string {
        return this.context.snapshot().model.tasks.find((record) => record.projectId === ref.projectId && record.id === ref.taskId)?.name ?? ref.taskId;
    }

    /** The name of the project that owns a task. */
    projectName(ref: GanttTaskRef): string {
        return this.context.snapshot().model.projects.find((project) => project.id === ref.projectId)?.name ?? ref.projectId;
    }

    /** The record of the drafted dependency, or `null` after the issues say what is wrong with it. */
    private recordOf(task: GanttReadonly<GanttTaskRecord>): GanttDependencyRecord | null {
        const draft = this.draftState();
        const text = this.text();
        const model = this.context.snapshot().model;
        const predecessor = model.tasks.find((record) => record.projectId === task.projectId && record.id === draft.predecessor);
        const fail = (message: string): null => {
            this.addIssue('invalid-input', message, 'dependency');
            return null;
        };
        if (!predecessor) return fail(text.invalidTaskSelection);
        if (predecessor.id === task.id) return fail(text.dependencySelfLink);
        if (predecessor.kind === 'summary' || task.kind === 'summary') return fail(text.dependencySummaryTarget);
        const from: GanttTaskRef = { projectId: predecessor.projectId, taskId: predecessor.id };
        const to: GanttTaskRef = { projectId: task.projectId, taskId: task.id };
        if (model.dependencies.some((dependency) => dependency.from.taskId === from.taskId && dependency.from.projectId === from.projectId && dependency.to.taskId === to.taskId && dependency.to.projectId === to.projectId))
            return fail(text.tasksAlreadyLinked);
        const lag = this.lagOf(draft);
        if (lag === null) return null;
        const taken = new Set(model.dependencies.filter((dependency) => dependency.projectId === to.projectId).map(({ id }) => id));
        let id = `${from.taskId}-to-${to.taskId}`;
        for (let index = 2; taken.has(id); index++) id = `${from.taskId}-to-${to.taskId}-${index}`;
        return { from, id, lag, projectId: to.projectId, to, type: draft.relationship };
    }

    private calendarOf(draft: GanttDependencyFormDraft): GanttLagCalendar {
        if (draft.calendar.startsWith('named:')) return { calendarId: draft.calendar.slice('named:'.length), kind: 'named' };
        return { kind: draft.calendar as 'successor' | 'predecessor' | 'project' };
    }

    /** The lag of the draft: a signed duration in hours or minutes, or a signed ratio of the predecessor's working duration. */
    private lagOf(draft: GanttDependencyFormDraft): GanttLag | null {
        const calendar = this.calendarOf(draft);
        const entry = draft.lag[draft.lagUnit].trim().replace(/,/g, '.');
        if (entry === '') return { calendar, kind: 'duration', sign: 1, value: { basis: 'working', unit: 'second', value: '0' } };
        const parsed = parseDecimal(entry.replace(/^\+/, '').replace(/^(-?)\./, '$10.'));
        if (parsed === null) {
            this.addIssue('invalid-input', this.text().invalidDecimal, 'lag');
            return null;
        }
        const sign = parsed < 0n ? -1 : 1;
        const magnitude = formatDecimal(parsed < 0n ? -parsed : parsed);
        if (draft.lagUnit === 'percent') return { basis: 'predecessor-working-duration', calendar, kind: 'ratio', ratio: formatDecimal(decimalDivide(parsed, 100n * DECIMAL_ONE)) };
        return { calendar, kind: 'duration', sign, value: { basis: 'working', unit: draft.lagUnit === 'hours' ? 'hour' : 'minute', value: magnitude } };
    }
}
