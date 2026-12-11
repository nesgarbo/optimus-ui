/* Source listings of the shared demo helpers printed by the Gantt overview, getting-started, reference, views and grouping pages. */

/** GanttDemoControlRow.ts */
export const L_GanttDemoControlRow_c3c089 = `import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';

@Component({
    selector: 'gantt-demo-control-row',
    standalone: true,
    template: '<ng-content />',
    styles: [
        \`
            gantt-demo-control-row.gantt-demo-control-row {
                display: flex;
                flex-wrap: wrap;
                align-items: end;
                gap: 0.5rem;
                min-width: 0;
                max-width: 100%;
                --gantt-demo-control-size: calc(1.5 * var(--p-button-font-size, 1rem) + 2 * var(--p-button-padding-y, 0.375rem) + 2px);
            }
            .gantt-demo-control-row > * {
                min-width: 0;
                max-width: 100%;
            }
            .gantt-demo-control-row :is(p-select, input[pInputText], textarea[pTextarea]) {
                min-width: 0;
                max-width: 100%;
            }
            .gantt-demo-control-row > label {
                display: grid;
                gap: 0.375rem;
                font-size: 0.76rem;
                font-weight: 600;
                color: var(--p-text-muted-color);
            }
            .gantt-demo-control-row > label:has(> :is(p-toggleswitch, p-checkbox)) {
                display: inline-flex;
                flex-direction: row;
                align-items: center;
                align-self: end;
                gap: 0.5rem;
                min-block-size: var(--gantt-demo-control-size);
                cursor: pointer;
            }
            .gantt-demo-control-row > label > :is(p-toggleswitch, p-checkbox) {
                flex-shrink: 0;
            }
            .gantt-demo-control-row > button,
            .gantt-demo-control-row > p-button > button,
            .gantt-demo-control-row > .actions > button {
                max-inline-size: 100%;
                white-space: normal;
                text-align: start;
            }
            .gantt-demo-control-row > [role='status'] {
                align-self: center;
            }
        \`
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: { class: 'gantt-demo-control-row' }
})
export class GanttDemoControlRow {}`;

/** GanttDemoControls.ts */
export const L_GanttDemoControls_3507d3 = `import { ChangeDetectionStrategy, Component, ViewEncapsulation, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { GanttDemoControlRow } from '@/doc/gantt/shared/GanttDemoControlRow';

@Component({
    selector: 'gantt-demo-controls',
    imports: [GanttDemoControlRow],
    standalone: true,
    template: \`<gantt-demo-control-row role="group" [attr.aria-label]="label()"><ng-content /></gantt-demo-control-row>\`,
    styles: [
        \`
            gantt-demo-controls {
                display: block;
                box-sizing: border-box;
                min-inline-size: 0;
                inline-size: 100%;
                padding: 1rem;
                color: var(--p-text-color);
            }
            :is(gantt-demo-controls, gantt-plan-controls):has(+ p-gantt-root[scenarioLayout]) {
                border-block-end: 1px solid var(--p-content-border-color);
            }
            :is(gantt-demo-controls, gantt-plan-controls) + p-gantt-root[scenarioLayout] {
                border-block-start: 0;
                border-start-start-radius: 0;
                border-start-end-radius: 0;
            }
        \`
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class GanttDemoControls {
    readonly label = input.required<string>();
}

let scaleId = 0;

@Component({
    selector: 'gantt-demo-scale',
    imports: [FormsModule, SelectButton],
    standalone: true,
    template: \`<div class="flex flex-wrap items-center gap-2">
        <span [id]="labelId" class="text-xs font-medium text-muted-color">Timescale</span
        ><p-selectbutton class="max-w-full flex-wrap" [ariaLabelledBy]="labelId" [options]="options" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="scale()" (ngModelChange)="scale.set($event)" />
    </div>\`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'block min-w-0' }
})
export class GanttDemoScale {
    readonly scale = model<'day' | 'week' | 'month'>('day');
    readonly labelId = \`gantt-demo-scale-\${++scaleId}\`;
    readonly options = [
        { label: 'Day', value: 'day' },
        { label: 'Week', value: 'week' },
        { label: 'Month', value: 'month' }
    ];
}`;

/** GanttDemoDialog.ts */
export const L_GanttDemoDialog_b5c412 = `import { NgTemplateOutlet } from '@angular/common';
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
}`;

/** GanttDemoDisclosure.ts */
export const L_GanttDemoDisclosure_f4e2e5 = `import { NgTemplateOutlet } from '@angular/common';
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
}`;

/** GanttDemoEditorDialog.ts */
export const L_GanttDemoEditorDialog_d7d32c = `import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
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
}`;

/** GanttDemoFile.ts */
export const L_GanttDemoFile_4fb7ea = `import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { FileUpload, type FileUploadHandlerEvent } from '@openng/optimus-ui/fileupload';

@Component({
    selector: 'gantt-demo-file',
    imports: [FileUpload],
    standalone: true,
    template: \`<div class="flex min-w-0 items-center gap-2">
        <p-fileupload #picker mode="basic" [chooseLabel]="label()" [accept]="accept()" [disabled]="disabled()" [maxFileSize]="maxFileSize()" [customUpload]="true" [auto]="true" (uploadHandler)="select($event, picker)" />
        @if (fileName()) {
            <span class="max-w-40 min-w-0 truncate text-xs text-muted-color" [title]="fileName()">{{ fileName() }}</span>
        }
    </div>\`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'block min-w-0 max-w-full' }
})
export class GanttDemoFile {
    readonly workflow = input(false);
    readonly label = input('Choose local file');
    readonly accept = input('');
    readonly disabled = input(false);
    readonly maxFileSize = input<number>();
    readonly selected = output<File>();
    protected readonly fileName = signal('');

    protected select(event: FileUploadHandlerEvent, picker: FileUpload): void {
        const file = event.files[0];

        if (file) {
            this.fileName.set(file.name);
            this.selected.emit(file);
        }

        picker.clear();
    }
}`;

