import { describe, expect, it } from 'vitest';
import type { GanttAssignmentRecord, GanttDiagnostic, GanttResourceRecord } from '@openng/optimus-ui/types/gantt';
import { ENGLISH_GANTT_TEXT } from './core/text';
import { assignmentDraftOf, capacityOfDraft, contourPeriodsOf, decimalEntry, draftImage, emptyPeriod, emptyQuantity, rangeOfEntry, resourceDraftOf, workOfEntry, type BuildContext } from './gantt-form-resource-logic';

const ctx = (zone = 'UTC', choice?: BuildContext['choiceAt']): BuildContext => ({ choiceAt: choice ?? (() => undefined), text: ENGLISH_GANTT_TEXT, zone });

const crew = {
    calendarId: 'standard',
    capacity: { defaultUnits: '2', periods: [{ range: { end: '2026-11-17T17:00:00.000Z', start: '2026-11-17T08:00:00.000Z' }, units: '1' }] },
    id: 'crew',
    kind: 'work',
    name: 'Field crew',
    scope: { kind: 'project', projectId: 'field' },
    zone: 'UTC'
} as unknown as GanttResourceRecord;

const work = (extra: object = {}): GanttAssignmentRecord =>
    ({
        contour: { kind: 'flat' },
        id: 'a',
        kind: 'work',
        participation: 'driving',
        projectId: 'field',
        resource: { projectId: 'field', resourceId: 'crew', scope: 'project' },
        task: { projectId: 'field', taskId: 't' },
        units: '1',
        ...extra
    }) as GanttAssignmentRecord;

