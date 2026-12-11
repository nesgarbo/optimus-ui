import { ChangeDetectionStrategy, Component, computed, input, booleanAttribute } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputGroup } from '@openng/optimus-ui/inputgroup';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Tab, TabList, TabPanel, TabPanels, Tabs } from '@openng/optimus-ui/tabs';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import type { GanttCivilChoice, GanttConstraintKind, GanttQuantityDraft, GanttTaskEditorSection, GanttTimeUnit } from '@openng/optimus-ui/types/gantt';
import { GanttCalendarEditorUI } from './gantt-ui-calendar-editor';
import { GanttDependencyEditorUI } from './gantt-ui-dependency-editor';
import { GanttTaskEditorModel } from './gantt-form-task';
import { GanttDatePickerUI, GanttEditorStylesUI } from './gantt-ui-shared';
import { GANTT_TASK_EDITOR_UI_CSS } from './gantt-ui-styles';

/** The tabs of the editor; the scheduling tab holds the sections of `SCHEDULING`. */
type TopTab = 'general' | 'scheduling' | 'dependencies' | 'calendar';

const SCHEDULING: readonly { id: GanttTaskEditorSection; label: string }[] = [
    { id: 'schedule', label: 'Schedule' },
    { id: 'constraints', label: 'Constraints' },
    { id: 'effort', label: 'Effort & work' },
    { id: 'actual-progress', label: 'Actual progress' },
    { id: 'remaining-time', label: 'Remaining time' },
    { id: 'protected', label: 'Protected intervals' },
    { id: 'splits', label: 'Splits' },
    { id: 'advanced', label: 'Task details' }
];

const CONSTRAINT_LABEL: Readonly<Record<GanttConstraintKind, string>> = {
    asap: 'As soon as possible',
    alap: 'As late as possible',
    'must-start': 'Must start on',
    'must-finish': 'Must finish on',
    'start-not-before': 'Start no earlier than',
    'start-not-after': 'Start no later than',
    'finish-not-before': 'Finish no earlier than',
    'finish-not-after': 'Finish no later than',
    extension: 'Custom constraint'
};

const UNIT_LABEL: Readonly<Record<GanttTimeUnit, string>> = { second: 'Seconds', minute: 'Minutes', hour: 'Hours', day: 'Days', week: 'Weeks' };

/**
 * The copied task editor: tabs for General, Advanced scheduling (Schedule, Constraints, Effort & work, Actual progress, Remaining time, Protected intervals, Splits and Task details),
 * Dependencies and Calendar. Place it inside `p-gantt-editor`. `showDependencies` and `showCalendar` hide the last two tabs; content with the `ganttDependencyNote` attribute is projected
 * under the dependency editor.
 *
 * @group Components
 */
