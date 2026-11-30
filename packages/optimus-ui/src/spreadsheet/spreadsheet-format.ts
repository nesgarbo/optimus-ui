/**
 * How the spreadsheet shows the value of a cell: a number format, as a spreadsheet writes it (`0.00`, `#,##0`, `0%`,
 * `$#,##0.00`, `yyyy-mm-dd`), and the plain look of a number when there is none.
 *
 * @module spreadsheet-format
 */
import { SheetError, type SheetValue } from './spreadsheet-formula';

/** The number formats that the toolbar offers. */
export const NUMBER_FORMATS: readonly { id: string; pattern: string }[] = [
    { id: 'general', pattern: '' },
    { id: 'number', pattern: '#,##0.00' },
    { id: 'integer', pattern: '0' },
    { id: 'percent', pattern: '0.00%' },
    { id: 'currency', pattern: '#,##0.00 [$]' },
    { id: 'date', pattern: 'yyyy-mm-dd' }
];

const DATE_TOKEN = /yyyy|yy|mm|dd|hh|ss/;
const EPOCH = Date.UTC(1899, 11, 30);

/** The date for a serial number as a spreadsheet counts them: days since 30 December 1899. */
export function serialToDate(serial: number): Date {
    return new Date(EPOCH + Math.round(serial * 86_400_000));
}

function formatDate(serial: number, pattern: string): string {
    const d = serialToDate(serial);
    const two = (n: number) => String(n).padStart(2, '0');

    return pattern.replace(/yyyy|yy|mm|dd|hh|ss/g, (t) => {
        switch (t) {
            case 'yyyy':
                return String(d.getUTCFullYear());
            case 'yy':
                return two(d.getUTCFullYear() % 100);
            case 'mm':
                return two(d.getUTCMonth() + 1);
            case 'dd':
                return two(d.getUTCDate());
            case 'hh':
                return two(d.getUTCHours());
            default:
                return two(d.getUTCSeconds());
        }
    });
}

/** The look of a number that has no format: as many digits as it needs, and no more than a double can hold. */
export function formatGeneral(n: number, locale?: string): string {
    if (!Number.isFinite(n)) return String(n);
    if (Number.isInteger(n) && Math.abs(n) < 1e15) return n.toLocaleString(locale, { useGrouping: false });

    return Number(n.toPrecision(12)).toLocaleString(locale, { useGrouping: false, maximumFractionDigits: 10 });
}

/** Writes a number with a pattern. `[$]` stands for the symbol of the currency of the locale, and any other letters are kept as they are. */
export function formatNumber(n: number, pattern: string, locale?: string, currency = 'USD'): string {
    if (!pattern || pattern.toLowerCase() === 'general') return formatGeneral(n, locale);

    if (DATE_TOKEN.test(pattern)) return formatDate(n, pattern);

    const percent = pattern.includes('%');
    const value = percent ? n * 100 : n;
    const match = /^(.*?)([#0,]*0(?:\.0*#*)?|[#0,]*#(?:\.[0#]*)?)(.*)$/.exec(pattern);

    if (!match) return pattern;

    const [, before, digits, after] = match;
    const fraction = digits.includes('.') ? digits.slice(digits.indexOf('.') + 1) : '';
    const minimum = (fraction.match(/0/g) ?? []).length;
    const maximum = fraction.length;
    let symbol: string;

    try {
        symbol = new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }).formatToParts(0).find((p) => p.type === 'currency')?.value ?? currency;
    } catch {
        symbol = currency;
    }

    const body = Math.abs(value).toLocaleString(locale, {
        useGrouping: digits.includes(','),
        minimumFractionDigits: minimum,
        maximumFractionDigits: maximum
    });
    const sign = value < 0 && Number(body.replace(/[^\d]/g, '')) !== 0 ? '-' : '';

    return sign + (before + body + after).replace('[$]', symbol);
}

/** What a cell shows for a value, with the format it has. An error shows its code. */
export function displayValue(value: SheetValue, pattern?: string, locale?: string): string {
    if (value === null) return '';
    if (value instanceof SheetError) return value.code;
    if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
    if (typeof value === 'number') return formatNumber(value, pattern ?? '', locale);

    return value;
}
