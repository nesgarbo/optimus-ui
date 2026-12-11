/**
 * The pure part of the Gantt form models: draft entries (civil times, raw quantities, percentages), their validation and the mapping of a diagnostic to the form field it
 * belongs to. No Angular and no DOM, so the models in `gantt-form.ts` stay thin and this file runs under plain vitest.
 */
import type {
    GanttCivilChoice,
    GanttCivilTime,
    GanttDecimal,
    GanttDiagnostic,
    GanttDuration,
    GanttFormField,
    GanttInstant,
    GanttProjectSettings,
    GanttQuantityDraft,
    GanttReadonly,
    GanttText,
    GanttTimeUnit,
    GanttWork,
    GanttZone
} from '@openng/optimus-ui/types/gantt';
import { DECIMAL_ONE, decimalDivide, decimalMultiply, formatDecimal, parseDecimal } from './core/decimal';
import { diagnostic } from './core/diagnostics';
import { displayGanttQuantity } from './core/quantity';
import { civilChoices as civilCandidates, fromGanttCivilTime, toGanttCivilTime } from './core/time';

/** The choice of the instant a wall time means, keyed by the draft path of the entry (`'start'`, `'actual.segments.0.range.end'`). */
export type GanttCivilChoices = Readonly<Record<string, GanttCivilChoice>>;

/** The units a quantity entry offers, shortest first. */
export const GANTT_TIME_UNITS: readonly GanttTimeUnit[] = ['second', 'minute', 'hour', 'day', 'week'];

/** The wall time of an instant in `zone`, as the form shows it (`YYYY-MM-DDTHH:mm:ss.SSS`), or `''` when the instant is missing or invalid. */
export function civilEntry(at: GanttInstant | undefined, zone: GanttZone): GanttCivilTime {
    if (at === undefined) return '';
    const civil = toGanttCivilTime(at, zone);
    return civil.ok ? civil.value : '';
}

/** What a date entry resolves to: an instant, nothing (an empty entry) or the diagnostic that says why it cannot. */
export type CivilResolution = { readonly kind: 'instant'; readonly at: GanttInstant } | { readonly kind: 'empty' } | { readonly kind: 'invalid'; readonly diagnostic: GanttDiagnostic };

/** Resolves an entry typed in `zone` to an instant. A time in a daylight-saving gap or overlap needs the `choice` the user made. */
export function resolveCivil(entry: string, zone: GanttZone, choice: GanttCivilChoice | undefined, path: string): CivilResolution {
    if (entry.trim() === '') return { kind: 'empty' };
    const result = fromGanttCivilTime(entry.trim(), zone, choice);
    if (result.ok) return { at: result.value, kind: 'instant' };
    const first = result.diagnostics[0];
    return { diagnostic: diagnostic(first?.code ?? 'invalid-input', first?.message ?? 'Enter a valid date and time.', { category: 'format', path: `$.draft.${path}` }), kind: 'invalid' };
}

/** The instants an entry can mean when its wall time falls in a gap or an overlap (earlier first); empty otherwise. `selected` marks the one the user chose. */
export function civilOptions(entry: string, zone: GanttZone, choice: GanttCivilChoice | undefined): readonly { at: GanttInstant; choice: GanttCivilChoice; selected: boolean }[] {
    const found = civilCandidates(entry.trim(), zone);
    if (found.length === 0) return [];
    const chosen = choice === undefined ? null : fromGanttCivilTime(entry.trim(), zone, choice);
    return found.map((candidate) => ({ at: candidate.at, choice: candidate.choice, selected: chosen !== null && chosen.ok && chosen.value === candidate.at }));
}

/** A raw quantity entry for a duration or work: the stored value shown in `unit` (hours by default), or an empty value. */
export function quantityDraft(
    quantity: GanttReadonly<GanttDuration | GanttWork> | undefined,
    settings: Pick<GanttProjectSettings, 'hoursPerDay' | 'hoursPerWeek'> | undefined,
    basis: 'working' | 'elapsed' = 'working',
    unit: GanttTimeUnit = 'hour'
): GanttQuantityDraft {
    if (!quantity) return { basis, unit, value: '' };
    try {
        const shown = displayGanttQuantity(quantity as GanttDuration, { maximumFractionDigits: 4, settings: settings ? { hoursPerDay: settings.hoursPerDay, hoursPerWeek: settings.hoursPerWeek } : undefined, unit });
        return { basis: 'basis' in quantity && quantity.basis ? quantity.basis : basis, unit, value: shown.value };
    } catch {
        return { basis, unit, value: '' };
    }
}

const normalizeDecimalText = (text: string): string =>
    text
        .trim()
        .replace(/,/g, '.')
        .replace(/^\+/, '')
        .replace(/^(-?)\./, '$10.');

/** Parses the text of a number entry to an exact decimal, or `null` when it is not one. */
export function parseEntry(text: string): GanttDecimal | null {
    const normalized = normalizeDecimalText(text);
    const parsed = parseDecimal(normalized);
    return parsed === null ? null : formatDecimal(parsed);
}

