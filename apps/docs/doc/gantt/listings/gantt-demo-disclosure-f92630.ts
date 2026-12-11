import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, ElementRef, ViewEncapsulation, contentChild, inject, input, viewChild, type AfterViewInit, type TemplateRef } from '@angular/core';
import { OverlayService } from '@openng/optimus-ui/api';
import { Popover } from '@openng/optimus-ui/popover';
import { ganttDemoPopoverDt, ganttDemoPopoverStyleClass, ganttDemoPopoverStyles } from '@/doc/gantt/shared/GanttDemoPopover';
import { GanttDemoAction } from '@/doc/gantt/shared/GanttWorkflowControls';

let nextId = 0;

@Component({
    selector: 'gantt-demo-disclosure',
    imports: [GanttDemoAction, NgTemplateOutlet, Popover],
    template: \`
        <gantt-demo-action #trigger appearance="text" popup="dialog" [expanded]="popover.overlayVisible()" [controls]="popover.overlayVisible() ? panelId : undefined" [disabled]="disabled()" (press)="popover.overlayVisible() ? close() : open()">
            <ng-container [ngTemplateOutlet]="triggerIcon() ?? null" />
            {{ label() }}
        </gantt-demo-action>
        <p-popover #popover appendTo="body" [ariaLabel]="label()" [styleClass]="styleClass" [dt]="tokens" [pt]="{ root: { id: panelId, 'aria-modal': 'false' } }" (onShow)="opened()" (onHide)="closed()">
            <ng-template #content>
                <div #panel class="gantt-demo-disclosure-panel" [attr.dir]="direction()" [attr.lang]="language()" tabindex="-1" (keydown.escape)="dismiss($event)">
                    <ng-content />
                    <ng-container [ngTemplateOutlet]="panelContent() ?? null" />
                    @if (closeLabel(); as label) {
                        <gantt-demo-action class="justify-self-end" appearance="text" (press)="close()">{{ label }}</gantt-demo-action>
                    }
                </div>
            </ng-template>
        </p-popover>
    \`,
    styles: \`
        :host {
            display: inline-flex;
            min-inline-size: 0;
            max-inline-size: 100%;
        }
        .gantt-demo-disclosure-panel {
            display: grid;
            gap: 0.75rem;
            max-inline-size: min(36rem, calc(100vw - 3.5rem));
            max-block-size: min(30rem, calc(100dvh - 5rem));
            overflow: auto;
            overscroll-behavior: contain;
            font-size: 0.875rem;
            text-align: start;
        }
        \${ganttDemoPopoverStyles}
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class GanttDemoDisclosure implements AfterViewInit {
    readonly label = input.required<string>();
    readonly disabled = input(false);
    readonly direction = input<'ltr' | 'rtl'>();
    readonly language = input<string>();
    readonly closeLabel = input<string>();
    protected readonly panelId = 'gantt-demo-disclosure-' + nextId++;
    protected readonly styleClass = ganttDemoPopoverStyleClass;
    protected readonly tokens = ganttDemoPopoverDt;
    protected readonly triggerIcon = contentChild<TemplateRef<unknown>>('triggerIcon');
    protected readonly panelContent = contentChild<TemplateRef<unknown>>('panelContent');
    private readonly trigger = viewChild.required<GanttDemoAction>('trigger');
    private readonly popover = viewChild.required<Popover>('popover');
    private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
    private readonly document = inject(DOCUMENT);
    private readonly overlays = inject(OverlayService);

    constructor() {
        inject(DestroyRef).onDestroy(() => this.document.removeEventListener('click', this.keepOpenForChildPopup, true));
    }

    ngAfterViewInit(): void {
        const popover = this.popover();
        const hide = popover.hide.bind(popover);

        popover.hide = () => {
            if (!this.hasOpenModal()) hide();
        };
    }

    open(): void {
        this.popover().show(null, this.trigger().element());
    }

    close(): void {
        this.popover().hide();
    }

    protected opened(): void {
        this.document.addEventListener('click', this.keepOpenForChildPopup, true);
        this.panel()?.nativeElement.focus({ preventScroll: true });
    }

    protected closed(): void {
        this.document.removeEventListener('click', this.keepOpenForChildPopup, true);

        const trigger = this.trigger().element();
        const active = this.document.activeElement;

        if (active === this.document.body || this.panel()?.nativeElement.contains(active)) trigger.focus({ preventScroll: true });
    }

    protected dismiss(event: Event): void {
        event.stopPropagation();

        if (event.defaultPrevented || (event instanceof KeyboardEvent && event.isComposing)) return;

        this.close();
    }

    /** Controls such as a non-PrimeNG listbox can append their popup to the body; a click there still belongs to the panel. */
    private readonly keepOpenForChildPopup = (event: MouseEvent): void => {
        const panel = this.panel()?.nativeElement;
        const target = event.target;

        if (!panel || !(target instanceof Node)) return;

        for (const control of panel.querySelectorAll('[aria-controls]')) {
            const id = control.getAttribute('aria-controls');

            if (id && this.document.getElementById(id)?.contains(target)) {
                this.overlays.add({ originalEvent: event, target: panel });

                return;
            }
        }
    };

    private hasOpenModal(): boolean {
        const panel = this.panel()?.nativeElement;

        if (!panel) return false;

        return Array.from(this.document.querySelectorAll('[role="dialog"][aria-modal="true"]:not(.p-popover), dialog[open]')).some((dialog) => !dialog.contains(panel));
    }
}`
};
