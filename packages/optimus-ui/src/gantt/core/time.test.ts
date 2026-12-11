import { describe, expect, it } from 'vitest';
import { decimalFromNumber, formatDecimal, parseDecimal, roundDivide } from './decimal';
import { displayGanttQuantity, formatGanttQuantity, quantitySeconds, conversionsOf } from './quantity';
import { civilChoices, formatInstant, fromGanttCivilTime, isValidZone, parseCivilTime, parseDate, parseInstant, parseLocalTime, toGanttCivilTime, zoneOffsetMs } from './time';

describe('decimal', () => {
    it('round-trips exact decimal strings', () => {
        expect(formatDecimal(parseDecimal('28800')!)).toBe('28800');
        expect(formatDecimal(parseDecimal('0.123456789')!)).toBe('0.123456789');
        expect(formatDecimal(parseDecimal('-1.50')!)).toBe('-1.5');
        expect(formatDecimal(parseDecimal('007')!)).toBe('7');
        expect(formatDecimal(0n)).toBe('0');
    });
    it('rejects over-precise or malformed text', () => {
        expect(parseDecimal('0.1234567891')).toBeNull();
        expect(parseDecimal('1234567890123456789012345678901')).toBeNull();
        expect(parseDecimal('1e3')).toBeNull();
        expect(parseDecimal('')).toBeNull();
        expect(parseDecimal(5 as never)).toBeNull();
    });
    it('converts numbers and rejects unsafe ones', () => {
        expect(formatDecimal(decimalFromNumber(1.5)!)).toBe('1.5');
        expect(decimalFromNumber(Number.MAX_SAFE_INTEGER + 2)).toBeNull();
        expect(decimalFromNumber(Number.NaN)).toBeNull();
        expect(formatDecimal(decimalFromNumber(1e-7)!)).toBe('0.0000001');
    });
    it('rounds half away from zero', () => {
        expect(roundDivide(5n, 2n)).toBe(3n);
        expect(roundDivide(-5n, 2n)).toBe(-3n);
        expect(roundDivide(4n, 3n)).toBe(1n);
    });
});

describe('instants and dates', () => {
    it('parses offsets and fractions', () => {
        expect(formatInstant(parseInstant('2026-11-16T09:00:00+01:00')!)).toBe('2026-11-16T08:00:00Z');
        expect(formatInstant(parseInstant('2026-11-16T06:00:00.5Z')!)).toBe('2026-11-16T06:00:00.500Z');
    });
    it('rejects offset-free, date-only and over-precise text', () => {
        expect(parseInstant('2026-11-16T06:00:00')).toBeNull();
        expect(parseInstant('2026-11-16')).toBeNull();
        expect(parseInstant('2026-11-16T06:00:00.1234Z')).toBeNull();
        expect(parseInstant('2026-02-30T06:00:00Z')).toBeNull();
        expect(parseInstant(5)).toBeNull();
    });
    it('validates civil dates and local times', () => {
        expect(parseDate('2026-02-30')).toBeNull();
        expect(parseDate('2024-02-29')).not.toBeNull();
        expect(parseLocalTime('22:00:00')).toBe(22 * 3600_000);
        expect(parseLocalTime('24:00:00')).toBe(86_400_000);
        expect(parseLocalTime('24:00:01')).toBeNull();
        expect(parseCivilTime('2026-11-16T09:00')).toBe(Date.UTC(2026, 10, 16, 9));
    });
});

