import { ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import type { GanttArtifact, GanttDiagnostic, GanttExportContext, GanttExportOptions, GanttExportPlan, GanttReadonly, GanttResult } from '@openng/optimus-ui/types/gantt';
import { diagnostic, fail } from './core/diagnostics';
import { exportGantt, preflightGanttExport } from './core/export';
import { GANTT_ROOT } from './gantt-context';
import { GanttEditorStylesUI } from './gantt-ui-shared';

type Loss = GanttExportPlan['losses'][number];

const REVIEW_FIRST = 'Review output and accept every required conversion first';

/**
 * The copied output widget: **Review output** runs the preflight of the current plan and lists the pages and every conversion, fallback or omission; **Create** produces the bytes once
 * each loss you have to accept is accepted. It never downloads: `result` emits the artifact (or the diagnostics) and the application decides. Place it inside the root with the export `options`.
 *
 * @group Components
 */
@Component({
    selector: 'gantt-output-ui',
    standalone: true,
    imports: [FormsModule, ButtonDirective, Checkbox, GanttEditorStylesUI],
    template: `
        <gantt-editor-styles-ui />
        <div role="group" aria-label="Plan output" tabindex="-1" class="gantt-output-controls">
            <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="busy()" (click)="review()">Review output</button>
            <button pButton type="button" [disabled]="!canCreate()" [attr.title]="canCreate() ? null : reviewFirst" (click)="create()">Create {{ formatLabel() }}</button>
        </div>
        @if (plan(); as reviewed) {
            <section class="gantt-output-review" aria-label="Output review">
                <p class="gantt-editor-hint" role="status">{{ reviewed.pages.length }} {{ reviewed.pages.length === 1 ? 'page' : 'pages' }}, about {{ reviewed.estimatedBytes.toLocaleString() }} bytes.</p>
                @if (reviewed.losses.length) {
                    <ul class="gantt-editor-records">
                        @for (loss of reviewed.losses; track loss.id) {
                            <li>
                                <label class="gantt-editor-field-label">
                                    @if (needsAcceptance(loss)) {
                                        <p-checkbox [binary]="true" [inputId]="loss.id" [ngModel]="accepted().has(loss.id)" (ngModelChange)="accept(loss.id, !!$event)" [ariaLabel]="'Accept: ' + loss.message" />
                                    }
                                    <span>{{ loss.message }}</span>
                                </label>
                            </li>
                        }
                    </ul>
                }
            </section>
        }
        @if (issues().length) {
            <ul class="gantt-editor-records" role="alert">
                @for (item of issues(); track $index) {
                    <li class="gantt-editor-message">{{ item.message }}</li>
                }
            </ul>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'gantt-output-host' }
})
export class GanttOutputUI {
    /**
     * The export options: the format, the scope and what the report shows. The widget adds the losses you accept.
     * @group Props
     */
    readonly options = input<GanttExportOptions | undefined>(undefined);
    /**
     * The artifact the widget produced, or why it could not.
     * @group Emits
     */
    readonly result = output<GanttResult<GanttArtifact>>();

    private readonly gantt = inject(GANTT_ROOT);
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

    protected readonly reviewFirst = REVIEW_FIRST;
    protected readonly busy = signal(false);
    protected readonly plan = signal<GanttExportPlan | null>(null);
    protected readonly accepted = signal<ReadonlySet<string>>(new Set());
    protected readonly issues = signal<readonly GanttDiagnostic[]>([]);
    /** The options the review was made for: a change of options, or of the plan, makes it stale. */
    private reviewed: { options: GanttExportOptions; snapshot: unknown } | null = null;
    private generation = 0;

    protected readonly formatLabel = computed(() => (this.options()?.format ?? 'svg').toUpperCase());

    protected readonly canCreate = computed(() => {
        const plan = this.plan();
        const options = this.options();
        if (!plan || !options || this.busy() || this.reviewed?.options !== options) return false;
        if (this.reviewed.snapshot !== this.gantt.context.snapshot()) return false;
        return plan.losses.every((loss) => loss.disposition !== 'blocked' && (!this.needsAcceptance(loss) || this.accepted().has(loss.id)));
    });

    constructor() {
        inject(DestroyRef).onDestroy(() => this.generation++);
    }

    /** Whether a loss has to be accepted before the report can be created. */
    protected needsAcceptance(loss: Loss): boolean {
        return loss.disposition !== 'exact' && loss.disposition !== 'blocked';
    }

    protected accept(id: string, on: boolean): void {
        this.accepted.update((set) => {
            const next = new Set(set);
            if (on) next.add(id);
            else next.delete(id);
            return next;
        });
    }

    /** Runs the preflight of the current plan and lists what it found. */
    async review(): Promise<void> {
        const options = this.options();
        if (!options || this.busy()) return;
        const generation = ++this.generation;
        this.busy.set(true);
        this.issues.set([]);
        try {
            const captured = this.capture();
            if (!captured.ok) {
                this.issues.set(captured.diagnostics);
                return;
            }
            const planned = await preflightGanttExport(captured.value.snapshot, options, captured.value);
            if (generation !== this.generation) return;
            if (!planned.ok) {
                this.plan.set(null);
                this.reviewed = null;
                this.issues.set(planned.diagnostics);
                return;
            }
            this.plan.set(planned.value as GanttExportPlan);
            this.accepted.set(new Set());
            this.reviewed = { options, snapshot: captured.value.snapshot };
            this.issues.set(planned.diagnostics.filter((item) => item.severity !== 'info'));
        } finally {
            if (generation === this.generation) this.busy.set(false);
        }
    }

    /** Creates the report from the same captured revision, with the accepted losses. Emits `result`. */
    async create(): Promise<void> {
        const options = this.options();
        if (!options || !this.canCreate()) return;
        const generation = ++this.generation;
        this.busy.set(true);
        this.issues.set([]);
        try {
            const captured = this.capture();
            if (!captured.ok) {
                this.result.emit(fail('invalid', captured.diagnostics));
                return;
            }
            const artifact = await exportGantt(captured.value.snapshot, { ...options, acceptedLossIds: [...this.accepted()] }, captured.value);
            if (generation !== this.generation || this.options() !== options) return;
            if (!artifact.ok) this.issues.set(artifact.diagnostics);
            this.result.emit(artifact);
        } finally {
            if (generation === this.generation) this.busy.set(false);
        }
    }

    /** Moves focus to the controls. */
    focus(): void {
        this.host.nativeElement.querySelector<HTMLElement>('.gantt-output-controls')?.focus();
    }

    private capture(): GanttResult<GanttReadonly<GanttExportContext>> {
        try {
            return this.gantt.context.actions.captureExportContext();
        } catch {
            return fail('failed', [diagnostic('export-context-unavailable', 'The plan could not be captured for output.', { category: 'capability' })]);
        }
    }
}
