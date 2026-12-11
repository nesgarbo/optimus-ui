/* Source listings of the shared demo helpers printed by the Gantt examples pages. */

/** CapacityWindow.ts */
export const L_CapacityWindow_314fc5 = `import type { GanttRange, GanttResourceRef, GanttSnapshot, GanttTaskRef } from '@openng/optimus-ui/gantt';
import { queryGanttLoad } from '@openng/optimus-ui/gantt';

export function capacityWindow(snapshot: GanttSnapshot, zone: string, range: GanttRange, resource: GanttResourceRef) {
    if (snapshot.status !== 'ready') return;

    const result = queryGanttLoad(snapshot, { zone, range, resources: [resource], bucket: 'day' });

    if (!result.ok || result.value.status !== 'complete') return;

    const { buckets } = result.value;
    const booked = buckets.reduce((sum, item) => sum + Number(item.demand.value) / 3600, 0);
    const capacity = buckets.reduce((sum, item) => sum + Number(item.capacity.value) / 3600, 0);
    const overloads = buckets.flatMap((item) => item.overloads);
    const assignments = new Map(snapshot.schedule?.assignments.map((item) => [JSON.stringify([item.assignment.projectId, item.assignment.assignmentId]), item.periods]));
    const tasks = new Map<string, GanttTaskRef>();

    for (const assignment of snapshot.model.assignments) {
        const ref = assignment.resource;

        if (ref.resourceId !== resource.resourceId || ref.scope !== resource.scope || (ref.scope === 'project' && resource.scope === 'project' && ref.projectId !== resource.projectId)) continue;

        const periods = assignments.get(JSON.stringify([assignment.projectId, assignment.id]));

        if (periods?.some((period) => Number(period.work.value) > 0 && overloads.some((overload) => Date.parse(period.range.start) < Date.parse(overload.end) && Date.parse(period.range.end) > Date.parse(overload.start)))) {
            const task = assignment.task;

            tasks.set(JSON.stringify([task.projectId, task.taskId]), task);
        }
    }

    const scale = Math.max(booked, capacity, 1);

    return {
        booked,
        capacity,
        bookedShare: (booked * 100) / scale,
        capacityShare: (capacity * 100) / scale,
        overbooked: overloads.length > 0,
        tasks: [...tasks.values()]
    };
}`;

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

/** GanttDemoInlineEditor.ts */
export const L_GanttDemoInlineEditor_6c4ec6 = `import { Directive, ElementRef, afterNextRender, inject, input, output } from '@angular/core';

@Directive({
    selector: 'form[ganttDemoInlineEditor]',
    host: { '(keydown)': 'guardDismiss($event)' }
})
export class GanttDemoInlineEditor {
    readonly dismissible = input(true);
    readonly opened = output<void>();

    constructor() {
        const form = inject<ElementRef<HTMLFormElement>>(ElementRef).nativeElement;

        afterNextRender(() => {
            this.opened.emit();
            form.querySelector<HTMLElement>('input:enabled')?.focus();
        });
    }

    protected guardDismiss(event: KeyboardEvent): void {
        if (event.key === 'Escape' && !this.dismissible()) event.preventDefault();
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

/** MaintenancePlan.ts */
export const L_MaintenancePlan_bc5ca6 = `export type MaintenanceLanguage = 'en-US' | 'de-DE' | 'ar-AE';
type Translation = Record<MaintenanceLanguage, string>;
type City = 'berlin' | 'newYork' | 'dubai';

interface MaintenanceTask {
    readonly id: string;
    readonly city: City;
    readonly name: Translation;
    readonly start: string;
    readonly finish: string;
}

export const maintenanceCities = {
    berlin: { zone: 'Europe/Berlin', name: { 'en-US': 'Berlin', 'de-DE': 'Berlin', 'ar-AE': 'برلين' } },
    newYork: { zone: 'America/New_York', name: { 'en-US': 'New York', 'de-DE': 'New York', 'ar-AE': 'نيويورك' } },
    dubai: { zone: 'Asia/Dubai', name: { 'en-US': 'Dubai', 'de-DE': 'Dubai', 'ar-AE': 'دبي' } }
} as const satisfies Record<City, { zone: string; name: Translation }>;

export type MaintenanceZone = (typeof maintenanceCities)[City]['zone'];

export const maintenanceProjectId = 'maintenance';
export const maintenanceHandoffId = 'MH-01';
export const maintenanceAnchor = '2026-10-24T22:00:00Z';
export const maintenanceCalendar = {
    id: 'maintenance-coverage',
    name: 'Maintenance coverage',
    zone: maintenanceCities.berlin.zone,
    week: ([1, 2, 3, 4, 5, 6, 7] as const).map((day) => ({ day, shifts: [{ start: '00:00:00', end: '00:00:00', endDay: 1 as const }] }))
};

