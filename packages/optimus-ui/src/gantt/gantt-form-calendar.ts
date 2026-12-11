import { computed, Directive, inject, input, linkedSignal, type InputSignal, type Signal } from '@angular/core';
import type { CalendarRecord, Day, GanttCalendarFormDraft, GanttCalendarRecord, GanttDiagnostic, GanttLocalShift, GanttReadonly, GanttTransactionResult, GanttWeekday, NumberSection, WeekSection } from '@openng/optimus-ui/types/gantt';
import { diagnostic } from './core/diagnostics';
import { MS_DAY, parseLocalTime } from './core/time';
import { GANTT_EDITOR_CONTEXT } from './gantt-context';
import { ganttFormUid, GanttFormModel } from './gantt-form';
import { parseWhole } from './gantt-form-logic';

/** The ISO weekdays, Monday first. */
export const GANTT_WEEKDAYS: readonly Day[] = [1, 2, 3, 4, 5, 6, 7];
/** The recurrence kinds an exception can author. */
export const GANTT_RECURRENCE: readonly ('dates' | 'weekly' | 'yearly')[] = ['dates', 'weekly', 'yearly'];

// The draft is a deep, mutable copy of the stored record. These are the shapes the model edits; the draft type of the contract keeps the readonly record.
interface MutableShift {
    end: string;
    endDay: 0 | 1;
    start: string;
}
interface MutableWeekday {
    day: Day;
    shifts: MutableShift[];
}
interface MutableRule {
    day?: number;
    end?: string;
    intervalWeeks?: number;
    kind: string;
    month?: number;
    start?: string;
    value?: unknown;
    weekdays?: number[];
}
interface MutableOverride {
    id: string;
    priority: number;
    reason: string;
    rule: MutableRule;
    shifts: MutableShift[];
}
interface MutableWorkweek {
    end: string;
    id: string;
    priority: number;
    start: string;
    week: MutableWeekday[];
}
interface MutableRecord {
    baseId?: string;
    dst: { fold: 'both'; gap: 'next-valid' };
    id: string;
    name: string;
    overrides: MutableOverride[];
    week: MutableWeekday[];
    workweeks: MutableWorkweek[];
    zone: string;
}

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const emptyShift = (): MutableShift => ({ end: '', endDay: 0, start: '' });
const sameRecord = (a: CalendarRecord | undefined, b: CalendarRecord | undefined): boolean => a === b || (a !== undefined && b !== undefined && JSON.stringify(a) === JSON.stringify(b));

/** A clock typed or picked (`HH:mm` from a time input) as the stored `HH:mm:ss`. Anything else is kept as typed and fails the shift check. */
function normalizeClock(value: string): string {
    const text = value.trim();
    const short = /^(\d{1,2}):(\d{2})$/.exec(text);
    return short ? `${short[1]!.padStart(2, '0')}:${short[2]}:00` : text;
}

/** Whether a shift runs from a start before 24:00 to an end after it, over at most 24 hours. */
function shiftLength(shift: GanttReadonly<GanttLocalShift>): number | null {
    const start = parseLocalTime(shift.start);
    const end = parseLocalTime(shift.end);
    if (start === null || end === null || start >= MS_DAY || (shift.endDay !== 0 && shift.endDay !== 1)) return null;
    const length = end + shift.endDay * MS_DAY - start;
    return length <= 0 || length > MS_DAY ? null : length;
}

const numberKey = (section: NumberSection, index: number, field: string): string => `${section}.${index}.${field}`;

/**
 * Calendar editor state and commands: the weekly schedule, the dated working weeks, the exceptions and the details of one calendar. Shifts are civil times in the calendar's own zone.
 * Every edit changes the draft only; `save` checks the draft and sends it as one `put` of the calendar.
 *
 * @group Models
 */
