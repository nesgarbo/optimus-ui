/**
 * Durations, work and their exact conversions. The document stores both as decimal-string seconds; named units (`hour`, `day`, `week`) are
 * converted with the owning project's `hoursPerDay` and `hoursPerWeek` for a working duration and for work, and with 24 and 168 hours
 * for an elapsed duration.
 */
import type { GanttDecimal, GanttDuration, GanttProjectSettings, GanttQuantityDisplay, GanttQuantityFormatOptions, GanttQuantityValue, GanttTimeUnit, GanttWork } from '@openng/optimus-ui/types/gantt';
import { DECIMAL_ONE, decimalDivide, decimalFromNumber, decimalMultiply, decimalToMilliseconds, formatDecimal, millisecondsToDecimal, parseDecimal, roundDecimal } from './decimal';
import { resolveGanttText } from './text';

export const TIME_UNITS: readonly GanttTimeUnit[] = ['second', 'minute', 'hour', 'day', 'week'];

export interface Conversions {
    /** Scaled decimal hours of a working day. */
    hoursPerDay: bigint;
    /** Scaled decimal hours of a working week. */
    hoursPerWeek: bigint;
}

export const DEFAULT_CONVERSIONS: Conversions = { hoursPerDay: 8n * DECIMAL_ONE, hoursPerWeek: 40n * DECIMAL_ONE };

/** Conversions from project settings; falls back to 8 and 40 for a missing or invalid value. */
export function conversionsOf(settings?: Partial<Pick<GanttProjectSettings, 'hoursPerDay' | 'hoursPerWeek'>> | null): Conversions {
    const day = settings?.hoursPerDay === undefined ? null : parseDecimal(settings.hoursPerDay);
    const week = settings?.hoursPerWeek === undefined ? null : parseDecimal(settings.hoursPerWeek);
    return { hoursPerDay: day !== null && day > 0n ? day : DEFAULT_CONVERSIONS.hoursPerDay, hoursPerWeek: week !== null && week > 0n ? week : DEFAULT_CONVERSIONS.hoursPerWeek };
}

/** Scaled decimal seconds of one `unit`. */
export function unitSeconds(unit: GanttTimeUnit, basis: 'working' | 'elapsed', conversions: Conversions): bigint {
    switch (unit) {
        case 'second':
            return DECIMAL_ONE;
        case 'minute':
            return 60n * DECIMAL_ONE;
        case 'hour':
            return 3600n * DECIMAL_ONE;
        case 'day':
            return basis === 'working' ? decimalMultiply(conversions.hoursPerDay, 3600n * DECIMAL_ONE) : 86400n * DECIMAL_ONE;
        case 'week':
            return basis === 'working' ? decimalMultiply(conversions.hoursPerWeek, 3600n * DECIMAL_ONE) : 604800n * DECIMAL_ONE;
    }
}

/** Scaled decimal of a `GanttQuantityValue`, or `null` for an unsafe integer, non-finite number or malformed decimal. */
export function quantityValue(value: unknown): bigint | null {
    if (typeof value === 'number') return decimalFromNumber(value);
    return parseDecimal(value);
}

/** Scaled decimal seconds of a duration or work quantity in any unit; `null` when its value or unit is invalid. */
export function quantitySeconds(quantity: { basis?: 'working' | 'elapsed'; unit: GanttTimeUnit; value: GanttQuantityValue }, conversions: Conversions, defaultBasis: 'working' | 'elapsed' = 'working'): bigint | null {
    if (!TIME_UNITS.includes(quantity.unit)) return null;
    const value = quantityValue(quantity.value);
    if (value === null) return null;
    return decimalMultiply(value, unitSeconds(quantity.unit, quantity.basis ?? defaultBasis, conversions));
}

/** Canonical duration `{ basis, unit: 'second', value }` from scaled seconds. */
export const canonicalDuration = (seconds: bigint, basis: 'working' | 'elapsed'): GanttDuration => ({ basis, unit: 'second', value: formatDecimal(seconds) });

/** Canonical work `{ unit: 'second', value }` from scaled seconds. */
export const canonicalWork = (seconds: bigint): GanttWork => ({ unit: 'second', value: formatDecimal(seconds) });

export const durationMs = (seconds: bigint): number => decimalToMilliseconds(seconds);
export const msToSeconds = (ms: number): bigint => millisecondsToDecimal(ms);

function checkSettings(settings: GanttQuantityFormatOptions['settings']): Conversions {
    if (settings === undefined) return DEFAULT_CONVERSIONS;
    const day = parseDecimal(settings.hoursPerDay);
    const week = parseDecimal(settings.hoursPerWeek);
    if (day === null || day <= 0n || week === null || week <= 0n) throw new Error('GanttQuantityFormatOptions.settings requires positive decimal hoursPerDay and hoursPerWeek.');
    return { hoursPerDay: day, hoursPerWeek: week };
}

/**
 * Converts a canonical or named duration or work quantity to a display unit with exact decimal math. Without `unit`, a duration (it has a
 * `basis`) displays in days and work displays in hours. Throws `Error` for an invalid quantity or option.
 */
export function displayGanttQuantity(
    quantity: { basis?: 'working' | 'elapsed'; unit: GanttTimeUnit; value: GanttQuantityValue },
    options: { maximumFractionDigits?: number; settings?: GanttQuantityFormatOptions['settings']; unit?: GanttTimeUnit } = {}
): GanttQuantityDisplay {
    const conversions = checkSettings(options.settings);
    if (options.unit !== undefined && !TIME_UNITS.includes(options.unit)) throw new Error(`Unsupported display unit "${String(options.unit)}".`);
    const digits = options.maximumFractionDigits ?? 9;
    if (!Number.isInteger(digits) || digits < 0 || digits > 9) throw new Error('maximumFractionDigits must be an integer from 0 to 9.');
    if (quantity === null || typeof quantity !== 'object') throw new Error('A quantity must be an object with a value and a unit.');
    if (quantity.basis !== undefined && quantity.basis !== 'working' && quantity.basis !== 'elapsed') throw new Error(`Unsupported quantity basis "${String(quantity.basis)}".`);
    const seconds = quantitySeconds(quantity, conversions);
    if (seconds === null) throw new Error(`Invalid quantity: value ${JSON.stringify(quantity.value)} with unit ${JSON.stringify(quantity.unit)}.`);
    const unit = options.unit ?? (quantity.basis === undefined ? 'hour' : 'day');
    const per = unitSeconds(unit, quantity.basis ?? 'working', conversions);
    const value = roundDecimal(decimalDivide(seconds, per), digits);
    const display: { basis?: 'working' | 'elapsed'; unit: GanttTimeUnit; value: GanttDecimal } = { unit, value: formatDecimal(value) };
    if (quantity.basis !== undefined) display.basis = quantity.basis;
    return display as GanttQuantityDisplay;
}

/** Formats a duration or work quantity as display text: `text.formatTaskDuration(localizedNumber, unit)`. */
export function formatGanttQuantity(quantity: { basis?: 'working' | 'elapsed'; unit: GanttTimeUnit; value: GanttQuantityValue }, options: GanttQuantityFormatOptions = {}): string {
    const digits = options.maximumFractionDigits ?? 2;
    const display = displayGanttQuantity(quantity, { maximumFractionDigits: digits, settings: options.settings, unit: options.unit });
    const locale = options.locale ?? 'en-US';
    let formatted: string;
    try {
        formatted = new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(Number(display.value));
    } catch {
        throw new Error(`Unsupported locale "${locale}".`);
    }
    const text = options.text ?? resolveGanttText();
    return text.formatTaskDuration(formatted, display.unit);
}