/** GanttDemoIdentityMappings.ts */
export const L_GanttDemoIdentityMappings_efc4b7 = `import { afterNextRender, ChangeDetectionStrategy, Component, computed, inject, Injector, input, linkedSignal } from '@angular/core';
import type { GanttImportCandidate } from '@openng/optimus-ui/gantt';
import { Paginator, type PaginatorPassThrough } from '@openng/optimus-ui/paginator';

const disabledPageButton = ':disabled, .p-disabled';

@Component({
    selector: 'gantt-demo-identity-mappings',
    imports: [Paginator],
    standalone: true,
    template: \`<fieldset class="grid min-w-0 gap-3 border-0 p-0">
        <legend class="mb-3 font-semibold">{{ label() }} · {{ mappings().length }}</legend>
        @if (mappings().length > pageSize) {
            <p-paginator
                role="navigation"
                [attr.aria-label]="label() + ' pages'"
                [first]="first()"
                [rows]="pageSize"
                [totalRecords]="mappings().length"
                [showPageLinks]="false"
                [showJumpToPageInput]="true"
                [showCurrentPageReport]="true"
                currentPageReportTemplate="{first}–{last} of {totalRecords}"
                [pt]="paginatorOptions"
                (onPageChange)="first.set($event.first ?? 0); tableViewport.scrollTop = 0"
                (click)="retainPagerFocus($event)"
            />
        }
        <div #tableViewport class="max-h-64 min-w-0 overflow-auto" tabindex="0" role="region" [attr.aria-label]="label()">
            <table class="w-full min-w-max border-collapse text-start text-sm [&_th]:p-3 [&_th]:text-start [&_th]:whitespace-nowrap [&_td]:p-3 [&_td]:whitespace-nowrap [&_tr]:border-b [&_tr]:border-surface-200 dark:[&_tr]:border-surface-700">
                <thead>
                    <tr>
                        <th scope="col">Entity</th>
                        <th scope="col">External type</th>
                        <th scope="col">External identity</th>
                        <th scope="col">Local identity</th>
                    </tr>
                </thead>
                <tbody>
                    @for (mapping of page(); track mapping) {
                        <tr>
                            <td>{{ mapping.entity }}</td>
                            <td>{{ mapping.externalId.kind }}</td>
                            <td>{{ mapping.externalId.value }}</td>
                            <td>{{ mapping.localId }}</td>
                        </tr>
                    }
                </tbody>
            </table>
        </div>
    </fieldset>\`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'block min-w-0' }
})
export class GanttDemoIdentityMappings {
    readonly mappings = input.required<GanttImportCandidate['idMap']>();
    readonly label = input('Identity mappings');
    private readonly injector = inject(Injector);
    protected readonly pageSize = 10;
    protected readonly first = linkedSignal({ source: this.mappings, computation: () => 0 });
    protected readonly page = computed(() => this.mappings().slice(this.first(), this.first() + this.pageSize));
    protected readonly paginatorOptions: PaginatorPassThrough = {
        current: { 'aria-live': 'polite', class: 'max-sm:basis-full max-sm:text-center' },
        pcJumpToPageInput: { pcInputText: { root: { 'aria-label': 'Go to mapping page', title: 'Go to mapping page', style: { maxWidth: '5.25rem' } } } }
    };

    protected retainPagerFocus(event: MouseEvent): void {
        const { currentTarget: pager, target: button, detail } = event;

        if (detail !== 0 || !(pager instanceof HTMLElement) || !(button instanceof HTMLButtonElement) || button.matches(disabledPageButton)) return;

        const document = button.ownerDocument;

        if (document.activeElement !== button) return;

        afterNextRender(
            () => {
                const focused = document.activeElement;

                if (!button.isConnected || !button.matches(disabledPageButton) || (focused !== button && !(button.disabled && focused === document.body))) return;

                pager.querySelector<HTMLInputElement>('input[role="spinbutton"]:enabled')?.focus();
            },
            { injector: this.injector }
        );
    }
}`;