@Directive()
export class GanttCalendarEditorModel extends GanttFormModel {
    private readonly editor = inject(GANTT_EDITOR_CONTEXT, { optional: true });
    /** Calendar to edit. Inside `p-gantt-editor` it falls back to the edited task's calendar, then its project's calendar. @group Props */
    readonly calendarId: InputSignal<string | undefined> = input<string | undefined>(undefined);
    /** ISO weekdays, Monday first. */
    readonly days: readonly Day[] = GANTT_WEEKDAYS;
    /** Recurrence kinds an exception can author. */
    readonly recurrence: readonly ('dates' | 'weekly' | 'yearly')[] = GANTT_RECURRENCE;

    private readonly resolvedId = computed<string | undefined>(() => {
        const own = this.calendarId();
        if (own !== undefined && own !== '') return own;
        const task = this.editor?.task();
        if (!task) return undefined;
        if (task.calendarId !== undefined) return task.calendarId;
        return this.context.snapshot().model.projects.find((project) => project.id === task.projectId)?.calendarId;
    });

    /** Stored calendar being edited, or undefined. */
    readonly record: Signal<CalendarRecord | undefined> = computed(
        () => {
            const id = this.resolvedId();
            if (id === undefined) return undefined;
            return this.context.snapshot().model.calendars.find((calendar) => calendar.id === id) as CalendarRecord | undefined;
        },
        { equal: sameRecord }
    );

    /** Set by a failed save: every shift that is wrong then shows as invalid, complete or not. Another calendar, or a changed one, starts clean. */
    private readonly attempted = linkedSignal<CalendarRecord | undefined, boolean>({ source: this.record, computation: () => false });

    private readonly state = linkedSignal<CalendarRecord | undefined, GanttCalendarFormDraft | null>({
        source: this.record,
        computation: (record) => (record ? { numbers: {}, record: clone(record) as GanttCalendarRecord } : null)
    });

    /** Calendar draft and its raw whole-number entries, or null while no calendar is found. */
    readonly draft: Signal<GanttCalendarFormDraft | null> = this.state.asReadonly();

    /** Other calendars that can be the base: not this one, and none that already inherits from it. Add your own option for no base calendar. */
    readonly calendars: Signal<readonly { id: string; name: string }[]> = computed(() => {
        const own = this.record();
        const all = this.context.snapshot().model.calendars;
        const byId = new Map(all.map((calendar) => [calendar.id, calendar]));
        const inheritsOwn = (start: string | undefined): boolean => {
            const seen = new Set<string>();
            for (let current = start; current !== undefined && !seen.has(current); current = byId.get(current)?.baseId) {
                if (current === own?.id) return true;
                seen.add(current);
            }
            return false;
        };
        return all.filter((calendar) => calendar.id !== own?.id && !inheritsOwn(calendar.baseId)).map((calendar) => ({ id: calendar.id, name: calendar.name }));
    });

    // -- the draft, as the model edits it ---------------------------------------------------------------------------------------------------

    private mutable(): MutableRecord | null {
        const draft = this.state();
        return draft ? (clone(draft.record) as unknown as MutableRecord) : null;
    }

    private edit(change: (record: MutableRecord) => void): void {
        const draft = this.state();
        if (!draft) return;
        const next = clone(draft.record) as unknown as MutableRecord;
        change(next);
        this.state.set({ numbers: draft.numbers, record: next as unknown as GanttCalendarRecord });
    }

    private shiftsOfBase(day: Day): readonly GanttLocalShift[] {
        const draft = this.state();
        const byId = new Map(this.context.snapshot().model.calendars.map((calendar) => [calendar.id, calendar]));
        const seen = new Set<string>();
        for (let current = draft?.record.baseId; current !== undefined && !seen.has(current); current = byId.get(current)?.baseId) {
            seen.add(current);
            const entry = byId.get(current)?.week.find((weekday) => weekday.day === day);
            if (entry) return entry.shifts;
        }
        return [];
    }