export const maintenanceTasks: readonly MaintenanceTask[] = [
    { id: maintenanceHandoffId, city: 'berlin', name: { 'en-US': 'Berlin handoff', 'de-DE': 'Übergabe Berlin', 'ar-AE': 'تسليم برلين' }, start: '2026-10-25T00:30:00Z', finish: '2026-10-25T01:30:00Z' },
    { id: 'MH-02', city: 'berlin', name: { 'en-US': 'Stage spares', 'de-DE': 'Ersatzteile', 'ar-AE': 'تجهيز القطع' }, start: maintenanceAnchor, finish: '2026-10-24T23:00:00Z' },
    { id: 'MH-03', city: 'berlin', name: { 'en-US': 'Save config', 'de-DE': 'Konfig sichern', 'ar-AE': 'حفظ الإعدادات' }, start: '2026-10-24T22:30:00Z', finish: '2026-10-24T23:30:00Z' },
    { id: 'MH-04', city: 'berlin', name: { 'en-US': 'Drain traffic', 'de-DE': 'Verkehr ableiten', 'ar-AE': 'تحويل الحركة' }, start: '2026-10-24T23:30:00Z', finish: '2026-10-25T00:30:00Z' },
    { id: 'MH-05', city: 'newYork', name: { 'en-US': 'Verify metrics', 'de-DE': 'Metriken prüfen', 'ar-AE': 'فحص المؤشرات' }, start: '2026-10-25T01:30:00Z', finish: '2026-10-25T03:30:00Z' },
    { id: 'MH-06', city: 'newYork', name: { 'en-US': 'Watch errors', 'de-DE': 'Fehler prüfen', 'ar-AE': 'مراقبة الأخطاء' }, start: '2026-10-25T01:45:00Z', finish: '2026-10-25T04:30:00Z' },
    { id: 'MH-07', city: 'newYork', name: { 'en-US': 'Check replicas', 'de-DE': 'Replikate prüfen', 'ar-AE': 'فحص النسخ' }, start: '2026-10-25T02:30:00Z', finish: '2026-10-25T04:00:00Z' },
    { id: 'MH-08', city: 'newYork', name: { 'en-US': 'Reopen traffic', 'de-DE': 'Verkehr freigeben', 'ar-AE': 'استئناف الحركة' }, start: '2026-10-25T04:30:00Z', finish: '2026-10-25T05:15:00Z' },
    { id: 'MH-09', city: 'newYork', name: { 'en-US': 'Brief Dubai', 'de-DE': 'Übergabe Dubai', 'ar-AE': 'تسليم دبي' }, start: '2026-10-25T05:15:00Z', finish: '2026-10-25T06:15:00Z' },
    { id: 'MH-10', city: 'dubai', name: { 'en-US': 'Test failover', 'de-DE': 'Failover testen', 'ar-AE': 'اختبار التبديل' }, start: '2026-10-25T06:15:00Z', finish: '2026-10-25T08:15:00Z' },
    { id: 'MH-11', city: 'dubai', name: { 'en-US': 'Check alerts', 'de-DE': 'Alarme prüfen', 'ar-AE': 'فحص التنبيهات' }, start: '2026-10-25T06:15:00Z', finish: '2026-10-25T09:00:00Z' },
    { id: 'MH-12', city: 'dubai', name: { 'en-US': 'Verify backups', 'de-DE': 'Backups prüfen', 'ar-AE': 'فحص الاحتياطيات' }, start: '2026-10-25T07:00:00Z', finish: '2026-10-25T09:30:00Z' },
    { id: 'MH-13', city: 'dubai', name: { 'en-US': 'Seal logs', 'de-DE': 'Logs sichern', 'ar-AE': 'حفظ السجلات' }, start: '2026-10-25T21:30:00Z', finish: '2026-10-25T23:00:00Z' },
    { id: 'MH-14', city: 'dubai', name: { 'en-US': 'Close window', 'de-DE': 'Wartungsende', 'ar-AE': 'إنهاء الصيانة' }, start: '2026-10-25T23:00:00Z', finish: '2026-10-26T00:30:00Z' },
    { id: 'MH-15', city: 'berlin', name: { 'en-US': 'File report', 'de-DE': 'Bericht ablegen', 'ar-AE': 'إيداع التقرير' }, start: '2026-10-26T00:30:00Z', finish: '2026-10-26T02:00:00Z' }
];

export const maintenanceLinks = [
    ['MH-03', 'MH-04'],
    ['MH-04', maintenanceHandoffId],
    [maintenanceHandoffId, 'MH-05'],
    ['MH-06', 'MH-08'],
    ['MH-08', 'MH-09'],
    ['MH-09', 'MH-10'],
    ['MH-12', 'MH-13'],
    ['MH-13', 'MH-14'],
    ['MH-14', 'MH-15']
] as const;

export const maintenanceLocales = {
    'en-US': {
        label: 'English',
        intl: 'en-US',
        zone: 'Display zone',
        language: 'Language',
        rtl: 'RTL layout',
        reverse: 'Reverse time',
        reset: 'Reset display',
        tasks: 'Maintenance tasks',
        timeline: 'Maintenance timeline',
        clockChange: 'Clock change',
        start: 'Starts',
        finish: 'Ends',
        empty: 'Select a task to see its local times',
        earlierLeft: 'Earlier dates on the left',
        earlierRight: 'Earlier dates on the right'
    },
    'de-DE': {
        label: 'Deutsch',
        intl: 'de-DE',
        zone: 'Anzeigezone',
        language: 'Sprache',
        rtl: 'RTL-Layout',
        reverse: 'Zeit umkehren',
        reset: 'Ansicht zurücksetzen',
        tasks: 'Wartungsaufgaben',
        timeline: 'Wartungszeitachse',
        clockChange: 'Zeitumstellung',
        start: 'Beginn',
        finish: 'Ende',
        empty: 'Aufgabe für die Ortszeiten auswählen',
        earlierLeft: 'Frühere Daten links',
        earlierRight: 'Frühere Daten rechts'
    },
    'ar-AE': {
        label: 'العربية',
        intl: 'ar-AE-u-nu-latn',
        zone: 'المنطقة الزمنية',
        language: 'اللغة',
        rtl: 'التخطيط من اليمين',
        reverse: 'عكس الزمن',
        reset: 'إعادة ضبط العرض',
        tasks: 'مهام الصيانة',
        timeline: 'الجدول الزمني للصيانة',
        clockChange: 'تغيير الساعة',
        start: 'البداية',
        finish: 'النهاية',
        empty: 'اختر مهمة لعرض توقيتها المحلي',
        earlierLeft: 'الأوقات الأسبق على اليسار',
        earlierRight: 'الأوقات الأسبق على اليمين'
    }
} satisfies Record<MaintenanceLanguage, Record<string, string>>;`;

/** UtilityCrewDispatchPlan.ts */
export const L_UtilityCrewDispatchPlan_153647 = `import { createGanttModel, type GanttAssignmentRecord, type GanttCalendarInput, type GanttProposalReview, type GanttRange, type GanttResourceRef, type GanttSnapshot, type GanttTaskRef, type GanttWork } from '@openng/optimus-ui/gantt';
import { queryGanttLoad } from '@openng/optimus-ui/gantt';

