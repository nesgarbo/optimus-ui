import { describe, expect, it } from 'vitest';
import type { GanttCalendarRecord, GanttLocalShift } from '@openng/optimus-ui/types/gantt';
import { IntersectionCalendar, buildCalendars, intersectIntervals, rulesOverlap, ruleApplies } from './calendar';
import { formatInstant, parseDate, parseInstant } from './time';

const DST = { fold: 'both', gap: 'next-valid' } as const;
const shift = (start: string, end = '17:00:00', endDay: 0 | 1 = 0): GanttLocalShift => ({ start, end, endDay });
const t = (text: string): number => parseInstant(text)!;
const iso = (ms: number | null): string | null => (ms === null ? null : formatInstant(ms));
const office = (overrides: Partial<GanttCalendarRecord> = {}): GanttCalendarRecord => ({
    dst: DST,
    id: 'base',
    name: 'Office week',
    overrides: [],
    week: ([1, 2, 3, 4, 5] as const).map((day) => ({ day, shifts: [shift('09:00:00')] })),
    workweeks: [],
    zone: 'UTC',
    ...overrides
});

describe('calendar precedence (the calendar-precedence demo)', () => {
    const date = '2026-11-16';
    const derived = (extra: Partial<GanttCalendarRecord> = {}): GanttCalendarRecord => ({ ...office({ id: 'derived', baseId: 'base', week: [{ day: 1, shifts: [shift('10:00:00')] }] }), ...extra });
    const start = (records: GanttCalendarRecord[], id: string): string | null => iso(buildCalendars(records).get(id)!.nextWorkStart(t('2026-11-16T08:00:00Z')));

    it('base week starts Monday at 09:00', () => {
        expect(start([office()], 'base')).toBe('2026-11-16T09:00:00Z');
    });
    it('a derived Monday replaces only that weekday and inherits the others', () => {
        expect(start([office(), derived()], 'derived')).toBe('2026-11-16T10:00:00Z');
        const calendar = buildCalendars([office(), derived()]).get('derived')!;
        expect(iso(calendar.nextWorkStart(t('2026-11-17T00:00:00Z')))).toBe('2026-11-17T09:00:00Z');
    });
    it('a dated workweek supersedes the regular week for its dates', () => {
        const workweeks = [{ end: date, id: 'commissioning', priority: 5, start: date, week: [{ day: 1, shifts: [shift('11:00:00')] }] }] as GanttCalendarRecord['workweeks'];
        expect(start([office(), derived({ workweeks })], 'derived')).toBe('2026-11-16T11:00:00Z');
    });
    it('a workweek closes the weekdays it omits', () => {
        const workweeks = [{ end: '2026-11-20', id: 'short', priority: 1, start: '2026-11-16', week: [{ day: 1, shifts: [shift('11:00:00')] }] }] as GanttCalendarRecord['workweeks'];
        const calendar = buildCalendars([office({ workweeks })]).get('base')!;
        expect(iso(calendar.nextWorkStart(t('2026-11-16T17:00:00Z')))).toBe('2026-11-23T09:00:00Z');
    });
    it('a closing override wins over a lower-priority shift and the workweek (Tuesday start)', () => {
        const workweeks = [{ end: date, id: 'commissioning', priority: 5, start: date, week: [{ day: 1, shifts: [shift('11:00:00')] }] }] as GanttCalendarRecord['workweeks'];
        const overrides = [
            { id: 'closure', priority: 10, reason: 'Site closed', rule: { kind: 'dates', start: date, end: date }, shifts: [] },
            { id: 'late-shift', priority: 5, reason: 'Afternoon shift', rule: { kind: 'dates', start: date, end: date }, shifts: [shift('12:00:00')] }
        ] as GanttCalendarRecord['overrides'];
        expect(start([office(), derived({ workweeks, overrides })], 'derived')).toBe('2026-11-17T09:00:00Z');
    });
    it('equal-priority applicable overrides overlap', () => {
        expect(rulesOverlap({ kind: 'dates', start: date, end: date }, { kind: 'dates', start: date, end: '2026-11-20' })).toBe(true);
        expect(rulesOverlap({ kind: 'dates', start: date, end: date }, { kind: 'dates', start: '2026-11-17', end: '2026-11-20' })).toBe(false);
    });
});