    /** The list of authored shifts a section, owner and day point at, created (and filled with the inherited shifts of a derived week) when `create` is set. */
    private listOf(record: MutableRecord, section: WeekSection, owner: number, day: Day, create: boolean): MutableShift[] | undefined {
        if (section === 'override') return record.overrides[owner]?.shifts;
        const week = section === 'week' ? record.week : record.workweeks[owner]?.week;
        if (!week) return undefined;
        let entry = week.find((weekday) => weekday.day === day);
        if (!entry && create) {
            entry = { day, shifts: section === 'week' ? (clone(this.shiftsOfBase(day)) as MutableShift[]) : [] };
            week.push(entry);
            week.sort((a, b) => a.day - b.day);
        }
        return entry?.shifts;
    }

    private newId(existing: readonly { id: string }[]): string {
        let id = ganttFormUid();
        while (existing.some((item) => item.id === id)) id = ganttFormUid();
        return id;
    }

    private dropNumbers(sections: readonly NumberSection[], index: number): void {
        const draft = this.state();
        if (!draft) return;
        const numbers: Record<string, string> = {};
        for (const [key, value] of Object.entries(draft.numbers)) {
            const [section, position, ...field] = key.split('.');
            const at = Number(position);
            if (!sections.includes(section as NumberSection)) numbers[key] = value;
            else if (at < index) numbers[key] = value;
            else if (at > index) numbers[numberKey(section as NumberSection, at - 1, field.join('.'))] = value;
        }
        this.state.set({ numbers, record: draft.record });
    }

    // -- reading ---------------------------------------------------------------------------------------------------------------------------

    /** Weekdays of the standard week or of a dated workweek. An exception has no weekdays: its shifts are `shifts('override', index, 1)`. */
    week(section: WeekSection, owner = 0): readonly GanttWeekday[] {
        const record = this.state()?.record;
        if (!record) return [];
        if (section === 'week') return record.week;
        if (section === 'workweek') return record.workweeks[owner]?.week ?? [];
        return [];
    }

    /** Authored shifts of one day (all the shifts of an exception, whatever the day). */
    shifts(section: WeekSection, owner: number, day: number): readonly GanttLocalShift[] {
        const record = this.state()?.record;
        if (!record) return [];
        if (section === 'override') return record.overrides[owner]?.shifts ?? [];
        return this.week(section, owner).find((weekday) => weekday.day === day)?.shifts ?? [];
    }

    /** Whether a standard weekday inherits its shifts from the base calendar: a derived calendar that lists no rule for it. */
    isInherited(section: WeekSection, _owner: number, day: Day): boolean {
        const record = this.state()?.record;
        return section === 'week' && record?.baseId !== undefined && !record.week.some((weekday) => weekday.day === day);
    }

    /** Whether a standard weekday can go back to the base calendar's shifts: a derived calendar that replaces it. */
    canInherit(section: WeekSection, owner: number, day: Day): boolean {
        const record = this.state()?.record;
        return section === 'week' && record?.baseId !== undefined && !this.isInherited(section, owner, day);
    }

    /** Shifts that apply to a day, including the ones a derived week inherits. */
    visibleShifts(section: WeekSection, owner: number, day: Day): readonly GanttLocalShift[] {
        return this.isInherited(section, owner, day) ? this.shiftsOfBase(day) : this.shifts(section, owner, day);
    }

    /** Whether a standard weekday has valid shifts to copy. */
    canCopyDay(day: Day): boolean {
        const shifts = this.visibleShifts('week', 0, day);
        return shifts.length > 0 && shifts.every((shift) => shiftLength(shift) !== null);
    }

    /** Milliseconds from the start clock to the end clock, ignoring the end day. NaN while a clock is incomplete. */
    clockOrder(shift: GanttLocalShift): number {
        const start = parseLocalTime(shift.start);
        const end = parseLocalTime(shift.end);
        return start === null || end === null ? Number.NaN : end - start;
    }