describe('zones and civil time', () => {
    it('validates zone names', () => {
        expect(isValidZone('Europe/Berlin')).toBe(true);
        expect(isValidZone('UTC')).toBe(true);
        expect(isValidZone('+02:00')).toBe(false);
        expect(isValidZone('Mars/Base')).toBe(false);
    });
    it('reads offsets across daylight saving', () => {
        expect(zoneOffsetMs('Europe/Berlin', Date.UTC(2026, 6, 1))).toBe(2 * 3600_000);
        expect(zoneOffsetMs('Europe/Berlin', Date.UTC(2026, 0, 1))).toBe(3600_000);
        expect(zoneOffsetMs('America/New_York', Date.UTC(2026, 0, 1))).toBe(-5 * 3600_000);
    });
    it('matches the Istanbul example', () => {
        const civil = toGanttCivilTime('2026-11-16T06:00:00Z', 'Europe/Istanbul');
        expect(civil).toMatchObject({ ok: true, value: '2026-11-16T09:00:00.000' });
        expect(fromGanttCivilTime('2026-11-16T09:00', 'Europe/Istanbul')).toMatchObject({ ok: true, value: '2026-11-16T06:00:00Z' });
    });
    it('fails with source-invalid for malformed text and impossible dates, invalid-zone for an unknown zone', () => {
        const impossible = fromGanttCivilTime('2026-02-30T09:00', 'UTC');
        expect(impossible.ok).toBe(false);
        expect(impossible.diagnostics[0].code).toBe('source-invalid');
        expect(fromGanttCivilTime('nonsense', 'UTC').diagnostics[0].code).toBe('source-invalid');
        const zone = fromGanttCivilTime('2026-02-01T09:00', 'Nowhere/Land');
        expect(zone.diagnostics[0].code).toBe('invalid-zone');
        expect(toGanttCivilTime('2026-02-01T09:00:00Z', '+02:00').ok).toBe(false);
    });
    describe('daylight-saving tables (Berlin)', () => {
        it('overlap without a choice is ambiguous-civil-time with a choose-civil-time recovery', () => {
            const result = fromGanttCivilTime('2026-10-25T02:30', 'Europe/Berlin');
            expect(result.ok).toBe(false);
            expect(result.diagnostics[0].code).toBe('ambiguous-civil-time');
            expect(result.diagnostics[0].recoveries.map(({ id }) => id)).toContain('choose-civil-time');
        });
        it('overlap with earlier, later and an explicit offset', () => {
            expect(fromGanttCivilTime('2026-10-25T02:30', 'Europe/Berlin', { occurrence: 'earlier' })).toMatchObject({ ok: true, value: '2026-10-25T00:30:00Z' });
            expect(fromGanttCivilTime('2026-10-25T02:30', 'Europe/Berlin', { occurrence: 'later' })).toMatchObject({ ok: true, value: '2026-10-25T01:30:00Z' });
            expect(fromGanttCivilTime('2026-10-25T02:30', 'Europe/Berlin', { offset: '+02:00' })).toMatchObject({ ok: true, value: '2026-10-25T00:30:00Z' });
            expect(fromGanttCivilTime('2026-10-25T02:30', 'Europe/Berlin', { offset: '+05:00' }).ok).toBe(false);
        });
        it('gap without a choice is nonexistent-civil-time', () => {
            const result = fromGanttCivilTime('2026-03-29T02:30', 'Europe/Berlin');
            expect(result.ok).toBe(false);
            expect(result.diagnostics[0].code).toBe('nonexistent-civil-time');
        });
        it('gap with earlier and later', () => {
            expect(fromGanttCivilTime('2026-03-29T02:30', 'Europe/Berlin', { occurrence: 'earlier' })).toMatchObject({ ok: true, value: '2026-03-29T00:30:00Z' });
            expect(fromGanttCivilTime('2026-03-29T02:30', 'Europe/Berlin', { occurrence: 'later' })).toMatchObject({ ok: true, value: '2026-03-29T01:30:00Z' });
        });
        it('lists the choices a field must show', () => {
            const [first, second] = civilChoices('2026-10-25T02:30', 'Europe/Berlin');
            expect([first.label, second.label]).toEqual(['GMT+2', 'GMT+1']);
            expect(civilChoices('2026-10-26T02:30', 'Europe/Berlin')).toEqual([]);
        });
        it('a time that is unambiguous ignores an occurrence choice', () => {
            expect(fromGanttCivilTime('2026-06-01T10:00', 'Europe/Berlin', { occurrence: 'later' })).toMatchObject({ ok: true, value: '2026-06-01T08:00:00Z' });
        });
        it('the New York display of the overnight handoff is the previous evening', () => {
            expect(toGanttCivilTime('2026-10-24T22:00:00Z', 'Europe/Berlin')).toMatchObject({ value: '2026-10-25T00:00:00.000' });
            expect(toGanttCivilTime('2026-10-24T22:00:00Z', 'America/New_York')).toMatchObject({ value: '2026-10-24T18:00:00.000' });
        });
    });
});

