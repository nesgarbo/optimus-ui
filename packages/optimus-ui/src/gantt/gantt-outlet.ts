import { DestroyRef, Directive, EmbeddedViewRef, InjectionToken, Injector, TemplateRef, ViewContainerRef, effect, inject, input, signal, untracked, type WritableSignal } from '@angular/core';

/** The keys of a context that stay plain values in the injectable form (the rest become signals). */
const PLAIN = new Set(['actions']);

/**
 * Stamps a definition's template (`pGanttCellDef`, `pGanttHeaderDef`, `pGanttTaskbarDef`, `pGanttTooltipDef`...) with its data. The template sees the data as its implicit
 * variable, as `context` and as named fields; a component inside it can inject `token` for the same data as signals (every field but `actions` is a signal). One view is kept
 * while the template stays the same, so a data change updates it in place.
 *
 * @internal
 */
@Directive({
    selector: '[pGanttDefOutlet]',
    standalone: true
})
export class GanttDefOutlet {
    readonly template = input.required<TemplateRef<unknown>>({ alias: 'pGanttDefOutlet' });
    readonly token = input.required<InjectionToken<unknown>>({ alias: 'pGanttDefOutletToken' });
    readonly data = input.required<Record<string, unknown>>({ alias: 'pGanttDefOutletData' });

    private readonly container = inject(ViewContainerRef);
    private readonly injector = inject(Injector);
    private view: EmbeddedViewRef<Record<string, unknown>> | null = null;
    private shown: TemplateRef<unknown> | null = null;
    private shownToken: InjectionToken<unknown> | null = null;
    private fields = new Map<string, WritableSignal<unknown>>();

    constructor() {
        effect(() => {
            const template = this.template();
            const token = this.token();
            const data = this.data();
            untracked(() => this.render(template, token, data));
        });
        inject(DestroyRef).onDestroy(() => this.clear());
    }

    private clear(): void {
        this.view?.destroy();
        this.view = null;
        this.shown = null;
        this.shownToken = null;
        this.fields = new Map();
    }

    private context(data: Record<string, unknown>): Record<string, unknown> {
        return { ...data, $implicit: data, context: data };
    }

    private render(template: TemplateRef<unknown>, token: InjectionToken<unknown>, data: Record<string, unknown>): void {
        if (this.view && this.shown === template && this.shownToken === token) {
            for (const [key, value] of Object.entries(data)) {
                const field = this.fields.get(key);
                if (field) field.set(value);
            }
            Object.assign(this.view.context, this.context(data));
            this.view.markForCheck();
            return;
        }
        this.clear();
        const injectable: Record<string, unknown> = {};
        for (const [key, value] of Object.entries(data)) {
            if (PLAIN.has(key)) {
                injectable[key] = value;
                continue;
            }
            const field = signal<unknown>(value);
            this.fields.set(key, field);
            injectable[key] = field.asReadonly();
        }
        const injector = Injector.create({ parent: this.injector, providers: [{ provide: token, useValue: injectable }] });
        this.view = this.container.createEmbeddedView(template as TemplateRef<Record<string, unknown>>, this.context(data), { injector });
        this.shown = template;
        this.shownToken = token;
    }
}
