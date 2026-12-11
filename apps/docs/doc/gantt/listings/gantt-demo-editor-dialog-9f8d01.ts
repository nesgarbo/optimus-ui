import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, ElementRef, Injector, Renderer2, TemplateRef, ViewEncapsulation, afterNextRender, inject, input, output, type AfterViewInit, type OnDestroy, type OnInit, type Signal } from '@angular/core';
import { type GanttEditorPayload, type GanttReadonly } from '@openng/optimus-ui/gantt';
import { DialogService, DynamicDialogConfig, DynamicDialogRef } from '@openng/optimus-ui/dynamicdialog';

type EditorDialogData = { session: GanttDemoEditorSession; dismissible: Signal<boolean> };
const nameField = '[data-gantt-task-name]:enabled';

@Component({
    selector: 'gantt-demo-editor-content',
    imports: [NgTemplateOutlet],
    template: \`<ng-container [ngTemplateOutlet]="session.template" [ngTemplateOutletInjector]="session.injector" />\`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { tabindex: '-1' }
})
class GanttDemoEditorContent implements AfterViewInit, OnDestroy {
    private readonly data = inject<DynamicDialogConfig<EditorDialogData>>(DynamicDialogConfig).data!;
    private readonly dialog = inject(DynamicDialogRef);
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly renderer = inject(Renderer2);
    private unlisten?: () => void;
    private stopWaitingForName?: () => void;
    protected readonly session = this.data.session;

    constructor() {
        afterNextRender(() => this.focusInitialEntry());
    }

    private focusInitialEntry(): void {
        const panel = this.host.querySelector('[role="tabpanel"]:not([hidden])') ?? this.host;
        const entry = panel.querySelector<HTMLElement>(nameField) ?? panel.querySelector<HTMLElement>('input:enabled:not([type="hidden"]), h2[tabindex="-1"]') ?? this.host.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');

        (entry ?? this.host).focus({ preventScroll: true });

        if (entry || this.host.ownerDocument.activeElement !== this.host) return;

        const interaction = new AbortController();
        const observer = new MutationObserver(() => {
            const name = this.host.querySelector<HTMLElement>(nameField);

            if (!name || name.closest('[hidden]')) return;

            stop();
            if (this.host.ownerDocument.activeElement === this.host) name.focus({ preventScroll: true });
        });

        const stop = () => {
            observer.disconnect();
            interaction.abort();
            close.unsubscribe();
            this.stopWaitingForName = undefined;
        };

        const close = this.dialog.onClose.subscribe(stop);
        const options = { capture: true, signal: interaction.signal };

        this.stopWaitingForName = stop;
        this.host.addEventListener('blur', stop, options);
        this.host.addEventListener('keydown', stop, options);
        this.host.closest('[role="dialog"]')?.addEventListener('pointerdown', stop, options);
        observer.observe(this.host, { childList: true, subtree: true });
    }

    ngAfterViewInit(): void {
        const modal = this.host.closest('[role="dialog"]');
        const document = this.host.ownerDocument;

        if (modal) {
            const unlisten = this.renderer.listen(modal, 'keydown', (event: KeyboardEvent) => {
                if (event.key === 'Escape') this.dismiss(event);
            });
            const unlistenBody = this.renderer.listen(document, 'keydown', (event: KeyboardEvent) => {
                if (event.key !== 'Escape' || event.target !== document.body || event.defaultPrevented || event.isComposing) return;

                const trigger = modal.querySelector<HTMLElement>('[aria-haspopup][aria-expanded="true"]');

                if (trigger) {
                    event.preventDefault();
                    event.stopPropagation();
                    trigger.focus({ preventScroll: true });

                    return;
                }

                this.dismiss(event);
            });
            const unlistenTabs = this.renderer.listen(
                modal,
                'keydown',
                (event: KeyboardEvent) => {
                    if (event.key === 'Escape' && event.target instanceof HTMLElement && event.target.matches('[role="tab"]')) this.dismiss(event);
                },
                { capture: true }
            );

            this.unlisten = () => {
                unlisten();
                unlistenBody();
                unlistenTabs();
            };
        }
    }

    private dismiss(event: KeyboardEvent): void {
        if (!this.data.dismissible() || event.defaultPrevented || event.isComposing) return;

        event.preventDefault();
        event.stopPropagation();
        this.dialog.close();
    }

    ngOnDestroy(): void {
        this.stopWaitingForName?.();
        this.unlisten?.();
    }
}

@Component({
    selector: 'gantt-demo-editor-dialog',
    template: '<ng-content />',
    styles: [
        \`
            gantt-demo-editor-dialog {
                display: contents;
            }
            gantt-demo-editor-dialog > p-gantt-editor {
                position: relative;
            }
            gantt-demo-editor-dialog > p-gantt-editor > section {
                position: absolute;
                padding: 0;
                border: 0;
            }
            gantt-demo-editor-dialog > p-gantt-editor > section:empty {
                visibility: hidden;
            }
            .gantt-demo-task-dialog {
                overflow: clip;
            }
            .gantt-demo-task-dialog .p-dialog-content {
                min-height: 0;
                overflow-y: auto;
            }
            .gantt-demo-task-dialog:has(gantt-demo-editor-content > gantt-task-editor-ui) {
                block-size: 40rem;
            }
            .gantt-demo-task-dialog .p-dialog-content:has(gantt-demo-editor-content > gantt-task-editor-ui) {
                display: flex;
                flex-direction: column;
                min-height: 0;
                padding: 0;
                overflow: hidden;

                gantt-demo-editor-content {
                    display: flex;
                    flex: 1;
                    min-height: 0;
                    flex-direction: column;
                }
                gantt-task-editor-ui {
                    flex: 1;
                }
            }
        \`
    ],
    providers: [DialogService],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class GanttDemoEditorDialog implements OnDestroy {
    readonly header = input('Edit task');
    readonly dismissible = input(true);
    readonly width = input('min(56rem, calc(100vw - 1.5rem))');
    /**
     * Fixed height for an editor whose content changes while open (tabs, steps, added or removed rows): its tallest state.
     * Leave it unset for a single-state editor so the dialog sizes to its content. The tabbed task editor gets its height from the dialog styles.
     */
    readonly height = input<string>();
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly dialogs = inject(DialogService);
    private active: { session: GanttDemoEditorSession; dialog: DynamicDialogRef<GanttDemoEditorContent>; closing: boolean } | null = null;

    open(session: GanttDemoEditorSession): void {
        const previous = this.active;

        this.active = null;
        previous?.dialog.destroy();

        const dismissible = this.dismissible;
        const dialog = this.dialogs.open(GanttDemoEditorContent, {
            data: { session, dismissible },
            header: this.header(),
            showHeader: true,
            get closable() {
                return dismissible();
            },
            closeAriaLabel: 'Close ' + this.header().toLowerCase(),
            closeOnEscape: false,
            focusOnShow: false,
            modal: true,
            autoZIndex: true,
            resizable: false,
            draggable: false,
            styleClass: 'gantt-demo-task-dialog',
            width: this.width(),
            height: this.height(),
            style: { maxWidth: 'calc(100vw - 1.5rem)', maxHeight: 'calc(100dvh - 2rem)' }
        });

        if (!dialog) return;

        const active = { session, dialog, closing: false };

        this.active = active;
        dialog.onClose.subscribe(() => {
            if (this.active !== active || active.closing) return;

            active.closing = true;
            session.ganttDemoEditorSession().cancel();
        });
        dialog.onDestroy.subscribe(() => {
            if (this.active !== active) return;

            this.active = null;
            this.restoreFocus(session.invoker);
        });
    }

    close(session: GanttDemoEditorSession): void {
        const active = this.active;

        if (active?.session !== session || active.closing) return;

        active.closing = true;
        active.dialog.close();
    }

    private restoreFocus(invoker: Element | null): void {
        if (!this.host.isConnected) return;

        if (invoker instanceof HTMLElement && invoker.isConnected && !invoker.matches(':disabled') && !invoker.closest('p-gantt-editor')) {
            invoker.focus({ preventScroll: true });

            return;
        }

        this.host.closest('p-gantt-root')?.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')?.focus({ preventScroll: true });
    }

    ngOnDestroy(): void {
        const active = this.active;

        this.active = null;
        active?.dialog.destroy();
    }
}

@Directive({ selector: 'ng-template[ganttDemoEditorSession]' })
export class GanttDemoEditorSession implements OnInit, OnDestroy {
    readonly ganttDemoEditorSession = input.required<GanttReadonly<GanttEditorPayload>>();
    readonly opened = output<GanttDemoEditorSession>();
    readonly closed = output<GanttDemoEditorSession>();
    readonly template = inject<TemplateRef<unknown>>(TemplateRef);
    readonly injector = inject(Injector);
    readonly invoker = inject(DOCUMENT).activeElement;

    ngOnInit(): void {
        this.opened.emit(this);
    }

    ngOnDestroy(): void {
        this.closed.emit(this);
    }
}`
};