/** GanttDemoPlanToolbar.ts */
export const L_GanttDemoPlanToolbar_05a22c = `import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';

@Component({
    selector: 'gantt-demo-plan-toolbar',
    template: \`
        <div class="authoring-controls"><ng-content select="gantt-toolbar-ui" /></div>
        <div class="gantt-workflow-toolbar">
            <div class="gantt-workflow-group" role="group" aria-label="Plan context">
                <ng-content select="[workflowContext]" />
            </div>
            <div class="gantt-workflow-group" role="group" aria-label="Plan tools">
                <ng-content select="[workflowActions]" />
                <ng-content />
            </div>
        </div>
    \`,
    styles: \`
        gantt-demo-plan-toolbar[data-workflow] {
            container: gantt-demo-workflow / inline-size;
        }
        gantt-demo-plan-toolbar[data-workflow] > .authoring-controls:has(> gantt-toolbar-ui) {
            padding: 0.5rem 0.75rem;
        }
        gantt-demo-plan-toolbar > .gantt-workflow-toolbar:not(:has(.gantt-workflow-group:not(:empty))) {
            display: none;
        }
        @container gantt-demo-workflow (max-width: 40rem) {
            gantt-demo-plan-toolbar[data-workflow] > .authoring-controls:has(> gantt-toolbar-ui) {
                padding-block: 0.75rem;
            }
            gantt-demo-plan-toolbar[data-workflow] > .authoring-controls > gantt-toolbar-ui > :is(.gantt-primeone-toolbar, .gantt-tailwind-toolbar),
            gantt-demo-plan-toolbar[data-workflow] > .gantt-workflow-toolbar {
                row-gap: 0.75rem;
            }
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: { '[attr.data-workflow]': 'workflow() ? true : null', class: 'block w-full min-w-0' }
})
export class GanttDemoPlanToolbar {
    readonly workflow = input(false);
}`;

/** GanttDemoPopover.ts */
export const L_GanttDemoPopover_955ee3 = `/** Shared PrimeNG Popover options for Gantt demos: keep the gutter gap, hide the caret. */
export const ganttDemoPopoverStyleClass = 'gantt-demo-popover';

/** Documented Popover \`dt\` tokens. \`gutter\` is both the trigger gap and the arrow size; the arrow is hidden in CSS. */
export const ganttDemoPopoverDt = { gutter: '10px' } as const;

export const ganttDemoPopoverStyles = \`
    .gantt-demo-popover::before,
    .gantt-demo-popover::after {
        display: none;
    }
\`;`;