export const projectId = 'utility-dispatch';
export const zone = 'UTC';
export const openingDay = '2026-11-23';
const holiday = '2026-11-25';
const workingCalendar = 'weekday-shift';
const hillsCalendar = 'hills-shift';

export const shifts = [
    { label: 'Mon 23 Nov', value: openingDay },
    { label: 'Tue 24 Nov', value: '2026-11-24' },
    { label: 'Wed 25 Nov · holiday', value: holiday },
    { label: 'Thu 26 Nov', value: '2026-11-26' },
    { label: 'Fri 27 Nov', value: '2026-11-27' }
];

export const crews = [
    { id: 'north', name: 'North crew', calendarId: workingCalendar },
    { id: 'river', name: 'River crew', calendarId: workingCalendar },
    { id: 'hills', name: 'Hills crew', calendarId: hillsCalendar }
] as const;

const vehicles = [
    { id: 'van-12', name: 'Van 12' },
    { id: 'truck-04', name: 'Truck 04' },
    { id: 'van-08', name: 'Van 08' }
] as const;

type CrewId = (typeof crews)[number]['id'];
type VehicleId = (typeof vehicles)[number]['id'];
type WorkOrder = {
    number: number;
    name: string;
    day: string;
    start: number;
    finish: number;
    skill: string;
    crew: CrewId;
    vehicle: VehicleId;
    contour?: 'work' | 'units';
};

const workOrders: readonly WorkOrder[] = [
    { number: 101, name: 'Replace hydrant valve', day: openingDay, start: 8, finish: 12, skill: 'Valve service', crew: 'north', vehicle: 'van-12' },
    { number: 102, name: 'Flush Birch main', day: openingDay, start: 8, finish: 12, skill: 'Main flushing', crew: 'north', vehicle: 'truck-04', contour: 'work' },
    { number: 103, name: 'Read zone meters', day: openingDay, start: 12, finish: 16, skill: 'Metering', crew: 'north', vehicle: 'van-08', contour: 'units' },
    { number: 104, name: 'Inspect lift station', day: openingDay, start: 12, finish: 14, skill: 'Pump inspection', crew: 'river', vehicle: 'truck-04' },
    { number: 105, name: 'Exercise Oak valves', day: '2026-11-24', start: 8, finish: 11, skill: 'Valve service', crew: 'north', vehicle: 'van-12' },
    { number: 106, name: 'Trace service lateral', day: '2026-11-24', start: 11, finish: 14, skill: 'Leak detection', crew: 'north', vehicle: 'van-12' },
    { number: 107, name: 'Clean wet well screen', day: '2026-11-24', start: 8, finish: 10, skill: 'Pump inspection', crew: 'river', vehicle: 'truck-04' },
    { number: 108, name: 'Test high water alarm', day: '2026-11-24', start: 10, finish: 13, skill: 'Controls', crew: 'river', vehicle: 'truck-04' },
    { number: 109, name: 'Survey Ridge pressure', day: '2026-11-24', start: 8, finish: 12, skill: 'Leak detection', crew: 'hills', vehicle: 'van-08' },
    { number: 110, name: 'Swap park meter', day: '2026-11-24', start: 12, finish: 14, skill: 'Metering', crew: 'hills', vehicle: 'van-08' },
    { number: 111, name: 'Log bridge crossing', day: '2026-11-24', start: 14, finish: 16, skill: 'Field survey', crew: 'hills', vehicle: 'van-08' },
    { number: 112, name: 'Repair Cedar hydrant', day: '2026-11-26', start: 8, finish: 12, skill: 'Valve service', crew: 'north', vehicle: 'van-12' },
    { number: 113, name: 'Verify meter seals', day: '2026-11-26', start: 12, finish: 15, skill: 'Metering', crew: 'north', vehicle: 'van-12' },
    { number: 114, name: 'Check standby pump', day: '2026-11-26', start: 8, finish: 11, skill: 'Pump inspection', crew: 'river', vehicle: 'truck-04' },
    { number: 115, name: 'Sample reservoir inlet', day: '2026-11-26', start: 11, finish: 14, skill: 'Water sampling', crew: 'river', vehicle: 'truck-04' },
    { number: 116, name: 'Survey school connection', day: '2026-11-26', start: 8, finish: 10, skill: 'Field survey', crew: 'hills', vehicle: 'van-08' },
    { number: 117, name: 'Log tank levels', day: '2026-11-26', start: 10, finish: 13, skill: 'Metering', crew: 'hills', vehicle: 'van-08' },
    { number: 118, name: 'Mark isolation points', day: '2026-11-26', start: 13, finish: 15, skill: 'Valve service', crew: 'hills', vehicle: 'van-08' },
    { number: 119, name: 'Flush Maple dead end', day: '2026-11-27', start: 8, finish: 11, skill: 'Main flushing', crew: 'north', vehicle: 'van-12' },
    { number: 120, name: 'Confirm hydrant pressure', day: '2026-11-27', start: 11, finish: 13, skill: 'Valve service', crew: 'north', vehicle: 'van-12' },
    { number: 121, name: 'Service grit pump', day: '2026-11-27', start: 8, finish: 12, skill: 'Pump inspection', crew: 'river', vehicle: 'truck-04' },
    { number: 122, name: 'Test West panel', day: '2026-11-27', start: 12, finish: 15, skill: 'Controls', crew: 'river', vehicle: 'truck-04' },
    { number: 123, name: 'Check backflow assembly', day: '2026-11-27', start: 8, finish: 12, skill: 'Valve service', crew: 'hills', vehicle: 'van-08' },
    { number: 124, name: 'Read district meters', day: '2026-11-27', start: 12, finish: 15, skill: 'Metering', crew: 'hills', vehicle: 'van-08' }
];

