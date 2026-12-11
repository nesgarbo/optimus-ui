/**
 * Exact base-10 decimals for the Gantt engine. A decimal is a `bigint` scaled by 10^9, so every `GanttDecimal` string
 * (at most 30 significant and 9 fractional digits) round-trips without a float. Pure TypeScript, no Angular import.
 */
import type { GanttDecimal } from '@openng/optimus-ui/types/gantt';

export const DECIMAL_SCALE_DIGITS = 9;
export const DECIMAL_ONE = 10n ** 9n;
export const DECIMAL_MAX_SIGNIFICANT_DIGITS = 30;

const DECIMAL_PATTERN = /^(-?)(\d+)(?:\.(\d+))?$/;

/** Parses an exact decimal string to a scaled bigint, or `null` when the text is not a supported decimal. */
export function parseDecimal(text: unknown): bigint | null {
    if (typeof text !== 'string') return null;
    const match = DECIMAL_PATTERN.exec(text);
    if (!match) return null;
    const [, sign, integer, fraction = ''] = match;
    const fractionTrimmed = fraction.replace(/0+$/, '');
    if (fractionTrimmed.length > DECIMAL_SCALE_DIGITS) return null;
    const integerTrimmed = integer.replace(/^0+(?=\d)/, '');
    const significant = (integerTrimmed === '0' ? '' : integerTrimmed) + fractionTrimmed;
    if (significant.replace(/^0+/, '').length > DECIMAL_MAX_SIGNIFICANT_DIGITS) return null;
    const value = BigInt(integerTrimmed) * DECIMAL_ONE + BigInt(fractionTrimmed.padEnd(DECIMAL_SCALE_DIGITS, '0') || '0');
    return sign === '-' ? -value : value;
}

/** Whether `text` is a `GanttDecimal`. */
export function isDecimal(text: unknown): text is GanttDecimal {
    return parseDecimal(text) !== null;
}

/** Canonical text of a scaled decimal: no plus sign, no leading or trailing zeros, `0` for zero. */
export function formatDecimal(value: bigint): GanttDecimal {
    const negative = value < 0n;
    const absolute = negative ? -value : value;
    const integer = absolute / DECIMAL_ONE;
    const fraction = (absolute % DECIMAL_ONE).toString().padStart(DECIMAL_SCALE_DIGITS, '0').replace(/0+$/, '');
    const text = fraction ? `${integer}.${fraction}` : `${integer}`;
    return negative && absolute !== 0n ? `-${text}` : text;
}

/** Integer division rounded half away from zero. */
export function roundDivide(numerator: bigint, denominator: bigint): bigint {
    if (denominator < 0n) {
        numerator = -numerator;
        denominator = -denominator;
    }
    const negative = numerator < 0n;
    const abs = negative ? -numerator : numerator;
    const quotient = abs / denominator;
    const remainder = abs % denominator;
    const rounded = remainder * 2n >= denominator ? quotient + 1n : quotient;
    return negative ? -rounded : rounded;
}

export const decimalMultiply = (a: bigint, b: bigint): bigint => roundDivide(a * b, DECIMAL_ONE);
export const decimalDivide = (a: bigint, b: bigint): bigint => roundDivide(a * DECIMAL_ONE, b);

/** A finite JavaScript number as a scaled decimal; `null` for NaN, infinities, unsafe integers or excess precision. */
export function decimalFromNumber(value: number): bigint | null {
    if (!Number.isFinite(value)) return null;
    if (Number.isInteger(value)) return Number.isSafeInteger(value) ? BigInt(value) * DECIMAL_ONE : null;
    let text = String(value);
    if (/e/i.test(text)) text = value.toFixed(DECIMAL_SCALE_DIGITS);
    const parsed = parseDecimal(text);
    if (parsed !== null) return parsed;
    // A float such as 0.1 + 0.2 carries digits beyond nine places: round it, it was never an exact quantity.
    return parseDecimal(value.toFixed(DECIMAL_SCALE_DIGITS));
}

/** Rounds a scaled decimal to `digits` fractional digits (half away from zero). */
export function roundDecimal(value: bigint, digits: number): bigint {
    if (digits >= DECIMAL_SCALE_DIGITS) return value;
    const unit = 10n ** BigInt(DECIMAL_SCALE_DIGITS - digits);
    return roundDivide(value, unit) * unit;
}

/** Scaled decimal seconds to whole milliseconds (half away from zero). */
export const decimalToMilliseconds = (seconds: bigint): number => Number(roundDivide(seconds, DECIMAL_ONE / 1000n));

/** Whole milliseconds to scaled decimal seconds. */
export const millisecondsToDecimal = (ms: number): bigint => BigInt(Math.round(ms)) * (DECIMAL_ONE / 1000n);
