import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { ChevronRightIcon } from '@openng/optimus-ui/icons/chevronright';
import { PlusIcon } from '@openng/optimus-ui/icons/plus';
import { TrashIcon } from '@openng/optimus-ui/icons/trash';
import { InputGroup } from '@openng/optimus-ui/inputgroup';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Message } from '@openng/optimus-ui/message';
import { Select } from '@openng/optimus-ui/select';
import { Tab, TabList, TabPanel, TabPanels, Tabs } from '@openng/optimus-ui/tabs';
import type { AssignmentQuantity, GanttAssignmentFormDraft, GanttAssignmentRecord, GanttFormField, GanttQuantityDraft, GanttReadonly, GanttTimeUnit, PeriodKind } from '@openng/optimus-ui/types/gantt';
import { GanttResourceEditorModel } from './gantt-form-resource';
import { GanttDatePickerUI, GanttEditorStylesUI } from './gantt-ui-shared';
import { GANTT_RESOURCE_EDITOR_UI_CSS } from './gantt-ui-styles';

/** What a quantity entry of the template edits: a work quantity of an assignment, or the work of one of its periods. */
type QuantityTarget = { readonly kind: 'assignment'; readonly index: number; readonly field: AssignmentQuantity } | { readonly kind: 'period'; readonly index: number; readonly list: PeriodKind; readonly period: number };

const UNIT_LABELS: Readonly<Record<GanttTimeUnit, string>> = { day: 'Days', hour: 'Hours', minute: 'Minutes', second: 'Seconds', week: 'Weeks' };

/**
 * The copied resource editor: the details, the capacity and the assignments of one resource, with one `Save resource` button (the assignments save on their own buttons). It is
 * the UI over `GanttResourceEditorModel`; give it the `resource` to edit, or place it in `p-gantt-editor` and choose one of the assignments of the edited task.
 *
 * @group Components
 */
