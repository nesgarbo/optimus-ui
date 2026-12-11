import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { ChevronRightIcon } from '@openng/optimus-ui/icons/chevronright';
import { PlusIcon } from '@openng/optimus-ui/icons/plus';
import { TrashIcon } from '@openng/optimus-ui/icons/trash';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Message } from '@openng/optimus-ui/message';
import { Select } from '@openng/optimus-ui/select';
import { Tab, TabList, TabPanel, TabPanels, Tabs } from '@openng/optimus-ui/tabs';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import type { Day, GanttLocalShift, WeekSection } from '@openng/optimus-ui/types/gantt';
import { GanttCalendarEditorModel } from './gantt-form-calendar';
import { GanttEditorStylesUI } from './gantt-ui-shared';

/** The shift the editor is open for: a weekday of the standard week or of a dated workweek. An exception shift (`inline`) is always open. */
interface ShiftRef {
    readonly day: Day;
    readonly index: number;
    readonly inline?: boolean;
    readonly owner: number;
    readonly section: WeekSection;
}

const sameShift = (a: ShiftRef | null, b: ShiftRef): boolean => a !== null && a.section === b.section && a.owner === b.owner && a.day === b.day && a.index === b.index;

/**
 * The component sheet of the calendar editor. The original's sheet was not captured (only the shared sheet and the global rules of `gantt-calendar-*`), so this one is written to look
 * like a PrimeNG tab layout around a compact table.
 */
const GANTT_CALENDAR_EDITOR_UI_CSS = `:host{display:block;min-inline-size:0}
.gantt-calendar-pages{display:block;min-inline-size:0}
.gantt-calendar-layout{display:flex;flex-direction:column;min-inline-size:0}
.gantt-calendar-rail{flex:none;min-inline-size:0}
.gantt-calendar-native-tab{min-inline-size:0;padding:.75rem;font-size:.875rem;white-space:normal}
.gantt-calendar-native-section-panels{display:block;min-inline-size:0;min-block-size:0}
.gantt-calendar-content{padding:.75rem}
.gantt-calendar-content.gantt-calendar-nested{padding:.5rem 0 0}
.gantt-calendar-footer.gantt-calendar-nested{padding-inline:0}
.gantt-calendar-heading{margin:0 0 .75rem;font-size:1rem;font-weight:600}
.gantt-calendar-subheading{margin:.5rem 0 0;font-size:.875rem;font-weight:600}
.gantt-calendar-context{margin:0 0 .5rem}
.gantt-calendar-week{inline-size:100%;border-collapse:collapse;font-size:.875rem}
.gantt-calendar-week th,.gantt-calendar-week td{padding:.25rem .5rem;text-align:start;vertical-align:middle;border-block-end:1px solid var(--p-content-border-color)}
.gantt-calendar-week thead th{font-weight:500;color:var(--p-text-muted-color)}
.gantt-calendar-week tbody th{font-weight:500;white-space:nowrap}
.gantt-calendar-week tbody tr:last-child th,.gantt-calendar-week tbody tr:last-child td{border-block-end:0}
.gantt-calendar-week-add-label{position:absolute;inline-size:1px;block-size:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.gantt-calendar-hours{display:flex;flex-wrap:wrap;align-items:center;gap:.25rem;min-inline-size:0}
.gantt-calendar-add-shift{flex:none}
.gantt-calendar-list-actions{display:flex;flex-wrap:wrap;gap:.5rem;margin-block-start:.5rem}
.gantt-calendar-record-label{min-inline-size:0;overflow-wrap:anywhere}
.gantt-calendar-record-meta{color:var(--p-text-muted-color)}
.gantt-calendar-detail-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.5rem;margin-block-end:.5rem}
.gantt-calendar-back-icon{rotate:180deg}
.gantt-calendar-back-icon:dir(rtl){rotate:0deg}
.gantt-calendar-record .gantt-editor-icon:dir(rtl){rotate:180deg}`;