/** GanttDemoStatus.ts */
export const L_GanttDemoStatus_9bafa8 = `import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, ViewEncapsulation, afterNextRender, computed, effect, inject, signal, viewChild } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { ganttDemoPopoverDt, ganttDemoPopoverStyleClass, ganttDemoPopoverStyles } from '@/doc/gantt/shared/GanttDemoPopover';

interface StatusEntry {
    readonly key: string;
    readonly text: string;
    readonly urgent: boolean;
}

const itemSelector = '.p-gantt-diagnostic-list > li, [role="alert"]';
const urgentSeverities = new Set(['error', 'fatal']);
let nextId = 0;

/**
 * One-line demo status. Projected content is the source; the line shows one message at a time, the latest to appear.
 * Plain projected text is the demo message. Each \`[role="alert"]\` element and each Gantt diagnostic list item is its own entry.
 * When one update brings a demo message and diagnostics together, the demo message wins.
 * The other entries never stack in the line: a "+N more" button opens a Popover that lists them, newest first.
 * Gantt's floating gesture notice is hidden in a root whose status line carries \`p-gantt-diagnostics\`, so a failed change is reported once.
 */
@Component({
    selector: 'gantt-demo-status',
    imports: [ButtonDirective, Popover],
    standalone: true,
    template: \`
        <p class="gantt-demo-status-line" role="status" aria-atomic="true" [attr.aria-live]="current()?.urgent ? 'assertive' : 'polite'" [attr.title]="current()?.text || null">{{ current()?.text }}</p>
        @if (others().length) {
            <button
                pButton
                type="button"
                size="small"
                severity="secondary"
                [text]="true"
                class="gantt-demo-status-more"
                aria-haspopup="dialog"
                [attr.aria-label]="others().length + ' more ' + (others().length === 1 ? 'message' : 'messages')"
                [attr.aria-expanded]="more.overlayVisible()"
                [attr.aria-controls]="more.overlayVisible() ? panelId : null"
                (click)="more.toggle($event)"
            >
                +{{ others().length }} more
            </button>
        }
        <p-popover #more appendTo="body" ariaLabel="Other messages" [styleClass]="styleClass" [dt]="tokens" [pt]="{ root: { id: panelId, 'aria-modal': 'false' } }">
            <ng-template #content>
                <ul class="gantt-demo-status-more-list">
                    @for (entry of others(); track entry.key) {
                        <li [class.gantt-demo-status-more-urgent]="entry.urgent">{{ entry.text }}</li>
                    }
                </ul>
            </ng-template>
        </p-popover>
        <ng-content select="[ganttDemoStatusActions]" />
        <div #source class="gantt-demo-status-source"><ng-content /></div>
    \`,
    styles: [
        \`
            .gantt-demo-status {
                display: flex;
                align-items: center;
                gap: 0.75rem;
                box-sizing: border-box;
                flex: none;
                min-inline-size: 0;
                block-size: var(--gantt-demo-status-size, 2.75rem);
                padding: 0 1rem;
                overflow: hidden;
                border-top: 1px solid var(--p-content-border-color);
                color: var(--p-text-muted-color);
                font-size: 0.79rem;
                line-height: 1.25rem;
            }
            .gantt-demo-status-line {
                flex: 1 1 auto;
                min-inline-size: 0;
                margin: 0;
                overflow: hidden;
                white-space: nowrap;
                text-overflow: ellipsis;
            }
            .gantt-demo-status-urgent .gantt-demo-status-line {
                color: light-dark(var(--p-red-700), var(--p-red-300));
            }
            .gantt-demo-status > p-popover {
                display: contents;
            }
            .gantt-demo-status > .gantt-demo-status-more {
                flex: none;
                white-space: nowrap;
            }
            .gantt-demo-status-more-list {
                display: grid;
                gap: 0.5rem;
                max-inline-size: min(28rem, calc(100vw - 3.5rem));
                max-block-size: min(20rem, calc(100dvh - 5rem));
                margin: 0;
                padding: 0;
                overflow: auto;
                overscroll-behavior: contain;
                list-style: none;
                font-size: 0.875rem;
                overflow-wrap: anywhere;
            }
            .gantt-demo-status-more-urgent {
                color: light-dark(var(--p-red-700), var(--p-red-300));
            }
            .gantt-demo-status > [ganttDemoStatusActions] {
                display: flex;
                flex: none;
                align-items: center;
                gap: 0.5rem;
            }
            .gantt-demo-status-source {
                display: none !important;
            }
            .p-gantt-root:has(.gantt-demo-status-source .p-gantt-diagnostics) .p-gantt-gesture-handoff {
                display: none;
            }
        \`,
        ganttDemoPopoverStyles
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: { class: 'gantt-demo-status', '[class.gantt-demo-status-urgent]': '!!current()?.urgent' }
})
export class GanttDemoStatus {
    /** Present entries, newest first. */
    protected readonly entries = signal<readonly StatusEntry[]>([]);
    readonly diagnosticEntries = computed(() => this.entries().filter(({ key }) => key.startsWith('item:')));
    protected readonly current = computed<StatusEntry | undefined>(() => this.entries()[0]);
    protected readonly others = computed(() => this.entries().slice(1));
    protected readonly panelId = 'gantt-demo-status-more-' + nextId++;
    protected readonly styleClass = ganttDemoPopoverStyleClass;
    protected readonly tokens = ganttDemoPopoverDt;
    private readonly source = viewChild.required<ElementRef<HTMLElement>>('source');
    private readonly more = viewChild.required<Popover>('more');
    private order: string[] = [];

    constructor() {
        const destroyRef = inject(DestroyRef);

        effect(() => {
            if (!this.others().length && this.more().overlayVisible()) this.more().hide();
        });

        afterNextRender(() => {
            const source = this.source().nativeElement;
            const observer = new MutationObserver(() => this.read(source));

            this.read(source);
            observer.observe(source, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['data-severity', 'role'] });
            destroyRef.onDestroy(() => observer.disconnect());
        });
    }

    private read(source: HTMLElement): void {
        const entries = readEntries(source);
        const present = new Map(entries.map((entry) => [entry.key, entry]));

        this.order = this.order.filter((key) => present.has(key));

        const fresh = entries.filter((entry) => !this.order.includes(entry.key));
        const rank = (entry: StatusEntry) => (entry.key.startsWith('message:') ? 2 : entry.urgent ? 1 : 0);

        for (const entry of fresh.sort((left, right) => rank(left) - rank(right))) this.order.push(entry.key);

        const next = this.order.map((key) => present.get(key)!).reverse();
        const signature = (list: readonly StatusEntry[]) => list.map((entry) => entry.key + (entry.urgent ? '!' : '')).join('\\n');

        if (signature(next) !== signature(this.entries())) this.entries.set(next);
    }
}

/** Projected entries in document order: alerts and diagnostic items, then the plain demo message. */
function readEntries(source: HTMLElement): StatusEntry[] {
    const items = [...source.querySelectorAll<HTMLElement>(itemSelector)].filter((element) => !element.parentElement?.closest('[role="alert"]'));
    const entries: StatusEntry[] = [];

    for (const element of items) {
        const text = textOf(element);

        if (text) entries.push({ key: 'item:' + text, text, urgent: element.getAttribute('role') === 'alert' || urgentSeverities.has(element.dataset['severity'] ?? '') });
    }

    const message = textOf(source, (element) => element.matches(itemSelector) || element.matches('p-gantt-diagnostics'));

    if (message) entries.push({ key: 'message:' + message, text: message, urgent: false });

    return entries.filter((entry, index) => entries.findIndex((other) => other.key === entry.key) === index);
}

function textOf(root: Node, skip?: (element: Element) => boolean): string {
    const parts: string[] = [];

    const walk = (node: Node) => {
        for (const child of Array.from(node.childNodes)) {
            if (child.nodeType === Node.TEXT_NODE) parts.push(child.textContent ?? '');
            else if (child.nodeType === Node.ELEMENT_NODE && !skip?.(child as Element)) walk(child);
        }
    };

    walk(root);

    return parts
        .join(' ')
        .replace(/\\s+/g, ' ')
        .replace(/\\s+([.,;:!?])/g, '$1')
        .trim();
}`;

/** GanttScenarioLayout.ts */
export const L_GanttScenarioLayout_1e0d32 = `import { Directive, signal } from '@angular/core';

@Directive({
    selector: 'p-gantt-root[scenarioLayout]',
    standalone: true,
    host: { style: 'contain: inline-size; min-inline-size: 0; inline-size: 100%' },
    exportAs: 'scenarioLayout'
})
export class ScenarioLayout {
    readonly scale = signal<'day' | 'week' | 'month'>('day');
}`;