@Component({
    selector: 'gantt-resource-editor-ui',
    standalone: true,
    imports: [NgTemplateOutlet, FormsModule, ButtonDirective, Checkbox, InputGroup, InputText, Message, Select, Tabs, TabList, Tab, TabPanels, TabPanel, PlusIcon, ChevronRightIcon, TrashIcon, GanttEditorStylesUI, GanttDatePickerUI],
    template: `
        <gantt-editor-styles-ui />
        @if (record(); as resource) {
            @let d = draft();
            <p-tabs [(value)]="tab" [lazy]="true" class="gantt-resource-editor gantt-resource-editor-tabs">
                <p-tablist [pt]="{ tabList: { 'aria-label': 'Resource editor sections' } }">
                    <p-tab value="details" class="gantt-resource-editor-tab">Details</p-tab>
                    <p-tab value="capacity" class="gantt-resource-editor-tab">Capacity</p-tab>
                    <p-tab value="assignments" class="gantt-resource-editor-tab">Assignments</p-tab>
                </p-tablist>
                <p-tabpanels class="gantt-resource-editor-panels">
                    <p-tabpanel value="details" class="gantt-resource-editor-panel gantt-resource-content">
                        <h2 data-resource-heading tabindex="-1" class="gantt-resource-editor-heading">Details</h2>
                        <fieldset aria-label="Resource details" class="gantt-editor-fieldset">
                            <label class="gantt-editor-field">
                                Resource name
                                <input pInputText type="text" class="gantt-editor-control" [value]="d.name" [attr.aria-invalid]="invalid('name') ? true : null" [disabled]="!enabled()" (input)="field('name', value($event))" />
                            </label>
                            <div class="gantt-editor-fields gantt-editor-fields-paired">
                                <label class="gantt-editor-field">
                                    Resource calendar
                                    <p-select
                                        [options]="calendarOptions()"
                                        optionLabel="label"
                                        optionValue="value"
                                        appendTo="body"
                                        ariaLabel="Resource calendar"
                                        [fluid]="true"
                                        [invalid]="invalid('calendar')"
                                        [disabled]="!enabled()"
                                        [ngModel]="d.calendarId"
                                        (ngModelChange)="field('calendarId', $event ?? '')"
                                    />
                                </label>
                                @if (resource.kind === 'material') {
                                    <label class="gantt-editor-field">
                                        Unit of issue
                                        <input pInputText type="text" class="gantt-editor-control" [value]="d.materialUnit" [disabled]="!enabled()" (input)="field('materialUnit', value($event))" />
                                    </label>
                                }
                            </div>
                            <label class="gantt-editor-field">
                                IANA timezone
                                <input pInputText type="text" class="gantt-editor-control" [value]="d.zone" [disabled]="!enabled()" (input)="field('zone', value($event))" />
                            </label>
                        </fieldset>
                    </p-tabpanel>

                    <p-tabpanel value="capacity" class="gantt-resource-editor-panel gantt-resource-content">
                        <h2 data-resource-heading tabindex="-1" class="gantt-resource-editor-heading">Capacity</h2>
                        @if (resource.kind === 'work') {
                            <fieldset aria-label="Resource capacity" class="gantt-editor-fieldset">
                                <label class="gantt-editor-field">
                                    Default units
                                    <input pInputText inputmode="decimal" class="gantt-editor-control" [value]="d.capacity" [attr.aria-invalid]="invalid('capacity') ? true : null" [disabled]="!enabled()" (input)="field('capacity', value($event))" />
                                </label>
                                <p class="gantt-editor-hint">The units the resource supplies outside the periods below. 1 is one full-time worker.</p>
                            </fieldset>
                            <h3 class="gantt-resource-subheading">Capacity periods</h3>
                            @if (d.periods.length === 0) {
                                <p class="gantt-editor-hint">No capacity periods. A period replaces the default units for its dates.</p>
                            }
                            @for (period of d.periods; track $index; let at = $index) {
                                <fieldset class="gantt-editor-fieldset gantt-resource-record-fields" [attr.aria-label]="'Capacity period ' + (at + 1)">
                                    <div class="gantt-editor-fields gantt-editor-fields-paired">
                                        <ng-container [ngTemplateOutlet]="dateEntry" [ngTemplateOutletContext]="{ path: 'periods.' + at + '.start', label: 'Start' }" />
                                        <ng-container [ngTemplateOutlet]="dateEntry" [ngTemplateOutletContext]="{ path: 'periods.' + at + '.end', label: 'End' }" />
                                    </div>
                                    <label class="gantt-editor-field">
                                        Units
                                        <input
                                            pInputText
                                            inputmode="decimal"
                                            class="gantt-editor-control"
                                            [value]="period.units"
                                            [attr.aria-invalid]="invalid('capacity') ? true : null"
                                            [disabled]="!enabled()"
                                            (input)="capacityPeriod(at, 'units', value($event))"
                                        />
                                    </label>
                                    <button pButton type="button" severity="danger" size="small" [outlined]="true" class="gantt-resource-update" [disabled]="!enabled()" (click)="removeCapacity(at)">
                                        <svg data-p-icon="trash" aria-hidden="true" class="gantt-editor-icon"></svg>
                                        Remove period
                                    </button>
                                </fieldset>
                            }
                            <button pButton type="button" severity="secondary" size="small" [outlined]="true" class="gantt-resource-add-period" [disabled]="!enabled()" (click)="addCapacity()">
                                <svg data-p-icon="plus" aria-hidden="true" class="gantt-editor-icon"></svg>
                                Add period
                            </button>
                        } @else {
                            <p class="gantt-editor-hint gantt-resource-empty">Only work resources have a capacity.</p>
                        }
                    </p-tabpanel>

                    <p-tabpanel value="assignments" class="gantt-resource-editor-panel gantt-resource-content">
                        <h2 data-resource-heading tabindex="-1" class="gantt-resource-editor-heading">Assignments</h2>
                        @if (assignments().length === 0) {
                            <p class="gantt-editor-hint gantt-resource-empty">{{ text().noAssignments }}</p>
                        } @else {
                            <ul class="gantt-editor-records">
                                @for (item of assignments(); track item.record.projectId + '/' + item.record.id; let at = $index) {
                                    <li>
                                        <button
                                            pButton
                                            type="button"
                                            severity="secondary"
                                            [text]="true"
                                            class="gantt-resource-record"
                                            [attr.aria-expanded]="openAssignment() === at"
                                            [attr.aria-controls]="inputId('assignment-' + at)"
                                            (click)="toggleAssignment(at)"
                                        >
                                            <span class="gantt-resource-record-name">
                                                {{ taskName(item.record.task) }}
                                                <span class="gantt-editor-hint">· {{ summary(item.record) }}</span>
                                            </span>
                                            <svg data-p-icon="chevron-right" aria-hidden="true" class="gantt-editor-icon gantt-assignment-chevron gantt-resource-chevron" [class.gantt-assignment-expanded]="openAssignment() === at"></svg>
                                        </button>
                                        @if (openAssignment() === at) {
                                            <div class="gantt-resource-record-fields" [id]="inputId('assignment-' + at)">
                                                <ng-container [ngTemplateOutlet]="assignmentFields" [ngTemplateOutletContext]="{ $implicit: item, index: at }" />
                                            </div>
                                        }
                                    </li>
                                }
                            </ul>
                        }
                        <h3 class="gantt-resource-subheading">Add assignment</h3>
                        @if (resource.kind === 'work' || resource.kind === 'material') {
                            <fieldset aria-label="New assignment" class="gantt-editor-fieldset">
                                <label class="gantt-editor-field">
                                    Task
                                    <p-select
                                        [options]="taskOptions()"
                                        optionLabel="label"
                                        optionValue="value"
                                        placeholder="Choose a task"
                                        appendTo="body"
                                        ariaLabel="Task"
                                        [filter]="true"
                                        filterBy="label"
                                        [fluid]="true"
                                        [invalid]="issues().length > 0 && !selectedTask()"
                                        [disabled]="!enabled()"
                                        [ngModel]="selectedKey()"
                                        (ngModelChange)="pickTask($event)"
                                    />
                                </label>
                                @if (resource.kind === 'work') {
                                    <label class="gantt-editor-field">
                                        Units
                                        <input pInputText inputmode="decimal" class="gantt-editor-control" [value]="newUnits()" [attr.aria-invalid]="invalid('units') ? true : null" [disabled]="!enabled()" (input)="setNew('units', value($event))" />
                                    </label>
                                } @else {
                                    <label class="gantt-editor-field">
                                        Quantity ({{ resource.materialUnit }})
                                        <input
                                            pInputText
                                            inputmode="decimal"
                                            class="gantt-editor-control"
                                            [value]="newQuantity()"
                                            [attr.aria-invalid]="invalid('units') ? true : null"
                                            [disabled]="!enabled()"
                                            (input)="setNew('quantity', value($event))"
                                        />
                                    </label>
                                }
                            </fieldset>
                            <div class="gantt-resource-assignment-actions">
                                <button pButton type="button" severity="secondary" size="small" [outlined]="true" [disabled]="!enabled()" (click)="assignNow()">
                                    <svg data-p-icon="plus" aria-hidden="true" class="gantt-editor-icon"></svg>
                                    Assign
                                </button>
                            </div>
                        } @else {
                            <p class="gantt-editor-hint">Only work and material resources can be assigned here.</p>
                        }
                    </p-tabpanel>
                </p-tabpanels>
                <div class="gantt-resource-footer gantt-resource-editor-footer">
                    @if (messages().length > 0) {
                        <p-message severity="error" size="small" class="gantt-editor-message" role="alert" [id]="errorId">
                            <ul class="gantt-editor-message-list" tabindex="0">
                                @for (message of messages(); track $index) {
                                    <li>{{ message }}</li>
                                }
                            </ul>
                        </p-message>
                    }
                    <div class="gantt-editor-actions">
                        <button pButton type="button" class="gantt-editor-action" [attr.aria-disabled]="enabled() ? null : true" [attr.aria-describedby]="messages().length > 0 ? errorId : null" (click)="submitResource()">Save resource</button>
                    </div>
                </div>
            </p-tabs>
        } @else {
            <div class="gantt-resource-content">
                @if (editorAssignments().length > 0) {
                    <h2 data-resource-heading tabindex="-1" class="gantt-resource-editor-heading">{{ text().resources }}</h2>
                    <ul class="gantt-editor-records">
                        @for (assignment of editorAssignments(); track assignment.projectId + '/' + assignment.id) {
                            <li>
                                <button pButton type="button" severity="secondary" [text]="true" class="gantt-resource-record" (click)="chooseAssignment({ assignmentId: assignment.id, projectId: assignment.projectId })">
                                    <span class="gantt-resource-record-name">{{ resourceName(assignment.resource) }}</span>
                                    <svg data-p-icon="chevron-right" aria-hidden="true" class="gantt-editor-icon gantt-resource-chevron"></svg>
                                </button>
                            </li>
                        }
                    </ul>
                } @else {
                    <p class="gantt-editor-hint gantt-resource-empty">No resource to edit.</p>
                }
            </div>
        }

        <ng-template #dateEntry let-path="path" let-label="label">
            <div class="gantt-editor-field gantt-editor-field-label">
                <label [attr.for]="inputId(path)">{{ label }} ({{ zone() }})</label>
                <gantt-date-picker-ui [inputId]="inputId(path)" [label]="label + ' (' + zone() + ')'" [value]="entryAt(path)" [disabled]="!enabled()" [invalid]="invalid(fieldOfPath(path))" (valueChange)="setEntry(path, $event)">
                    @for (option of civilChoices(path); track $index) {
                        <button type="button" pButton size="small" [text]="true" [severity]="option.selected ? 'primary' : 'secondary'" class="gantt-date-picker-note" [attr.aria-pressed]="option.selected" (click)="chooseCivil(path, option.choice)">
                            {{ choiceText(option) }}
                        </button>
                    }
                </gantt-date-picker-ui>
            </div>
        </ng-template>

        <ng-template #quantityEntry let-target="target" let-label="label" let-entry="entry" let-field="field">
            <div role="group" class="gantt-editor-field" [attr.aria-label]="label">
                <span class="gantt-editor-label">{{ label }}</span>
                <p-inputgroup>
                    <input
                        pInputText
                        inputmode="decimal"
                        class="gantt-editor-field-content"
                        [attr.aria-label]="label"
                        [attr.aria-invalid]="field && invalid(field) ? true : null"
                        [value]="entry.value"
                        [disabled]="!enabled()"
                        (input)="setQuantity(target, 'value', value($event))"
                    />
                    <p-select
                        [options]="unitOptions"
                        optionLabel="label"
                        optionValue="value"
                        appendTo="body"
                        class="gantt-resource-quantity-unit"
                        [ariaLabel]="label + ' unit'"
                        [disabled]="!enabled()"
                        [ngModel]="entry.unit"
                        (ngModelChange)="setQuantity(target, 'unit', $event)"
                    />
                </p-inputgroup>
            </div>
        </ng-template>

        <ng-template #assignmentFields let-item let-at="index">
            <div class="gantt-assignment-fields">
                <section class="gantt-assignment-section">
                    <h3>Allocation</h3>
                    <fieldset [attr.aria-label]="'Allocation of ' + taskName(item.record.task)" class="gantt-editor-fieldset">
                        @if (item.record.kind === 'material') {
                            <div class="gantt-editor-fields gantt-editor-fields-paired">
                                <label class="gantt-editor-field">
                                    Quantity
                                    <input
                                        pInputText
                                        inputmode="decimal"
                                        class="gantt-editor-control"
                                        [value]="item.quantity"
                                        [attr.aria-invalid]="invalid('units') ? true : null"
                                        [disabled]="!enabled()"
                                        (input)="setAssignment(at, 'quantity', value($event))"
                                    />
                                </label>
                                <label class="gantt-editor-field">
                                    Unit of issue
                                    <input pInputText type="text" class="gantt-editor-control" [value]="item.materialUnit" [disabled]="!enabled()" (input)="setAssignment(at, 'materialUnit', value($event))" />
                                </label>
                            </div>
                        } @else {
                            <label class="gantt-editor-field">
                                Units
                                <input
                                    pInputText
                                    inputmode="decimal"
                                    class="gantt-editor-control"
                                    [value]="item.units"
                                    [attr.aria-invalid]="invalid('units') ? true : null"
                                    [disabled]="!enabled()"
                                    (input)="setAssignment(at, 'units', value($event))"
                                />
                            </label>
                        }
                    </fieldset>
                </section>

                @if (item.record.kind === 'work') {
                    <section class="gantt-assignment-section">
                        <h3>{{ text().work }}</h3>
                        <fieldset [attr.aria-label]="text().work" class="gantt-editor-fieldset">
                            <ng-container [ngTemplateOutlet]="quantityEntry" [ngTemplateOutletContext]="{ target: { kind: 'assignment', index: at, field: 'work' }, label: text().work, entry: item.work, field: 'work' }" />
                            <ng-container
                                [ngTemplateOutlet]="quantityEntry"
                                [ngTemplateOutletContext]="{ target: { kind: 'assignment', index: at, field: 'remainingWork' }, label: text().remainingWork, entry: item.remainingWork, field: 'remainingWork' }"
                            />
                        </fieldset>
                    </section>
                }

                <section class="gantt-assignment-section">
                    <h3>Contour</h3>
                    <fieldset aria-label="Contour" class="gantt-editor-fieldset">
                        @if (item.record.kind === 'work') {
                            <label class="gantt-editor-field">
                                Contour
                                <p-select
                                    [options]="contourOptions"
                                    optionLabel="label"
                                    optionValue="value"
                                    appendTo="body"
                                    ariaLabel="Contour"
                                    [fluid]="true"
                                    [disabled]="!enabled() || item.contour === 'extension'"
                                    [ngModel]="item.contour"
                                    (ngModelChange)="setAssignment(at, 'contour', $event)"
                                />
                            </label>
                        }
                        @if (item.record.kind === 'material' || item.contour === 'units' || item.contour === 'work') {
                            @for (period of item.periods; track $index; let pos = $index) {
                                <div class="gantt-resource-record-fields" [attr.aria-label]="'Period ' + (pos + 1)" role="group">
                                    <div class="gantt-editor-fields gantt-editor-fields-paired">
                                        <ng-container [ngTemplateOutlet]="dateEntry" [ngTemplateOutletContext]="{ path: 'assignments.' + at + '.periods.' + pos + '.start', label: 'Start' }" />
                                        <ng-container [ngTemplateOutlet]="dateEntry" [ngTemplateOutletContext]="{ path: 'assignments.' + at + '.periods.' + pos + '.end', label: 'End' }" />
                                    </div>
                                    @if (item.record.kind === 'work' && item.contour === 'work') {
                                        <ng-container [ngTemplateOutlet]="quantityEntry" [ngTemplateOutletContext]="{ target: { kind: 'period', index: at, list: 'work', period: pos }, label: text().work, entry: period.work, field: 'work' }" />
                                    } @else {
                                        <label class="gantt-editor-field">
                                            {{ item.record.kind === 'material' ? 'Quantity' : 'Units' }}
                                            <input
                                                pInputText
                                                inputmode="decimal"
                                                class="gantt-editor-control"
                                                [value]="period.units"
                                                [attr.aria-invalid]="invalid('units') ? true : null"
                                                [disabled]="!enabled()"
                                                (input)="setPeriod(at, periodKind(item), pos, 'units', value($event))"
                                            />
                                        </label>
                                    }
                                    <button pButton type="button" severity="danger" size="small" [outlined]="true" class="gantt-resource-update" [disabled]="!enabled()" (click)="removePeriod(at, periodKind(item), pos)">
                                        <svg data-p-icon="trash" aria-hidden="true" class="gantt-editor-icon"></svg>
                                        Remove period
                                    </button>
                                </div>
                            }
                            <button pButton type="button" severity="secondary" size="small" [outlined]="true" class="gantt-resource-add-period" [disabled]="!enabled()" (click)="addPeriod(at, periodKind(item))">
                                <svg data-p-icon="plus" aria-hidden="true" class="gantt-editor-icon"></svg>
                                Add period
                            </button>
                        }
                    </fieldset>
                </section>

                <section class="gantt-assignment-section">
                    <h3>{{ text().actuals }}</h3>
                    <fieldset [attr.aria-label]="text().actuals" class="gantt-editor-fieldset">
                        <ng-container [ngTemplateOutlet]="quantityEntry" [ngTemplateOutletContext]="{ target: { kind: 'assignment', index: at, field: 'actualWork' }, label: text().actualWork, entry: item.actualWork, field: 'actualWork' }" />
                        @for (period of item.actualPeriods; track $index; let pos = $index) {
                            <div class="gantt-resource-record-fields" [attr.aria-label]="'Actual period ' + (pos + 1)" role="group">
                                <div class="gantt-editor-fields gantt-editor-fields-paired">
                                    <ng-container [ngTemplateOutlet]="dateEntry" [ngTemplateOutletContext]="{ path: 'assignments.' + at + '.actualPeriods.' + pos + '.start', label: 'Start' }" />
                                    <ng-container [ngTemplateOutlet]="dateEntry" [ngTemplateOutletContext]="{ path: 'assignments.' + at + '.actualPeriods.' + pos + '.end', label: 'End' }" />
                                </div>
                                <ng-container [ngTemplateOutlet]="quantityEntry" [ngTemplateOutletContext]="{ target: { kind: 'period', index: at, list: 'actual', period: pos }, label: text().actualWork, entry: period.work, field: 'actual' }" />
                                <label class="gantt-calendar-check">
                                    <p-checkbox [binary]="true" [disabled]="!enabled()" [ngModel]="period.protected" (onChange)="setPeriod(at, 'actual', pos, 'protected', !period.protected)" [inputId]="inputId('protected-' + at + '-' + pos)" />
                                    Protected
                                </label>
                                <button pButton type="button" severity="danger" size="small" [outlined]="true" class="gantt-resource-update" [disabled]="!enabled()" (click)="removePeriod(at, 'actual', pos)">
                                    <svg data-p-icon="trash" aria-hidden="true" class="gantt-editor-icon"></svg>
                                    Remove period
                                </button>
                            </div>
                        }
                        <button pButton type="button" severity="secondary" size="small" [outlined]="true" class="gantt-resource-add-period" [disabled]="!enabled()" (click)="addPeriod(at, 'actual')">
                            <svg data-p-icon="plus" aria-hidden="true" class="gantt-editor-icon"></svg>
                            Add actual period
                        </button>
                        <label class="gantt-editor-field">
                            Reason for a correction
                            <input pInputText type="text" class="gantt-editor-control" [value]="item.reason" [attr.aria-invalid]="invalid('actual') ? true : null" [disabled]="!enabled()" (input)="setAssignment(at, 'reason', value($event))" />
                        </label>
                        <p class="gantt-editor-hint">Changing recorded actuals is committed as a correction with this reason.</p>
                    </fieldset>
                </section>

                <div class="gantt-resource-assignment-actions">
                    <button pButton type="button" size="small" class="gantt-resource-update" [attr.aria-disabled]="enabled() ? null : true" (click)="submitAssignment(at)">Update assignment</button>
                    <button pButton type="button" severity="danger" size="small" [outlined]="true" [attr.aria-disabled]="enabled() ? null : true" (click)="removeNow(at)">
                        <svg data-p-icon="trash" aria-hidden="true" class="gantt-editor-icon"></svg>
                        Remove assignment
                    </button>
                </div>
            </div>
        </ng-template>
    `,
    styles: [GANTT_RESOURCE_EDITOR_UI_CSS],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GanttResourceEditorUI extends GanttResourceEditorModel {
    protected readonly tab = signal<string | number | undefined>('details');
    protected readonly openAssignment = signal<number | null>(null);
    protected readonly unitOptions = (Object.keys(UNIT_LABELS) as GanttTimeUnit[]).map((unit) => ({ label: UNIT_LABELS[unit], value: unit }));
    protected readonly contourOptions = [
        { label: 'Flat', value: 'flat' },
        { label: 'Units over time', value: 'units' },
        { label: 'Work over time', value: 'work' }
    ];
    protected readonly calendarOptions = computed(() => [{ label: 'Project calendar', value: '' }, ...this.calendars().map(({ id, name }) => ({ label: name, value: id }))]);
    protected readonly taskOptions = computed(() => this.tasks().map((task) => ({ label: task.name, value: `${task.projectId}\u0000${task.id}` })));
    protected readonly selectedKey = computed(() => {
        const task = this.selectedTask();
        return task ? `${task.projectId}\u0000${task.taskId}` : null;
    });

    /** The text of an input event. */
    protected value(event: Event): string {
        return (event.target as HTMLInputElement).value;
    }

    /** The DOM id of the control at a draft path (unique per editor). */
    protected inputId(path: string): string {
        return `${this.errorId}-${path}`;
    }

    /** Opens an assignment, or closes it when it is open. */
    protected toggleAssignment(index: number): void {
        this.openAssignment.update((open) => (open === index ? null : index));
    }

    /** The list a contour period of an assignment belongs to. */
    protected periodKind(item: GanttAssignmentFormDraft): PeriodKind {
        return item.record.kind === 'material' ? 'material' : item.contour === 'work' ? 'work' : 'units';
    }

    /** The form field a date entry belongs to, for its invalid state. */
    protected fieldOfPath(path: string): GanttFormField {
        return path.includes('actualPeriods') ? 'actual' : path.startsWith('periods.') ? 'capacity' : path.includes('periods.') ? 'units' : 'dates';
    }

    /** One line about an assignment: its units, or its quantity of material. */
    protected summary(record: GanttReadonly<GanttAssignmentRecord>): string {
        const text = this.text();
        if (record.kind === 'material' && record.material) return text.formatQuantityWithUnit(record.material.quantity, record.material.unit);
        return record.units === undefined ? text.assignment : text.formatAssignmentUnits(record.units);
    }

    /** What an instant a wall time can mean reads like. */
    protected choiceText(option: { at: string; choice: { occurrence: 'earlier' | 'later' } | { offset: string } }): string {
        const label = 'occurrence' in option.choice ? (option.choice.occurrence === 'earlier' ? 'Earlier' : 'Later') : option.choice.offset;
        return `${label} · ${option.at}`;
    }

    /** Routes a date typed or picked at a draft path to the draft. */
    protected setEntry(path: string, text: string): void {
        const parts = path.split('.');
        const side = parts.pop() as 'start' | 'end';
        if (parts[0] === 'periods') return this.capacityPeriod(Number(parts[1]), side, text);
        const owner = Number(parts[1]);
        this.setPeriod(owner, parts[2] === 'actualPeriods' ? 'actual' : this.periodKind(this.assignments()[owner]!), Number(parts[3]), side, text);
    }

    /** Routes a quantity entry of the template. */
    protected setQuantity(target: QuantityTarget, key: 'value' | 'unit' | 'basis', value: GanttQuantityDraft[keyof GanttQuantityDraft]): void {
        if (target.kind === 'assignment') {
            this.assignmentQuantity(target.index, target.field, key, value as never);
            return;
        }
        if (key === 'value') this.setPeriod(target.index, target.list, target.period, 'work', String(value));
        else if (key === 'unit') this.setPeriod(target.index, target.list, target.period, 'workUnit', String(value));
    }

    /** Chooses the task of a new assignment from the select. */
    protected pickTask(key: string | null): void {
        if (!key) return this.selectTask(null);
        const [projectId, taskId] = key.split('\u0000');
        this.selectTask({ projectId: projectId!, taskId: taskId! });
    }

    protected async submitResource(): Promise<void> {
        if (!this.enabled()) return;
        const result = await this.save();
        if (result?.status === 'committed') this.root.announce(this.text().saved);
    }

    protected async submitAssignment(index: number): Promise<void> {
        if (!this.enabled()) return;
        const result = await this.saveAssignment(index);
        if (result?.status === 'committed') this.root.announce(this.text().saved);
    }

    protected async assignNow(): Promise<void> {
        if (!this.enabled()) return;
        const result = await this.assign();
        if (result?.status === 'committed') this.root.announce(this.text().saved);
    }

    protected async removeNow(index: number): Promise<void> {
        if (!this.enabled()) return;
        const result = await this.removeAssignment(index);
        if (result?.status === 'committed') {
            this.openAssignment.set(null);
            this.root.announce(this.text().saved);
        }
    }
}