    /** Problem with a shift, or null when it is valid. */
    shiftIssue(shift: GanttLocalShift): GanttDiagnostic | null {
        return shiftLength(shift) === null ? diagnostic('invalid-shift', this.text().invalidShift, { category: 'format', path: '$.draft.shift' }) : null;
    }

    /** Whether to show a shift as invalid: complete and wrong, or wrong after a failed save. */
    shiftInvalid(shift: GanttLocalShift): boolean {
        if (this.shiftIssue(shift) === null) return false;
        return this.attempted() || (shift.start.trim() !== '' && shift.end.trim() !== '');
    }

    /** The raw whole-number entry to show, or the stored value. */
    numberValue(section: NumberSection, index: number, field: string, fallback: number): string {
        return this.state()?.numbers[numberKey(section, index, field)] ?? String(fallback);
    }

    // -- editing ---------------------------------------------------------------------------------------------------------------------------

    /** Sets the name, the zone or the base calendar. An empty base clears it. */
    field(field: 'name' | 'zone' | 'baseId', value: string): void {
        this.edit((record) => {
            if (field === 'baseId') {
                if (value === '') delete record.baseId;
                else record.baseId = value;
            } else record[field] = value;
        });
    }

    /** Sets a raw whole-number entry, such as a priority. It is checked on save. */
    number(section: NumberSection, index: number, field: string, value: string): void {
        const draft = this.state();
        if (draft) this.state.set({ numbers: { ...draft.numbers, [numberKey(section, index, field)]: value }, record: draft.record });
    }

    /** Makes a day working or nonworking. Returns the index of the new empty shift to fill in, or null. */
    setWorking(section: WeekSection, owner: number, day: Day, working: boolean): number | null {
        if (!this.state()) return null;
        if (!working) {
            this.edit((record) => {
                const list = this.listOf(record, section, owner, day, true);
                if (list) list.length = 0;
            });
            return null;
        }
        if (this.visibleShifts(section, owner, day).length > 0) return null;
        return this.addShift(section, owner, day);
    }

    /** Adds an empty shift to a day and returns its index. */
    addShift(section: WeekSection, owner: number, day: Day): number {
        let index = -1;
        this.edit((record) => {
            const list = this.listOf(record, section, owner, day, true);
            if (list) index = list.push(emptyShift()) - 1;
        });
        return index;
    }

    /** Sets the start, the end or the end day of a weekday shift. */
    updateShift(section: WeekSection, owner: number, day: Day, index: number, field: 'start' | 'end' | 'endDay', value: string): void {
        this.edit((record) => {
            const shift = this.listOf(record, section, owner, day, true)?.[index];
            if (!shift) return;
            if (field === 'endDay') shift.endDay = value === '1' || value === 'true' ? 1 : 0;
            else shift[field] = normalizeClock(value);
        });
    }

    /** Removes a weekday shift. */
    removeShift(section: WeekSection, owner: number, day: Day, index: number): void {
        this.edit((record) => {
            this.listOf(record, section, owner, day, true)?.splice(index, 1);
        });
    }

    /** Returns a standard weekday to the base calendar's shifts. */
    restoreBase(day: Day): void {
        this.edit((record) => {
            if (record.baseId !== undefined) record.week = record.week.filter((weekday) => weekday.day !== day);
        });
    }

    /** Copies one standard weekday's shifts to Monday through Friday. */
    copyDayToWeekdays(day: Day): void {
        if (!this.canCopyDay(day)) return;
        const source = clone(this.visibleShifts('week', 0, day)) as MutableShift[];
        this.edit((record) => {
            for (const target of [1, 2, 3, 4, 5] as const) {
                if (target === day) continue;
                const entry = record.week.find((weekday) => weekday.day === target);
                if (entry) entry.shifts = clone(source);
                else record.week.push({ day: target, shifts: clone(source) });
            }
            record.week.sort((a, b) => a.day - b.day);
        });
    }