/** GanttWorkflowControls.ts */
export const L_GanttWorkflowControls_3257ab = `import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, ViewEncapsulation, input, model, output, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { GanttDemoScale } from '@/doc/gantt/shared/GanttDemoControls';

const controlStyles = \`
    .gantt-workflow-toolbar > .gantt-workflow-group:empty {
        display: none;
    }
    p-gantt-toolbar:has(> gantt-demo-plan-toolbar[data-workflow]),
    p-gantt-toolbar:has(> .gantt-workflow-toolbar) {
        padding: 0;
    }
    .gantt-workflow-toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem 0.75rem;
        padding: 0.5rem 0.75rem;
        min-width: 0;
        width: 100%;
    }
    .gantt-workflow-group {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.375rem;
        min-width: 0;
        max-width: 100%;
    }
    .gantt-workflow-toolbar .gantt-workflow-commands {
        margin-inline-start: auto;
    }
    @media (max-width: 640px) {
        .gantt-workflow-toolbar .gantt-workflow-commands {
            margin-inline-start: 0;
        }
    }
\`;

@Component({
    selector: 'gantt-demo-action',
    imports: [ButtonDirective, NgTemplateOutlet],
    template: \`
        <ng-template #caption>
            <ng-content />
        </ng-template>
        <button
            #button
            pButton
            size="small"
            class="gantt-demo-action-button"
            [severity]="appearance() === 'primary' ? 'primary' : 'secondary'"
            [outlined]="appearance() === 'outlined'"
            [text]="appearance() === 'text'"
            [type]="type()"
            [disabled]="disabled()"
            [attr.aria-label]="label()"
            [attr.aria-haspopup]="popup()"
            [attr.aria-expanded]="expanded()"
            [attr.aria-controls]="controls()"
            [attr.aria-pressed]="selected()"
            [attr.aria-disabled]="ariaDisabled()"
            (click)="press.emit($event)"
        >
            <ng-container [ngTemplateOutlet]="caption" />
        </button>
    \`,
    styles: [
        controlStyles,
        \`
            gantt-demo-action {
                display: inline-flex;
                min-width: 0;
                max-width: 100%;
            }
            gantt-demo-action .gantt-demo-action-button {
                max-width: 100%;
            }
        \`
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class GanttDemoAction {
    readonly appearance = input<'primary' | 'outlined' | 'text'>('outlined');
    readonly type = input<'button' | 'submit'>('button');
    readonly label = input<string>();
    readonly popup = input<'dialog' | 'menu'>();
    readonly expanded = input<boolean>();
    readonly controls = input<string>();
    readonly selected = input<boolean>();
    readonly disabled = input(false);
    readonly ariaDisabled = input<boolean>();
    readonly press = output<MouseEvent>();
    private readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('button');

    element(): HTMLButtonElement {
        return this.button().nativeElement;
    }
}

@Component({
    selector: 'gantt-demo-choice',
    imports: [FormsModule, Select, SelectButton],
    template: \`
        @if (segmented()) {
            <p-selectbutton
                [ariaLabel]="label()"
                [options]="options()"
                optionLabel="label"
                optionValue="value"
                [disabled]="disabled()"
                [allowEmpty]="false"
                [ngModel]="value()"
                (ngModelChange)="value.set($event)"
                [ngModelOptions]="{ standalone: true }"
            />
        } @else {
            <p-select [ariaLabel]="label()" [options]="options()" optionLabel="label" optionValue="value" [disabled]="disabled()" [ngModel]="value()" (ngModelChange)="value.set($event)" [ngModelOptions]="{ standalone: true }" appendTo="body" />
        }
    \`,
    styles: \`
        :host,
        p-select,
        p-selectbutton {
            display: inline-flex;
            min-width: 0;
            max-width: 100%;
            flex-wrap: wrap;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GanttDemoChoice<T extends string | number> {
    readonly label = input.required<string>();
    readonly options = input.required<{ label: string; value: T; disabled?: boolean }[]>();
    readonly value = model.required<T>();
    readonly segmented = input(false);
    readonly disabled = input(false);
}

let checkboxId = 0;

@Component({
    selector: 'gantt-demo-check',
    imports: [Checkbox, FormsModule],
    template: \`
        <label class="flex items-center gap-2" [for]="id">
            <p-checkbox [inputId]="id" [binary]="true" [disabled]="disabled()" [ngModel]="checked()" (ngModelChange)="checked.set($event)" [ngModelOptions]="{ standalone: true }" />
            {{ label() }}
        </label>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GanttDemoCheck {
    readonly label = input.required<string>();
    readonly checked = model.required<boolean>();
    readonly disabled = input(false);
    protected readonly id = 'gantt-demo-check-' + ++checkboxId;
}

/** Same timescale control as \`gantt-demo-scale\`, kept under this selector for the workflow toolbars. */
@Component({
    selector: 'gantt-demo-workflow-scale',
    imports: [GanttDemoScale],
    template: \`<gantt-demo-scale [(scale)]="scale" />\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GanttDemoWorkflowScale {
    readonly scale = model.required<'day' | 'week' | 'month'>();
}`;

/** PlanControls.ts */
export const L_PlanControls_2197dd = `import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { GanttDemoControls, GanttDemoScale } from '@/doc/gantt/shared/GanttDemoControls';

@Component({
    selector: 'gantt-plan-controls',
    imports: [GanttDemoControls, GanttDemoScale],
    template: \`
        <gantt-demo-controls [label]="label()">
            <gantt-demo-scale [(scale)]="scale" />
            <ng-content />
        </gantt-demo-controls>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'block' }
})
export class PlanControls {
    readonly label = input.required<string>();
    readonly scale = model<'day' | 'week' | 'month'>('day');
}`;

