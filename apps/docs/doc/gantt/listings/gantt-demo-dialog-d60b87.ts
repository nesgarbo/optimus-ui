import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, Injector, Renderer2, afterNextRender, contentChild, effect, inject, input, signal, viewChild, type TemplateRef } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { GanttDemoAction } from '@/doc/gantt/shared/GanttWorkflowControls';

@Component({
    selector: 'gantt-demo-dialog',
    imports: [ButtonModule, Dialog, GanttDemoAction, NgTemplateOutlet],
    template: \`
        @if (workflow()) {
            <gantt-demo-action #workflowTrigger popup="dialog" [expanded]="visible()" [disabled]="disabled()" (press)="open()">
                <ng-container [ngTemplateOutlet]="triggerIcon() ?? null" />
                {{ label() }}
            </gantt-demo-action>
        } @else {
            <button #trigger pButton type="button" severity="secondary" [outlined]="true" aria-haspopup="dialog" [attr.aria-expanded]="visible()" [disabled]="disabled()" (click)="open()">
                <ng-container [ngTemplateOutlet]="triggerIcon() ?? null" />
                {{ label() }}
            </button>
        }
        <p-dialog
            [header]="header() || label()"
            [closeAriaLabel]="closeLabel()"
            [pt]="{ root: { dir: direction(), lang: language() } }"
            [visible]="visible()"
            (visibleChange)="visible.set($event)"
            appendTo="body"
            [modal]="true"
            [draggable]="false"
            [resizable]="false"
            [focusOnShow]="false"
            [style]="{
                width: fixedSize() ? maxWidth() : 'fit-content',
                minWidth: 'min(22rem, calc(100vw - 2rem))',
                maxWidth: 'min(' + maxWidth() + ', calc(100vw - 2rem))',
                height: fixedSize() ? height() : undefined,
                maxHeight: 'calc(100dvh - 2rem)'
            }"
            [contentStyle]="{ display: 'flex', flexDirection: 'column', minHeight: '0', overflowY: 'auto' }"
            [motionOptions]="{ onEnter: focusContent }"
            (onHide)="restoreFocus()"
        >
            <div #dialogBody tabindex="-1" class="flex min-h-0 min-w-0 flex-1 flex-col">
                <ng-content />
                @if (dialogContent(); as content) {
                    <ng-container [ngTemplateOutlet]="content" />
                }
            </div>
        </p-dialog>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GanttDemoDialog {
    readonly label = input.required<string>();
    readonly disabled = input(false);
    readonly header = input('');
    readonly workflow = input(false);
    /**
     * Marks a dialog whose content changes while it is open (tabs, steps, added or removed rows).
     * It then keeps one width and one \`height\` (its tallest state) so it never resizes; overflow scrolls inside the body.
     * Leave it off for single-state dialogs: they size to their content.
     */
    readonly fixedSize = input(false);
    /** Height of a \`fixedSize\` dialog. Ignored otherwise. */
    readonly height = input('40rem');
    readonly maxWidth = input('42rem');
    readonly direction = input<'ltr' | 'rtl'>();
    readonly language = input<string>();
    readonly closeLabel = input<string>();
    protected readonly visible = signal(false);
    protected readonly triggerIcon = contentChild<TemplateRef<unknown>>('triggerIcon');
    protected readonly dialogContent = contentChild<TemplateRef<unknown>>('dialogContent');
    private readonly content = viewChild<ElementRef<HTMLElement>>('dialogBody');
    private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
    private readonly workflowTrigger = viewChild<GanttDemoAction>('workflowTrigger');
    private readonly injector = inject(Injector);
    private readonly renderer = inject(Renderer2);
    private invoker: HTMLElement | null = null;

    constructor() {
        effect((onCleanup) => {
            const body = this.content()?.nativeElement;

            if (!body) return;

            onCleanup(
                this.renderer.listen(
                    body,
                    'keydown',
                    (event: KeyboardEvent) => {
                        if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || !(event.target instanceof HTMLElement) || !event.target.matches('[role="tab"]')) return;

                        event.preventDefault();
                        event.stopPropagation();
                        this.close();
                    },
                    { capture: true }
                )
            );
        });
    }

    private triggerElement(): HTMLButtonElement | undefined {
        return this.workflowTrigger()?.element() ?? this.trigger()?.nativeElement;
    }

    open(invoker?: HTMLElement | null): void {
        if (this.disabled() || this.visible()) return;

        this.invoker = invoker ?? this.triggerElement() ?? null;
        this.visible.set(true);
    }

    close(): void {
        this.visible.set(false);
    }

    protected readonly focusContent = (): void => {
        if (this.visible()) this.content()?.nativeElement.focus({ preventScroll: true });
    };

    protected restoreFocus(): void {
        const invoker = this.invoker;
        const dialog = this.content()?.nativeElement.closest('[role="dialog"]');

        afterNextRender(
            () => {
                if (!invoker || this.visible() || this.invoker !== invoker) return;

                this.invoker = null;
                const document = invoker.ownerDocument;
                const active = document.activeElement;

                if (active && active !== document.body && !dialog?.contains(active)) return;

                const target = invoker.isConnected ? invoker : this.triggerElement();

                target?.focus({ preventScroll: true });
            },
            { injector: this.injector }
        );
    }
}`
};