describe('gantt resource form logic', () => {
    it('drafts a resource in the zone of the entries', () => {
        expect(resourceDraftOf(crew, 'Europe/Madrid')).toEqual({
            calendarId: 'standard',
            capacity: '2',
            materialUnit: '',
            name: 'Field crew',
            periods: [{ end: '2026-11-17T18:00:00.000', start: '2026-11-17T09:00:00.000', units: '1' }],
            zone: 'UTC'
        });
        const bare = { id: 'x', kind: 'material', name: 'Marker', scope: { kind: 'document' }, materialUnit: 'kit' } as unknown as GanttResourceRecord;
        expect(resourceDraftOf(bare, 'UTC')).toEqual({ calendarId: '', capacity: '', materialUnit: 'kit', name: 'Marker', periods: [], zone: '' });
    });

    it('drafts the contour periods by kind', () => {
        const range = { end: '2026-11-16T12:00:00.000Z', start: '2026-11-16T08:00:00.000Z' };
        expect(contourPeriodsOf(work({ contour: { kind: 'units', periods: [{ range, units: '0.5' }] } }), 'UTC', undefined)).toEqual([{ ...emptyPeriod(), end: '2026-11-16T12:00:00.000', start: '2026-11-16T08:00:00.000', units: '0.5' }]);
        const byWork = contourPeriodsOf(work({ contour: { kind: 'work', periods: [{ range, work: { unit: 'second', value: '7200' } }] } }), 'UTC', undefined);
        expect(byWork[0]!.work).toEqual({ basis: 'working', unit: 'hour', value: '2' });
        const material = contourPeriodsOf(work({ kind: 'material', materialPeriods: [{ range, value: { quantity: '4', unit: 'kit' } }] }), 'UTC', undefined);
        expect(material[0]!.units).toBe('4');
        expect(contourPeriodsOf(work(), 'UTC', undefined)).toEqual([]);
    });

    it('drafts an assignment with the record it edits and compares drafts by their fields', () => {
        const record = work({ actualWork: { unit: 'second', value: '3600' }, work: { unit: 'second', value: '28800' } });
        const draft = assignmentDraftOf(record, 'UTC', undefined);
        expect(draft.record).toBe(record);
        expect(draft).toMatchObject({ contour: 'flat', materialUnit: '', quantity: '', reason: '', units: '1' });
        expect(draft.work).toEqual({ basis: 'working', unit: 'hour', value: '8' });
        expect(draft.actualWork.value).toBe('1');
        expect(draft.remainingWork).toEqual(emptyQuantity());
        const edited = { ...draft, reason: 'because', units: '2' };
        expect(draftImage(edited)).not.toBe(draftImage(draft));
        expect(draftImage({ ...draft, reason: 'because' })).toBe(draftImage(draft));
    });

    it('checks a decimal entry', () => {
        const issues: GanttDiagnostic[] = [];
        expect(decimalEntry('1,5', 'units', ENGLISH_GANTT_TEXT, issues)).toBe('1.5');
        expect(decimalEntry('  ', 'units', ENGLISH_GANTT_TEXT, issues)).toBe('');
        expect(issues).toEqual([]);
        expect(decimalEntry('-1', 'units', ENGLISH_GANTT_TEXT, issues)).toBeNull();
        expect(decimalEntry('many', 'capacity', ENGLISH_GANTT_TEXT, issues)).toBeNull();
        expect(issues.map((item) => item.path)).toEqual(['$.draft.units', '$.draft.capacity']);
    });

    it('turns two entries into a range, or says why not', () => {
        const issues: GanttDiagnostic[] = [];
        expect(rangeOfEntry({ end: '2026-11-17T10:00', start: '2026-11-17T08:00' }, 'periods.0', 'periods', ctx('Europe/Madrid'), issues)).toEqual({ end: '2026-11-17T09:00:00Z', start: '2026-11-17T07:00:00Z' });
        expect(issues).toEqual([]);
        expect(rangeOfEntry({ end: '', start: '2026-11-17T08:00' }, 'periods.0', 'periods', ctx(), issues)).toBeNull();
        expect(rangeOfEntry({ end: '2026-11-17T07:00', start: '2026-11-17T08:00' }, 'periods.0', 'periods', ctx(), issues)).toBeNull();
        expect(issues.map((item) => item.code)).toEqual(['invalid-input', 'reversed-task-dates']);
        // A time that happens twice needs the choice of the user.
        const ambiguous = { end: '2026-10-25T04:00', start: '2026-10-25T02:30' };
        const refused: GanttDiagnostic[] = [];
        expect(rangeOfEntry(ambiguous, 'periods.0', 'periods', ctx('Europe/Madrid'), refused)).toBeNull();
        expect(refused.length).toBe(1);
        const chosen = rangeOfEntry(
            ambiguous,
            'periods.0',
            'periods',
            ctx('Europe/Madrid', (path) => (path === 'periods.0.start' ? { occurrence: 'later' } : undefined)),
            []
        );
        expect(chosen).toEqual({ end: '2026-10-25T03:00:00Z', start: '2026-10-25T01:30:00Z' });
    });

    it('builds the capacity of a resource', () => {
        const issues: GanttDiagnostic[] = [];
        expect(capacityOfDraft({ capacity: '2', periods: [{ end: '2026-11-17T17:00', start: '2026-11-17T08:00', units: '1,5' }] }, ctx(), issues)).toEqual({
            defaultUnits: '2',
            periods: [{ range: { end: '2026-11-17T17:00:00Z', start: '2026-11-17T08:00:00Z' }, units: '1.5' }]
        });
        expect(capacityOfDraft({ capacity: '', periods: [] }, ctx(), issues)).toBeUndefined();
        expect(issues).toEqual([]);
        expect(capacityOfDraft({ capacity: '', periods: [{ end: '2026-11-17T17:00', start: '2026-11-17T08:00', units: '1' }] }, ctx(), issues)).toBeNull();
        expect(capacityOfDraft({ capacity: 'x', periods: [] }, ctx(), [])).toBeNull();
        expect(capacityOfDraft({ capacity: '1', periods: [{ end: '2026-11-17T17:00', start: '2026-11-17T08:00', units: '' }] }, ctx(), [])).toBeNull();
    });

    it('builds a work quantity, an empty one or a refusal', () => {
        const issues: GanttDiagnostic[] = [];
        expect(workOfEntry({ basis: 'working', unit: 'hour', value: '2,5' }, 'work', 'work', ctx(), issues)).toEqual({ unit: 'hour', value: '2.5' });
        expect(workOfEntry(emptyQuantity(), 'work', 'work', ctx(), issues)).toBeUndefined();
        expect(issues).toEqual([]);
        expect(workOfEntry({ basis: 'working', unit: 'hour', value: 'x' }, 'work', 'work', ctx(), issues)).toBeNull();
        expect(issues.length).toBe(1);
    });
});