/** ResourceWorkloadPlan.ts */
export const L_ResourceWorkloadPlan_c3efd5 = `import { Directive, signal } from '@angular/core';
import { createGanttModel, type GanttColumn, type GanttView } from '@openng/optimus-ui/gantt';

const range = { start: '2026-11-16T00:00:00Z', end: '2026-11-19T00:00:00Z' };
const created = createGanttModel({
    id: 'resource-workload',
    projects: [{ id: 'field', name: 'Field work', zone: 'UTC', anchor: '2026-11-16T08:00:00Z', settings: { horizon: range } }],
    tasks: [
        { id: 'survey', name: 'Survey site', duration: { value: 8, unit: 'hour' } },
        { id: 'install', name: 'Install equipment', duration: { value: 8, unit: 'hour' } },
        { id: 'inspect', name: 'Inspect equipment', duration: { value: 4, unit: 'hour' }, constraint: { kind: 'start-not-before', at: '2026-11-17T08:00:00Z' } }
    ],
    resources: [
        { id: 'crew', name: 'Field crew', scope: { kind: 'project', projectId: 'field' }, kind: 'work', calendarId: 'standard', zone: 'UTC', capacity: { defaultUnits: '1', periods: [] } },
        { id: 'inspection', name: 'Inspection crew', scope: { kind: 'project', projectId: 'field' }, kind: 'work', calendarId: 'standard', zone: 'UTC', capacity: { defaultUnits: '1', periods: [] } }
    ],
    assignments: [
        ['survey', 'crew'],
        ['install', 'crew'],
        ['inspect', 'inspection']
    ].map(([taskId, resourceId]) => ({
        id: taskId + '-' + resourceId,
        projectId: 'field',
        task: { projectId: 'field', taskId },
        resource: { scope: 'project' as const, projectId: 'field', resourceId },
        kind: 'work' as const,
        units: '1',
        contour: { kind: 'flat' as const },
        participation: 'driving' as const
    }))
});

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\\n'));

const model = created.value;
let workloadDemoId = 0;

export const workloadWorkspace = \`
        <gantt-demo-controls label="Workload controls">
            <div class="grid gap-1">
                <span [id]="viewLabelId" class="text-xs font-medium text-muted-color">View</span>
                <p-selectbutton class="max-w-full flex-wrap" [ariaLabelledBy]="viewLabelId" [options]="views" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="view()" (ngModelChange)="view.set($event)" />
            </div>
            <div class="grid gap-1">
                <span [id]="intervalLabelId" class="text-xs font-medium text-muted-color">Load interval</span>
                <p-selectbutton class="max-w-full flex-wrap" [ariaLabelledBy]="intervalLabelId" [options]="buckets" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="bucket()" (ngModelChange)="bucket.set($event)" />
            </div>
            <label>Report time zone<p-select ariaLabel="Report time zone" [options]="zones" [ngModel]="zone()" (ngModelChange)="zone.set($event)" /></label>
        </gantt-demo-controls>
        <p-gantt-root scenarioLayout [value]="model" projectId="field" [readOnly]="true" [columns]="columns" [(view)]="view" [showDefaultDiagnostics]="false">
            <p-gantt-workspace style="max-height: 16rem; flex: none"><p-gantt-grid /><p-gantt-timeline [cellWidth]="120" /></p-gantt-workspace>
\`;

export const workloadFooter = \`            <p-gantt-histogram [zone]="zone()" [range]="range" [bucket]="bucket()" />
        </p-gantt-root>
    \`;

@Directive()
export class ResourceWorkloadPlan {
    private readonly id = ++workloadDemoId;
    readonly viewLabelId = \`gantt-workload-view-\${this.id}\`;
    readonly intervalLabelId = \`gantt-workload-interval-\${this.id}\`;
    readonly model = model;
    readonly range = range;
    readonly columns = [{ id: 'name', header: 'Task', value: { kind: 'builtin', field: 'name' } }] satisfies readonly GanttColumn[];
    readonly view = signal<GanttView>('resources');
    readonly bucket = signal<'day' | 'week' | 'month'>('day');
    readonly zone = signal('UTC');
    readonly zones = ['UTC', 'Europe/Berlin'];
    readonly views: { label: string; value: GanttView }[] = [
        { label: 'Tasks', value: 'tasks' },
        { label: 'Resources', value: 'resources' },
        { label: 'Assignments', value: 'assignments' }
    ];
    readonly buckets = [
        { label: 'Day', value: 'day' },
        { label: 'Week', value: 'week' },
        { label: 'Month', value: 'month' }
    ];
}`;

