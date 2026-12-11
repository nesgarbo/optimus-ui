/**
 * The pure part of the resource editor: the draft of a resource and of an assignment as the user sees it (civil times, raw numbers), and the checks that turn a draft back
 * into records. No Angular and no DOM, so it runs under plain vitest.
 */
import type {
    GanttAssignmentFormDraft,
    GanttAssignmentPeriodDraft,
    GanttAssignmentRecord,
    GanttCivilChoice,
    GanttDiagnostic,
    GanttInstant,
    GanttProjectSettings,
    GanttQuantityDraft,
    GanttRange,
    GanttReadonly,
    GanttResourceFormDraft,
    GanttResourceRecord,
    GanttText,
    GanttWork,
    GanttZone
} from '@openng/optimus-ui/types/gantt';
import { diagnostic } from './core/diagnostics';
import { civilEntry, parseEntry, quantityDraft, quantityOfDraft, resolveCivil } from './gantt-form-logic';

type Settings = Pick<GanttProjectSettings, 'hoursPerDay' | 'hoursPerWeek'> | undefined;

/** An empty quantity entry (hours, working time). */
export const emptyQuantity = (): GanttQuantityDraft => ({ basis: 'working', unit: 'hour', value: '' });

/** An empty period entry. */
export const emptyPeriod = (): GanttAssignmentPeriodDraft => ({ end: '', protected: false, start: '', units: '', work: emptyQuantity() });

/** The draft of a resource: its details and its capacity, dates as the wall time of `zone`. */
export function resourceDraftOf(record: GanttReadonly<GanttResourceRecord>, zone: GanttZone): GanttResourceFormDraft {
    return {
        calendarId: record.calendarId ?? '',
        capacity: record.capacity?.defaultUnits ?? '',
        materialUnit: record.materialUnit ?? '',
        name: record.name,
        periods: (record.capacity?.periods ?? []).map((period) => ({ end: civilEntry(period.range.end, zone), start: civilEntry(period.range.start, zone), units: period.units })),
        zone: record.zone ?? ''
    };
}

const periodOf = (range: GanttReadonly<GanttRange>, zone: GanttZone, patch: Partial<GanttAssignmentPeriodDraft>): GanttAssignmentPeriodDraft => ({
    ...emptyPeriod(),
    end: civilEntry(range.end, zone),
    start: civilEntry(range.start, zone),
    ...patch
});

/** The contour periods of an assignment as entries: the material periods of a material assignment, else the periods of a `units` or `work` contour. */
export function contourPeriodsOf(record: GanttReadonly<GanttAssignmentRecord>, zone: GanttZone, settings: Settings): GanttAssignmentPeriodDraft[] {
    if (record.kind === 'material') return (record.materialPeriods ?? []).map((period) => periodOf(period.range, zone, { units: period.value.quantity }));
    if (record.contour.kind === 'units') return record.contour.periods.map((period) => periodOf(period.range, zone, { units: period.units }));
    if (record.contour.kind === 'work') return record.contour.periods.map((period) => periodOf(period.range, zone, { work: quantityDraft(period.work, settings) }));
    return [];
}

/** The draft of an assignment, with the record it edits. */
export function assignmentDraftOf(record: GanttReadonly<GanttAssignmentRecord>, zone: GanttZone, settings: Settings): GanttAssignmentFormDraft {
    return {
        actualPeriods: (record.actualPeriods ?? []).map((period) => periodOf(period.range, zone, { protected: period.protected, work: quantityDraft(period.work, settings) })),
        actualWork: quantityDraft(record.actualWork, settings),
        contour: record.contour.kind,
        materialUnit: record.material?.unit ?? '',
        periods: contourPeriodsOf(record, zone, settings),
        quantity: record.material?.quantity ?? '',
        reason: '',
        record,
        remainingWork: quantityDraft(record.remainingWork, settings),
        units: record.units ?? '',
        work: quantityDraft(record.work, settings)
    };
}

/** The fields of an assignment draft a user edits, as text, to compare two drafts. */
export function draftImage(draft: GanttAssignmentFormDraft): string {
    const { reason: _reason, record: _record, ...rest } = draft;
    return JSON.stringify(rest);
}