const closedShifts = [
    { day: holiday, calendarId: workingCalendar, reason: 'District holiday' },
    { day: openingDay, calendarId: hillsCalendar, reason: 'Crew training' }
];

const shiftAnomalies = (calendarId: string) => closedShifts.filter((entry) => entry.calendarId === calendarId).map(({ day, reason }) => ({ id: day, priority: 1, rule: { kind: 'dates' as const, start: day, end: day }, shifts: [], reason }));

const instant = (day: string, hour: number) => day + 'T' + String(hour).padStart(2, '0') + ':00:00Z';
const taskId = (order: WorkOrder) => 'wo-' + order.number;

export const ref = (id: string): GanttTaskRef => ({ projectId, taskId: id });
export const resource = (id: string): GanttResourceRef => ({ scope: 'document', resourceId: id });

const calendar: GanttCalendarInput = {
    id: workingCalendar,
    name: 'Dispatch shift',
    zone,
    week: ([1, 2, 3, 4, 5] as const).map((day) => ({ day, shifts: [{ start: '08:00:00', end: '16:00:00', endDay: 0 }] })),
    overrides: shiftAnomalies(workingCalendar)
};

function assignment(order: WorkOrder, equipment = false): GanttAssignmentRecord {
    const id = taskId(order);
    const range = { start: instant(order.day, order.start), end: instant(order.day, order.finish) };
    let contour: GanttAssignmentRecord['contour'] = { kind: 'flat' };

    if (!equipment && order.contour === 'work') contour = { kind: 'work', periods: [{ range, work: { value: order.finish - order.start, unit: 'hour' } }] };

    if (!equipment && order.contour === 'units') contour = { kind: 'units', periods: [{ range, units: '0.5' }] };

    return {
        id: id + (equipment ? '-vehicle' : '-crew'),
        projectId,
        task: ref(id),
        resource: resource(equipment ? order.vehicle : order.crew),
        kind: 'work',
        units: '1',
        contour,
        participation: 'report-only'
    };
}

const created = createGanttModel({
    id: projectId,
    projects: [
        {
            id: projectId,
            name: 'Utility dispatch',
            anchor: instant(openingDay, 8),
            zone,
            calendarId: workingCalendar,
            settings: { horizon: { start: instant(openingDay, 0), end: instant('2026-11-30', 0) } }
        }
    ],
    calendars: [calendar, { id: hillsCalendar, name: 'Hills shift', zone, baseId: workingCalendar, week: [], overrides: shiftAnomalies(hillsCalendar) }],
    customFields: [{ id: 'skill', namespace: 'dispatch', name: 'skill', owner: 'task', valueType: 'text', required: true }],
    tasks: workOrders.map((order) => ({
        id: taskId(order),
        name: 'WO-' + order.number + ' ' + order.name,
        mode: 'manual',
        start: instant(order.day, order.start),
        finish: instant(order.day, order.finish),
        data: { 'dispatch:skill': order.skill }
    })),
    resources: [
        ...crews.map((crew) => ({
            id: crew.id,
            name: crew.name,
            kind: 'work' as const,
            scope: { kind: 'document' as const },
            calendarId: crew.calendarId,
            zone,
            capacity: { defaultUnits: '1', periods: crew.id === 'north' ? [{ range: { start: instant(openingDay, 12), end: instant(openingDay, 16) }, units: '0.5' }] : [] }
        })),
        ...vehicles.map((vehicle) => ({ ...vehicle, kind: 'work' as const, scope: { kind: 'document' as const }, calendarId: workingCalendar, zone, capacity: { defaultUnits: '1', periods: [] } }))
    ],
    assignments: workOrders.flatMap((order) => [assignment(order), assignment(order, true)])
});

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\\n'));

export const dispatchPlan = created.value;

export function closure(crewId: string, day: string): string | undefined {
    const crew = crews.find(({ id }) => id === crewId);

    return closedShifts.find((shift) => shift.day === day && (shift.calendarId === workingCalendar || shift.calendarId === crew?.calendarId))?.reason;
}

export function allowDispatch({ readProposal }: GanttProposalReview): boolean {
    const { candidate, transaction } = readProposal();

    if (transaction.commands.some((command) => command.kind === 'set-task-date')) return false;

    return !candidate.assignments.some(({ task, resource }) => {
        if (!crews.some(({ id }) => id === resource.resourceId)) return false;

        const order = candidate.tasks.find(({ id, projectId }) => id === task.taskId && projectId === task.projectId);

        return !!order?.start && !!closure(resource.resourceId, order.start.slice(0, 10));
    });
}