/** SetupPlan.ts */
export const L_SetupPlan_dfcba6 = `import { Directive, signal } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import type { GanttModel, GanttRoot, GanttSourceError, GanttTaskInteractionEvent } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { PlanControls } from '@/doc/gantt/shared/PlanControls';
import { GanttDemoStatus } from '@/doc/gantt/shared/GanttDemoStatus';

const deliveryPlan: GanttModel = {
    schemaVersion: { major: 1, minor: 0 },
    editVersion: 1,
    id: 'delivery-2026',
    name: 'Release delivery',
    editRevision: 0,
    settingsRevision: 0,
    projects: [
        {
            id: 'release',
            name: 'November delivery',
            direction: 'forward',
            anchor: '2026-11-16T06:00:00Z',
            calendarId: 'office',
            zone: 'Europe/Istanbul',
            statusDate: '2026-11-17T06:00:00Z',
            settings: {
                defaultTaskMode: 'auto',
                defaultEffortMode: 'fixed-duration',
                participation: 'independent',
                resourceCalendars: 'intersect',
                lagCalendar: 'successor',
                hoursPerDay: '8',
                hoursPerWeek: '40',
                physicalRollup: 'duration-weighted',
                horizon: { start: '2026-11-01T00:00:00Z', end: '2027-01-01T00:00:00Z' },
                timezoneRules: { provider: 'host-intl', version: 'host-unspecified', pinned: false }
            }
        }
    ],
    tasks: [
        {
            id: 'delivery',
            projectId: 'release',
            parentId: null,
            order: 0,
            kind: 'summary',
            name: 'Delivery',
            active: true,
            placement: 'scheduled',
            mode: 'auto',
            effortMode: 'fixed-duration',
            constraint: { kind: 'asap' },
            priority: 500,
            segments: []
        },
        {
            id: 'design',
            projectId: 'release',
            parentId: 'delivery',
            order: 0,
            kind: 'task',
            name: 'Design review',
            active: true,
            placement: 'scheduled',
            mode: 'manual',
            effortMode: 'fixed-duration',
            start: '2026-11-16T06:00:00Z',
            finish: '2026-11-16T14:00:00Z',
            duration: { basis: 'working', value: '28800', unit: 'second' },
            work: { value: '28800', unit: 'second' },
            constraint: { kind: 'asap' },
            priority: 600,
            actuals: {
                start: '2026-11-16T06:00:00Z',
                finish: '2026-11-16T14:00:00Z',
                duration: { basis: 'working', value: '28800', unit: 'second' },
                work: { value: '28800', unit: 'second' },
                remainingWork: { value: '0', unit: 'second' },
                remainingDuration: { basis: 'working', value: '0', unit: 'second' },
                segments: [{ id: 'design-done', range: { start: '2026-11-16T06:00:00Z', end: '2026-11-16T14:00:00Z' }, work: { value: '28800', unit: 'second' }, protected: true }]
            },
            completion: { duration: '1', work: '1', physical: '1' },
            segments: []
        },
        {
            id: 'build',
            projectId: 'release',
            parentId: 'delivery',
            order: 1,
            kind: 'task',
            name: 'Build package',
            active: true,
            placement: 'scheduled',
            mode: 'auto',
            effortMode: 'fixed-work',
            duration: { basis: 'working', value: '57600', unit: 'second' },
            work: { value: '57600', unit: 'second' },
            constraint: { kind: 'asap' },
            priority: 500,
            segments: [],
            completion: { physical: '0' }
        },
        {
            id: 'ship',
            projectId: 'release',
            parentId: 'delivery',
            order: 2,
            kind: 'milestone',
            name: 'Ship',
            active: true,
            placement: 'scheduled',
            mode: 'auto',
            effortMode: 'fixed-duration',
            duration: { basis: 'working', value: '0', unit: 'second' },
            deadline: '2026-11-20T14:00:00Z',
            constraint: { kind: 'asap' },
            priority: 500,
            segments: []
        }
    ],
    dependencies: [
        {
            id: 'design-build',
            projectId: 'release',
            from: { projectId: 'release', taskId: 'design' },
            to: { projectId: 'release', taskId: 'build' },
            type: 'FS',
            lag: { kind: 'duration', value: { basis: 'working', value: '0', unit: 'second' }, sign: 1, calendar: { kind: 'successor' } }
        },
        {
            id: 'build-ship',
            projectId: 'release',
            from: { projectId: 'release', taskId: 'build' },
            to: { projectId: 'release', taskId: 'ship' },
            type: 'FS',
            lag: { kind: 'duration', value: { basis: 'elapsed', value: '0', unit: 'second' }, sign: 1, calendar: { kind: 'successor' } }
        }
    ],
    calendars: [
        {
            id: 'office',
            name: 'Office 09:00 to 17:00',
            zone: 'Europe/Istanbul',
            week: [
                { day: 1, shifts: [{ start: '09:00:00', end: '17:00:00', endDay: 0 }] },
                { day: 2, shifts: [{ start: '09:00:00', end: '17:00:00', endDay: 0 }] },
                { day: 3, shifts: [{ start: '09:00:00', end: '17:00:00', endDay: 0 }] },
                { day: 4, shifts: [{ start: '09:00:00', end: '17:00:00', endDay: 0 }] },
                { day: 5, shifts: [{ start: '09:00:00', end: '17:00:00', endDay: 0 }] }
            ],
            workweeks: [],
            overrides: [],
            dst: { gap: 'next-valid', fold: 'both' }
        }
    ],
    resources: [{ id: 'ada', scope: { kind: 'document' }, kind: 'work', name: 'Ada', calendarId: 'office', zone: 'Europe/Istanbul', capacity: { defaultUnits: '1', periods: [] } }],
    assignments: [
        {
            id: 'ada-design',
            projectId: 'release',
            task: { projectId: 'release', taskId: 'design' },
            resource: { scope: 'document', resourceId: 'ada' },
            kind: 'work',
            units: '1',
            work: { value: '28800', unit: 'second' },
            actualWork: { value: '28800', unit: 'second' },
            remainingWork: { value: '0', unit: 'second' },
            actualPeriods: [{ range: { start: '2026-11-16T06:00:00Z', end: '2026-11-16T14:00:00Z' }, work: { value: '28800', unit: 'second' }, protected: true }],
            contour: { kind: 'flat' },
            participation: 'driving'
        },
        {
            id: 'ada-build',
            projectId: 'release',
            task: { projectId: 'release', taskId: 'build' },
            resource: { scope: 'document', resourceId: 'ada' },
            kind: 'work',
            units: '1',
            work: { value: '57600', unit: 'second' },
            contour: { kind: 'flat' },
            participation: 'driving'
        }
    ],
    baselines: [],
    rateTables: [],
    costs: [],
    levelingDecisions: [],
    externalIds: [],
    customFields: [],
    extensions: [],
    versions: [],
    scenarios: [],
    provenance: []
};

export const setupImports = [PlanControls, ScenarioLayout, GanttModule, ButtonModule, GanttDemoStatus];

export const setupWorkspace = \`
        <gantt-plan-controls label="Plan controls" [(scale)]="scale">
                <p-button severity="secondary" label="Edit build" [disabled]="!planReady()" (onClick)="gantt.getActions().edit(build)" [outlined]="true" />
                <p-button label="Undo" severity="secondary" [disabled]="!canUndo()" (onClick)="gantt.getActions().undo()" [text]="true" />
                <p-button label="Invalid project" severity="secondary" (onClick)="projectId.set('missing')" [text]="true" />
                <p-button label="Restore project" severity="secondary" (onClick)="restore()" [text]="true" />
                <p-button label="Reload plan" severity="secondary" (onClick)="reload()" [outlined]="true" />
            </gantt-plan-controls>
        <p-gantt-root
            scenarioLayout
            #gantt="pGanttRoot"
            [value]="value()"
            [projectId]="projectId()"
            style="height: auto"
            (ready)="acceptPlan(gantt)"
            (commit)="acceptCommit(gantt)"
            (sourceError)="sourceError($event)"
            (taskClick)="selected($event)"
            [showDefaultDiagnostics]="false"
        >
            <p-gantt-workspace style="max-height: 22rem; flex: none"><p-gantt-grid /><p-gantt-timeline [scale]="scale()" [cellWidth]="112" /></p-gantt-workspace>
\`;

export const setupFooter = \`
            <gantt-demo-status>{{ message() }} Accepted commits: {{ commits() }}.<p-gantt-diagnostics /></gantt-demo-status>
        </p-gantt-root>
    \`;

@Directive()
export class SetupPlan {
    readonly value = signal(deliveryPlan);
    readonly scale = signal<'day' | 'week' | 'month'>('day');
    readonly projectId = signal('release');
    readonly build = { projectId: 'release', taskId: 'build' };
    readonly message = signal('Select a task or edit Build package.');
    readonly commits = signal(0);
    readonly planReady = signal(false);
    readonly canUndo = signal(false);
    acceptPlan(root: GanttRoot): void {
        this.planReady.set(true);
        this.updateUndo(root);
    }
    private updateUndo(root: GanttRoot): void {
        this.canUndo.set(root.getStore().getPublication().canUndo);
    }
    acceptCommit(root: GanttRoot): void {
        this.commits.update((count) => count + 1);
        this.updateUndo(root);
    }
    sourceError(error: GanttSourceError): void {
        this.message.set(error.diagnostics[0]?.message ?? 'Source rejected.');
    }
    selected(event: GanttTaskInteractionEvent): void {
        this.message.set(\`Selected \${event.task.name}.\`);
    }
    restore(): void {
        this.projectId.set('release');
        this.message.set('The accepted plan and history are preserved.');
    }
    reload(): void {
        this.planReady.set(false);
        this.value.set(structuredClone(deliveryPlan));
        this.canUndo.set(false);
        this.projectId.set('release');
        this.message.set('Reloaded the original plan with a fresh history.');
    }
}`;

/** SiteDeliveryPlan.ts */
export const L_SiteDeliveryPlan_5e2457 = `import { createGanttModel } from '@openng/optimus-ui/gantt';

const created = createGanttModel({
    id: 'plan-appearance',
    projects: [{ id: 'delivery', name: 'Site delivery', zone: 'UTC', anchor: '2026-11-16T08:00:00Z' }],
    tasks: [
        { id: 'survey', name: 'Survey site', duration: { value: 12, unit: 'hour' } },
        { id: 'install', name: 'Install kit', duration: { value: 16, unit: 'hour' } },
        { id: 'handover', name: 'Handover', kind: 'milestone', duration: { value: 0, unit: 'hour' }, constraint: { kind: 'must-start', at: '2026-11-16T15:00:00Z' } }
    ]
});

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\\n'));

export const siteDeliveryPlan = created.value;`;

/** id.ts */
export const L_id_ed1189 = `export function createId(): string {
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));

    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;

    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

    return \`\${hex.slice(0, 8)}-\${hex.slice(8, 12)}-\${hex.slice(12, 16)}-\${hex.slice(16, 20)}-\${hex.slice(20)}\`;
}`;