    /** Adds a dated workweek that starts as a copy of the standard week (the shifts a derived week inherits included). Its dates are left to fill in. */
    addWorkweek(): void {
        const base = this.state()?.record;
        if (!base) return;
        const week: MutableWeekday[] = GANTT_WEEKDAYS.map((day) => ({ day, shifts: clone(this.visibleShifts('week', 0, day)) as MutableShift[] }));
        this.edit((record) => {
            record.workweeks.push({ end: '', id: this.newId(record.workweeks), priority: Math.max(0, ...record.workweeks.map((workweek) => workweek.priority)) + 1, start: '', week });
        });
    }

    /** Sets the first or the last date of a dated workweek. */
    workweek(index: number, field: 'start' | 'end', value: string): void {
        this.edit((record) => {
            const workweek = record.workweeks[index];
            if (workweek) workweek[field] = value;
        });
    }

    /** Removes a dated workweek. */
    removeWorkweek(index: number): void {
        this.edit((record) => {
            record.workweeks.splice(index, 1);
        });
        this.dropNumbers(['workweek'], index);
    }

    /** Adds an empty date-range exception: it closes its dates until it gets shifts. */
    addOverride(): void {
        this.edit((record) => {
            record.overrides.push({
                id: this.newId(record.overrides),
                priority: Math.max(0, ...record.overrides.map((override) => override.priority)) + 1,
                reason: '',
                rule: { end: '', kind: 'dates', start: '' },
                shifts: []
            });
        });
    }

    /** Sets the reason of an exception. */
    override(index: number, field: 'reason', value: string): void {
        this.edit((record) => {
            const override = record.overrides[index];
            if (override) override[field] = value;
        });
    }

    /** Sets the first date, the last date or the recurrence kind of an exception rule. Switching kinds keeps the other kind's entries. */
    rule(index: number, field: 'start' | 'end' | 'kind', value: string): void {
        this.edit((record) => {
            const rule = record.overrides[index]?.rule;
            if (!rule || rule.kind === 'extension') return;
            if (field !== 'kind') {
                rule[field] = value;
                return;
            }
            if (value !== 'dates' && value !== 'weekly' && value !== 'yearly') return;
            rule.kind = value;
            if (value === 'weekly') {
                rule.intervalWeeks ??= 1;
                rule.weekdays ??= [1];
            } else if (value === 'yearly') {
                rule.month ??= 1;
                rule.day ??= 1;
            }
        });
    }

    /** Toggles a weekday of a weekly exception. */
    toggleDay(index: number, day: number): void {
        this.edit((record) => {
            const rule = record.overrides[index]?.rule;
            if (!rule || rule.kind !== 'weekly') return;
            const days = new Set(rule.weekdays ?? []);
            if (days.has(day)) days.delete(day);
            else days.add(day);
            rule.weekdays = [...days].sort((a, b) => a - b);
        });
    }

    /** Removes an exception. */
    removeOverride(index: number): void {
        this.edit((record) => {
            record.overrides.splice(index, 1);
        });
        this.dropNumbers(['override', 'rule'], index);
    }

    /** Adds an empty shift to an exception. */
    addOverrideShift(index: number): void {
        this.addShift('override', index, 1);
    }

    /** Sets the start, the end or the end day of an exception shift. */
    overrideShift(owner: number, index: number, field: 'start' | 'end' | 'endDay', value: string): void {
        this.updateShift('override', owner, 1, index, field, value);
    }

    /** Removes an exception shift. */
    removeOverrideShift(owner: number, index: number): void {
        this.removeShift('override', owner, 1, index);
    }

    // -- saving ----------------------------------------------------------------------------------------------------------------------------