describe('quantities', () => {
    it('converts named units with project hours', () => {
        const eight = conversionsOf({ hoursPerDay: '8', hoursPerWeek: '40' });
        expect(quantitySeconds({ unit: 'day', value: 1 }, eight)).toBe(28800n * 10n ** 9n);
        expect(quantitySeconds({ unit: 'day', value: 1, basis: 'elapsed' }, eight)).toBe(86400n * 10n ** 9n);
        expect(quantitySeconds({ unit: 'week', value: '1' }, eight)).toBe(144000n * 10n ** 9n);
        const six = conversionsOf({ hoursPerDay: '6', hoursPerWeek: '30' });
        expect(quantitySeconds({ unit: 'day', value: 2 }, six)).toBe(43200n * 10n ** 9n);
        expect(quantitySeconds({ unit: 'hour', value: Number.MAX_SAFE_INTEGER + 2 }, eight)).toBeNull();
    });
    it('displays exact decimals in a unit', () => {
        expect(displayGanttQuantity({ basis: 'working', unit: 'second', value: '43200' })).toEqual({ basis: 'working', unit: 'day', value: '1.5' });
        expect(displayGanttQuantity({ unit: 'second', value: '28800' })).toEqual({ unit: 'hour', value: '8' });
        expect(displayGanttQuantity({ unit: 'hour', value: 1 }, { unit: 'minute' })).toEqual({ unit: 'minute', value: '60' });
        expect(displayGanttQuantity({ basis: 'working', unit: 'second', value: '3600' }, { settings: { hoursPerDay: '6', hoursPerWeek: '30' } }).value).toBe('0.166666667');
        expect(displayGanttQuantity({ basis: 'working', unit: 'second', value: '3600' }, { maximumFractionDigits: 2, settings: { hoursPerDay: '6', hoursPerWeek: '30' } }).value).toBe('0.17');
    });
    it('throws on an invalid quantity or option', () => {
        expect(() => displayGanttQuantity({ unit: 'fortnight' as never, value: 1 })).toThrow();
        expect(() => displayGanttQuantity({ unit: 'hour', value: 'x' })).toThrow();
        expect(() => displayGanttQuantity({ unit: 'hour', value: 1 }, { maximumFractionDigits: 12 })).toThrow();
        expect(() => displayGanttQuantity({ unit: 'hour', value: 1 }, { settings: { hoursPerDay: '0', hoursPerWeek: '40' } })).toThrow();
    });
    it('formats as the grid shows it', () => {
        expect(formatGanttQuantity({ basis: 'working', unit: 'second', value: '43200' })).toBe('1.5 days');
        expect(formatGanttQuantity({ unit: 'second', value: '28800' })).toBe('8 hours');
        expect(formatGanttQuantity({ basis: 'working', unit: 'second', value: '28800' })).toBe('1 day');
        expect(formatGanttQuantity({ unit: 'second', value: '28800' }, { unit: 'minute' })).toBe('480 minutes');
        expect(formatGanttQuantity({ unit: 'second', value: '1234567' }, { unit: 'hour', locale: 'de-DE' })).toBe('342,94 hours');
        expect(formatGanttQuantity({ unit: 'hour', value: 2 }, { text: { formatTaskDuration: (value, unit) => `${value}/${unit}` } })).toBe('2/hour');
    });
});