export function crewLoad(snapshot: GanttSnapshot, day: string) {
    return queryGanttLoad(snapshot, {
        zone,
        range: { start: instant(day, 0), end: new Date(Date.parse(instant(day, 0)) + 86_400_000).toISOString() },
        bucket: 'day',
        resources: crews.map(({ id }) => resource(id))
    });
}

export function overlap(a: GanttRange, b: GanttRange): boolean {
    return Date.parse(a.start) < Date.parse(b.end) && Date.parse(a.end) > Date.parse(b.start);
}

export function hours(work: GanttWork): number {
    return Number(work.value) / 3600;
}`;

/** dispatch-styles.ts */
export const L_dispatch_styles_e9094f = `export const dispatchStyles = \`
        .dispatch {
            container: utility-dispatch / inline-size;
            min-inline-size: 0;
        }
        p-gantt-root {
            block-size: auto;
            min-inline-size: 0;
        }
        .dispatch-toolbar,
        .dispatch-actions,
        .dispatch-order-actions,
        .dispatch-editor-actions {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.5rem;
            min-inline-size: 0;
        }
        .dispatch-toolbar {
            justify-content: space-between;
            padding: 0.75rem 1rem;
        }
        .dispatch-toolbar p,
        .dispatch-orders p,
        .dispatch-editor-order p,
        .dispatch-editor > p {
            margin: 0;
            color: var(--p-text-muted-color);
            font-size: 0.875rem;
        }
        .dispatch-toolbar h3,
        .dispatch-orders h4,
        .dispatch-editor h2 {
            margin: 0;
            font-size: 1rem;
            font-weight: 600;
            line-height: 1.5;
        }
        .dispatch-load-slot {
            block-size: 10.5rem;
            overflow: auto;
        }
        .dispatch-load {
            list-style: none;
            padding: 0;
            margin: 0;
            font-size: 0.875rem;
            font-variant-numeric: tabular-nums;
        }
        .dispatch-bucket {
            display: grid;
            grid-template-columns: minmax(9rem, 1fr) minmax(9rem, 1.25fr) minmax(7rem, 0.75fr) minmax(8rem, auto);
            align-items: center;
            gap: 0.75rem;
            border-block-start: 1px solid var(--p-content-border-color);
            padding: 0.5rem 1rem;
        }
        .dispatch-actions [data-unavailable] {
            opacity: var(--p-disabled-opacity, 0.6);
        }
        .dispatch-order-current {
            background: var(--p-highlight-background);
            border-radius: var(--p-content-border-radius);
        }
        .dispatch-selected {
            background: var(--p-content-hover-background);
        }
        .dispatch-crew,
        .dispatch-measure {
            display: grid;
            gap: 0.25rem;
            min-inline-size: 0;
        }
        .dispatch-crew small {
            color: var(--p-text-muted-color);
        }
        .dispatch-track {
            position: relative;
            block-size: 0.5rem;
            border-radius: var(--p-content-border-radius);
            background: light-dark(var(--p-surface-200), var(--p-surface-700));
            color: var(--p-primary-color);
        }
        .dispatch-demand {
            display: block;
            block-size: 100%;
            border-radius: inherit;
            background: currentColor;
        }
        .dispatch-limit {
            position: absolute;
            inset-block: -0.125rem;
            border-inline-start: 2px solid var(--p-text-color);
        }
        .dispatch-overload {
            color: light-dark(var(--p-red-700), var(--p-red-300));
        }
        .dispatch-state {
            font-weight: 500;
        }
        .dispatch-orders {
            display: grid;
            gap: 0.25rem;
            max-block-size: min(24rem, calc(100dvh - 5rem));
            overflow: auto;
        }
        .dispatch-feedback {
            margin: 0;
            padding: 0.5rem 1rem;
            color: var(--p-text-color);
            font-size: 0.875rem;
        }
        .p-gantt-workspace.dispatch-workspace {
            min-block-size: 0;
            block-size: 20rem;
            flex: none;
            border-block-start: 1px solid var(--p-content-border-color);
        }
        :host ::ng-deep .dispatch-workspace .p-gantt-taskbar,
        :host ::ng-deep .dispatch-workspace .p-gantt-taskbar > [data-edge] {
            cursor: pointer;
            touch-action: auto;
        }
        :host ::ng-deep .dispatch-workspace .dispatch-tooltips-dismissed .p-gantt-tooltip,
        :host ::ng-deep .dispatch-workspace .p-gantt-taskbar:not(:hover, :focus-visible) + .p-gantt-tooltip {
            display: none;
        }
        .dispatch-editor {
            display: grid;
            align-content: start;
            gap: 0.75rem;
            min-inline-size: 0;
        }
        .dispatch-editor-choice {
            display: grid;
            grid-template-columns: auto minmax(0, 1fr);
            align-items: center;
            gap: 0.5rem;
            font-size: 0.875rem;
            justify-items: start;
        }
        .dispatch-editor-actions {
            margin-inline-start: auto;
            justify-content: end;
        }
        .dispatch-editor .dispatch-editor-notice {
            color: light-dark(var(--p-red-700), var(--p-red-300));
        }
        .dispatch-editor-notice {
            block-size: 2.5rem;
            overflow: auto;
        }
        @container utility-dispatch (width < 36rem) {
            .dispatch-load-slot {
                block-size: 19rem;
            }
            .dispatch-bucket {
                grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
                gap: 0.25rem 0.75rem;
            }
            .dispatch-bucket > gantt-demo-action {
                justify-self: start;
            }
        }
    \`;`;