@Component({
    selector: 'gantt-task-editor-ui',
    standalone: true,
    imports: [NgTemplateOutlet, FormsModule, ButtonDirective, InputGroup, InputText, Select, Tab, TabList, TabPanel, TabPanels, Tabs, ToggleSwitch, GanttCalendarEditorUI, GanttDatePickerUI, GanttDependencyEditorUI, GanttEditorStylesUI],
    template: `
        <gantt-editor-styles-ui />
        <ng-template #choices let-path="path">
            @if (civilChoices(path).length) {
                <p class="gantt-date-picker-note" role="group" [attr.aria-label]="'Choose the intended time'">
                    @for (choice of civilChoices(path); track choice.at) {
                        <button pButton type="button" size="small" severity="secondary" [outlined]="!choice.selected" [attr.aria-pressed]="choice.selected" (click)="chooseCivil(path, choice.choice)">
                            {{ choiceLabel(choice.choice) }}
                        </button>
                    }
                </p>
            }
        </ng-template>
        <ng-template #quantity let-field="field" let-label="label" let-value="value">
            <div class="gantt-editor-field gantt-editor-field-label">
                <label [for]="errorId + field">{{ label }}</label>
                <p-inputgroup class="gantt-task-quantity">
                    <input
                        pInputText
                        inputmode="decimal"
                        class="gantt-editor-field-content"
                        [id]="errorId + field"
                        [value]="value.value"
                        [attr.aria-invalid]="invalid(fieldName(field)) ? 'true' : null"
                        (input)="setQuantity(field, 'value', $any($event.target).value)"
                    />
                    <p-select class="gantt-editor-unit" [ariaLabel]="label + ' unit'" [options]="unitOptions" optionLabel="label" optionValue="value" appendTo="body" [ngModel]="value.unit" (ngModelChange)="setQuantity(field, 'unit', $event)" />
                </p-inputgroup>
            </div>
        </ng-template>
        <p-tabs class="gantt-task-editor-tabs" [value]="topTab()" [lazy]="true" (valueChange)="showTop($any($event))">
            <p-tablist [pt]="{ tabList: { 'aria-label': 'Editor sections' } }">
                <p-tab class="gantt-editor-tab" value="general" aria-label="General">General</p-tab>
                <p-tab class="gantt-editor-tab" value="scheduling" aria-label="Advanced scheduling">
                    Advanced scheduling
                    @if (schedulingHasError()) {
                        <span class="gantt-task-section-error" role="img" aria-label="Has errors">!</span>
                    }
                </p-tab>
                @if (showDependencies()) {
                    <p-tab class="gantt-editor-tab" value="dependencies" aria-label="Dependencies">Dependencies</p-tab>
                }
                @if (showCalendar()) {
                    <p-tab class="gantt-editor-tab" value="calendar" aria-label="Calendar">Calendar</p-tab>
                }
            </p-tablist>
            <p-tabpanels class="gantt-task-editor-panels">
                <p-tabpanel class="gantt-task-editor-panel" value="general">
                    <form ngNoForm novalidate [id]="formId" (submit)="onSubmit($event)">
                        <fieldset class="gantt-task-general">
                            <label class="gantt-editor-field gantt-editor-field-label gantt-task-field-wide">
                                Name
                                <input pInputText type="text" data-gantt-task-name class="gantt-editor-control" [value]="draft().name" [attr.aria-invalid]="invalid('name') ? 'true' : null" (input)="set('name', $any($event.target).value)" />
                            </label>
                            <div class="gantt-editor-field gantt-editor-field-label">
                                <label [for]="startId">{{ text().start }} ({{ zone() }})</label>
                                <gantt-date-picker-ui [inputId]="startId" [label]="text().start + ' (' + zone() + ')'" [value]="dates().start" [invalid]="invalid('start')" [readOnly]="!enabled()" (valueChange)="set('start', $event)" />
                                <ng-container *ngTemplateOutlet="choices; context: { path: 'start' }" />
                            </div>
                            @if (hasDuration()) {
                                <ng-container *ngTemplateOutlet="quantity; context: { field: 'duration', label: text().duration, value: displayDuration() }" />
                            }
                            <label class="gantt-editor-field gantt-editor-field-label">
                                Progress (%)
                                <input
                                    pInputText
                                    type="text"
                                    inputmode="decimal"
                                    class="gantt-editor-control"
                                    [value]="displayProgress()"
                                    [attr.aria-invalid]="invalid('physical') ? 'true' : null"
                                    (input)="set('physical', $any($event.target).value)"
                                />
                            </label>
                        </fieldset>
                    </form>
                </p-tabpanel>
                <p-tabpanel class="gantt-task-editor-panel gantt-task-editor-nested-panel" value="scheduling">
                    <p-tabs class="gantt-task-editor-tabs gantt-task-scheduling-tabs" [value]="nested()" [lazy]="true" (valueChange)="showSection($any($event))">
                        <p-tablist [pt]="{ tabList: { 'aria-label': 'Scheduling section' } }">
                            @for (item of scheduling; track item.id) {
                                <p-tab class="gantt-task-scheduling-tab" [value]="item.id">
                                    {{ item.label }}
                                    @if (sectionHasError(item.id)) {
                                        <span class="gantt-task-section-error" role="img" aria-label="Has errors">!</span>
                                    }
                                </p-tab>
                            }
                        </p-tablist>
                        <p-tabpanels class="gantt-task-editor-panels">
                            <p-tabpanel class="gantt-task-editor-panel" value="schedule">
                                <form ngNoForm novalidate [id]="formId" (submit)="onSubmit($event)">
                                    <fieldset class="gantt-task-columns">
                                        <label class="gantt-editor-field gantt-editor-field-label">
                                            Scheduling mode
                                            <p-select
                                                class="gantt-editor-control"
                                                ariaLabel="Scheduling mode"
                                                [options]="modeOptions"
                                                optionLabel="label"
                                                optionValue="value"
                                                appendTo="body"
                                                [ngModel]="draft().mode"
                                                (ngModelChange)="set('mode', $event)"
                                            />
                                        </label>
                                        <label class="gantt-editor-field gantt-editor-field-label">
                                            Calendar
                                            <p-select
                                                class="gantt-editor-control"
                                                ariaLabel="Calendar"
                                                [options]="calendarOptions()"
                                                optionLabel="label"
                                                optionValue="value"
                                                appendTo="body"
                                                [ngModel]="draft().calendarId"
                                                (ngModelChange)="set('calendarId', $event ?? '')"
                                            />
                                        </label>
                                        <label class="gantt-editor-field gantt-editor-field-label">
                                            {{ text().dateIntent }}
                                            <p-select
                                                class="gantt-editor-control"
                                                [ariaLabel]="text().dateIntent"
                                                [options]="intentOptions()"
                                                optionLabel="label"
                                                optionValue="value"
                                                appendTo="body"
                                                [ngModel]="draft().intent"
                                                (ngModelChange)="set('intent', $event)"
                                            />
                                        </label>
                                        <div class="gantt-editor-field gantt-editor-field-label">
                                            <label [for]="finishId">{{ text().finish }} ({{ zone() }})</label>
                                            <gantt-date-picker-ui
                                                [inputId]="finishId"
                                                [label]="text().finish + ' (' + zone() + ')'"
                                                [value]="dates().finish"
                                                [invalid]="invalid('finish')"
                                                [readOnly]="!enabled()"
                                                (valueChange)="set('finish', $event)"
                                            />
                                            <ng-container *ngTemplateOutlet="choices; context: { path: 'finish' }" />
                                        </div>
                                        @if (hasDuration()) {
                                            <label class="gantt-editor-field gantt-editor-field-label">
                                                Duration basis
                                                <p-select
                                                    class="gantt-editor-control"
                                                    ariaLabel="Duration basis"
                                                    [options]="basisOptions"
                                                    optionLabel="label"
                                                    optionValue="value"
                                                    appendTo="body"
                                                    [ngModel]="draft().duration.basis"
                                                    (ngModelChange)="setQuantity('duration', 'basis', $event)"
                                                />
                                            </label>
                                        }
                                    </fieldset>
                                </form>
                            </p-tabpanel>
                            <p-tabpanel class="gantt-task-editor-panel" value="constraints">
                                <form ngNoForm novalidate [id]="formId" (submit)="onSubmit($event)">
                                    <fieldset class="gantt-task-columns">
                                        <label class="gantt-editor-field gantt-editor-field-label">
                                            {{ text().constraint }}
                                            <p-select
                                                class="gantt-editor-control"
                                                [ariaLabel]="text().constraint"
                                                [options]="constraintOptions"
                                                optionLabel="label"
                                                optionValue="value"
                                                appendTo="body"
                                                [ngModel]="draft().constraintKind"
                                                (ngModelChange)="set('constraintKind', $event)"
                                            />
                                        </label>
                                        @if (needsConstraintDate()) {
                                            <div class="gantt-editor-field gantt-editor-field-label">
                                                <label [for]="constraintId">Constraint date ({{ zone() }})</label>
                                                <gantt-date-picker-ui
                                                    [inputId]="constraintId"
                                                    [label]="'Constraint date (' + zone() + ')'"
                                                    [value]="draft().constraintAt"
                                                    [invalid]="invalid('constraint')"
                                                    (valueChange)="set('constraintAt', $event)"
                                                />
                                                <ng-container *ngTemplateOutlet="choices; context: { path: 'constraintAt' }" />
                                            </div>
                                        }
                                        <div class="gantt-editor-field gantt-editor-field-label">
                                            <label [for]="deadlineId">Deadline ({{ zone() }})</label>
                                            <gantt-date-picker-ui [inputId]="deadlineId" [label]="'Deadline (' + zone() + ')'" [value]="draft().deadline" [invalid]="invalid('deadline')" (valueChange)="set('deadline', $event)" />
                                            <ng-container *ngTemplateOutlet="choices; context: { path: 'deadline' }" />
                                        </div>
                                    </fieldset>
                                </form>
                            </p-tabpanel>
                            <p-tabpanel class="gantt-task-editor-panel" value="effort">
                                <form ngNoForm novalidate [id]="formId" (submit)="onSubmit($event)">
                                    <fieldset class="gantt-task-columns">
                                        <ng-container *ngTemplateOutlet="quantity; context: { field: 'work', label: text().work, value: displayWork() }" />
                                        <label class="gantt-editor-field gantt-editor-field-label">
                                            Effort mode
                                            <p-select
                                                class="gantt-editor-control"
                                                ariaLabel="Effort mode"
                                                [options]="effortOptions"
                                                optionLabel="label"
                                                optionValue="value"
                                                appendTo="body"
                                                [ngModel]="draft().effortMode"
                                                (ngModelChange)="set('effortMode', $event)"
                                            />
                                        </label>
                                    </fieldset>
                                    <fieldset class="gantt-task-columns gantt-task-resource-fields">
                                        <label class="gantt-editor-field gantt-editor-field-label">
                                            Participation
                                            <p-select
                                                class="gantt-editor-control"
                                                ariaLabel="Participation"
                                                [options]="participationOptions"
                                                optionLabel="label"
                                                optionValue="value"
                                                appendTo="body"
                                                [ngModel]="draft().participation"
                                                (ngModelChange)="set('participation', $event)"
                                            />
                                        </label>
                                        <label class="gantt-editor-field gantt-editor-field-label">
                                            Resource calendars
                                            <p-select
                                                class="gantt-editor-control"
                                                ariaLabel="Resource calendars"
                                                [options]="resourceCalendarOptions"
                                                optionLabel="label"
                                                optionValue="value"
                                                appendTo="body"
                                                [ngModel]="draft().resourceCalendars"
                                                (ngModelChange)="set('resourceCalendars', $event)"
                                            />
                                        </label>
                                    </fieldset>
                                </form>
                            </p-tabpanel>
                            <p-tabpanel class="gantt-task-editor-panel" value="actual-progress">
                                <form ngNoForm novalidate [id]="formId" (submit)="onSubmit($event)">
                                    <fieldset class="gantt-task-columns">
                                        <div class="gantt-editor-field gantt-editor-field-label">
                                            <label [for]="actualStartId">Actual start ({{ zone() }})</label>
                                            <gantt-date-picker-ui [inputId]="actualStartId" [label]="'Actual start (' + zone() + ')'" [value]="actual().start" [invalid]="invalid('actual')" (valueChange)="setActual('start', $event)" />
                                            <ng-container *ngTemplateOutlet="choices; context: { path: 'actual.start' }" />
                                        </div>
                                        <div class="gantt-editor-field gantt-editor-field-label">
                                            <label [for]="actualFinishId">Actual finish ({{ zone() }})</label>
                                            <gantt-date-picker-ui [inputId]="actualFinishId" [label]="'Actual finish (' + zone() + ')'" [value]="actual().finish" [invalid]="invalid('actual')" (valueChange)="setActual('finish', $event)" />
                                            <ng-container *ngTemplateOutlet="choices; context: { path: 'actual.finish' }" />
                                        </div>
                                        <ng-container *ngTemplateOutlet="actualQuantity; context: { field: 'duration', label: 'Actual duration', value: actual().duration }" />
                                        <ng-container *ngTemplateOutlet="actualBasis; context: { field: 'duration', label: 'Actual duration basis', value: actual().duration }" />
                                        <ng-container *ngTemplateOutlet="actualQuantity; context: { field: 'work', label: 'Actual work', value: actual().work }" />
                                    </fieldset>
                                    <ng-container *ngTemplateOutlet="correction; context: { section: 'actual-progress' }" />
                                </form>
                            </p-tabpanel>
                            <p-tabpanel class="gantt-task-editor-panel" value="remaining-time">
                                <form ngNoForm novalidate [id]="formId" (submit)="onSubmit($event)">
                                    <fieldset class="gantt-task-columns">
                                        <ng-container *ngTemplateOutlet="actualQuantity; context: { field: 'remainingDuration', label: text().remainingDuration, value: actual().remainingDuration }" />
                                        <ng-container *ngTemplateOutlet="actualBasis; context: { field: 'remainingDuration', label: 'Remaining duration basis', value: actual().remainingDuration }" />
                                        <ng-container *ngTemplateOutlet="actualQuantity; context: { field: 'remainingWork', label: text().remainingWork, value: actual().remainingWork }" />
                                    </fieldset>
                                    <ng-container *ngTemplateOutlet="correction; context: { section: 'remaining-time' }" />
                                </form>
                            </p-tabpanel>
                            <p-tabpanel class="gantt-task-editor-panel" value="protected">
                                <form ngNoForm novalidate [id]="formId" (submit)="onSubmit($event)">
                                    <ul class="gantt-editor-records">
                                        @if (!actual().segments.length) {
                                            <li>No protected intervals.</li>
                                        }
                                        @for (segment of actual().segments; track segment.id; let index = $index) {
                                            <li class="gantt-task-protected-record">
                                                <span>{{ segment.id }}</span>
                                                <div class="gantt-task-protected-fields gantt-task-columns">
                                                    <div class="gantt-editor-field gantt-editor-field-label">
                                                        <label [for]="errorId + 'seg-start-' + index">Start ({{ zone() }})</label>
                                                        <gantt-date-picker-ui
                                                            [inputId]="errorId + 'seg-start-' + index"
                                                            [label]="'Interval start (' + zone() + ')'"
                                                            [value]="segment.range.start"
                                                            (valueChange)="actualSegment(index, 'start', $event)"
                                                        />
                                                        <ng-container *ngTemplateOutlet="choices; context: { path: 'actual.segments.' + index + '.range.start' }" />
                                                    </div>
                                                    <div class="gantt-editor-field gantt-editor-field-label">
                                                        <label [for]="errorId + 'seg-end-' + index">Finish ({{ zone() }})</label>
                                                        <gantt-date-picker-ui [inputId]="errorId + 'seg-end-' + index" [label]="'Interval finish (' + zone() + ')'" [value]="segment.range.end" (valueChange)="actualSegment(index, 'end', $event)" />
                                                        <ng-container *ngTemplateOutlet="choices; context: { path: 'actual.segments.' + index + '.range.end' }" />
                                                    </div>
                                                </div>
                                            </li>
                                        }
                                    </ul>
                                    <div class="gantt-editor-actions">
                                        <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!enabled()" (click)="addInterval()">Add protected interval</button>
                                    </div>
                                    <ng-container *ngTemplateOutlet="correction; context: { section: 'protected' }" />
                                </form>
                            </p-tabpanel>
                            <p-tabpanel class="gantt-task-editor-panel" value="splits">
                                <form ngNoForm novalidate [id]="formId" (submit)="onSubmit($event)">
                                    <ul class="gantt-editor-records gantt-task-segments">
                                        @if (!segments().length) {
                                            <li>No task segments.</li>
                                        }
                                        @for (segment of segments(); track segment.id) {
                                            <li class="gantt-task-segment">
                                                <span>{{ segment.id }}</span>
                                                <span>{{ segment.duration ? text().formatTaskDuration(segment.duration.value + '', segment.duration.unit) : '' }}</span>
                                            </li>
                                        }
                                    </ul>
                                    <fieldset class="gantt-task-columns">
                                        <ng-container *ngTemplateOutlet="quantity; context: { field: 'splitFirst', label: text().splitFirst, value: draft().splitFirst }" />
                                        <ng-container *ngTemplateOutlet="splitBasis; context: { field: 'splitFirst', label: text().splitFirst + ' basis', value: draft().splitFirst }" />
                                        <ng-container *ngTemplateOutlet="quantity; context: { field: 'splitSecond', label: text().splitSecond, value: draft().splitSecond }" />
                                        <ng-container *ngTemplateOutlet="splitBasis; context: { field: 'splitSecond', label: text().splitSecond + ' basis', value: draft().splitSecond }" />
                                    </fieldset>
                                    <div class="gantt-editor-actions">
                                        <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!enabled() || !segments().length" (click)="merge()">Merge splits</button>
                                        <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!enabled() || !hasDuration()" (click)="split()">Split task</button>
                                    </div>
                                </form>
                            </p-tabpanel>
                            <p-tabpanel class="gantt-task-editor-panel" value="advanced">
                                <form ngNoForm novalidate [id]="formId" (submit)="onSubmit($event)">
                                    <fieldset class="gantt-task-columns">
                                        <label class="gantt-editor-field gantt-editor-field-label">
                                            Planning state
                                            <p-select
                                                class="gantt-editor-control"
                                                ariaLabel="Planning state"
                                                [options]="placementOptions"
                                                optionLabel="label"
                                                optionValue="value"
                                                appendTo="body"
                                                [ngModel]="draft().placement"
                                                (ngModelChange)="set('placement', $event)"
                                            />
                                        </label>
                                        @if (draft().kind !== 'summary') {
                                            <label class="gantt-editor-field gantt-editor-field-label">
                                                Task type
                                                <p-select
                                                    class="gantt-editor-control"
                                                    ariaLabel="Task type"
                                                    [options]="kindOptions()"
                                                    optionLabel="label"
                                                    optionValue="value"
                                                    appendTo="body"
                                                    [ngModel]="draft().kind"
                                                    (ngModelChange)="set('kind', $event)"
                                                />
                                            </label>
                                        }
                                        <label class="gantt-editor-field gantt-editor-field-label">
                                            WBS
                                            <input pInputText type="text" class="gantt-editor-control" [value]="draft().wbs" (input)="set('wbs', $any($event.target).value)" />
                                        </label>
                                        <label class="gantt-editor-field gantt-editor-field-label gantt-task-notes-option">
                                            Task active
                                            <p-toggleswitch [ngModel]="draft().active" (ngModelChange)="toggleActive()" ariaLabel="Task active" />
                                        </label>
                                    </fieldset>
                                    <dl class="gantt-task-reference">
                                        <dt class="gantt-editor-label">Task ID</dt>
                                        <dd class="gantt-task-reference-value">{{ task().id }}</dd>
                                    </dl>
                                </form>
                            </p-tabpanel>
                        </p-tabpanels>
                    </p-tabs>
                </p-tabpanel>
                @if (showDependencies()) {
                    <p-tabpanel class="gantt-task-editor-panel" value="dependencies">
                        <form ngNoForm novalidate [id]="formId" (submit)="onSubmit($event)"></form>
                        <gantt-dependency-editor-ui />
                        <ng-content select="[ganttDependencyNote]" />
                    </p-tabpanel>
                }
                @if (showCalendar()) {
                    <p-tabpanel class="gantt-task-editor-panel gantt-task-editor-nested-panel" value="calendar">
                        <gantt-calendar-editor-ui [embedded]="true" />
                    </p-tabpanel>
                }
            </p-tabpanels>
            <div class="gantt-editor-footer">
                <div [id]="errorId" role="status" aria-live="polite" aria-atomic="true">
                    @for (message of messages(); track $index) {
                        <p class="gantt-editor-message">{{ message }}</p>
                    }
                </div>
                <div class="gantt-editor-actions">
                    <button pButton severity="secondary" type="button" [outlined]="true" [disabled]="busy()" (click)="cancel()">{{ text().cancel }}</button>
                    <button pButton type="submit" [attr.form]="formId" [disabled]="busy() || !enabled()">Save task</button>
                </div>
            </div>
        </p-tabs>
        <ng-template #actualQuantity let-field="field" let-label="label" let-value="value">
            <div class="gantt-editor-field gantt-editor-field-label">
                <label [for]="errorId + 'actual-' + field">{{ label }}</label>
                <p-inputgroup class="gantt-task-quantity">
                    <input pInputText inputmode="decimal" class="gantt-editor-field-content" [id]="errorId + 'actual-' + field" [value]="value.value" (input)="setActualQuantity(field, 'value', $any($event.target).value)" />
                    <p-select class="gantt-editor-unit" [ariaLabel]="label + ' unit'" [options]="unitOptions" optionLabel="label" optionValue="value" appendTo="body" [ngModel]="value.unit" (ngModelChange)="setActualQuantity(field, 'unit', $event)" />
                </p-inputgroup>
            </div>
        </ng-template>
        <ng-template #actualBasis let-field="field" let-label="label" let-value="value">
            <label class="gantt-editor-field gantt-editor-field-label">
                {{ label }}
                <p-select class="gantt-editor-control" [ariaLabel]="label" [options]="basisOptions" optionLabel="label" optionValue="value" appendTo="body" [ngModel]="value.basis" (ngModelChange)="setActualQuantity(field, 'basis', $event)" />
            </label>
        </ng-template>
        <ng-template #splitBasis let-field="field" let-label="label" let-value="value">
            <label class="gantt-editor-field gantt-editor-field-label">
                {{ label }}
                <p-select class="gantt-editor-control" [ariaLabel]="label" [options]="basisOptions" optionLabel="label" optionValue="value" appendTo="body" [ngModel]="value.basis" (ngModelChange)="setQuantity(field, 'basis', $event)" />
            </label>
        </ng-template>
        <ng-template #correction let-section="section">
            @if (canCorrect(section)) {
                <fieldset class="gantt-task-columns gantt-task-resource-fields">
                    <label class="gantt-editor-field gantt-editor-field-label">
                        Reason for the correction
                        <input pInputText type="text" class="gantt-editor-control" [value]="actual().reason" (input)="setActual('reason', $any($event.target).value)" />
                    </label>
                    <div class="gantt-editor-actions">
                        <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!enabled()" (click)="correct()">Correct actuals</button>
                    </div>
                </fieldset>
            }
        </ng-template>
    `,
    styles: [GANTT_TASK_EDITOR_UI_CSS],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GanttTaskEditorUI extends GanttTaskEditorModel {
    /**
     * Whether the Dependencies tab shows.
     * @group Props
     */
    readonly showDependencies = input(true, { transform: booleanAttribute });
    /**
     * Whether the Calendar tab shows.
     * @group Props
     */
    readonly showCalendar = input(true, { transform: booleanAttribute });

    protected readonly scheduling = SCHEDULING;
    protected readonly formId = `${this.errorId}-task`;
    protected readonly startId = `${this.errorId}-start`;
    protected readonly finishId = `${this.errorId}-finish`;
    protected readonly constraintId = `${this.errorId}-constraint`;
    protected readonly deadlineId = `${this.errorId}-deadline`;
    protected readonly actualStartId = `${this.errorId}-actual-start`;
    protected readonly actualFinishId = `${this.errorId}-actual-finish`;

    protected readonly topTab = computed<TopTab>(() => {
        const section = this.section();
        if (section === 'general' || section === 'dependencies' || section === 'calendar') return section === 'dependencies' && !this.showDependencies() ? 'general' : section === 'calendar' && !this.showCalendar() ? 'general' : section;
        return 'scheduling';
    });
    protected readonly nested = computed<GanttTaskEditorSection>(() => (SCHEDULING.some(({ id }) => id === this.section()) ? this.section() : 'schedule'));
    protected readonly schedulingHasError = computed(() => SCHEDULING.some(({ id }) => this.sectionHasError(id)));

    protected readonly unitOptions = this.units.map((value) => ({ label: UNIT_LABEL[value], value }));
    protected readonly modeOptions = [
        { label: 'Automatic', value: 'auto' },
        { label: 'Manual', value: 'manual' }
    ];
    protected readonly basisOptions = [
        { label: 'Working time', value: 'working' },
        { label: 'Elapsed time', value: 'elapsed' }
    ];
    protected readonly effortOptions = [
        { label: 'Fixed duration', value: 'fixed-duration' },
        { label: 'Fixed work', value: 'fixed-work' },
        { label: 'Fixed units', value: 'fixed-units' }
    ];
    protected readonly participationOptions = [
        { label: 'Independent', value: 'independent' },
        { label: 'Crew', value: 'crew' }
    ];
    protected readonly resourceCalendarOptions = [
        { label: 'Intersect calendars', value: 'intersect' },
        { label: 'Use task calendar', value: 'bypass' }
    ];
    protected readonly placementOptions = [
        { label: 'Scheduled', value: 'scheduled' },
        { label: 'Backlog', value: 'unscheduled' }
    ];
    protected readonly constraintOptions = this.constraintKinds.map((value) => ({ label: CONSTRAINT_LABEL[value], value }));

    protected readonly intentOptions = computed(() => [
        { label: this.text().schedulingBound, value: 'bound' },
        { label: this.text().manualDate, value: 'manual' }
    ]);
    protected readonly kindOptions = computed(() => [
        { label: this.text().task, value: 'task' },
        { label: this.text().milestone, value: 'milestone' }
    ]);
    protected readonly calendarOptions = computed(() => [{ label: 'Project calendar', value: '' }, ...this.calendars().map(({ id, name }) => ({ label: name, value: id }))]);
    protected readonly needsConstraintDate = computed(() => !['asap', 'alap', 'extension'].includes(this.draft().constraintKind));

    protected task() {
        return this.editor.task();
    }

    protected choiceLabel(choice: GanttCivilChoice): string {
        if ('occurrence' in choice) return choice.occurrence === 'earlier' ? 'Use the earlier time' : 'Use the later time';
        return `Use offset ${choice.offset}`;
    }

    protected fieldName(field: string): 'duration' | 'work' | 'splits' {
        return field === 'work' ? 'work' : field === 'duration' ? 'duration' : 'splits';
    }

    protected showTop(tab: TopTab): void {
        if (tab === 'scheduling') this.showSection(SCHEDULING.some(({ id }) => id === this.section()) ? this.section() : 'schedule');
        else this.showSection(tab);
    }

    protected onSubmit(event: Event): void {
        event.preventDefault();
        void this.save();
    }

    protected quantityOf(value: GanttQuantityDraft): string {
        return value.value;
    }
}
