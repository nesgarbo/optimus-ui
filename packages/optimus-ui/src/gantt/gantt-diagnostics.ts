import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, Directive, ElementRef, inject, Injector, input, TemplateRef } from '@angular/core';
import type { GanttDiagnostic, GanttDiagnosticsContext, GanttDiagnosticsTemplateContext, GanttReadonly, GanttResult, GanttSnapshot } from '@openng/optimus-ui/types/gantt';
import { diagnostic, fail, ok } from './core/diagnostics';
import { GANTT_DIAGNOSTICS_CONTEXT, GANTT_ROOT, type GanttDefinition } from './gantt-context';

type Severity = GanttDiagnostic['severity'];

const SEVERITY_RANK: Readonly<Record<Severity, number>> = { info: 0, warning: 1, error: 2, fatal: 3 };

/**
 * Native diagnostics content. Declare it inside `<p-gantt-diagnostics>`: `<ng-template pGanttDiagnosticsDef let-panel="context">...</ng-template>`. The template receives `diagnostics`,
 * `snapshot` and `navigate(diagnostic)`; a child component can inject `GANTT_DIAGNOSTICS_CONTEXT` for the same data as signals. The last declaration wins.
 *
 * @group Components
 */
@Directive({
    selector: '[pGanttDiagnosticsDef]',
    standalone: true
})
export class GanttDiagnosticsDef implements GanttDefinition {
    /**
     * Current typed structural template.
     */
    readonly template = inject<TemplateRef<GanttDiagnosticsTemplateContext>>(TemplateRef);

    private readonly root = inject(GANTT_ROOT);

    constructor() {
        const remove = this.root.defs.register('diagnostics', this);
        inject(DestroyRef).onDestroy(remove);
    }

    /** A diagnostics definition has no selector: it is always the fallback. */
    key(): string | null | undefined {
        return null;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    static ngTemplateContextGuard(_directive: GanttDiagnosticsDef, _context: unknown): _context is GanttDiagnosticsTemplateContext {
        return true;
    }
}

/**
 * Persistent readable source and calculation diagnostics of the plan. Without a `pGanttDiagnosticsDef` it lists the diagnostics of `severity` and above as plain text; with one it
 * stamps the template. Each diagnostic that names a task can be revealed with `navigate`.
 *
 * @group Components
 */
@Component({
    selector: 'p-gantt-diagnostics',
    standalone: true,
    imports: [NgTemplateOutlet],
    template: `
        @if (def(); as definition) {
            <ng-container *ngTemplateOutlet="definition.template; context: templateContext(); injector: injector" />
        } @else {
            <div role="status" [attr.aria-label]="text().planDiagnostics">
                @if (diagnostics().length) {
                    <ul role="list" [class]="cx('diagnosticList')">
                        @for (item of diagnostics(); track $index) {
                            <li [attr.data-severity]="item.severity">{{ message(item) }}</li>
                        }
                    </ul>
                }
            </div>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        '[class]': 'hostClass()',
        role: 'region',
        '[attr.aria-label]': 'text().planDiagnostics',
        tabindex: '0'
    }
})
export class GanttDiagnostics {
    /**
     * Minimum included diagnostic severity.
     * @group Props
     */
    readonly severity = input<Severity>('warning');
    /**
     * True for the part the root renders itself (`showDefaultDiagnostics`). Adds the default-diagnostics class.
     * @group Props
     */
    readonly builtin = input(false);

    protected readonly gantt = inject(GANTT_ROOT);
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    protected readonly injector: Injector;

    protected readonly text = this.gantt.context.text;
    protected readonly hostClass = computed(() => this.gantt.cx('diagnostics', { builtin: this.builtin() || !this.def() }));

    /** Mounted diagnostics host. */
    get root(): HTMLElement | null {
        return this.host.nativeElement ?? null;
    }

    /** The diagnostics at or above `severity`: the accepted model's and the schedule's, each once. */
    protected readonly diagnostics = computed<readonly GanttReadonly<GanttDiagnostic>[]>(() => {
        const snapshot = this.gantt.context.snapshot();
        const floor = SEVERITY_RANK[this.severity()];
        const seen = new Set<string>();
        const out: GanttReadonly<GanttDiagnostic>[] = [];
        for (const item of [...snapshot.diagnostics, ...(snapshot.schedule?.diagnostics ?? [])]) {
            if (SEVERITY_RANK[item.severity] < floor) continue;
            const key = `${item.code}\u0000${item.path}\u0000${item.message}\u0000${item.entities.map((entity) => `${entity.kind}:${entity.projectId ?? ''}:${entity.id}`).join(',')}`;
            if (seen.has(key)) continue;
            seen.add(key);
            out.push(item);
        }
        return out;
    });

    private readonly accepted = computed<GanttReadonly<GanttSnapshot> | null>(() => (this.gantt.context.snapshot().status === 'pending' ? null : this.gantt.context.snapshot()));

    private readonly panel: GanttDiagnosticsContext = {
        diagnostics: this.diagnostics,
        navigate: (item) => this.navigate(item),
        snapshot: this.accepted
    };

    protected readonly def = computed(() => this.gantt.defs.resolve('diagnostics', null));

    protected readonly templateContext = computed<GanttDiagnosticsTemplateContext>(() => {
        const diagnostics = this.diagnostics();
        const snapshot = this.accepted();
        const payload = { diagnostics, navigate: this.panel.navigate, snapshot } as never;
        return { $implicit: payload, context: payload, diagnostics, navigate: this.panel.navigate, snapshot };
    });

    constructor() {
        this.injector = Injector.create({ parent: inject(Injector), providers: [{ provide: GANTT_DIAGNOSTICS_CONTEXT, useValue: this.panel }] });
    }

    protected cx(key: string): string | undefined {
        return this.gantt.cx(key);
    }

    protected message(item: GanttReadonly<GanttDiagnostic>): string {
        try {
            return this.text().formatDiagnostic(item as GanttDiagnostic);
        } catch {
            return item.message;
        }
    }

    /** Reveals the task a diagnostic names (scrolls the Timeline to it and focuses its bar). Fails for a diagnostic that names no task of the plan. */
    private navigate(item: GanttDiagnostic): GanttResult<void> {
        const model = this.gantt.context.snapshot().model;
        const entity = item.entities.find((candidate) => candidate.kind === 'task' && candidate.projectId !== undefined && model.tasks.some((task) => task.projectId === candidate.projectId && task.id === candidate.id));
        if (!entity || entity.projectId === undefined) {
            return fail('invalid', [diagnostic('diagnostic-no-task', this.message(item), { category: 'capability', severity: 'warning' })]);
        }
        this.gantt.focusTask({ projectId: entity.projectId, taskId: entity.id });
        return ok(undefined);
    }
}