/** dispatch-tooltip.ts */
export const L_dispatch_tooltip_5b6f63 = `import type { DestroyRef } from '@angular/core';

export function installDispatchTooltipDismissal(timeline: HTMLElement, destroy: DestroyRef): void {
    const listeners = new AbortController();
    const { signal } = listeners;
    let pressedPointer: number | undefined;

    const clearPress = () => {
        pressedPointer = undefined;
        timeline.classList.remove('dispatch-tooltips-dismissed');
    };

    const release = (event: PointerEvent) => {
        if (event.pointerId === pressedPointer) clearPress();
    };

    timeline.addEventListener(
        'pointerdown',
        (event) => {
            if (event.button !== 0 || !(event.target instanceof Element) || event.target.closest('button')) return;

            if (!event.target.closest('.p-gantt-taskbar')) return;

            event.preventDefault();
            event.stopPropagation();
            pressedPointer ??= event.pointerId;
            timeline.classList.add('dispatch-tooltips-dismissed');

            const focused = timeline.ownerDocument.activeElement;

            if (focused instanceof HTMLElement && timeline.contains(focused) && focused.matches('.p-gantt-taskbar')) focused.blur();
        },
        { capture: true, signal }
    );
    window.addEventListener('pointerup', release, { signal });
    window.addEventListener('pointercancel', release, { signal });
    window.addEventListener('blur', clearPress, { signal });
    destroy.onDestroy(() => listeners.abort());
}`;

/** downloadArtifact.ts */
export const L_downloadArtifact_abef41 = `import type { GanttArtifact } from '@openng/optimus-ui/gantt';

export function downloadArtifact(artifact: GanttArtifact | null): void {
    if (!artifact) return;

    const url = URL.createObjectURL(new Blob([new Uint8Array(artifact.bytes)], { type: artifact.mediaType }));
    const link = document.createElement('a');

    link.href = url;
    link.download = artifact.filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}`;

/** fixture.ts */
export const L_fixture_c85b56 = `interface PermitActivity {
    id: string;
    name: string;
    hours: number;
}

interface PermitLink {
    from: string;
    to: string;
    lag?: { hours: number; basis: 'working' | 'elapsed' };
}

export const permitProject = {
    id: 'occupancy-permit',
    start: '2027-02-01T08:00:00Z',
    statutoryFinish: '2027-02-12T16:00:00Z',
    office: { start: '08:00:00', end: '16:00:00' },
    weekdays: [1, 2, 3, 4, 5],
    closures: [
        { id: 'regional-training', date: '2027-02-03', reason: 'Inspector training' },
        { id: 'civic-closure', date: '2027-02-09', reason: 'Permit office closed' }
    ]
} as const;

export const handover = 'handover';
export const fireInspection = 'fire-inspection';
export const publicNotice = 'public-notice';
export const noticeLink = fireInspection + ':' + publicNotice;
export const lateInspection = { start: '2027-02-12T14:00:00Z', finish: '2027-02-12T16:00:00Z' };

export const permitActivities: readonly PermitActivity[] = [
    { id: handover, name: 'Permit handover', hours: 0 },
    { id: fireInspection, name: 'Fire inspection', hours: 2 },
    { id: publicNotice, name: 'Publish notice', hours: 2 },
    { id: 'access-check', name: 'Inspect access routes', hours: 3 },
    { id: 'photo-log', name: 'File access photos', hours: 1 },
    { id: 'app-intake', name: 'Log application', hours: 4 },
    { id: 'plan-review', name: 'Review marked plans', hours: 8 },
    { id: 'alarm-test', name: 'Test fire alarm', hours: 6 },
    { id: 'pump-test', name: 'Test fire pumps', hours: 5 },
    { id: 'fire-dossier', name: 'Compile fire dossier', hours: 6 },
    { id: 'door-test', name: 'Test accessible doors', hours: 4 },
    { id: 'vent-test', name: 'Inspect ventilation', hours: 4 },
    { id: 'sign-exits', name: 'Check exit signage', hours: 4 },
    { id: 'clear-list', name: 'Clear punch list', hours: 5 },
    { id: 'prepare-permit', name: 'Prepare permit', hours: 4 },
    { id: 'counter-check', name: 'Check clerk packet', hours: 2 }
];

export const permitLinks: readonly PermitLink[] = [
    { from: 'app-intake', to: 'plan-review' },
    { from: 'plan-review', to: 'alarm-test' },
    { from: 'plan-review', to: 'pump-test' },
    { from: 'alarm-test', to: 'fire-dossier' },
    { from: 'pump-test', to: 'fire-dossier' },
    { from: 'fire-dossier', to: fireInspection },
    { from: fireInspection, to: publicNotice, lag: { hours: 24, basis: 'elapsed' } },
    { from: publicNotice, to: handover, lag: { hours: 4, basis: 'working' } },
    { from: 'plan-review', to: 'door-test' },
    { from: 'plan-review', to: 'photo-log' },
    { from: 'door-test', to: 'access-check' },
    { from: 'photo-log', to: 'access-check' },
    { from: 'plan-review', to: 'vent-test' },
    { from: 'plan-review', to: 'sign-exits' },
    { from: 'access-check', to: 'clear-list' },
    { from: 'vent-test', to: 'clear-list' },
    { from: 'sign-exits', to: 'clear-list' },
    { from: 'clear-list', to: 'prepare-permit' },
    { from: 'prepare-permit', to: 'counter-check' },
    { from: 'counter-check', to: handover }
];`;

