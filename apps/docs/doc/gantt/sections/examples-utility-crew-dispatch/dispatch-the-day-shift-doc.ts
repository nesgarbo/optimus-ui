import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { UtilityCrewDispatchDemo } from '../../demos/examples-utility-crew-dispatch-utility-crew-dispatch-demo';
import {
    L_GanttDemoControlRow_c3c089,
    L_GanttDemoControls_3507d3,
    L_GanttDemoEditorDialog_d7d32c,
    L_GanttDemoPopover_955ee3,
    L_GanttDemoStatus_9bafa8,
    L_GanttWorkflowControls_3257ab,
    L_UtilityCrewDispatchPlan_153647,
    L_dispatch_styles_e9094f,
    L_dispatch_tooltip_5b6f63
} from '../features-d4-listings';

@Component({
    selector: 'gantt-examples-utility-crew-dispatch-dispatch-the-day-shift-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, UtilityCrewDispatchDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                North crew has <strong>10 h used and 6 h available</strong> on Monday. Its capacity drops to half at noon. Choose <strong>Show work orders</strong> on the North crew row to reveal the two orders that overlap from 08:00 to 12:00 UTC.
            </p>
        </app-docsectiontext>
        <div class="card">
            <utility-crew-dispatch-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">UtilityCrewDispatchDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
    `
})
export class GanttExamplesUtilityCrewDispatchDispatchTheDayShiftDoc {
    readonly demoMain: Code = {
        typescript: `import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, ViewEncapsulation, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { GanttRoot, injectGanttStore, type GanttColumn, type GanttEditorPayload, type GanttRange, type GanttReadonly, type GanttTaskRef } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import type { GanttLoadResult } from '@openng/optimus-ui/gantt';
import { GanttResourceEditorUI } from '@openng/optimus-ui/gantt';
import { GanttDemoAction, GanttDemoChoice } from '@/doc/gantt/shared/GanttWorkflowControls';
import { GanttDemoStatus } from '@/doc/gantt/shared/GanttDemoStatus';
import { Popover } from '@openng/optimus-ui/popover';
import { TabsModule } from '@openng/optimus-ui/tabs';
import { GanttDemoEditorDialog, GanttDemoEditorSession } from '@/doc/gantt/shared/GanttDemoEditorDialog';
import { ganttDemoPopoverDt, ganttDemoPopoverStyleClass, ganttDemoPopoverStyles } from '@/doc/gantt/shared/GanttDemoPopover';
import { allowDispatch, closure, crewLoad, crews, dispatchPlan, hours, openingDay, overlap, projectId, ref, resource, shifts } from '@/doc/gantt/shared/utility-dispatch/UtilityCrewDispatchPlan';
import { dispatchStyles } from '@/doc/gantt/shared/utility-dispatch/dispatch-styles';
import { installDispatchTooltipDismissal } from '@/doc/gantt/shared/utility-dispatch/dispatch-tooltip';

type ShiftBucket = GanttLoadResult['buckets'][number];

@Component({
    selector: 'utility-crew-dispatch-demo',
    imports: [NgTemplateOutlet, GanttModule, GanttDemoAction, GanttDemoChoice, GanttDemoStatus, Popover, TabsModule, GanttDemoEditorDialog, GanttDemoEditorSession, GanttResourceEditorUI],
    template: \`
        <section class="dispatch" aria-label="Utility dispatch board">
            <p-gantt-root [store]="store" [projectId]="projectId" [columns]="columns()" [(selection)]="selection" [showDefaultDiagnostics]="false" [historyShortcuts]="false">
                <header class="dispatch-toolbar">
                    <div>
                        <h3>Day shift</h3>
                        <p>08:00–16:00 UTC</p>
                    </div>
                    <div class="dispatch-actions">
                        <gantt-demo-choice label="Shift date" [options]="shifts" [value]="day()" (valueChange)="changeDay($event)" />
                        <gantt-demo-action appearance="text" [attr.data-unavailable]="!snapshot().canUndo || saving() ? true : null" [ariaDisabled]="!snapshot().canUndo || saving()" (press)="undo()">Undo</gantt-demo-action>
                    </div>
                </header>
                <div class="dispatch-load-slot">
                    @if (load(); as result) {
                        @if (result.ok) {
                            <ul class="dispatch-load" role="list" aria-label="Crew capacity">
                                @for (bucket of result.value.buckets; track bucket.resource.resourceId) {
                                    @let crewId = bucket.resource.resourceId;
                                    @let used = hours(bucket.demand);
                                    @let available = hours(bucket.capacity);
                                    <li class="dispatch-bucket" [class.dispatch-selected]="selectedCrew() === crewId">
                                        <div class="dispatch-crew">
                                            <strong>{{ crewName(crewId) }}</strong>
                                            @if (closure(crewId, day()); as reason) {
                                                <small>{{ reason }}</small>
                                            } @else if (crewId === 'north' && day() === openingDay) {
                                                <small>Half capacity after 12:00</small>
                                            }
                                        </div>
                                        <div class="dispatch-measure">
                                            <span
                                                ><strong>{{ hourLabel(used) }} h</strong> used / {{ hourLabel(available) }} h available</span
                                            >
                                            <div class="dispatch-track" aria-hidden="true" [class.dispatch-overload]="bucket.overloads.length">
                                                <span class="dispatch-demand" [style.inline-size.%]="(used / loadScale()) * 100"></span>
                                                @if (available) {
                                                    <span class="dispatch-limit" [style.inset-inline-start.%]="(available / loadScale()) * 100"></span>
                                                }
                                            </div>
                                        </div>
                                        <span class="dispatch-state" [class.dispatch-overload]="bucket.overloads.length">
                                            @if (bucket.overloads.length) {
                                                {{ used > available ? 'Overloaded by ' + hourLabel(used - available) + ' h' : 'Overloaded' }}
                                            } @else if (!available) {
                                                Closed
                                            } @else if (used === available) {
                                                At capacity
                                            } @else {
                                                {{ hourLabel(available - used) }} h free
                                            }
                                        </span>
                                        @if (used) {
                                            <gantt-demo-action
                                                #ordersTrigger
                                                popup="dialog"
                                                [appearance]="bucket.overloads.length ? 'primary' : 'text'"
                                                [label]="'Show work orders for ' + crewName(crewId)"
                                                [expanded]="ordersPopover.overlayVisible() && selectedCrew() === crewId"
                                                [controls]="ordersPopover.overlayVisible() && selectedCrew() === crewId ? causesId : undefined"
                                                (press)="showOrders(bucket, ordersPopover, $event, ordersTrigger.element())"
                                                >Show work orders</gantt-demo-action
                                            >
                                        }
                                    </li>
                                }
                            </ul>
                        } @else {
                            <p class="dispatch-feedback" role="status">{{ result.diagnostics[0]?.message }}</p>
                        }
                    } @else {
                        <p class="dispatch-feedback" role="status">Calculating crew hours</p>
                    }
                </div>
                <p-popover
                    #ordersPopover
                    appendTo="body"
                    ariaLabel="Crew work orders"
                    [styleClass]="popoverClass"
                    [dt]="popoverTokens"
                    [style]="{ maxWidth: 'min(28rem, calc(100vw - 2rem))' }"
                    [pt]="{ root: { 'aria-modal': 'false' } }"
                    (onHide)="dismissOrders(ordersPopover)"
                >
                    <ng-template #content>
                        @if (selectedBucket(); as bucket) {
                            <div class="dispatch-orders" [id]="causesId" tabindex="-1" autofocus (keydown.escape)="ordersPopover.target?.focus({ preventScroll: true }); ordersPopover.hide()">
                                <div>
                                    <h4>{{ crewName(bucket.resource.resourceId) }} work orders</h4>
                                    @if (bucket.overloads[0]; as range) {
                                        <p>Overlap {{ time(range.start) }}–{{ time(range.end) }} UTC</p>
                                    }
                                </div>
                                <div class="dispatch-order-actions" role="group" aria-label="Work orders in this bucket">
                                    @for (task of contributingOrders(); track task.id) {
                                        <gantt-demo-action appearance="text" [label]="task.name" [selected]="selectedOrder() === task.id" [class.dispatch-order-current]="selectedOrder() === task.id" (press)="locate(task.id)">{{
                                            task.name
                                        }}</gantt-demo-action>
                                    } @empty {
                                        <p>No work orders in this bucket</p>
                                    }
                                </div>
                                @if (selectedOrder(); as id) {
                                    @if (assignmentFor(id)) {
                                        <gantt-demo-action appearance="outlined" popup="dialog" (press)="editFromOrders(id, ordersPopover)">Edit assignment</gantt-demo-action>
                                    }
                                }
                            </div>
                        }
                    </ng-template>
                </p-popover>
                <gantt-demo-status>{{ feedback() }}</gantt-demo-status>

                <p-gantt-workspace #workspace class="dispatch-workspace" [gridWidth]="compact() ? 148 : 340">
                    <p-gantt-grid label="Utility work orders" />
                    <p-gantt-timeline #timeline label="Dispatch schedule" [cellWidth]="144" />
                </p-gantt-workspace>

                <gantt-demo-editor-dialog #dialog header="Edit crew assignment" width="28rem" height="32rem" [dismissible]="!saving()">
                    <ng-container [ngTemplateOutlet]="editorOutlet" [ngTemplateOutletContext]="{ $implicit: dialog }" />
                </gantt-demo-editor-dialog>

                <ng-template #editorOutlet let-dialog>
                    <p-gantt-editor>
                        <ng-container *pGanttEditorDef="'assignments'; let editor">
                            <ng-template [ganttDemoEditorSession]="editor" (opened)="dialog.open($event)" (closed)="dialog.close($event); clearDraft()">
                                <ng-container [ngTemplateOutlet]="editorContent" [ngTemplateOutletContext]="{ $implicit: editor }" />
                            </ng-template>
                        </ng-container>
                    </p-gantt-editor>
                </ng-template>

                <ng-template #editorContent let-editor>
                    <div class="dispatch-editor">
                        @if (assignmentFor(editor.task.id); as assignment) {
                            @let shift = editor.task.start?.slice(0, 10) ?? '';
                            @let chosen = recipient() || suggestedCrew(assignment.resource.resourceId, shift);
                            <div class="dispatch-editor-order">
                                <h2 tabindex="-1">{{ editor.task.name }}</h2>
                                <p>{{ crewName(assignment.resource.resourceId) }} · {{ vehicleName(editor.task.id) }} · {{ editor.task.data['dispatch:skill'] }}</p>
                            </div>
                            <p-tabs value="reassign">
                                <p-tablist>
                                    <p-tab value="reassign">Reassign</p-tab>
                                    <p-tab value="details" [disabled]="saving()">Assignment details</p-tab>
                                </p-tablist>
                                <p-tabpanels>
                                    <p-tabpanel value="reassign">
                                        <div class="dispatch-editor-choice">
                                            <span>New crew</span>
                                            <gantt-demo-choice label="New crew" [options]="destinations(assignment.resource.resourceId, shift)" [disabled]="saving()" [value]="chosen" (valueChange)="selectRecipient($event)" />
                                        </div>
                                        <p class="dispatch-editor-notice" role="alert">{{ error() }}</p>
                                        <div class="dispatch-editor-actions">
                                            <gantt-demo-action appearance="text" [disabled]="saving()" (press)="cancel(editor)">Cancel</gantt-demo-action>
                                            <gantt-demo-action appearance="primary" [disabled]="!chosen || saving()" (press)="reassign(editor, chosen)">Reassign crew</gantt-demo-action>
                                        </div>
                                    </p-tabpanel>
                                    <p-tabpanel value="details">
                                        <gantt-resource-editor-ui [resource]="assignment.resource" />
                                    </p-tabpanel>
                                </p-tabpanels>
                            </p-tabs>
                        } @else {
                            <h2 tabindex="-1">{{ editor.task.name }}</h2>
                            <p>This work order has no crew assignment.</p>
                            <gantt-demo-action (press)="cancel(editor)">Close</gantt-demo-action>
                        }
                    </div>
                </ng-template>
            </p-gantt-root>
        </section>
    \`,
    styles: [dispatchStyles, ganttDemoPopoverStyles],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class UtilityCrewDispatchDemo {
    protected readonly popoverClass = ganttDemoPopoverStyleClass;
    protected readonly popoverTokens = ganttDemoPopoverDt;
    protected readonly store = injectGanttStore(dispatchPlan, { calculation: { kind: 'project', projectId }, beforeTransaction: allowDispatch });
    protected readonly snapshot = signal(this.store.getSnapshot());
    protected readonly selection = signal<readonly GanttTaskRef[]>([]);
    protected readonly day = signal(openingDay);
    protected readonly selectedCrew = signal<string | null>(null);
    protected readonly selectedOrder = signal<string | null>(null);
    private openingOrderEditor = false;
    protected readonly feedback = signal('');
    protected readonly recipient = signal('');
    protected readonly error = signal('');
    protected readonly saving = signal(false);
    protected readonly projectId = projectId;
    protected readonly openingDay = openingDay;
    protected readonly shifts = shifts;
    protected readonly hours = hours;
    protected readonly hourLabel = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format;
    protected readonly closure = closure;
    protected readonly causesId = 'dispatch-causes-' + ++nextDispatch;
    protected readonly compact = signal(false);
    protected readonly columns = computed<readonly GanttColumn[]>(() => [
        { id: 'name', header: 'Work order', width: this.compact() ? 148 : 228, value: { kind: 'builtin', field: 'name' } },
        { id: 'skill', header: 'Skill', width: 112, value: { kind: 'custom', fieldId: 'skill' } }
    ]);
    protected readonly load = computed(() => this.snapshot().schedule && crewLoad(this.snapshot(), this.day()));
    private readonly buckets = computed(() => {
        const load = this.load();

        return load?.ok ? load.value.buckets : [];
    });
    protected readonly loadScale = computed(() => Math.max(12, ...this.buckets().map(({ demand, capacity }) => Math.max(hours(demand), hours(capacity)))));
    protected readonly selectedBucket = computed(() => this.buckets().find(({ resource }) => resource.resourceId === this.selectedCrew()));
    protected readonly contributingOrders = computed(() => {
        const bucket = this.selectedBucket();

        return bucket ? this.ordersIn(bucket) : [];
    });
    private readonly root = viewChild.required(GanttRoot);
    private readonly workspace = viewChild.required('workspace', { read: ElementRef<HTMLElement> });
    private readonly timeline = viewChild.required('timeline', { read: ElementRef<HTMLElement> });

    constructor() {
        const destroy = inject(DestroyRef);
        const zone = inject(NgZone);

        afterNextRender({
            read: () => {
                const workspace = this.workspace().nativeElement;
                const update = (width: number) => this.compact.set(width < 520);
                const observer = new ResizeObserver(([entry]) => update(entry.contentRect.width));

                update(workspace.clientWidth);
                observer.observe(workspace);
                destroy.onDestroy(() => observer.disconnect());
                zone.runOutsideAngular(() => installDispatchTooltipDismissal(this.timeline().nativeElement, destroy));
            }
        });
        destroy.onDestroy(this.store.subscribe(() => this.snapshot.set(this.store.getSnapshot())));
    }

    protected crewName(id: string): string {
        return crews.find((crew) => crew.id === id)?.name ?? id;
    }

    protected changeDay(day: string): void {
        this.day.set(day);
        this.clearOrders();
        this.feedback.set('');
    }

    private clearOrders(): void {
        this.selectedCrew.set(null);
        this.selectedOrder.set(null);
        this.selection.set([]);
    }

    protected showOrders(bucket: ShiftBucket, popover: Popover, event: MouseEvent, trigger: HTMLButtonElement): void {
        if (popover.overlayVisible() && popover.target === trigger) {
            popover.hide();

            return;
        }

        const orders = this.ordersIn(bucket);
        const first = orders[0];

        this.selectedCrew.set(bucket.resource.resourceId);
        this.selectedOrder.set(first?.id ?? null);
        this.selection.set(orders.map(({ id }) => ref(id)));
        if (first) this.root().getActions().reveal(ref(first.id));

        const wasOpen = popover.overlayVisible();

        popover.show(event, trigger);
        if (wasOpen) popover.align();
    }

    protected dismissOrders(popover: Popover): void {
        if (!this.openingOrderEditor && !popover.overlayVisible()) this.clearOrders();

        this.openingOrderEditor = false;
    }

    protected editFromOrders(id: string, popover: Popover): void {
        this.openingOrderEditor = true;
        popover.hide();
        this.openEditor(id, popover.target);
    }

    protected locate(id: string): void {
        this.selectedOrder.set(id);
        this.selection.set([ref(id)]);
        this.root().getActions().reveal(ref(id));
    }

    private ordersIn(bucket: ShiftBucket) {
        const { model, schedule } = this.snapshot();
        const ranges: readonly GanttRange[] = bucket.overloads.length ? bucket.overloads : [bucket.range];
        const ids = new Set(schedule?.assignments.filter((assignment) => assignment.periods.some(({ range }) => ranges.some((window) => overlap(range, window)))).map(({ assignment }) => assignment.assignmentId));
        const orders = new Set(model.assignments.filter(({ id, resource }) => ids.has(id) && resource.resourceId === bucket.resource.resourceId).map(({ task }) => task.taskId));

        return model.tasks.filter(({ id }) => orders.has(id));
    }

    protected time(instant: string): string {
        return instant.slice(11, 16);
    }

    protected assignmentFor(id: string) {
        return this.snapshot().model.assignments.find((assignment) => assignment.id === id + '-crew');
    }

    protected vehicleName(id: string): string {
        const model = this.snapshot().model;
        const vehicleId = model.assignments.find((assignment) => assignment.id === id + '-vehicle')?.resource.resourceId;

        return model.resources.find((resource) => resource.id === vehicleId)?.name ?? 'No vehicle';
    }

    protected destinations(current: string, day: string) {
        return crews.filter(({ id }) => id !== current).map(({ id, name }) => ({ value: id, label: closure(id, day) ? name + ' · closed' : name }));
    }

    protected suggestedCrew(current: string, day: string): string {
        return crews.find(({ id }) => id !== current && !closure(id, day))?.id ?? '';
    }

    protected openEditor(id: string, trigger: HTMLElement | null): void {
        this.clearDraft();
        trigger?.focus({ preventScroll: true });
        this.root().getActions().edit(ref(id));
    }

    protected clearDraft(): void {
        this.recipient.set('');
        this.error.set('');
    }

    protected selectRecipient(value: string): void {
        this.recipient.set(value);
        this.error.set('');
    }

    protected cancel(editor: GanttReadonly<GanttEditorPayload>, event?: Event): void {
        event?.preventDefault();
        if (this.saving()) return;

        this.clearDraft();
        editor.cancel();
    }

    protected async reassign(editor: GanttReadonly<GanttEditorPayload>, recipient: string): Promise<void> {
        const assignment = this.assignmentFor(editor.task.id);
        const target = crews.find(({ id }) => id === recipient);

        if (!assignment || !target || assignment.resource.resourceId === recipient || this.saving()) return;

        this.saving.set(true);
        this.error.set('');
        let result;

        try {
            result = await this.root()
                .getActions()
                .execute([{ kind: 'put', collection: 'assignments', record: { ...assignment, resource: resource(recipient) } }]);
        } finally {
            this.saving.set(false);
        }

        if (result.status === 'committed') {
            if (this.selectedOrder() === editor.task.id) this.selectedCrew.set(recipient);

            this.feedback.set(editor.task.name + ' moved to ' + target.name + '.');
            this.cancel(editor);

            return;
        }

        const day = editor.task.start?.slice(0, 10) ?? '';
        const reason = closure(recipient, day);

        this.error.set(
            result.diagnostics.some(({ code }) => code === 'transaction-veto') && reason
                ? target.name + ' is closed for ' + reason.toLowerCase() + '. ' + editor.task.name.split(' ')[0] + ' stays with ' + this.crewName(assignment.resource.resourceId) + '. Choose an open crew.'
                : (result.diagnostics[0]?.message ?? 'The assignment could not be moved. Reopen the editor and try again.')
        );
    }

    protected async undo(): Promise<void> {
        if (!this.snapshot().canUndo || this.saving()) return;

        this.saving.set(true);
        let result;

        try {
            result = await this.root().getActions().undo();
        } finally {
            this.saving.set(false);
        }

        if (result.status === 'committed') {
            const selected = this.selectedOrder();
            const assignment = selected ? this.assignmentFor(selected) : undefined;

            if (assignment) this.selectedCrew.set(assignment.resource.resourceId);

            this.feedback.set('Dispatch change undone.');
        } else {
            this.feedback.set(result.diagnostics[0]?.message ?? 'The dispatch change could not be undone.');
        }
    }
}

let nextDispatch = 0;`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'GanttWorkflowControls.ts', code: { typescript: L_GanttWorkflowControls_3257ab } },
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'GanttDemoStatus.ts', code: { typescript: L_GanttDemoStatus_9bafa8 } },
        { name: 'GanttDemoPopover.ts', code: { typescript: L_GanttDemoPopover_955ee3 } },
        { name: 'GanttDemoEditorDialog.ts', code: { typescript: L_GanttDemoEditorDialog_d7d32c } },
        { name: 'UtilityCrewDispatchPlan.ts', code: { typescript: L_UtilityCrewDispatchPlan_153647 } },
        { name: 'dispatch-styles.ts', code: { typescript: L_dispatch_styles_e9094f } },
        { name: 'dispatch-tooltip.ts', code: { typescript: L_dispatch_tooltip_5b6f63 } }
    ];
}