    /**
     * Checks the draft and saves the calendar as one `put`. A shift that is not valid, shifts of one day that overlap, or a whole-number entry that is not a whole number stop it with
     * its issues; the rest (dates, equal-priority overlaps, an unknown zone or base) the Store checks and rejects with its diagnostics. Resolves null when nothing was submitted or the
     * draft moved on.
     */
    async save(): Promise<GanttTransactionResult | null> {
        const draft = this.mutable();
        const state = this.state();
        if (!draft || !state || !this.enabled()) return null;
        const issues: GanttDiagnostic[] = [];
        const text = this.text();
        const whole = (key: string, path: string): number | undefined => {
            const raw = state.numbers[key];
            if (raw === undefined) return undefined;
            const parsed = parseWhole(raw);
            if (parsed === null) issues.push(diagnostic('invalid-input', text.invalidWholeNumber, { category: 'format', path: `$.draft.${path}` }));
            return parsed ?? undefined;
        };
        const day = (list: MutableShift[], path: string): void => {
            const spans: { end: number; start: number }[] = [];
            list.forEach((shift, position) => {
                const length = shiftLength(shift);
                if (length === null) issues.push(diagnostic('invalid-shift', text.invalidShift, { category: 'format', path: `$.draft.${path}.${position}` }));
                else spans.push({ end: parseLocalTime(shift.start)! + length, start: parseLocalTime(shift.start)! });
            });
            if (spans.length !== list.length) return;
            list.sort((a, b) => parseLocalTime(a.start)! - parseLocalTime(b.start)!);
            spans.sort((a, b) => a.start - b.start);
            if (spans.some((span, position) => position > 0 && span.start < spans[position - 1]!.end)) issues.push(diagnostic('shift-overlap', 'Shifts of one day must not overlap.', { path: `$.draft.${path}` }));
        };
        draft.week.forEach((weekday) => day(weekday.shifts, `week.${weekday.day}.shifts`));
        draft.workweeks.forEach((workweek, index) => {
            workweek.priority = whole(numberKey('workweek', index, 'priority'), `workweek.${index}.priority`) ?? workweek.priority;
            workweek.week.forEach((weekday) => day(weekday.shifts, `workweek.${index}.week.${weekday.day}.shifts`));
        });
        draft.overrides.forEach((override, index) => {
            override.priority = whole(numberKey('override', index, 'priority'), `override.${index}.priority`) ?? override.priority;
            day(override.shifts, `override.${index}.shifts`);
            const rule = override.rule;
            if (rule.kind === 'weekly') rule.intervalWeeks = whole(numberKey('rule', index, 'intervalWeeks'), `rule.${index}.intervalWeeks`) ?? rule.intervalWeeks;
            if (rule.kind === 'yearly') {
                rule.month = whole(numberKey('rule', index, 'month'), `rule.${index}.month`) ?? rule.month;
                rule.day = whole(numberKey('rule', index, 'day'), `rule.${index}.day`) ?? rule.day;
            }
            override.rule = this.cleanRule(rule);
        });
        if (issues.length > 0) {
            this.attempted.set(true);
            this.setIssues(issues);
            return null;
        }
        const record = draft as unknown as GanttCalendarRecord;
        const result = await this.submit([{ collection: 'calendars', kind: 'put', record }]);
        if (result && (result.status === 'committed' || result.status === 'noop')) {
            this.attempted.set(false);
            this.state.set({ numbers: {}, record });
        } else if (result) this.attempted.set(true);
        return result;
    }

    /** The rule with only the entries of its kind (the draft keeps the other kinds' entries while it is edited). */
    private cleanRule(rule: MutableRule): MutableRule {
        switch (rule.kind) {
            case 'dates':
                return { end: rule.end ?? '', kind: 'dates', start: rule.start ?? '' };
            case 'weekly':
                return { end: rule.end ?? '', intervalWeeks: rule.intervalWeeks ?? 1, kind: 'weekly', start: rule.start ?? '', weekdays: [...(rule.weekdays ?? [])].sort((a, b) => a - b) };
            case 'yearly':
                return { day: rule.day ?? 1, end: rule.end ?? '', kind: 'yearly', month: rule.month ?? 1, start: rule.start ?? '' };
            default:
                return rule;
        }
    }
}