/** fixture.ts */
export const L_fixture_d3301a = `interface RestartActivity {
    id: string;
    name: string;
    hours: number;
}

interface RestartLink {
    from: string;
    to: string;
    type?: 'SS' | 'FF' | 'SF';
    workingLagHours?: number;
}

export const restartProject = {
    id: 'line-4',
    start: '2027-01-11T08:00:00Z',
    deadline: '2027-01-15T12:00:00Z',
    shift: { start: '08:00:00', end: '16:00:00' },
    weekdays: [1, 2, 3, 4, 5]
} as const;

export const restartGate = 'line-restart';
export const acceptanceTest = 'acceptance-test';
export const forecastHours = 16;
export const recoveryHours = 8;

export const signedPlans = [
    { id: 'commissioning-signoff', name: 'Commissioning sign-off', at: '2027-01-07T16:00:00Z', acceptanceHours: 4 },
    { id: 'quality-signoff', name: 'Quality sign-off', at: '2027-01-08T16:00:00Z', acceptanceHours: 8 }
] as const;

export const restartActivities: readonly RestartActivity[] = [
    { id: restartGate, name: 'Restart line 4', hours: 0 },
    { id: acceptanceTest, name: 'Acceptance test', hours: forecastHours },
    { id: 'quality-release', name: 'Quality release', hours: 2 },
    { id: 'washdown', name: 'Line washdown', hours: 2 },
    { id: 'interlock-validation', name: 'Validate interlocks', hours: 2 },
    { id: 'checkweigher', name: 'Calibrate checkweigher', hours: 2 },
    { id: 'isolate', name: 'Isolate line power', hours: 2 },
    { id: 'lockout', name: 'Check lockout points', hours: 2 },
    { id: 'strip', name: 'Remove old conveyor', hours: 4 },
    { id: 'frame', name: 'Fit conveyor frame', hours: 4 },
    { id: 'conduit', name: 'Route conduit', hours: 2 },
    { id: 'belt', name: 'Align transfer belts', hours: 2 },
    { id: 'guards', name: 'Fit safety guards', hours: 2 },
    { id: 'wiring', name: 'Wire field devices', hours: 4 },
    { id: 'panel-dressing', name: 'Dress control panel', hours: 2 },
    { id: 'plc', name: 'Load PLC recipe', hours: 3 },
    { id: 'interlock-watch', name: 'Staff temporary watch', hours: 2 },
    { id: 'drive', name: 'Tune conveyor drive', hours: 2 },
    { id: 'sensor-check', name: 'Check infeed sensors', hours: 1 },
    { id: 'labels', name: 'Load label stock', hours: 1 },
    { id: 'label-scan', name: 'Verify barcode read', hours: 1 },
    { id: 'samples', name: 'Stage sample cartons', hours: 2 },
    { id: 'spares', name: 'Audit changeover spares', hours: 3 },
    { id: 'brief', name: 'Brief shift operators', hours: 1 }
];

export const restartLinks: readonly RestartLink[] = [
    { from: 'isolate', to: 'lockout' },
    { from: 'lockout', to: 'strip' },
    { from: 'strip', to: 'frame' },
    { from: 'frame', to: 'conduit', type: 'SS' },
    { from: 'frame', to: 'belt' },
    { from: 'belt', to: 'guards' },
    { from: 'conduit', to: 'wiring' },
    { from: 'wiring', to: 'panel-dressing', type: 'FF' },
    { from: 'panel-dressing', to: 'plc' },
    { from: 'guards', to: 'interlock-validation' },
    { from: 'plc', to: 'interlock-validation' },
    { from: 'lockout', to: 'interlock-watch' },
    { from: 'interlock-validation', to: 'interlock-watch', type: 'SF' },
    { from: 'belt', to: 'drive' },
    { from: 'plc', to: 'sensor-check' },
    { from: 'drive', to: 'checkweigher' },
    { from: 'sensor-check', to: 'checkweigher' },
    { from: 'lockout', to: 'labels' },
    { from: 'labels', to: 'label-scan' },
    { from: 'plc', to: 'label-scan' },
    { from: 'guards', to: 'washdown' },
    { from: 'washdown', to: acceptanceTest, workingLagHours: 2 },
    { from: 'interlock-validation', to: acceptanceTest },
    { from: 'checkweigher', to: acceptanceTest },
    { from: 'label-scan', to: acceptanceTest },
    { from: 'samples', to: acceptanceTest },
    { from: acceptanceTest, to: 'quality-release' },
    { from: 'spares', to: 'brief' },
    { from: 'interlock-watch', to: 'brief' },
    { from: 'quality-release', to: restartGate },
    { from: 'brief', to: restartGate }
];`;

/** id.ts */
export const L_id_ed1189 = `export function createId(): string {
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));

    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;

    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

    return \`\${hex.slice(0, 8)}-\${hex.slice(8, 12)}-\${hex.slice(12, 16)}-\${hex.slice(16, 20)}-\${hex.slice(20)}\`;
}`;

