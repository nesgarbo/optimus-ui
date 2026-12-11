import { describe, expect, it } from 'vitest';
import { ENGLISH_GANTT_TEXT, resolveGanttText } from './text';

describe('ENGLISH_GANTT_TEXT', () => {
    it('has every key of the contract (233) and is frozen', () => {
        expect(Object.keys(ENGLISH_GANTT_TEXT)).toHaveLength(233);
        expect(Object.isFrozen(ENGLISH_GANTT_TEXT)).toBe(true);
    });

    it('labels are non-empty strings and formatters return strings', () => {
        for (const [key, value] of Object.entries(ENGLISH_GANTT_TEXT)) {
            if (key.startsWith('format')) expect(typeof value).toBe('function');
            else expect(typeof value === 'string' && (value as string).length > 0, key).toBe(true);
        }
    });

    it('uses the original English words', () => {
        const t = ENGLISH_GANTT_TEXT;
        expect(t.physicalCompletion).toBe('Physical completion');
        expect(t.linkNeedsTwoTasks).toBe('Select at least two tasks to link.');
        expect(t.noStart).toBe('no start');
        expect(t.applyingTaskChange).toBe('Applying task change.');
        expect(t.diagnosticPlan).toBe('DIAGNOSTIC PLAN');
        expect(t.reportScheduleLegend).toBe('Manual: brown | Auto: blue | Actual: green | Baseline: gray');
        expect(t.printTitle).toBe('Gantt report');
    });

    it('formats like the original', () => {
        const t = ENGLISH_GANTT_TEXT;
        expect(t.formatTaskDuration('1', 'day')).toBe('1 day');
        expect(t.formatTaskDuration('4', 'hour')).toBe('4 hours');
        expect(t.formatTaskStatus('pending')).toBe('pending');
        expect(t.formatTaskStatus('conflicted')).toBe('conflicted');
        expect(t.formatInvalidLayout('x')).toBe('x');
        expect(t.formatInvalidLayout()).toBe('Invalid layout.');
        expect(t.formatReportTitle('P', 'schedule', undefined)).toBe('P | schedule');
        expect(t.formatReportTitle('P', 'schedule', 'DIAGNOSTIC PLAN')).toBe('P | schedule | DIAGNOSTIC PLAN');
        expect(t.formatPlanUpdated('3')).toBe('Plan updated. Revision 3.');
        expect(t.formatSelectedTasks(1, '1')).toBe('1 task selected');
        expect(t.formatLinksCreated(2, '2')).toBe('Created 2 links');
        expect(t.formatFocusAnnouncement('A', '1', '9')).toBe('A, row 1 of 9');
        expect(t.formatFocusAnnouncement('A', '1', '9', '2', '4')).toBe('A, row 1 of 9, column 2 of 4');
        expect(t.formatReportFooter('1', '3', 'doc', '7', 'project', '1', 'UTC', 'ltr', 'forward')).toBe('Page 1/3 | doc revision 7 | project | scale 1 | UTC | ltr / forward');
        expect(t.formatGestureMoveStart('T', 'a', 'b', '2 days')).toBe('Moving T. Start a, finish b, 2 days.');
        expect(t.formatDiagnosticDetails('msg', ['Task A (a)'])).toBe('Task A (a): msg');
        expect(t.formatTaskLabel({ name: 'Dig' } as never, null, { formattedProgress: '0%', progress: 0, rollupProgress: null })).toBe('Dig, no start to no finish, no duration, pending');
    });
});

describe('resolveGanttText', () => {
    it('returns the English text without overrides', () => {
        expect(resolveGanttText()).toBe(ENGLISH_GANTT_TEXT);
        expect(resolveGanttText({})).toEqual(ENGLISH_GANTT_TEXT);
    });

    it('fills omitted and undefined keys from English and replaces the others', () => {
        const text = resolveGanttText({ tasks: 'Görevler', name: undefined, formatPlanUpdated: (revision) => `Sürüm ${revision}` });
        expect(text.tasks).toBe('Görevler');
        expect(text.name).toBe('Name');
        expect(text.formatTaskStatus('manual')).toBe('manual');
        expect(text.formatPlanUpdated('3')).toBe('Sürüm 3');
        expect(text.timeline).toBe('Timeline');
        expect(Object.isFrozen(text)).toBe(true);
    });

    it('throws on unknown keys and on values of the wrong kind', () => {
        expect(() => resolveGanttText({ tsks: 'x' } as never)).toThrow('Invalid Gantt text override: tsks');
        expect(() => resolveGanttText({ tasks: 3 } as never)).toThrow('Invalid Gantt text override: tasks');
        expect(() => resolveGanttText({ formatTaskDuration: 'x' } as never)).toThrow('Invalid Gantt text override: formatTaskDuration');
        expect(() => resolveGanttText([] as never)).toThrow(/must be an object/);
    });
});

describe('resolveGanttText derived defaults', () => {
    it('follows overridden status labels, start and finish', () => {
        const text = resolveGanttText({ scheduled: 'Planificada', start: 'Inicio', finish: 'fin' });
        expect(text.formatTaskStatus('scheduled')).toBe('Planificada');
        expect(text.formatTaskStatus('manual')).toBe('manual');
        expect(text.formatGestureMoveStart('T', 'a', 'b', 'd')).toBe('Moving T. Inicio a, fin b, d.');
        expect(text.formatTaskLabel({ name: 'T' } as never, { status: 'scheduled' } as never, { formattedProgress: '0%', progress: 0, rollupProgress: null })).toContain('Planificada');
    });
});
