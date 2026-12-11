import { computed, Directive, effect, inject, signal, untracked, type Signal } from '@angular/core';
import type { GanttCivilChoice, GanttCommand, GanttDiagnostic, GanttFormField, GanttInstant, GanttProjectRecord, GanttReadonly, GanttText, GanttTransactionResult, GanttZone } from '@openng/optimus-ui/types/gantt';
import { diagnostic } from './core/diagnostics';
import { GANTT_ROOT } from './gantt-context';
import { civilOptions, fieldOfDiagnostic, messageOf, type GanttCivilChoices } from './gantt-form-logic';

let formCounter = 0;

/** A unique id for the DOM ids of a form (`gantt-form-error-<id>`); a UUID where the platform has one, a counter otherwise (server rendering). */
export function ganttFormUid(): string {
    const crypto = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
    return typeof crypto?.randomUUID === 'function' ? crypto.randomUUID() : `form-${++formCounter}`;
}

/**
 * Shared submission state of the Gantt form models. Extend a concrete model inside a Gantt root.
 *
 * Every model reads the nearest root: its text (field labels and messages), its display zone (the zone of the dates the user types) and its actions (the save path). A model keeps
 * its draft in signals, validates it before it submits, sends one transaction through `actions.execute`, and keeps the diagnostics of a rejected one in `issues`.
 *
 * @group Models
 */
@Directive()
export abstract class GanttFormModel {
    protected readonly root = inject(GANTT_ROOT);
    protected readonly context = this.root.context;

    /** The civil entries whose instant the user chose (a time that a daylight-saving change skips or repeats). */
    private readonly civil = signal<GanttCivilChoices>({});
    private readonly busyState = signal(false);
    private readonly pendingState = signal(false);
    private readonly issueState = signal<readonly GanttDiagnostic[]>([]);
    private readonly zoneState = signal<GanttZone>(this.context.displayZone());
    /** Counts the submissions: a result that arrives after a newer one (or after `moveOn`) belongs to a draft the user left. */
    private generation = 0;

    /** True from a submission until its terminal outcome. */
    readonly busy: Signal<boolean> = this.busyState.asReadonly();
    /** True while a controlled store holds the submitted transaction. */
    readonly pending: Signal<boolean> = this.pendingState.asReadonly();
    /** True when the form can submit: not busy, and the root allows edits. */
    readonly enabled: Signal<boolean> = computed(() => !this.busyState() && !this.root.readOnly());
    /** Unique id for the element that lists `messages`. */
    readonly errorId = `gantt-form-error-${ganttFormUid()}`;
    /** Diagnostics of the last submission or field check. They reset when the root actions change. */
    readonly issues: Signal<readonly GanttDiagnostic[]> = this.issueState.asReadonly();
    /** Readable messages for `issues`, built from the root text. */
    readonly messages: Signal<readonly string[]> = computed(() => {
        const text = this.context.text();
        return this.issueState().map((item) => messageOf(item, text));
    });
    /** Resolved root text for field labels and messages. */
    readonly text: Signal<Readonly<GanttText>> = this.context.text;
    /** Zone of entered dates: the root display zone when the draft opened. */
    readonly zone: Signal<GanttZone> = this.zoneState.asReadonly();

    constructor() {
        // The issues describe a transaction against one store: another store or a replaced document makes them stale.
        effect(() => {
            this.context.store();
            untracked(() => this.issueState.set([]));
        });
    }

    /** Chooses which instant the entry at `path` means. Editing that entry clears the choice. */
    chooseCivil(path: string, choice: GanttCivilChoice): void {
        this.civil.update((choices) => ({ ...choices, [path]: choice }));
    }

    /** The instants a date entry can mean when its wall time falls in a daylight-saving gap or overlap, earlier first. Empty otherwise. `path` is the draft path, such as `'start'` or `'actual.segments.0.range.end'`. */
    civilChoices(path: string): readonly { at: GanttInstant; choice: GanttCivilChoice; selected: boolean }[] {
        return civilOptions(this.entryAt(path), this.zoneState(), this.civil()[path]);
    }

    /** The form field a diagnostic points at, or null. */
    fieldOf(item: GanttDiagnostic): GanttFormField | null {
        return fieldOfDiagnostic(item);
    }

    /** Whether a current issue points at `field`. */
    invalid(field: GanttFormField): boolean {
        return this.issueState().some((item) => fieldOfDiagnostic(item) === field);
    }

    /** The text of the date entry at a draft path. A model with date entries overrides it. */
    protected entryAt(_path: string): string {
        return '';
    }

    /** The choice made for the entry at `path`. */
    protected choiceAt(path: string): GanttCivilChoice | undefined {
        return this.civil()[path];
    }

    /** Editing an entry clears the choice made for it. */
    protected clearCivil(path: string): void {
        if (this.civil()[path] === undefined) return;
        this.civil.update(({ [path]: _dropped, ...rest }) => rest);
    }

    /** Forgets every choice (a new draft). */
    protected resetCivil(): void {
        this.civil.set({});
    }

    /** Pins the zone of the entries to the root display zone of this moment: a draft that opens does it. */
    protected pinZone(): void {
        this.zoneState.set(this.context.displayZone());
    }

    /** Replaces the issues. */
    protected setIssues(issues: readonly GanttDiagnostic[]): void {
        this.issueState.set(issues);
    }

    /** Adds one issue of this form (a field check that failed before any transaction). */
    protected addIssue(code: string, message: string, path: string): GanttDiagnostic {
        const item = diagnostic(code, message, { path: `$.draft.${path}` });
        this.issueState.update((issues) => [...issues, item]);
        return item;
    }

    /** The project the plan shows: the active project of the root, from the accepted model. */
    protected activeProject(): GanttReadonly<GanttProjectRecord> | undefined {
        const model = this.context.snapshot().model;
        const id = this.root.projectId();
        return model.projects.find((project) => project.id === id) ?? (model.projects.length === 1 ? model.projects[0] : undefined);
    }

    /** Marks the draft as left: a submission still in flight resolves stale. */
    protected moveOn(): void {
        this.generation++;
        this.busyState.set(false);
        this.pendingState.set(false);
    }

    /**
     * Sends one transaction through the root actions and waits for its terminal outcome (a controlled store holds it `pending` until the host answers). The result is `null` when the
     * draft moved on while the transaction ran. A rejected or stale transaction leaves its diagnostics in `issues`.
     */
    protected submit(commands: readonly GanttCommand[], options?: { calculationPolicy?: 'require-feasible' | 'allow-conflicted'; id?: string }): Promise<GanttTransactionResult | null> {
        return this.transact(() => this.context.actions.execute(commands, { ...options, origin: { kind: 'user' } }));
    }

    /** Runs any action that resolves a transaction result (`createDependency`, `linkTasks`...) with the same busy, pending and issue handling as `submit`. */
    protected async transact(run: () => Promise<GanttTransactionResult>): Promise<GanttTransactionResult | null> {
        if (!this.enabled()) return null;
        const generation = ++this.generation;
        this.busyState.set(true);
        this.issueState.set([]);
        try {
            let result = await run();
            if (result.status === 'pending') {
                this.pendingState.set(true);
                const settled = await this.context.actions.settled(result);
                result = settled ?? result;
            }
            if (generation !== this.generation) return null;
            if (result.status === 'rejected' || result.status === 'stale') this.issueState.set(result.diagnostics);
            return result;
        } finally {
            if (generation === this.generation) {
                this.busyState.set(false);
                this.pendingState.set(false);
            }
        }
    }
}