/** What a build step needs of its form: the zone of the entries, the civil choices and the text. */
export interface BuildContext {
    readonly zone: GanttZone;
    readonly text: Readonly<GanttText>;
    choiceAt(path: string): GanttCivilChoice | undefined;
}

const issue = (code: string, message: string, path: string): GanttDiagnostic => diagnostic(code, message, { category: 'format', path: `$.draft.${path}` });

/** A nonnegative decimal entry: its exact text, `''` for an empty entry, or `null` and an issue for text that is not one. */
export function decimalEntry(entry: string, path: string, text: Readonly<GanttText>, issues: GanttDiagnostic[]): string | null {
    if (entry.trim() === '') return '';
    const parsed = parseEntry(entry);
    if (parsed === null || parsed.startsWith('-')) {
        issues.push(issue('invalid-input', text.invalidDecimal, path));
        return null;
    }
    return parsed;
}

/** The range of a period entry: both ends are instants and the end is after the start. Issues name `field` (the form field the diagnostic belongs to). */
export function rangeOfEntry(period: Pick<GanttAssignmentPeriodDraft, 'start' | 'end'>, path: string, field: string, ctx: BuildContext, issues: GanttDiagnostic[]): GanttRange | null {
    const start = resolveCivil(period.start, ctx.zone, ctx.choiceAt(`${path}.start`), `${path}.start`);
    const end = resolveCivil(period.end, ctx.zone, ctx.choiceAt(`${path}.end`), `${path}.end`);
    let failed = false;
    for (const [side, result] of [
        ['start', start],
        ['end', end]
    ] as const) {
        if (result.kind === 'invalid') {
            issues.push(issue(result.diagnostic.code, result.diagnostic.message, field));
            failed = true;
        } else if (result.kind === 'empty') {
            issues.push(issue('invalid-input', side === 'start' ? ctx.text.noStart : ctx.text.noFinish, field));
            failed = true;
        }
    }
    if (failed || start.kind !== 'instant' || end.kind !== 'instant') return null;
    if (Date.parse(end.at) <= Date.parse(start.at)) {
        issues.push(issue('reversed-task-dates', ctx.text.reversedTaskDates, field));
        return null;
    }
    return { end: end.at as GanttInstant, start: start.at as GanttInstant };
}

/** The capacity of a resource from its draft: the default units and the periods. `undefined` is no capacity at all. */
export function capacityOfDraft(draft: Pick<GanttResourceFormDraft, 'capacity' | 'periods'>, ctx: BuildContext, issues: GanttDiagnostic[]): { defaultUnits: string; periods: { range: GanttRange; units: string }[] } | undefined | null {
    const before = issues.length;
    const defaultUnits = decimalEntry(draft.capacity, 'capacity', ctx.text, issues);
    const periods: { range: GanttRange; units: string }[] = [];
    draft.periods.forEach((period, index) => {
        const range = rangeOfEntry(period, `periods.${index}`, 'periods', ctx, issues);
        const units = decimalEntry(period.units, 'periods', ctx.text, issues);
        if (units === '') issues.push(issue('invalid-input', ctx.text.invalidDecimal, 'periods'));
        if (range && units) periods.push({ range, units });
    });
    if (issues.length > before || defaultUnits === null) return null;
    if (defaultUnits === '') {
        if (periods.length) {
            issues.push(issue('invalid-input', ctx.text.invalidDecimal, 'capacity'));
            return null;
        }
        return undefined;
    }
    return { defaultUnits, periods };
}

/** A work quantity entry for a period or an assignment, or `null` (an issue was recorded). `undefined` is an empty entry. */
export function workOfEntry(entry: GanttQuantityDraft, path: string, field: string, ctx: BuildContext, issues: GanttDiagnostic[]): GanttWork | undefined | null {
    const result = quantityOfDraft(entry, 'work', path, ctx.text);
    if (result.ok === false) {
        issues.push(issue(result.diagnostic.code, result.diagnostic.message, field));
        return null;
    }
    return (result.value ?? undefined) as GanttWork | undefined;
}