/** schedule.ts */
export const L_schedule_3a74c6 = `import { createGanttModel, type GanttCommand, type GanttDependencyRecord, type GanttStore } from '@openng/optimus-ui/gantt';
import { fireInspection, handover, lateInspection, permitActivities, permitLinks, permitProject } from '@/doc/gantt/shared/fixed-date-permit-handover/fixture';

const { id: projectId, start, statutoryFinish, office, weekdays, closures } = permitProject;
const calendarId = 'permit-office';

export const permitRef = (taskId: string) => ({ projectId, taskId });

const created = createGanttModel({
    id: 'fixed-date-permit-handover',
    projects: [{ id: projectId, name: 'Occupancy permit', zone: 'UTC', direction: 'backward', anchor: statutoryFinish, analysisStart: start, calendarId }],
    calendars: [
        {
            id: calendarId,
            name: 'Permit office hours',
            zone: 'UTC',
            week: weekdays.map((day) => ({ day, shifts: [{ ...office, endDay: 0 }] })),
            overrides: closures.map(({ id, date, reason }) => ({ id, priority: 1, rule: { kind: 'dates', start: date, end: date }, shifts: [], reason }))
        }
    ],
    tasks: permitActivities.map(({ id, name, hours }) => ({
        id,
        name,
        kind: id === handover ? 'milestone' : 'task',
        duration: { value: hours, unit: 'hour' },
        constraint: id === handover ? { kind: 'must-finish', at: statutoryFinish } : { kind: 'alap' }
    })),
    dependencies: permitLinks.map<GanttDependencyRecord>(({ from, to, lag }) => ({
        id: from + ':' + to,
        projectId,
        from: permitRef(from),
        to: permitRef(to),
        type: 'FS',
        lag: { kind: 'duration', sign: 1, value: { value: lag?.hours ?? 0, unit: 'hour', basis: lag?.basis ?? 'working' }, calendar: { kind: 'project' } }
    }))
});

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join(' '));

export const permitModel = created.value;

export function planDirection(store: GanttStore, direction: 'forward' | 'backward'): GanttCommand[] {
    const { projects, tasks } = store.getSnapshot().model;
    const backward = direction === 'backward';

    return [
        { kind: 'put', collection: 'projects', record: { ...projects[0], direction, anchor: backward ? statutoryFinish : start } },
        ...tasks.filter(({ id }) => id !== handover).map<GanttCommand>((task) => ({ kind: 'put', collection: 'tasks', record: { ...task, constraint: { kind: backward ? 'alap' : 'asap' } } }))
    ];
}

export function delayFireInspection(store: GanttStore): GanttCommand {
    const task = store.getSnapshot().model.tasks.find(({ id }) => id === fireInspection)!;

    return { kind: 'put', collection: 'tasks', record: { ...task, mode: 'manual', constraint: { kind: 'asap' }, ...lateInspection } };
}`;

/** schedule.ts */
export const L_schedule_c02c60 = `import { createGanttModel, createGanttStore, type GanttCommand, type GanttDependencyRecord, type GanttModel, type GanttReadonly, type GanttStore } from '@openng/optimus-ui/gantt';
import { acceptanceTest, forecastHours, restartActivities, restartGate, restartLinks, restartProject, signedPlans } from '@/doc/gantt/shared/packaging-line-restart/fixture';

const { id: projectId, start, deadline, shift, weekdays } = restartProject;
const calendarId = 'line-4-shifts';

export const restartRef = (taskId: string) => ({ projectId, taskId });

function restartModel(acceptanceHours: number) {
    const created = createGanttModel({
        id: 'packaging-line-restart',
        projects: [{ id: projectId, name: 'Line 4 restart', zone: 'UTC', anchor: start, calendarId }],
        calendars: [{ id: calendarId, name: 'Day shift', zone: 'UTC', week: weekdays.map((day) => ({ day, shifts: [{ ...shift, endDay: 0 }] })) }],
        tasks: restartActivities.map(({ id, name, hours }) => ({
            id,
            name,
            kind: id === restartGate ? 'milestone' : 'task',
            duration: { value: id === acceptanceTest ? acceptanceHours : hours, unit: 'hour' },
            deadline: id === restartGate ? deadline : undefined
        })),
        dependencies: restartLinks.map<GanttDependencyRecord>(({ from, to, type, workingLagHours = 0 }) => ({
            id: from + ':' + to,
            projectId,
            from: restartRef(from),
            to: restartRef(to),
            type: type ?? 'FS',
            lag: { kind: 'duration', sign: 1, value: { value: workingLagHours, unit: 'hour', basis: 'working' }, calendar: { kind: 'project' } }
        }))
    });

    if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join(' '));

    return created.value;
}

function openRestartStore(model: GanttReadonly<GanttModel>): GanttStore {
    const created = createGanttStore(model, { mode: 'managed', calculation: { kind: 'project', projectId } });

    if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join(' '));

    return created.value;
}

export function acceptanceDuration(store: GanttStore, value: number): GanttCommand {
    const task = store.getSnapshot().model.tasks.find(({ id }) => id === acceptanceTest)!;

    return { kind: 'put', collection: 'tasks', record: { ...task, duration: { value, unit: 'hour', basis: 'working' } } };
}

export async function openPackagingForecast(): Promise<GanttStore> {
    const history = openRestartStore(restartModel(signedPlans[0].acceptanceHours));

    try {
        const transact = async (id: string, command: GanttCommand) => {
            const result = await history.transact({ id, base: history.getVersionContext(), origin: { kind: 'api' }, commands: [command] });

            if (result.status !== 'committed') throw new Error(result.diagnostics.map(({ message }) => message).join(' ') || result.status);
        };

        const initial = await history.calculate({});

        if (!initial.ok) throw new Error(initial.diagnostics.map(({ message }) => message).join(' '));

        for (const plan of signedPlans) {
            if (plan !== signedPlans[0]) await transact('revise-' + plan.id, acceptanceDuration(history, plan.acceptanceHours));

            await transact('capture-' + plan.id, { kind: 'capture-baseline', id: plan.id, name: plan.name, projectId, at: plan.at });
        }

        await transact('open-current-forecast', acceptanceDuration(history, forecastHours));

        return openRestartStore(history.getSnapshot().model);
    } finally {
        history.dispose();
    }
}`;