describe('override rules', () => {
    const day = (text: string): number => parseDate(text)!;
    it('weekly rules honor weekdays and the week interval', () => {
        const rule = { end: '2026-12-31', intervalWeeks: 2, kind: 'weekly', start: '2026-11-02', weekdays: [1, 3] } as const;
        expect(ruleApplies(rule, day('2026-11-02'))).toBe(true);
        expect(ruleApplies(rule, day('2026-11-04'))).toBe(true);
        expect(ruleApplies(rule, day('2026-11-03'))).toBe(false);
        expect(ruleApplies(rule, day('2026-11-09'))).toBe(false);
        expect(ruleApplies(rule, day('2026-11-16'))).toBe(true);
        expect(ruleApplies(rule, day('2027-01-04'))).toBe(false);
    });
    it('yearly rules match month and day inside the span', () => {
        const rule = { day: 25, end: '2030-12-31', kind: 'yearly', month: 12, start: '2026-01-01' } as const;
        expect(ruleApplies(rule, day('2026-12-25'))).toBe(true);
        expect(ruleApplies(rule, day('2027-12-25'))).toBe(true);
        expect(ruleApplies(rule, day('2026-12-24'))).toBe(false);
        expect(ruleApplies(rule, day('2031-12-25'))).toBe(false);
    });
    it('an extension rule never applies', () => {
        expect(ruleApplies({ kind: 'extension', value: { data: null, namespace: 'x', requiredForCalculation: false, version: 1 } }, 0)).toBe(false);
    });
});

describe('working-time arithmetic', () => {
    const calendar = (record = office()) => buildCalendars([record]).get(record.id)!;
    it('adds working time across a weekend', () => {
        // Friday 14:00 + 4h: three hours that day, one the next working day.
        expect(iso(calendar().addWorking(t('2026-11-20T14:00:00Z'), 4 * 3600_000))).toBe('2026-11-23T10:00:00Z');
    });
    it('a finish that lands exactly at the end of a shift stays there', () => {
        expect(iso(calendar().addWorking(t('2026-11-16T09:00:00Z'), 8 * 3600_000))).toBe('2026-11-16T17:00:00Z');
    });
    it('subtracts working time backwards', () => {
        expect(iso(calendar().subtractWorking(t('2026-11-23T10:00:00Z'), 4 * 3600_000))).toBe('2026-11-20T14:00:00Z');
        expect(iso(calendar().subtractWorking(t('2026-11-20T17:00:00Z'), 4 * 3600_000))).toBe('2026-11-20T13:00:00Z');
    });
    it('counts working time between instants', () => {
        expect(calendar().workingBetween(t('2026-11-16T11:00:00Z'), t('2026-11-17T11:00:00Z'))).toBe(8 * 3600_000);
        expect(calendar().workingBetween(t('2026-11-21T00:00:00Z'), t('2026-11-22T00:00:00Z'))).toBe(0);
    });
    it('finds the previous working end and next working start around closed time', () => {
        const c = calendar();
        expect(iso(c.prevWorkEnd(t('2026-11-21T12:00:00Z')))).toBe('2026-11-20T17:00:00Z');
        expect(iso(c.nextWorkStart(t('2026-11-21T12:00:00Z')))).toBe('2026-11-23T09:00:00Z');
        expect(c.isWorking(t('2026-11-16T17:00:00Z'))).toBe(false);
        expect(c.isWorkingEnd(t('2026-11-16T17:00:00Z'))).toBe(true);
    });
    it('returns null for a calendar without working time', () => {
        expect(
            buildCalendars([office({ week: [] })])
                .get('base')!
                .nextWorkStart(t('2026-11-16T08:00:00Z'))
        ).toBeNull();
    });
    it('does not count an overnight tail twice when shifts overlap', () => {
        const record = office({
            week: [
                { day: 1, shifts: [shift('22:00:00', '06:00:00', 1)] },
                { day: 2, shifts: [shift('05:00:00', '07:00:00')] }
            ]
        });
        expect(calendar(record).workingBetween(t('2026-11-16T00:00:00Z'), t('2026-11-18T00:00:00Z'))).toBe(9 * 3600_000);
    });
});

