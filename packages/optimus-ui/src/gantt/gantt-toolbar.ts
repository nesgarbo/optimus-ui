import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, Directive, ElementRef, inject, input, TemplateRef } from '@angular/core';
import type { GanttReadonly, GanttRootPayload, GanttRootTemplateContext } from '@openng/optimus-ui/types/gantt';
import { GANTT_ROOT, type GanttDefinition, type GanttRootApi } from './gantt-context';

/** The context a root-level definition (the toolbar's) gets: the public state of the root as one payload and as named fields. */
export function ganttRootTemplateContext(root: GanttRootApi): GanttRootTemplateContext {
    const context = root.context;
    const payload: GanttRootPayload = {
        actions: context.actions,
        displayZone: context.displayZone(),
        locale: context.locale(),
        projection: context.projection(),
        selection: context.selection(),
        snapshot: context.snapshot() as GanttRootPayload['snapshot'],
        store: context.store(),
        text: context.text(),
        view: context.view()
    };
    const readonly = payload as unknown as GanttReadonly<GanttRootPayload>;
    return {
        $implicit: readonly,
        actions: payload.actions as GanttReadonly<GanttRootPayload['actions']>,
        context: readonly,
        displayZone: payload.displayZone,
        locale: payload.locale,
        projection: payload.projection as GanttReadonly<GanttRootPayload['projection']>,
        selection: payload.selection as GanttRootTemplateContext['selection'],
        snapshot: readonly.snapshot,
        store: readonly.store,
        text: payload.text,
        view: payload.view
    };
}

/**
 * Native toolbar content. Declare it inside `<p-gantt-toolbar>`: `<ng-template pGanttToolbarDef let-gantt>...</ng-template>`. The implicit variable (and `context`) is the root payload:
 * `actions`, `snapshot`, `selection`, `projection`, `view`, `text`, `store`, `displayZone` and `locale`. The last declaration wins.
 *
 * @group Components
 */
@Directive({
    selector: '[pGanttToolbarDef]',
    standalone: true
})
export class GanttToolbarDef implements GanttDefinition {
    /**
     * Current typed structural template.
     */
    readonly template = inject<TemplateRef<GanttRootTemplateContext>>(TemplateRef);

    private readonly root = inject(GANTT_ROOT);

    constructor() {
        const remove = this.root.defs.register('toolbar', this);
        inject(DestroyRef).onDestroy(remove);
    }

    /** A toolbar definition has no selector: it is always the fallback. */
    key(): string | null | undefined {
        return null;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    static ngTemplateContextGuard(_directive: GanttToolbarDef, _context: unknown): _context is GanttRootTemplateContext {
        return true;
    }
}

/**
 * Keyboard toolbar for projected controls or a typed toolbar definition. Left and Right Arrow, Home and End move focus between its enabled controls (a control that handles the key itself
 * keeps it).
 *
 * @group Components
 */
@Component({
    selector: 'p-gantt-toolbar',
    standalone: true,
    imports: [NgTemplateOutlet],
    template: `
        @if (def(); as definition) {
            <ng-container *ngTemplateOutlet="definition.template; context: templateContext()" />
        } @else {
            <ng-content />
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        role: 'toolbar',
        '[class]': 'hostClass()',
        '[attr.aria-label]': 'name()',
        '[attr.aria-orientation]': 'null',
        '(keydown)': 'onKeydown($event)'
    }
})
export class GanttToolbar {
    /**
     * Accessible toolbar name, defaulting to the tasks label.
     * @group Props
     */
    readonly label = input<string | undefined>(undefined);

    private readonly gantt = inject(GANTT_ROOT);
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

    protected readonly name = computed(() => this.label() ?? this.gantt.context.text().tasks);
    protected readonly hostClass = computed(() => this.gantt.cx('toolbar'));
    protected readonly def = computed(() => this.gantt.defs.resolve('toolbar', null));
    protected readonly templateContext = computed(() => ganttRootTemplateContext(this.gantt));

    /** Mounted toolbar element. */
    get root(): HTMLElement | null {
        return this.host.nativeElement ?? null;
    }

    protected onKeydown(event: KeyboardEvent): void {
        if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const key = event.key;
        if (key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'Home' && key !== 'End') return;
        const target = event.target as HTMLElement | null;
        if (!target || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable) return;
        const el = this.host.nativeElement as HTMLElement | undefined;
        if (!el) return;
        const items = Array.from(el.querySelectorAll<HTMLElement>('button, a[href], [role=button], [role=combobox]')).filter(
            (item) => !(item as HTMLButtonElement).disabled && item.getAttribute('aria-disabled') !== 'true' && item.getClientRects().length > 0
        );
        const at = items.findIndex((item) => item === target || item.contains(target));
        if (at < 0 || items.length < 2) return;
        const rtl = this.gantt.direction() === 'rtl';
        const step = key === 'ArrowRight' ? (rtl ? -1 : 1) : key === 'ArrowLeft' ? (rtl ? 1 : -1) : 0;
        const next = key === 'Home' ? 0 : key === 'End' ? items.length - 1 : (at + step + items.length) % items.length;
        event.preventDefault();
        items[next]!.focus();
    }
}
