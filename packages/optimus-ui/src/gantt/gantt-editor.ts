import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, Directive, effect, ElementRef, inject, Injector, input, linkedSignal, signal, TemplateRef, untracked } from '@angular/core';
import type { GanttDiagnostic, GanttEditorContext, GanttEditorDef as GanttEditorDefContract, GanttEditorTemplateContext, GanttReadonly, GanttResult, GanttTaskRecord, GanttTaskRef, GanttTransactionResult } from '@openng/optimus-ui/types/gantt';
import { diagnostic, fail, ok } from './core/diagnostics';
import { GANTT_EDITOR_CONTEXT, GANTT_ROOT, type GanttDefinition } from './gantt-context';

/** The fields of an exact editor definition, in the order the editor renders them. */
export const GANTT_EDITOR_FIELDS = ['name', 'dates', 'effort', 'dependencies', 'assignments', 'actuals', 'constraints'] as const;

type EditorField = (typeof GANTT_EDITOR_FIELDS)[number];

/**
 * Native editor content, selected by field (`name`, `dates`, `effort`, `dependencies`, `assignments`, `actuals`, `constraints`); without a field it is the fallback. Declare it inside
 * `<p-gantt-editor>`: `<ng-container *pGanttEditorDef="'name'; let editor">...</ng-container>`. The editor renders the exact sections you supply in field order, else the fallback, else its
 * own form. A child component can inject `GANTT_EDITOR_CONTEXT` for the same data as signals. The last declaration wins among equals.
 *
 * @group Components
 */
@Directive({
    selector: '[pGanttEditorDef]',
    standalone: true
})
export class GanttEditorDef implements GanttDefinition, Pick<GanttEditorDefContract, 'template'> {
    /**
     * Primary structural selector.
     * @group Props
     */
    readonly pGanttEditorDef = input<EditorField | '' | null>(null);
    /**
     * Current typed structural template.
     */
    readonly template = inject<TemplateRef<GanttEditorTemplateContext>>(TemplateRef);

    private readonly root = inject(GANTT_ROOT);

    constructor() {
        const remove = this.root.defs.register('editor', this);
        inject(DestroyRef).onDestroy(remove);
    }

