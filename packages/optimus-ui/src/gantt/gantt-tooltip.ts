import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, Directive, inject, Injector, input, TemplateRef, type Signal } from '@angular/core';
import type { GanttReadonly, GanttTaskRecord, GanttTaskRef, GanttTaskSchedule, GanttTooltipContext, GanttTooltipTemplateContext } from '@openng/optimus-ui/types/gantt';
import { GANTT_ROOT, GANTT_TOOLTIP_CONTEXT, type GanttDefinition } from './gantt-context';

/**
 * Native tooltip content, selected by task kind (`task`, `summary`, `milestone`, `extension`); without a kind it is the fallback. Declare it inside the root:
 * `<ng-template pGanttTooltipDef="milestone" let-tip>...</ng-template>`. The implicit variable is the payload `{ actions, schedule, task, text }`, where `text` is the label the built-in
 * tooltip would show; a child component can inject `GANTT_TOOLTIP_CONTEXT` for the same data as signals. An exact kind wins over the fallback; the last declaration wins among equals.
 *
 * @group Components
 */
@Directive({
    selector: '[pGanttTooltipDef]',
    standalone: true
})
export class GanttTooltipDef implements GanttDefinition {
    /**
     * Primary structural selector: the task kind. Omitted, null or empty selects fallback content.
     * @group Props
     */
    readonly pGanttTooltipDef = input<GanttTaskRecord['kind'] | '' | null>(null);
    /**
     * Current typed structural template.
     */
    readonly template = inject<TemplateRef<GanttTooltipTemplateContext>>(TemplateRef);

    private readonly root = inject(GANTT_ROOT);

    constructor() {
        const remove = this.root.defs.register('tooltip', this);
        inject(DestroyRef).onDestroy(remove);
    }

    /** The selector key now: the task kind, or the fallback. */
    key(): string | null | undefined {
        return this.pGanttTooltipDef();
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    static ngTemplateContextGuard(_directive: GanttTooltipDef, _context: unknown): _context is GanttTooltipTemplateContext {
        return true;
    }
}

/**
 * Stamps the tooltip definition that matches a task, or nothing when none matches (the caller then shows its built-in text). The Timeline renders it inside the tooltip element of a bar:
 * `<gantt-tooltip-outlet [task]="ref" [text]="label" />`; `outlet.matches` tells whether a definition exists for the kind.
 *
 * @group Components
 */
@Component({
    selector: 'gantt-tooltip-outlet',
    standalone: true,
    imports: [NgTemplateOutlet],
    template: `
        @if (def(); as definition) {
            <ng-container *ngTemplateOutlet="definition.template; context: templateContext(); injector: injector" />
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { style: 'display: contents' }
})
export class GanttTooltipOutlet {
    /** The task the tooltip describes. */
    readonly task = input.required<GanttTaskRef>();
    /** The label the built-in tooltip would show. */
    readonly text = input('');

    private readonly gantt = inject(GANTT_ROOT);
    private readonly parent = inject(Injector);

    private readonly record = computed<GanttReadonly<GanttTaskRecord> | null>(() => {
        const ref = this.task();
        return this.gantt.context.snapshot().model.tasks.find((task) => task.projectId === ref.projectId && task.id === ref.taskId) ?? null;
    });
    private readonly schedule = computed<GanttReadonly<GanttTaskSchedule> | null>(() => {
        const ref = this.task();
        return this.gantt.context.snapshot().schedule?.tasks.find((entry) => entry.task.projectId === ref.projectId && entry.task.taskId === ref.taskId) ?? null;
    });

    /** The definition for the kind of the task. */
    protected readonly def = computed(() => {
        const record = this.record();
        return record ? this.gantt.defs.resolve('tooltip', record.kind) : null;
    });

    /** Whether a definition exists for the task. */
    readonly matches: Signal<boolean> = computed(() => this.def() !== null);

    private readonly context: GanttTooltipContext = {
        actions: this.gantt.context.actions,
        schedule: this.schedule,
        task: computed(() => this.record()!),
        text: computed(() => this.text())
    };

    protected readonly injector = Injector.create({ parent: this.parent, providers: [{ provide: GANTT_TOOLTIP_CONTEXT, useValue: this.context }] });

    protected readonly templateContext = computed<GanttTooltipTemplateContext>(() => {
        const task = this.record()!;
        const schedule = this.schedule();
        const text = this.text();
        const actions = this.gantt.context.actions;
        const payload = { actions, schedule, task, text } as never;
        return { $implicit: payload, actions: actions as GanttReadonly<typeof actions>, context: payload, schedule, task, text };
    });
}