/**
 * The copied calendar editor: the weekly schedule, the dated working weeks, the exceptions and the details of one calendar, with one `Save calendar` button. It is the UI over
 * `GanttCalendarEditorModel`; inside the task editor it edits the calendar of the task, and with `calendarId` it edits any calendar of the root.
 *
 * @group Components
 */
@Component({
    selector: 'gantt-calendar-editor-ui',
    standalone: true,
    imports: [NgTemplateOutlet, FormsModule, ButtonDirective, Checkbox, InputText, Message, Select, Tabs, TabList, Tab, TabPanels, TabPanel, ToggleSwitch, PlusIcon, ChevronRightIcon, TrashIcon, GanttEditorStylesUI],
    template: `
        <gantt-editor-styles-ui />
        <div class="gantt-calendar-editor">
            @if (draft(); as current) {
                <div class="gantt-calendar-pages">
                    <p-tabs [(value)]="tab" [lazy]="true" class="gantt-calendar-pages gantt-calendar-layout">
                        <p-tablist class="gantt-calendar-rail" [pt]="{ tabList: { 'aria-label': 'Calendar sections', style: 'flex-wrap: wrap;' } }">
                            <p-tab value="calendar" class="gantt-calendar-native-tab">Weekly schedule</p-tab>
                            <p-tab value="workweeks" class="gantt-calendar-native-tab">Dated working weeks</p-tab>
                            <p-tab value="overrides" class="gantt-calendar-native-tab">Exceptions</p-tab>
                            <p-tab value="calendar-details" class="gantt-calendar-native-tab">Calendar details</p-tab>
                        </p-tablist>
                        <p-tabpanels class="gantt-calendar-native-section-panels">
                            <p-tabpanel value="calendar" class="gantt-calendar-content" [class.gantt-calendar-nested]="embedded()">
                                @if (!embedded()) {
                                    <h2 class="gantt-calendar-heading">Weekly schedule</h2>
                                }
                                <p class="gantt-editor-hint gantt-calendar-context">{{ current.record.name }} · {{ current.record.zone }}</p>
                                <ng-container [ngTemplateOutlet]="weekTable" [ngTemplateOutletContext]="{ section: 'week', owner: 0 }" />
                            </p-tabpanel>

                            <p-tabpanel value="workweeks" class="gantt-calendar-content" [class.gantt-calendar-nested]="embedded()">
                                @let workweekAt = workweekIndex();
                                @if (workweekAt !== null && current.record.workweeks[workweekAt]; as dated) {
                                    <div class="gantt-calendar-detail-head">
                                        <button pButton type="button" severity="secondary" size="small" [text]="true" (click)="workweekIndex.set(null); editing.set(null)">
                                            <svg data-p-icon="chevron-right" aria-hidden="true" class="gantt-editor-icon gantt-calendar-back-icon"></svg>
                                            Dated working weeks
                                        </button>
                                        <button pButton type="button" severity="danger" size="small" [outlined]="true" [disabled]="!enabled()" (click)="removeWorkweekAt(workweekAt)">
                                            <svg data-p-icon="trash" aria-hidden="true" class="gantt-editor-icon"></svg>
                                            Remove working week
                                        </button>
                                    </div>
                                    <fieldset aria-label="Working week dates" class="gantt-editor-fieldset">
                                        <div class="gantt-editor-fields gantt-editor-fields-paired">
                                            <label class="gantt-editor-field">
                                                First date
                                                <input pInputText type="date" class="gantt-editor-control" [value]="dated.start" [disabled]="!enabled()" (change)="workweek(workweekAt, 'start', value($event))" />
                                            </label>
                                            <label class="gantt-editor-field">
                                                Last date
                                                <input pInputText type="date" class="gantt-editor-control" [value]="dated.end" [disabled]="!enabled()" (change)="workweek(workweekAt, 'end', value($event))" />
                                            </label>
                                        </div>
                                        <label class="gantt-editor-field">
                                            Priority
                                            <input
                                                pInputText
                                                inputmode="numeric"
                                                class="gantt-editor-control"
                                                [value]="numberValue('workweek', workweekAt, 'priority', dated.priority)"
                                                [attr.aria-invalid]="invalidNumber('workweek', workweekAt, 'priority')"
                                                [disabled]="!enabled()"
                                                (change)="number('workweek', workweekAt, 'priority', value($event))"
                                            />
                                        </label>
                                    </fieldset>
                                    <ng-container [ngTemplateOutlet]="weekTable" [ngTemplateOutletContext]="{ section: 'workweek', owner: workweekAt }" />
                                } @else {
                                    @if (!embedded()) {
                                        <h2 class="gantt-calendar-heading">Dated working weeks</h2>
                                    }
                                    @if (current.record.workweeks.length === 0) {
                                        <ul class="gantt-editor-records">
                                            <li class="gantt-editor-hint">No dated working weeks.</li>
                                        </ul>
                                    } @else {
                                        <ul class="gantt-editor-records">
                                            @for (item of current.record.workweeks; track item.id; let index = $index) {
                                                <li>
                                                    <button pButton type="button" severity="secondary" [text]="true" class="gantt-calendar-record" (click)="workweekIndex.set(index)">
                                                        <span class="gantt-calendar-record-label">
                                                            {{ dates(item.start, item.end) }}
                                                            <span class="gantt-calendar-record-meta">· Priority {{ item.priority }}</span>
                                                        </span>
                                                        <svg data-p-icon="chevron-right" aria-hidden="true" class="gantt-editor-icon"></svg>
                                                    </button>
                                                </li>
                                            }
                                        </ul>
                                    }
                                    <div class="gantt-calendar-list-actions">
                                        <button pButton type="button" severity="secondary" size="small" [outlined]="true" [disabled]="!enabled()" (click)="addWorkweekAndOpen()">
                                            <svg data-p-icon="plus" aria-hidden="true" class="gantt-editor-icon"></svg>
                                            Add dated working week
                                        </button>
                                    </div>
                                }
                            </p-tabpanel>

                            <p-tabpanel value="overrides" class="gantt-calendar-content" [class.gantt-calendar-nested]="embedded()">
                                @let overrideAt = overrideIndex();
                                @if (overrideAt !== null && current.record.overrides[overrideAt]; as exception) {
                                    <div class="gantt-calendar-detail-head">
                                        <button pButton type="button" severity="secondary" size="small" [text]="true" (click)="overrideIndex.set(null)">
                                            <svg data-p-icon="chevron-right" aria-hidden="true" class="gantt-editor-icon gantt-calendar-back-icon"></svg>
                                            Exceptions
                                        </button>
                                        <button pButton type="button" severity="danger" size="small" [outlined]="true" [disabled]="!enabled()" (click)="removeOverrideAt(overrideAt)">
                                            <svg data-p-icon="trash" aria-hidden="true" class="gantt-editor-icon"></svg>
                                            Remove exception
                                        </button>
                                    </div>
                                    <fieldset aria-label="Exception" class="gantt-editor-fieldset">
                                        <label class="gantt-editor-field">
                                            Reason
                                            <input pInputText type="text" class="gantt-editor-control" [value]="exception.reason" [disabled]="!enabled()" (change)="override(overrideAt, 'reason', value($event))" />
                                        </label>
                                        <div class="gantt-editor-fields gantt-editor-fields-paired">
                                            <label class="gantt-editor-field">
                                                Repeats
                                                <p-select
                                                    [options]="kinds"
                                                    optionLabel="label"
                                                    optionValue="value"
                                                    appendTo="body"
                                                    ariaLabel="Repeats"
                                                    [fluid]="true"
                                                    [disabled]="!enabled()"
                                                    [ngModel]="exception.rule.kind"
                                                    (ngModelChange)="rule(overrideAt, 'kind', $event)"
                                                />
                                            </label>
                                            <label class="gantt-editor-field">
                                                Priority
                                                <input
                                                    pInputText
                                                    inputmode="numeric"
                                                    class="gantt-editor-control"
                                                    [value]="numberValue('override', overrideAt, 'priority', exception.priority)"
                                                    [attr.aria-invalid]="invalidNumber('override', overrideAt, 'priority')"
                                                    [disabled]="!enabled()"
                                                    (change)="number('override', overrideAt, 'priority', value($event))"
                                                />
                                            </label>
                                        </div>
                                        @if (exception.rule.kind !== 'extension') {
                                            <div class="gantt-editor-fields gantt-editor-fields-paired">
                                                <label class="gantt-editor-field">
                                                    First date
                                                    <input pInputText type="date" class="gantt-editor-control" [value]="exception.rule.start" [disabled]="!enabled()" (change)="rule(overrideAt, 'start', value($event))" />
                                                </label>
                                                <label class="gantt-editor-field">
                                                    Last date
                                                    <input pInputText type="date" class="gantt-editor-control" [value]="exception.rule.end" [disabled]="!enabled()" (change)="rule(overrideAt, 'end', value($event))" />
                                                </label>
                                            </div>
                                        }
                                        @if (exception.rule.kind === 'weekly') {
                                            <label class="gantt-editor-field">
                                                Every number of weeks
                                                <input
                                                    pInputText
                                                    inputmode="numeric"
                                                    class="gantt-editor-control"
                                                    [value]="numberValue('rule', overrideAt, 'intervalWeeks', exception.rule.intervalWeeks)"
                                                    [attr.aria-invalid]="invalidNumber('rule', overrideAt, 'intervalWeeks')"
                                                    [disabled]="!enabled()"
                                                    (change)="number('rule', overrideAt, 'intervalWeeks', value($event))"
                                                />
                                            </label>
                                            <div role="group" aria-label="Weekdays" class="gantt-calendar-options">
                                                @for (day of days; track day) {
                                                    <label class="gantt-calendar-check">
                                                        <p-checkbox
                                                            [binary]="true"
                                                            [disabled]="!enabled()"
                                                            [ngModel]="exception.rule.weekdays.includes(day)"
                                                            (onChange)="toggleDay(overrideAt, day)"
                                                            [inputId]="'gantt-calendar-weekday-' + overrideAt + '-' + day"
                                                        />
                                                        {{ dayName(day, 'short') }}
                                                    </label>
                                                }
                                            </div>
                                        }
                                        @if (exception.rule.kind === 'yearly') {
                                            <div class="gantt-editor-fields gantt-editor-fields-paired">
                                                <label class="gantt-editor-field">
                                                    Month
                                                    <input
                                                        pInputText
                                                        inputmode="numeric"
                                                        class="gantt-editor-control"
                                                        [value]="numberValue('rule', overrideAt, 'month', exception.rule.month)"
                                                        [attr.aria-invalid]="invalidNumber('rule', overrideAt, 'month')"
                                                        [disabled]="!enabled()"
                                                        (change)="number('rule', overrideAt, 'month', value($event))"
                                                    />
                                                </label>
                                                <label class="gantt-editor-field">
                                                    Day of the month
                                                    <input
                                                        pInputText
                                                        inputmode="numeric"
                                                        class="gantt-editor-control"
                                                        [value]="numberValue('rule', overrideAt, 'day', exception.rule.day)"
                                                        [attr.aria-invalid]="invalidNumber('rule', overrideAt, 'day')"
                                                        [disabled]="!enabled()"
                                                        (change)="number('rule', overrideAt, 'day', value($event))"
                                                    />
                                                </label>
                                            </div>
                                        }
                                    </fieldset>
                                    <h3 class="gantt-calendar-subheading">Shifts</h3>
                                    <fieldset aria-label="Exception shifts" class="gantt-calendar-fieldset">
                                        @if (exception.shifts.length === 0) {
                                            <p class="gantt-editor-hint">No shifts: these dates are closed.</p>
                                        }
                                        @for (shift of exception.shifts; track $index; let position = $index) {
                                            <ng-container [ngTemplateOutlet]="shiftEditor" [ngTemplateOutletContext]="{ $implicit: { section: 'override', owner: overrideAt, day: 1, index: position, inline: true } }" />
                                        }
                                    </fieldset>
                                    <div class="gantt-calendar-rule-actions">
                                        <button pButton type="button" severity="secondary" size="small" [outlined]="true" [disabled]="!enabled()" (click)="addOverrideShift(overrideAt)">
                                            <svg data-p-icon="plus" aria-hidden="true" class="gantt-editor-icon"></svg>
                                            Add shift
                                        </button>
                                    </div>
                                } @else {
                                    @if (!embedded()) {
                                        <h2 class="gantt-calendar-heading">Exceptions</h2>
                                    }
                                    @if (current.record.overrides.length === 0) {
                                        <ul class="gantt-editor-records">
                                            <li class="gantt-editor-hint">No calendar exceptions.</li>
                                        </ul>
                                    } @else {
                                        <ul class="gantt-editor-records">
                                            @for (item of current.record.overrides; track item.id; let index = $index) {
                                                <li>
                                                    <button pButton type="button" severity="secondary" [text]="true" class="gantt-calendar-record" (click)="overrideIndex.set(index)">
                                                        <span class="gantt-calendar-record-label">
                                                            {{ item.reason || 'Exception' }}
                                                            <span class="gantt-calendar-record-meta"
                                                                >· {{ item.rule.kind === 'extension' ? 'Extension' : dates(item.rule.start, item.rule.end) }} · {{ item.shifts.length === 0 ? 'Closed' : 'Replaced hours' }}</span
                                                            >
                                                        </span>
                                                        <svg data-p-icon="chevron-right" aria-hidden="true" class="gantt-editor-icon"></svg>
                                                    </button>
                                                </li>
                                            }
                                        </ul>
                                    }
                                    <div class="gantt-calendar-list-actions">
                                        <button pButton type="button" severity="secondary" size="small" [outlined]="true" [disabled]="!enabled()" (click)="addOverrideAndOpen()">
                                            <svg data-p-icon="plus" aria-hidden="true" class="gantt-editor-icon"></svg>
                                            Add exception
                                        </button>
                                    </div>
                                }
                            </p-tabpanel>

                            <p-tabpanel value="calendar-details" class="gantt-calendar-content" [class.gantt-calendar-nested]="embedded()">
                                @if (!embedded()) {
                                    <h2 class="gantt-calendar-heading">Calendar details</h2>
                                }
                                <fieldset aria-label="Calendar details" class="gantt-editor-fieldset">
                                    <label class="gantt-editor-field">
                                        Calendar name
                                        <input pInputText type="text" class="gantt-editor-control" [value]="current.record.name" [disabled]="!enabled()" (change)="field('name', value($event))" />
                                    </label>
                                    <div class="gantt-editor-fields gantt-editor-fields-paired">
                                        <label class="gantt-editor-field">
                                            IANA timezone
                                            <input pInputText type="text" class="gantt-editor-control" [value]="current.record.zone" [attr.aria-invalid]="zoneInvalid() ? true : null" [disabled]="!enabled()" (change)="field('zone', value($event))" />
                                        </label>
                                        <label class="gantt-editor-field">
                                            Base calendar
                                            <p-select
                                                [options]="baseOptions()"
                                                optionLabel="name"
                                                optionValue="id"
                                                appendTo="body"
                                                ariaLabel="Base calendar"
                                                [fluid]="true"
                                                [disabled]="!enabled()"
                                                [ngModel]="current.record.baseId ?? ''"
                                                (ngModelChange)="field('baseId', $event ?? '')"
                                            />
                                        </label>
                                    </div>
                                </fieldset>
                            </p-tabpanel>
                        </p-tabpanels>
                    </p-tabs>
                </div>
                <div class="gantt-calendar-footer" [class.gantt-calendar-nested]="embedded()">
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
                        <button pButton type="button" class="gantt-editor-action" [attr.aria-disabled]="enabled() ? null : true" [attr.aria-describedby]="messages().length > 0 ? errorId : null" (click)="submitCalendar()">Save calendar</button>
                    </div>
                </div>
            } @else {
                <p class="gantt-editor-hint gantt-calendar-empty">No calendar to edit.</p>
            }
        </div>

        <ng-template #weekTable let-section="section" let-owner="owner">
            <fieldset aria-label="Weekly shifts" class="gantt-calendar-fieldset">
                <table aria-label="Weekly shifts" class="gantt-calendar-week">
                    <thead>
                        <tr>
                            <th scope="col">Day</th>
                            <th scope="col">Work</th>
                            <th scope="col">Hours</th>
                            <th scope="col"><span class="gantt-calendar-week-add-label">Add shift</span></th>
                        </tr>
                    </thead>
                    <tbody>
                        @for (day of days; track day) {
                            <tr [attr.data-calendar-day]="day">
                                <th scope="row">{{ dayName(day) }}</th>
                                <td>
                                    <p-toggleswitch [ngModel]="working(section, owner, day)" (ngModelChange)="toggle(section, owner, day, $event)" [ariaLabel]="dayName(day) + ' working'" [disabled]="!enabled()" />
                                </td>
                                <td>
                                    <div class="gantt-calendar-hours">
                                        @for (shift of visibleShifts(section, owner, day); track $index; let position = $index) {
                                            <button
                                                type="button"
                                                pButton
                                                size="small"
                                                severity="secondary"
                                                [text]="true"
                                                class="gantt-calendar-shift-button"
                                                [attr.aria-label]="'Edit ' + dayName(day) + ' shift ' + (position + 1) + ', ' + describe(shift)"
                                                [attr.aria-expanded]="isEditing(section, owner, day, position)"
                                                [attr.aria-invalid]="shiftInvalid(shift) ? true : null"
                                                (click)="editShift(section, owner, day, position)"
                                            >
                                                {{ label(shift) }}
                                            </button>
                                        } @empty {
                                            <span class="gantt-editor-hint">Closed</span>
                                        }
                                        @if (isInherited(section, owner, day)) {
                                            <span class="gantt-editor-hint">Base calendar</span>
                                        }
                                    </div>
                                </td>
                                <td>
                                    <button
                                        type="button"
                                        pButton
                                        size="small"
                                        severity="secondary"
                                        [text]="true"
                                        class="gantt-calendar-add-shift"
                                        [attr.aria-label]="'Add shift on ' + dayName(day)"
                                        [attr.data-calendar-add-shift]="day"
                                        [disabled]="!enabled()"
                                        (click)="addShiftAt(section, owner, day)"
                                    >
                                        <svg data-p-icon="plus" aria-hidden="true" class="gantt-editor-icon"></svg>
                                    </button>
                                </td>
                            </tr>
                        }
                    </tbody>
                </table>
                @let open = editing();
                @if (open !== null && open.section === section && open.owner === owner) {
                    <ng-container [ngTemplateOutlet]="shiftEditor" [ngTemplateOutletContext]="{ $implicit: open }" />
                }
            </fieldset>
        </ng-template>

        <ng-template #shiftEditor let-ref>
            @if (visibleShifts(ref.section, ref.owner, ref.day)[ref.index]; as shift) {
                @let bad = shiftInvalid(shift);
                <div class="gantt-calendar-shift-editor" role="group" [attr.aria-label]="'Edit ' + dayName(ref.day) + ' shift ' + (ref.index + 1)">
                    <label class="gantt-editor-field">
                        Start
                        <input
                            pInputText
                            type="time"
                            step="1"
                            class="gantt-editor-control"
                            [value]="shift.start"
                            [attr.aria-invalid]="bad ? true : null"
                            [disabled]="!enabled()"
                            (change)="updateShift(ref.section, ref.owner, ref.day, ref.index, 'start', value($event))"
                        />
                    </label>
                    <label class="gantt-editor-field">
                        End
                        <input
                            pInputText
                            type="time"
                            step="1"
                            class="gantt-editor-control"
                            [value]="shift.end"
                            [attr.aria-invalid]="bad ? true : null"
                            [disabled]="!enabled()"
                            (change)="updateShift(ref.section, ref.owner, ref.day, ref.index, 'end', value($event))"
                        />
                    </label>
                    <button pButton type="button" severity="danger" size="small" [outlined]="true" [disabled]="!enabled()" (click)="removeShiftAt(ref)">
                        <svg data-p-icon="trash" aria-hidden="true" class="gantt-editor-icon"></svg>
                        Remove shift
                    </button>
                    @if (!ref.inline) {
                        <button pButton type="button" severity="secondary" size="small" (click)="closeEditor()">Done</button>
                    }
                    <label class="gantt-calendar-overnight">
                        <p-checkbox [binary]="true" [disabled]="!enabled()" [ngModel]="shift.endDay === 1" (onChange)="updateShift(ref.section, ref.owner, ref.day, ref.index, 'endDay', $event.checked ? '1' : '0')" />
                        Ends the next day
                    </label>
                    @if (bad) {
                        <p class="gantt-calendar-shift-error" role="alert">{{ text().invalidShift }}</p>
                    }
                    <p class="gantt-calendar-shift-note gantt-editor-hint">A shift ends after it starts and lasts up to 24 hours. Tick "Ends the next day" for a shift that passes midnight.</p>
                    @if (!ref.inline && ref.section === 'week') {
                        <div class="gantt-calendar-shift-options">
                            @if (canCopyDay(ref.day)) {
                                <button pButton type="button" severity="secondary" size="small" [outlined]="true" [disabled]="!enabled()" (click)="copyDay.set(ref.day)">Copy to weekdays</button>
                            }
                            @if (canInherit('week', 0, ref.day)) {
                                <button pButton type="button" severity="secondary" size="small" [outlined]="true" [disabled]="!enabled()" (click)="useBase(ref.day)">Use base calendar</button>
                            }
                        </div>
                        @if (copyDay() === ref.day) {
                            <div class="gantt-calendar-copy-confirmation" role="group" aria-label="Copy to weekdays">
                                Replace the Monday to Friday shifts with the shifts of {{ dayName(ref.day) }}?
                                <button pButton type="button" size="small" (click)="confirmCopy(ref.day)">Replace</button>
                                <button pButton type="button" severity="secondary" size="small" [outlined]="true" (click)="copyDay.set(null)">Cancel</button>
                            </div>
                        }
                    }
                </div>
            }
        </ng-template>
    `,
    styles: [GANTT_CALENDAR_EDITOR_UI_CSS],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GanttCalendarEditorUI extends GanttCalendarEditorModel {
    /** Hides the repeated section heading and uses the nested spacing: the task editor passes `true`. Set it in your own tab too. @group Props */
    readonly embedded = input(false, { transform: booleanAttribute });

    protected readonly tab = signal<string | number | undefined>('calendar');
    protected readonly editing = signal<ShiftRef | null>(null);
    protected readonly workweekIndex = signal<number | null>(null);
    protected readonly overrideIndex = signal<number | null>(null);
    protected readonly copyDay = signal<Day | null>(null);
    protected readonly kinds: { label: string; value: string }[] = [
        { label: 'Dates', value: 'dates' },
        { label: 'Weekly', value: 'weekly' },
        { label: 'Yearly', value: 'yearly' }
    ];
    protected readonly baseOptions = computed(() => [{ id: '', name: 'No base calendar' }, ...this.calendars()]);
    private readonly dayNames = computed(() => {
        const locale = this.context.locale();
        const names = (weekday: 'long' | 'short'): string[] => {
            let format: Intl.DateTimeFormat;
            try {
                format = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', weekday });
            } catch {
                format = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday });
            }
            return this.days.map((day) => format.format(new Date(Date.UTC(2024, 0, day))));
        };
        return { long: names('long'), short: names('short') };
    });

    /** The name of an ISO weekday in the locale of the root. */
    protected dayName(day: Day, width: 'long' | 'short' = 'long'): string {
        return this.dayNames()[width][day - 1] ?? String(day);
    }

    /** The text of an input event. */
    protected value(event: Event): string {
        return (event.target as HTMLInputElement).value;
    }

    /** A first and last date as one line. */
    protected dates(start: string, end: string): string {
        return `${start || '…'} – ${end || '…'}`;
    }

    /** Whether the last submission was rejected for the zone. */
    protected zoneInvalid(): boolean {
        return this.issues().some((item) => item.code === 'invalid-zone');
    }

    /** Whether a whole-number entry is a whole number (an entry never typed is the stored number). */
    protected invalidNumber(section: 'workweek' | 'override' | 'rule', index: number, field: string): boolean | null {
        const raw = this.draft()?.numbers[`${section}.${index}.${field}`];
        return raw !== undefined && !/^\d+$/.test(raw.trim()) && this.issues().length > 0 ? true : null;
    }

    private clock(text: string): string {
        const match = /^(\d{2}:\d{2})(?::(\d{2})(\.\d+)?)?$/.exec(text);
        if (!match) return text === '' ? '--:--' : text;
        return (match[2] === undefined || match[2] === '00') && match[3] === undefined ? match[1]! : text;
    }

    /** A shift as the table shows it: `08:00–17:00`, and ` +1` when it ends the next day. */
    protected label(shift: GanttLocalShift): string {
        return `${this.clock(shift.start)}–${this.clock(shift.end)}${shift.endDay === 1 ? ' +1' : ''}`;
    }

    /** A shift for an accessible name: `08:00–17:00`, and ` (next day)` when it ends the next day. */
    protected describe(shift: GanttLocalShift): string {
        return `${this.clock(shift.start)}–${this.clock(shift.end)}${shift.endDay === 1 ? ' (next day)' : ''}`;
    }

    protected working(section: WeekSection, owner: number, day: Day): boolean {
        return this.visibleShifts(section, owner, day).length > 0;
    }

    protected isEditing(section: WeekSection, owner: number, day: Day, index: number): boolean {
        return sameShift(this.editing(), { day, index, owner, section });
    }

    /** Makes a day working or nonworking, and opens the empty shift a working day gets. */
    protected toggle(section: WeekSection, owner: number, day: Day, working: boolean): void {
        const added = this.setWorking(section, owner, day, working);
        const open = this.editing();
        if (added !== null) this.editing.set({ day, index: added, owner, section });
        else if (!working && open !== null && open.section === section && open.owner === owner && open.day === day) this.editing.set(null);
    }

    protected addShiftAt(section: WeekSection, owner: number, day: Day): void {
        this.editing.set({ day, index: this.addShift(section, owner, day), owner, section });
    }

    protected editShift(section: WeekSection, owner: number, day: Day, index: number): void {
        const ref: ShiftRef = { day, index, owner, section };
        this.editing.set(sameShift(this.editing(), ref) ? null : ref);
        this.copyDay.set(null);
    }

    protected removeShiftAt(ref: ShiftRef): void {
        this.removeShift(ref.section, ref.owner, ref.day, ref.index);
        if (!ref.inline) this.editing.set(null);
    }

    protected closeEditor(): void {
        this.editing.set(null);
        this.copyDay.set(null);
    }

    protected useBase(day: Day): void {
        this.restoreBase(day);
        this.editing.set(null);
    }

    protected confirmCopy(day: Day): void {
        this.copyDayToWeekdays(day);
        this.copyDay.set(null);
        this.root.announce(`${this.dayName(day)} shifts copied to Monday to Friday.`);
    }

    protected addWorkweekAndOpen(): void {
        this.addWorkweek();
        this.editing.set(null);
        this.workweekIndex.set((this.draft()?.record.workweeks.length ?? 1) - 1);
    }

    protected removeWorkweekAt(index: number): void {
        this.removeWorkweek(index);
        this.editing.set(null);
        this.workweekIndex.set(null);
    }

    protected addOverrideAndOpen(): void {
        this.addOverride();
        this.overrideIndex.set((this.draft()?.record.overrides.length ?? 1) - 1);
    }

    protected removeOverrideAt(index: number): void {
        this.removeOverride(index);
        this.overrideIndex.set(null);
    }

    /** Saves the calendar and announces a committed save. */
    protected async submitCalendar(): Promise<void> {
        if (!this.enabled()) return;
        const result = await this.save();
        if (result?.status === 'committed') this.root.announce(this.text().saved);
    }
}