describe('overnight shifts across a clock change (Berlin)', () => {
    const berlin = office({ id: 'berlin', week: ([1, 2, 3, 4, 5, 6, 7] as const).map((day) => ({ day, shifts: [shift('22:00:00', '06:00:00', 1)] })), zone: 'Europe/Berlin' });
    const calendar = buildCalendars([berlin]).get('berlin')!;
    it('an ordinary night is eight hours', () => {
        // 22:00 to 06:00 Berlin on 20 October is 20:00Z to 04:00Z (CEST).
        expect(calendar.workingBetween(t('2026-10-20T12:00:00Z'), t('2026-10-21T12:00:00Z'))).toBe(8 * 3600_000);
        expect(iso(calendar.piecesBetween(t('2026-10-20T12:00:00Z'), t('2026-10-21T12:00:00Z'))[0].end)).toBe('2026-10-21T04:00:00Z');
    });
    it('the night of 24 to 25 October repeats an hour and lasts nine', () => {
        const [piece] = calendar.piecesBetween(t('2026-10-24T20:00:00Z'), t('2026-10-25T05:00:00Z'));
        expect(iso(piece.start)).toBe('2026-10-24T20:00:00Z');
        expect(iso(piece.end)).toBe('2026-10-25T05:00:00Z');
        expect(calendar.workingBetween(t('2026-10-24T20:00:00Z'), t('2026-10-25T05:00:00Z'))).toBe(9 * 3600_000);
    });
    it('a shift that starts in the spring gap begins at the first valid instant', () => {
        const gap = office({ id: 'gap', week: [{ day: 7, shifts: [shift('02:30:00', '04:00:00')] }], zone: 'Europe/Berlin' });
        const [piece] = buildCalendars([gap]).get('gap')!.piecesBetween(t('2026-03-29T00:00:00Z'), t('2026-03-29T12:00:00Z'));
        expect(iso(piece.start)).toBe('2026-03-29T01:00:00Z');
        expect(iso(piece.end)).toBe('2026-03-29T02:00:00Z');
        expect(iso(buildCalendars([gap]).get('gap')!.midnight(20541))).toBe('2026-03-28T23:00:00Z');
    });
});

describe('intersection calendar', () => {
    it('intersects ordered interval lists', () => {
        expect(
            intersectIntervals(
                [
                    { end: 10, start: 0 },
                    { end: 30, start: 20 }
                ],
                [{ end: 25, start: 5 }]
            )
        ).toEqual([
            { end: 10, start: 5 },
            { end: 25, start: 20 }
        ]);
    });
    it('only counts time that both calendars work', () => {
        const calendars = buildCalendars([office(), office({ id: 'late', name: 'Late', week: ([1, 2, 3, 4, 5] as const).map((day) => ({ day, shifts: [shift('13:00:00', '21:00:00')] })) })]);
        const shared = new IntersectionCalendar(calendars.get('base')!, [calendars.get('late')!]);
        expect(iso(shared.nextWorkStart(t('2026-11-16T08:00:00Z')))).toBe('2026-11-16T13:00:00Z');
        expect(iso(shared.addWorking(t('2026-11-16T13:00:00Z'), 5 * 3_600_000))).toBe('2026-11-17T14:00:00Z');
    });
});