    /** The selector key now: the editor field, or the fallback. */
    key(): string | null | undefined {
        return this.pGanttEditorDef();
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    static ngTemplateContextGuard(_directive: GanttEditorDef, _context: unknown): _context is GanttEditorTemplateContext {
        return true;
    }
}

const refKey = (ref: GanttTaskRef | null): string => (ref ? `${ref.projectId}\u0000${ref.taskId}` : '');

/**
 * One explicit task draft, retained after rejected transactions. It is empty (and hidden) until a task is open: `actions.edit(taskRef)`, or the `task` input.
 *
 * @group Components
 */
@Component({
    selector: 'p-gantt-editor',
    standalone: true,
    imports: [NgTemplateOutlet],
    template: `
        @if (box(); as current) {
            @if (sections().length) {
                @for (section of sections(); track section.definition) {
                    <ng-container *ngTemplateOutlet="section.definition.template; context: current.template; injector: current.injector" />
                }
            } @else {
                <section [attr.aria-label]="text().editTask">
                    <form [class]="cx('nativeForm')" novalidate (submit)="submitNative($event)">
                        <label>
                            <span>{{ text().name }}</span>
                            <input
                                type="text"
                                name="name"
                                data-gantt-editor-name
                                [value]="current.context.draft().name"
                                [disabled]="busy()"
                                [attr.aria-invalid]="diagnostics().length ? 'true' : null"
                                [attr.aria-describedby]="diagnostics().length ? errorId : null"
                                (input)="current.context.setName($any($event.target).value)"
                            />
                        </label>
                        <div [id]="errorId" role="status" aria-live="polite">
                            @for (message of messages(); track $index) {
                                <p>{{ message }}</p>
                            }
                        </div>
                        <div>
                            <button type="button" [disabled]="busy()" (click)="current.context.cancel()">{{ text().cancel }}</button>
                            <button type="submit" [disabled]="busy() || readOnly()">{{ text().save }}</button>
                        </div>
                    </form>
                </section>
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { '[class]': 'cx("editor")' }
})
export class GanttEditor {
    /**
     * Explicit nonnull task controls the open editor; null follows the session.
     * @group Props
     */
    readonly task = input<GanttTaskRef | null>(null);

    private readonly gantt = inject(GANTT_ROOT);
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly parent = inject(Injector);

    protected readonly text = this.gantt.context.text;
    protected readonly readOnly = this.gantt.readOnly;
    protected readonly errorId = `${this.gantt.uid}-editor-error`;

    private readonly issueState = signal<readonly GanttDiagnostic[]>([]);
    private readonly busyState = signal(false);
    /** Counts the opened drafts and submissions: a result that arrives after the editor moved on is stale. */
    private generation = 0;

    /** The task the editor is open for: the explicit `task` input, else the session. */
    private readonly ref = computed<GanttTaskRef | null>(() => this.task() ?? this.gantt.editor.task());
    private readonly refId = computed(() => refKey(this.ref()));
    /** The accepted record of the task, or null when it is closed or gone. */
    private readonly record = computed<GanttReadonly<GanttTaskRecord> | null>(() => {
        const ref = this.ref();
        if (!ref) return null;
        return this.gantt.context.snapshot().model.tasks.find((task) => task.projectId === ref.projectId && task.id === ref.taskId) ?? null;
    });
    /** The draft restarts from the accepted record whenever the edited task changes, and only then. */
    private readonly draftState = linkedSignal<string, GanttReadonly<GanttTaskRecord> | null>({
        source: this.refId,
        computation: () => untracked(this.record)
    });

    protected readonly diagnostics = this.issueState.asReadonly();
    protected readonly busy = this.busyState.asReadonly();
    protected readonly messages = computed(() => {
        const text = this.text();
        return this.issueState().map((item) => {
            try {
                return text.formatDiagnostic(item);
            } catch {
                return item.message;
            }
        });
    });

    /** The sections to stamp: the exact definitions in field order, else the fallback. Empty means the native form. */
    protected readonly sections = computed<readonly { field: EditorField | ''; definition: GanttDefinition }[]>(() => {
        const exact: { field: EditorField | ''; definition: GanttDefinition }[] = [];
        for (const field of GANTT_EDITOR_FIELDS) {
            const definition = this.gantt.defs.resolve('editor', field);
            if (definition && definition.key() === field) exact.push({ definition, field });
        }
        if (exact.length) return exact;
        const fallback = this.gantt.defs.resolve('editor', null);
        return fallback ? [{ definition: fallback, field: '' }] : [];
    });

    private lastRecord: GanttReadonly<GanttTaskRecord> | null = null;
    private readonly context: GanttEditorContext = {
        cancel: () => this.cancel(),
        diagnostics: this.issueState as GanttEditorContext['diagnostics'],
        draft: computed(() => (this.draftState() ?? this.record() ?? this.lastRecord)!),
        setDraft: (value) => this.setDraft(value),
        setName: (value) => this.setName(value),
        submit: () => this.submit(),
        // While the editor closes its content is still drawn once more: it keeps the last record instead of reading a task that is gone.
        task: computed(() => {
            const record = this.record();
            if (record) this.lastRecord = record;
            return (record ?? this.lastRecord)!;
        })
    };

    private readonly injector = Injector.create({ parent: this.parent, providers: [{ provide: GANTT_EDITOR_CONTEXT, useValue: this.context }] });

    constructor() {
        // Another task is another draft: what a submission still in flight returns no longer concerns it.
        effect(() => {
            this.refId();
            untracked(() => {
                this.generation++;
                this.issueState.set([]);
                this.busyState.set(false);
            });
        });
    }

    /** The context the stamped sections read, once a task is open. */
    protected readonly box = computed(() => {
        const record = this.record();
        if (!record || this.draftState() === null) return null;
        const draft = this.draftState()!;
        const diagnostics = this.issueState();
        const payload = { cancel: this.context.cancel, diagnostics, draft, setDraft: this.context.setDraft, setName: this.context.setName, submit: this.context.submit, task: record } as never;
        const template: GanttEditorTemplateContext = {
            $implicit: payload,
            cancel: this.context.cancel,
            context: payload,
            diagnostics,
            draft: draft as GanttReadonly<GanttTaskRecord>,
            setDraft: this.context.setDraft,
            setName: this.context.setName,
            submit: this.context.submit,
            task: record
        };
        return { context: this.context, injector: this.injector, template };
    });

    /** Mounted editor element. */
    get root(): HTMLElement | null {
        return this.host.nativeElement ?? null;
    }

    /** Focuses the first available native editor control. */
    focus(): GanttResult<void> {
        const el = this.host.nativeElement as HTMLElement | undefined;
        const target = el?.querySelector<HTMLElement>('input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])');
        if (!target) return fail('invalid', [diagnostic('editor-not-open', this.text().editorRequired, { category: 'capability', severity: 'warning' })]);
        target.focus();
        return ok(undefined);
    }

    protected cx(key: string): string | undefined {
        return this.gantt.cx(key);
    }

    protected submitNative(event: Event): void {
        event.preventDefault();
        void this.submit();
    }

    private cancel(): void {
        this.generation++;
        this.issueState.set([]);
        this.busyState.set(false);
        this.draftState.set(this.record());
        this.gantt.editor.close();
    }

    private setName(value: string): void {
        const draft = this.draftState();
        if (!draft) return;
        this.draftState.set({ ...draft, name: value });
        if (this.issueState().length) this.issueState.set([]);
    }

    private setDraft(value: GanttTaskRecord): GanttResult<void> {
        const record = this.record();
        if (!record || value.id !== record.id || value.projectId !== record.projectId) {
            return fail('invalid', [diagnostic('invalid-draft', this.text().editorRequired, { category: 'structure', path: '$.draft' })]);
        }
        this.draftState.set(value);
        if (this.issueState().length) this.issueState.set([]);
        return ok(undefined);
    }

    private async submit(): Promise<GanttTransactionResult> {
        const context = this.gantt.context;
        const ref = this.ref();
        const draft = this.draftState();
        if (!ref || !draft) return this.refused(diagnostic('editor-not-open', this.text().editorRequired, { category: 'capability' }));
        if (this.gantt.readOnly()) return this.refused(diagnostic('read-only', this.text().readOnlyPlan, { category: 'capability' }));
        const generation = ++this.generation;
        this.busyState.set(true);
        this.issueState.set([]);
        try {
            let result = await context.actions.execute([{ collection: 'tasks', kind: 'put', record: draft as GanttTaskRecord }], { origin: { kind: 'user' } });
            if (result.status === 'pending') {
                const settled = await context.actions.settled(result);
                result = settled ?? result;
            }
            if (generation !== this.generation) return { ...result, diagnostics: result.diagnostics, status: 'stale' };
            if (result.status === 'rejected' || result.status === 'stale') this.issueState.set(result.diagnostics);
            else if (result.status === 'committed' || result.status === 'noop') this.gantt.editor.close();
            return result;
        } finally {
            if (generation === this.generation) this.busyState.set(false);
        }
    }

    private refused(item: GanttDiagnostic): GanttTransactionResult {
        this.issueState.set([item]);
        return { context: this.gantt.context.store().getVersionContext(), diagnostics: [item], status: 'rejected', transactionId: 'editor' };
    }
}