/** A quantity entry checked and turned into a quantity, `null` for an empty entry, or a diagnostic for text that is not a nonnegative number. */
export function quantityOfDraft(
    entry: GanttQuantityDraft,
    kind: 'duration' | 'work',
    path: string,
    text: Readonly<GanttText>
): { readonly ok: true; readonly value: GanttDuration | GanttWork | null } | { readonly ok: false; readonly diagnostic: GanttDiagnostic } {
    if (entry.value.trim() === '') return { ok: true, value: null };
    const parsed = parseEntry(entry.value);
    const negative = parsed !== null && parsed.startsWith('-');
    if (parsed === null || negative) return { diagnostic: diagnostic('invalid-input', kind === 'duration' ? text.invalidDuration : text.invalidDecimal, { path: `$.draft.${path}` }), ok: false };
    return { ok: true, value: kind === 'duration' ? ({ basis: entry.basis, unit: entry.unit, value: parsed } as GanttDuration) : ({ unit: entry.unit, value: parsed } as GanttWork) };
}

/** The percentage (0 to 100) of a stored completion fraction (`'0.65'`), as an entry. */
export function percentEntry(fraction: GanttDecimal | undefined): string {
    if (fraction === undefined) return '';
    const parsed = parseDecimal(fraction);
    if (parsed === null) return '';
    return formatDecimal(decimalMultiply(parsed, 100n * DECIMAL_ONE));
}

/** The completion fraction of a percentage entry: `''` is no completion (`null`), a number outside 0 to 100 is `invalid`. */
export function fractionOfPercent(entry: string): { readonly kind: 'empty' } | { readonly kind: 'fraction'; readonly value: GanttDecimal } | { readonly kind: 'invalid' } {
    if (entry.trim() === '') return { kind: 'empty' };
    const parsed = parseDecimal(normalizeDecimalText(entry));
    if (parsed === null || parsed < 0n || parsed > 100n * DECIMAL_ONE) return { kind: 'invalid' };
    return { kind: 'fraction', value: formatDecimal(decimalDivide(parsed, 100n * DECIMAL_ONE)) };
}

/** Whole number entry (a priority, a shift weight): digits only, no sign. */
export function parseWhole(entry: string): number | null {
    const trimmed = entry.trim();
    return /^\d+$/.test(trimmed) && Number.isSafeInteger(Number(trimmed)) ? Number(trimmed) : null;
}

// Path segments of a diagnostic, in the order that decides which form field it belongs to. The first segment (from the end) that names a field wins.
const FIELD_OF_SEGMENT: readonly (readonly [RegExp, GanttFormField])[] = [
    [/^(remainingDuration)$/, 'remainingDuration'],
    [/^(remainingWork)$/, 'remainingWork'],
    [/^(actualWork)$/, 'actualWork'],
    [/^(actuals|actualPeriods)$/, 'actual'],
    [/^(segments|splits)$/, 'splits'],
    [/^(physical|completion)$/, 'physical'],
    [/^(deadline)$/, 'deadline'],
    [/^(constraint)$/, 'constraint'],
    [/^(duration)$/, 'duration'],
    [/^(work)$/, 'work'],
    [/^(name)$/, 'name'],
    [/^(task)$/, 'task'],
    [/^(kind)$/, 'kind'],
    [/^(start)$/, 'start'],
    [/^(finish)$/, 'finish'],
    [/^(calendarId|calendar|baseId)$/, 'calendar'],
    [/^(units|defaultUnits)$/, 'units'],
    [/^(capacity|periods)$/, 'capacity'],
    [/^(lag)$/, 'lag'],
    [/^(from|to|dependencies|dependency)$/, 'dependency']
];

/** The form field a diagnostic points at, from its path (`$.tasks[3].duration.value`) and code, or `null` when it names none. */
export function fieldOfDiagnostic(item: Pick<GanttDiagnostic, 'code' | 'path'> & { readonly entities?: GanttDiagnostic['entities'] }): GanttFormField | null {
    const direct = item.path.startsWith('$.draft.') ? item.path.slice('$.draft.'.length) : item.path;
    const segments = direct
        .replace(/\[\d+\]/g, '')
        .split(/[.\\/]/)
        .filter((segment) => segment && segment !== '$' && !/^\d+$/.test(segment));
    for (let index = segments.length - 1; index >= 0; index--) {
        for (const [pattern, field] of FIELD_OF_SEGMENT) if (pattern.test(segments[index]!)) return field;
    }
    switch (item.code) {
        case 'reversed-task-dates':
        case 'dates-conflict':
            return 'dates';
        case 'deadline-missed':
            return 'deadline';
        case 'dependency-cycle':
            return 'dependency';
        case 'constraint-conflict':
            // One code for a task that cannot meet its constraint and for a dependency that is violated: the entities tell which.
            return item.entities?.some((entity) => entity.kind === 'dependency') ? 'dependency' : 'constraint';
        default:
            return null;
    }
}

/** A readable line for a diagnostic: the `formatDiagnostic` of the root text applied to it. */
export function messageOf(item: GanttReadonly<GanttDiagnostic>, text: Readonly<GanttText>): string {
    try {
        return text.formatDiagnostic(item as GanttDiagnostic);
    } catch {
        return item.message;
    }
}

/** Whether the diagnostic keeps a transaction from being accepted. */
export const blocks = (item: Pick<GanttDiagnostic, 'severity'>): boolean => item.severity === 'error' || item.severity === 'fatal';
