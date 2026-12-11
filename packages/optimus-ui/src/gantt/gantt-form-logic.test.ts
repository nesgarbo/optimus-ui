import { describe, expect, it } from 'vitest';
import { ENGLISH_GANTT_TEXT } from './core/text';
import { civilEntry, civilOptions, fieldOfDiagnostic, fractionOfPercent, parseEntry, parseWhole, percentEntry, quantityDraft, quantityOfDraft, resolveCivil } from './gantt-form-logic';

describe('gantt form logic', () => {
    it('shows an instant as the wall time of the zone', () => {
        expect(civilEntry('2026-11-16T12:00:00Z', 'Europe/Madrid')).toBe('2026-11-16T13:00:00.000');
        expect(civilEntry(undefined, 'UTC')).toBe('');
        expect(civilEntry('not a date', 'UTC')).toBe('');
    });

    it('resolves a typed wall time, an empty entry and a bad one', () => {
        expect(resolveCivil('2026-11-16T13:00', 'Europe/Madrid', undefined, 'start')).toEqual({ at: '2026-11-16T12:00:00Z', kind: 'instant' });
        expect(resolveCivil('  ', 'UTC', undefined, 'start')).toEqual({ kind: 'empty' });
        const bad = resolveCivil('tomorrow', 'UTC', undefined, 'start');
        expect(bad.kind).toBe('invalid');
        if (bad.kind === 'invalid') expect(bad.diagnostic.path).toBe('$.draft.start');
    });

    it('asks for a choice when a daylight-saving change skips or repeats the time', () => {
        // Madrid: 2026-03-29 02:30 does not exist, 2026-10-25 02:30 happens twice.
        const gap = resolveCivil('2026-03-29T02:30', 'Europe/Madrid', undefined, 'start');
        expect(gap.kind).toBe('invalid');
        const options = civilOptions('2026-10-25T02:30', 'Europe/Madrid', undefined);
        expect(options.map((option) => option.choice)).toEqual([{ occurrence: 'earlier' }, { occurrence: 'later' }]);
        expect(options.every((option) => !option.selected)).toBe(true);
        const chosen = civilOptions('2026-10-25T02:30', 'Europe/Madrid', { occurrence: 'later' });
        expect(chosen.map((option) => option.selected)).toEqual([false, true]);
        expect(resolveCivil('2026-10-25T02:30', 'Europe/Madrid', { occurrence: 'later' }, 'start')).toEqual({ at: '2026-10-25T01:30:00Z', kind: 'instant' });
        expect(civilOptions('2026-11-16T13:00', 'Europe/Madrid', undefined)).toEqual([]);
    });

    it('turns a quantity into an entry and back', () => {
        const hours = quantityDraft({ basis: 'working', unit: 'second', value: '28800' }, undefined, 'working', 'hour');
        expect(hours).toEqual({ basis: 'working', unit: 'hour', value: '8' });
        const days = quantityDraft({ basis: 'working', unit: 'second', value: '28800' }, { hoursPerDay: '8', hoursPerWeek: '40' }, 'working', 'day');
        expect(days.value).toBe('1');
        expect(quantityDraft(undefined, undefined)).toEqual({ basis: 'working', unit: 'hour', value: '' });
        expect(quantityOfDraft({ basis: 'working', unit: 'hour', value: '1,5' }, 'duration', 'duration', ENGLISH_GANTT_TEXT)).toEqual({ ok: true, value: { basis: 'working', unit: 'hour', value: '1.5' } });
        expect(quantityOfDraft({ basis: 'working', unit: 'day', value: '2' }, 'work', 'work', ENGLISH_GANTT_TEXT)).toEqual({ ok: true, value: { unit: 'day', value: '2' } });
        expect(quantityOfDraft({ basis: 'working', unit: 'hour', value: '' }, 'duration', 'duration', ENGLISH_GANTT_TEXT)).toEqual({ ok: true, value: null });
        const bad = quantityOfDraft({ basis: 'working', unit: 'hour', value: 'abc' }, 'duration', 'duration', ENGLISH_GANTT_TEXT);
        expect(bad.ok).toBe(false);
        if (!bad.ok) expect(bad.diagnostic.message).toBe(ENGLISH_GANTT_TEXT.invalidDuration);
        expect(quantityOfDraft({ basis: 'working', unit: 'hour', value: '-2' }, 'work', 'work', ENGLISH_GANTT_TEXT).ok).toBe(false);
    });

    it('converts a percentage entry to a stored fraction', () => {
        expect(percentEntry('0.65')).toBe('65');
        expect(percentEntry(undefined)).toBe('');
        expect(fractionOfPercent('80')).toEqual({ kind: 'fraction', value: '0.8' });
        expect(fractionOfPercent('')).toEqual({ kind: 'empty' });
        expect(fractionOfPercent('101')).toEqual({ kind: 'invalid' });
        expect(fractionOfPercent('-1')).toEqual({ kind: 'invalid' });
        expect(fractionOfPercent('12.5')).toEqual({ kind: 'fraction', value: '0.125' });
    });

    it('parses entries', () => {
        expect(parseEntry(' 2.50 ')).toBe('2.5');
        expect(parseEntry('.5')).toBe('0.5');
        expect(parseEntry('1e3')).toBeNull();
        expect(parseWhole(' 12 ')).toBe(12);
        expect(parseWhole('-1')).toBeNull();
        expect(parseWhole('1.5')).toBeNull();
    });

    it('maps a diagnostic to the field of the form', () => {
        const at = (path: string, code = 'invalid-input') => fieldOfDiagnostic({ code, path });
        expect(at('$.tasks[2].duration.value')).toBe('duration');
        expect(at('$.tasks[2].name')).toBe('name');
        expect(at('$.draft.start')).toBe('start');
        expect(at('$.tasks[0].completion.physical')).toBe('physical');
        expect(at('$.tasks[0].actuals.remainingWork')).toBe('remainingWork');
        expect(at('$.tasks[0].actuals.segments[1].range')).toBe('splits');
        expect(at('$.dependencies[0].lag.value')).toBe('lag');
        expect(at('$.resources[0].capacity.defaultUnits')).toBe('units');
        expect(at('$', 'deadline-missed')).toBe('deadline');
        expect(at('$.draft.task')).toBe('task');
        expect(at('$')).toBeNull();
    });

    it('reads constraint-conflict as a dependency or a constraint by its entities', () => {
        expect(fieldOfDiagnostic({ code: 'constraint-conflict', entities: [{ id: 'd', kind: 'dependency', projectId: 'p' }], path: '$' })).toBe('dependency');
        expect(fieldOfDiagnostic({ code: 'constraint-conflict', entities: [{ id: 't', kind: 'task', projectId: 'p' }], path: '$' })).toBe('constraint');
        expect(fieldOfDiagnostic({ code: 'dependency-cycle', entities: [], path: '$' })).toBe('dependency');
    });
});
