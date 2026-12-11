import { ChangeDetectionStrategy, Component, computed, input, output, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { GANTT_DATE_PICKER_UI_CSS, GANTT_SHARED_EDITOR_CSS } from './gantt-ui-styles';

let nextDateInput = 0;

/** The next id of a date input of the copied widgets (`gantt-date-input-<n>`). */
export const ganttDateInputId = (): string => `gantt-date-input-${++nextDateInput}`;

/**
 * Carries the shared stylesheet of the copied editor widgets (fields, hints, records, actions). The widgets put it first in their template, like the original does, so it is
 * loaded once and applies to the whole document (`ViewEncapsulation.None`).
 *
 * @group Components
 */
@Component({
    selector: 'gantt-editor-styles-ui',
    standalone: true,
    template: '',
    styles: [GANTT_SHARED_EDITOR_CSS],
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { hidden: '' }
})
export class GanttEditorStylesUI {}

const pad = (value: number, width = 2): string => String(value).padStart(width, '0');

/** The wall time `YYYY-MM-DDTHH:mm:ss.SSS` as a Date whose local fields hold the same wall time, or `null` for an empty or malformed entry. */
export function civilToDate(civil: string | null | undefined): Date | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/.exec((civil ?? '').trim());
    if (!match) return null;
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4]), Number(match[5]), Number(match[6] ?? 0), Number((match[7] ?? '0').padEnd(3, '0')));
    return Number.isNaN(date.getTime()) ? null : date;
}

/** The wall time of the local fields of a Date, as `YYYY-MM-DDTHH:mm:ss.SSS`. */
export function dateToCivil(date: Date): string {
    return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}`;
}

/**
 * A date and time entry of the copied widgets: a PrimeNG-style date picker whose value is the wall time of the form (`YYYY-MM-DDTHH:mm:ss.SSS`), not an instant. The label of the
 * field names the zone ("Start (UTC)"); a time that a daylight-saving change skips or repeats gets its choice from the form model.
 *
 * @group Components
 */
@Component({
    selector: 'gantt-date-picker-ui',
    standalone: true,
    imports: [DatePicker, FormsModule],
    template: `
        <p-datepicker
            [ngModel]="date()"
            (ngModelChange)="change($event)"
            [showTime]="true"
            hourFormat="24"
            dateFormat="M d, yy"
            appendTo="body"
            [fluid]="true"
            [showClear]="true"
            [showIcon]="true"
            iconDisplay="input"
            [inputId]="inputId()"
            [ariaLabel]="label()"
            [disabled]="disabled()"
            [readonlyInput]="readOnly()"
            [invalid]="invalid()"
            [attr.aria-describedby]="describedBy()"
        />
        <ng-content />
    `,
    styles: [GANTT_DATE_PICKER_UI_CSS],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'gantt-date-picker-ui' }
})
export class GanttDatePickerUI {
    /** The wall time shown, `YYYY-MM-DDTHH:mm:ss.SSS`; an empty text is no date. @group Props */
    readonly value = input<string | null | undefined>('');
    /** The id of the input, for the `for` of its label. @group Props */
    readonly inputId = input<string | undefined>(undefined);
    /** The accessible name of the input. @group Props */
    readonly label = input<string | undefined>(undefined);
    /** Whether the entry is disabled. @group Props */
    readonly disabled = input(false);
    /** Whether the entry is read-only. @group Props */
    readonly readOnly = input(false);
    /** Whether the entry is marked invalid. @group Props */
    readonly invalid = input(false);
    /** The id of the element that describes the entry. @group Props */
    readonly describedBy = input<string | null | undefined>(null);
    /** The wall time typed or picked (an empty text when cleared). @group Emits */
    readonly valueChange = output<string>();

    protected readonly date = computed(() => civilToDate(this.value()));

    protected change(date: Date | null): void {
        this.valueChange.emit(date instanceof Date && !Number.isNaN(date.getTime()) ? dateToCivil(date) : '');
    }
}
