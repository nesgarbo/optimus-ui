import { describe, expect, it } from 'vitest';
import { fixtureInput, fixtureModel, snapshotOf } from './io-fixture';
import { createGanttModel } from './model';
import type { GanttModelInput } from '@openng/optimus-ui/types/gantt';
import { utf8 } from './io-util';
import { exportGanttMspdi, GANTT_MSPDI_PROFILE, importGanttMspdi, isoDuration, parseIsoDuration } from './mspdi';

/** The sample plan of the interchange demo (the contract's oracle): its preview reads 3 tasks, 1 resource, 1 assignment, 1 baseline. */
const sample = `<Project xmlns="http://schemas.microsoft.com/project/2007">
<SaveVersion>12</SaveVersion><UID>delivery</UID><Name>Field delivery</Name><StartDate>2026-11-16T08:00:00</StartDate><CurrencyCode>USD</CurrencyCode><CalendarUID>1</CalendarUID><MinutesPerDay>480</MinutesPerDay><MinutesPerWeek>2400</MinutesPerWeek>
<Calendars><Calendar><UID>1</UID><Name>Site shifts</Name><WeekDays>
<WeekDay><DayType>2</DayType><DayWorking>1</DayWorking><WorkingTimes><WorkingTime><FromTime>08:00:00</FromTime><ToTime>12:00:00</ToTime></WorkingTime><WorkingTime><FromTime>13:00:00</FromTime><ToTime>17:00:00</ToTime></WorkingTime></WorkingTimes></WeekDay>
<WeekDay><DayType>3</DayType><DayWorking>1</DayWorking><WorkingTimes><WorkingTime><FromTime>08:00:00</FromTime><ToTime>17:00:00</ToTime></WorkingTime></WorkingTimes></WeekDay>
</WeekDays></Calendar></Calendars><Tasks>
<Task><UID>10</UID><Name>Delivery</Name><OutlineLevel>1</OutlineLevel><Summary>1</Summary></Task>
<Task><UID>11</UID><Name>Build on site</Name><OutlineLevel>2</OutlineLevel><Duration>PT8H</Duration><Work>PT8H</Work><ActualStart>2026-11-16T08:00:00</ActualStart><ActualDuration>PT2H</ActualDuration><ActualWork>PT2H</ActualWork><RemainingDuration>PT6H</RemainingDuration><RemainingWork>PT6H</RemainingWork><Baseline><Number>0</Number><Start>2026-11-16T08:00:00</Start><Finish>2026-11-16T17:00:00</Finish><Duration>PT8H</Duration><Work>PT8H</Work></Baseline></Task>
<Task><UID>12</UID><Name>Manual inspection</Name><OutlineLevel>2</OutlineLevel><Duration>PT1H</Duration><PredecessorLink><PredecessorUID>11</PredecessorUID><Type>1</Type><LinkLag>0</LinkLag><LagFormat>7</LagFormat></PredecessorLink><Manual>1</Manual><ManualStart>2026-11-17T08:00:00</ManualStart><ManualFinish>2026-11-17T09:00:00</ManualFinish><ManualDuration>PT1H</ManualDuration></Task>
</Tasks><Resources><Resource><UID>20</UID><Name>Site team</Name><Type>1</Type><MaxUnits>1</MaxUnits><CalendarUID>1</CalendarUID></Resource></Resources>
<Assignments><Assignment><UID>30</UID><TaskUID>11</TaskUID><ResourceUID>20</ResourceUID><ActualWork>PT2H</ActualWork><RemainingWork>PT6H</RemainingWork><Units>1</Units><Work>PT8H</Work><Baseline><Number>0</Number><Work>PT8H</Work></Baseline><TimephasedData><Type>2</Type><UID>1</UID><Start>2026-11-16T08:00:00</Start><Finish>2026-11-16T10:00:00</Finish><Unit>0</Unit><Value>PT2H</Value></TimephasedData></Assignment></Assignments></Project>`;

const options = { profile: GANTT_MSPDI_PROFILE, sourceZone: 'UTC', datePolicy: 'project-local' as const, sourceId: 'site-delivery' };

describe('ISO durations', () => {
    it('formats and parses working time exactly', () => {
        expect(isoDuration(8n * 3600n * 1_000_000_000n)).toBe('PT8H0M0S');
        expect(isoDuration(5400n * 1_000_000_000n)).toBe('PT1H30M0S');
        expect(parseIsoDuration('PT8H')).toBe(28_800n * 1_000_000_000n);
        expect(parseIsoDuration('PT1H30M')).toBe(5400n * 1_000_000_000n);
        expect(parseIsoDuration('P1DT2H')).toBe(93_600n * 1_000_000_000n);
        expect(parseIsoDuration('PT0.5S')).toBe(500_000_000n);
        expect(parseIsoDuration('8H')).toBeNull();
        expect(parseIsoDuration('PT')).toBeNull();
    });
});

describe('importGanttMspdi', () => {
    it('reads the demo sample: 3 tasks, 1 resource, 1 assignment, 1 baseline', async () => {
        const result = await importGanttMspdi(utf8(sample), options);
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        const { model, idMap, profile } = result.value;
        expect(profile).toBe(GANTT_MSPDI_PROFILE);
        expect([model.tasks.length, model.resources.length, model.assignments.length, model.baselines.length]).toEqual([3, 1, 1, 1]);
        expect(model.name).toBe('Field delivery');
        const [summary, build, inspect] = model.tasks;
        expect(summary!.kind).toBe('summary');
        expect(build!.parentId).toBe(summary!.id);
        expect(build!.duration).toMatchObject({ unit: 'second', value: '28800' });
        expect(build!.actuals?.start).toBe('2026-11-16T08:00:00Z');
        expect(build!.actuals?.remainingWork).toMatchObject({ value: '21600' });
        expect(inspect!.mode).toBe('manual');
        expect(inspect!.start).toBe('2026-11-17T08:00:00Z');
        expect(inspect!.finish).toBe('2026-11-17T09:00:00Z');
        expect(model.dependencies).toHaveLength(1);
        expect(model.dependencies[0]).toMatchObject({ type: 'FS', from: { taskId: build!.id }, to: { taskId: inspect!.id } });
        expect(model.assignments[0]!.actualPeriods?.[0]).toMatchObject({ protected: true, range: { start: '2026-11-16T08:00:00Z', end: '2026-11-16T10:00:00Z' } });
        expect(model.baselines[0]).toMatchObject({ externalSlot: 0, name: 'Baseline' });
        expect(model.baselines[0]!.tasks[0]!.duration).toMatchObject({ value: '28800' });
        expect(model.calendars[0]!.week.map((w) => w.day)).toEqual([1, 2]);
        expect(model.calendars[0]!.week[0]!.shifts).toEqual([
            { start: '08:00:00', end: '12:00:00', endDay: 0 },
            { start: '13:00:00', end: '17:00:00', endDay: 0 }
        ]);
        expect(model.projects[0]).toMatchObject({ zone: 'UTC', anchor: '2026-11-16T08:00:00Z' });
        expect(idMap.find((e) => e.entity === 'project')).toMatchObject({ system: 'mspdi', fileId: 'site-delivery', externalId: { kind: 'string', value: 'delivery' } });
        expect(idMap.filter((e) => e.entity === 'task').map((e) => e.externalId)).toEqual([
            { kind: 'integer', value: '10' },
            { kind: 'integer', value: '11' },
            { kind: 'integer', value: '12' }
        ]);
        expect(result.value.losses.some((l) => l.id === 'converted:mspdi-baseline-capture')).toBe(true);
    });

    it('takes target mappings over SHA-256 identities and keeps the target document', async () => {
        const first = await importGanttMspdi(utf8(sample), options);
        if (!first.ok) throw new Error('import');
        const project = first.value.idMap.find((e) => e.entity === 'project')!;
        const second = await importGanttMspdi(utf8(sample), { ...options, target: { documentId: 'existing-doc', externalIds: [{ ...project, localId: 'delivery' }] } });
        expect(second.ok && second.value.model.projects[0]!.id).toBe('delivery');
        expect(second.ok && second.value.model.id).toBe('existing-doc');
        expect(first.value.model.projects[0]!.id).not.toBe('delivery');
        expect(first.value.model.projects[0]!.id).toMatch(/^project-[0-9a-f]{20}$/);
        const again = await importGanttMspdi(utf8(sample), options);
        expect(again.ok && again.value.model.tasks.map((t) => t.id)).toEqual(first.value.model.tasks.map((t) => t.id));
    });

    it('requires the profile, zone and date policy, and rejects MPP, DTDs, bad versions and namespaces', async () => {
        expect((await importGanttMspdi(utf8(sample), { ...options, profile: 'x' as never })).ok).toBe(false);
        const zone = await importGanttMspdi(utf8(sample), { ...options, sourceZone: 'Mars/Base' });
        expect(!zone.ok && zone.diagnostics[0]!.code).toBe('mspdi-source-zone');
        const policy = await importGanttMspdi(utf8(sample), { ...options, datePolicy: 'utc' as never });
        expect(!policy.ok && policy.diagnostics[0]!.code).toBe('mspdi-date-policy');
        const mpp = await importGanttMspdi(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0]), options);
        expect(!mpp.ok && mpp.diagnostics[0]!.code).toBe('format-unsupported');
        expect(!mpp.ok && mpp.reason).toBe('unsupported');
        const dtd = await importGanttMspdi(utf8('<!DOCTYPE Project [<!ENTITY x SYSTEM "file:///etc/passwd">]>' + sample), options);
        expect(!dtd.ok && dtd.diagnostics[0]!.code).toBe('xml-dtd');
        const version13 = await importGanttMspdi(utf8(sample.replace('<SaveVersion>12', '<SaveVersion>13')), options);
        expect(!version13.ok && version13.diagnostics[0]!.code).toBe('mspdi-version-unknown');
        const noVersion = await importGanttMspdi(utf8(sample.replace('<SaveVersion>12</SaveVersion>', '')), options);
        expect(!noVersion.ok && noVersion.diagnostics[0]!.code).toBe('mspdi-version-missing');
        const later = await importGanttMspdi(utf8(sample.replace('<SaveVersion>12', '<SaveVersion>17')), options);
        expect(later.ok && later.value.losses.some((l) => l.id === 'converted:mspdi-version-later')).toBe(true);
        const legacy = await importGanttMspdi(utf8(sample.replace('/project/2007"', '/project"')), options);
        expect(legacy.ok && legacy.value.losses.some((l) => l.id === 'converted:mspdi-legacy-namespace')).toBe(true);
        const other = await importGanttMspdi(utf8(sample.replace('http://schemas.microsoft.com/project/2007', 'http://example.com')), options);
        expect(!other.ok && other.diagnostics[0]!.code).toBe('format-unsupported');
        const currency = await importGanttMspdi(utf8(sample.replace('<CurrencyCode>USD</CurrencyCode>', '')), options);
        expect(!currency.ok && currency.diagnostics[0]!.code).toBe('mspdi-currency-missing');
        const bad = await importGanttMspdi(new Uint8Array([0x3c, 0xff, 0xfe]), options);
        expect(!bad.ok && bad.diagnostics[0]!.code).toBe('mspdi-encoding');
    });

    it('reports ambiguous and nonexistent project-local times with the field they came from', async () => {
        const gap = await importGanttMspdi(utf8(sample.replace('2026-11-17T08:00:00</ManualStart>', '2026-03-29T02:30:00</ManualStart>')), { ...options, sourceZone: 'Europe/Madrid' });
        expect(!gap.ok && gap.diagnostics[0]!.code).toBe('mspdi-date-invalid');
        expect(!gap.ok && gap.diagnostics[0]!.message).toContain('does not exist');
        const ambiguous = await importGanttMspdi(utf8(sample.replace('2026-11-17T08:00:00</ManualStart>', '2026-10-25T02:30:00</ManualStart>')), { ...options, sourceZone: 'Europe/Madrid' });
        expect(!ambiguous.ok && ambiguous.diagnostics[0]!.message).toContain('ambiguous');
    });

    it('reads DurationFormat (elapsed), IgnoreResourceCalendar and rejects unknown formats', async () => {
        const marked = sample.replace('<Name>Manual inspection</Name>', '<Name>Manual inspection</Name><DurationFormat>8</DurationFormat><IgnoreResourceCalendar>1</IgnoreResourceCalendar>');
        const result = await importGanttMspdi(utf8(marked), options);
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        const inspect = result.value.model.tasks[2]!;
        expect(inspect.duration?.basis).toBe('elapsed');
        expect(inspect.resourceCalendars).toBe('bypass');
        const bad = await importGanttMspdi(utf8(sample.replace('<Name>Manual inspection</Name>', '<Name>Manual inspection</Name><DurationFormat>99</DurationFormat>')), options);
        expect(bad.ok).toBe(false);
    });

    it('blocks unknown mode and active flags, and cross-project links, and these cannot be waived', async () => {
        const result = await importGanttMspdi(utf8(sample.replace('<Manual>1</Manual>', '<Manual>2</Manual>')), options);
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        const blocked = result.value.losses.filter((l) => l.disposition === 'blocked');
        expect(blocked).toHaveLength(1);
        expect(result.value.toCommands({ acceptedLossIds: result.value.losses.map((l) => l.id) }).ok).toBe(false);
        const cross = await importGanttMspdi(utf8(sample.replace('<PredecessorUID>11</PredecessorUID>', '<PredecessorUID>11</PredecessorUID><CrossProject>1</CrossProject>')), options);
        expect(cross.ok && cross.value.losses.some((l) => l.id.startsWith('blocked:mspdi-cross-project'))).toBe(true);
        expect(cross.ok && cross.value.model.dependencies).toHaveLength(0);
    });

    it('requires review of nonexact losses before toCommands, then returns one replace-document command', async () => {
        const result = await importGanttMspdi(utf8(sample), options);
        if (!result.ok) throw new Error('import');
        const pending = result.value.toCommands({ acceptedLossIds: [] });
        expect(pending.ok).toBe(false);
        const accepted = result.value.toCommands({ acceptedLossIds: result.value.losses.map((l) => l.id) });
        expect(accepted.ok && accepted.value).toHaveLength(1);
        expect(accepted.ok && accepted.value[0]!.kind).toBe('replace-document');
    });

    it('honours cancellation, size limits and progress', async () => {
        const controller = new AbortController();
        controller.abort();
        const cancelled = await importGanttMspdi(utf8(sample), { ...options, signal: controller.signal });
        expect(!cancelled.ok && cancelled.reason).toBe('cancelled');
        const big = await importGanttMspdi(utf8(sample), { ...options, maxSourceBytes: 50 });
        expect(!big.ok && big.diagnostics[0]!.code).toBe('limit-exceeded');
        const stages: string[] = [];
        await importGanttMspdi(utf8(sample), { ...options, onProgress: (p) => stages.push(p.stage) });
        expect(stages.length).toBeGreaterThan(0);
        const deadline = await importGanttMspdi(utf8(sample), { ...options, deadlineMs: -1 });
        expect(!deadline.ok && deadline.diagnostics[0]!.code).toBe('invalid-limit');
    });

    it('keeps unmapped extended attributes out and maps declared custom fields', async () => {
        const withField = sample.replace('<Duration>PT8H</Duration><Work>', '<ExtendedAttribute><FieldID>188743731</FieldID><Value>A-7</Value></ExtendedAttribute><Duration>PT8H</Duration><Work>');
        const field = { id: 'site-code', name: 'code', namespace: 'site', owner: 'task' as const, required: false, valueType: 'text' as const };
        const mapped = await importGanttMspdi(utf8(withField), { ...options, fields: [{ fieldId: '188743731', field }] });
        expect(mapped.ok && mapped.value.model.tasks[1]!.data).toEqual({ 'site:code': 'A-7' });
        const unmapped = await importGanttMspdi(utf8(withField), options);
        expect(unmapped.ok && unmapped.value.losses.some((l) => l.id === 'omitted:mspdi-custom-field:188743731')).toBe(true);
    });
});

describe('exportGanttMspdi', () => {
    const model = fixtureModel();
    const exportOptions = { profile: GANTT_MSPDI_PROFILE, sourceZone: 'UTC', datePolicy: 'project-local' as const, baselineSlots: [] };

    async function accepted(extra: Partial<typeof exportOptions> = {}) {
        const first = await exportGanttMspdi(snapshotOf(model), { ...exportOptions, ...extra });
        const ids = first.ok ? [] : first.diagnostics.filter((d) => d.code === 'loss-review-required').map((d) => d.recoveries[0]!.id);
        return { first, ids };
    }

    it('lists losses first (id prefix = disposition), then writes the profile after acceptance', async () => {
        const { first, ids } = await accepted();
        expect(first.ok).toBe(false);
        expect(ids.every((id) => /^(converted|omitted|opaque|blocked):/.test(id))).toBe(true);
        expect(ids).toContain('converted:mspdi-identities');
        const result = await exportGanttMspdi(snapshotOf(model), { ...exportOptions, acceptedLossIds: ids });
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        const xml = new TextDecoder().decode(result.value.bytes);
        expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?><Project xmlns="http://schemas.microsoft.com/project/2007">')).toBe(true);
        expect(xml).toContain('<SaveVersion>12</SaveVersion>');
        expect(xml).toContain('<CurrencyCode>USD</CurrencyCode>');
        expect(xml).toContain('<MinutesPerDay>480</MinutesPerDay><MinutesPerWeek>2400</MinutesPerWeek>');
        expect(xml).toContain('<Duration>PT8H0M0S</Duration>');
        expect(xml).toContain('<PredecessorLink><PredecessorUID>1</PredecessorUID><Type>1</Type><CrossProject>0</CrossProject><LinkLag>0</LinkLag><LagFormat>7</LagFormat></PredecessorLink>');
        expect(xml).toContain('<Manual>1</Manual><ManualStart>2026-11-17T08:00:00</ManualStart>');
        expect(xml).toContain('<Name>=Phase, &quot;one&quot;</Name>');
        expect(xml).not.toContain('OutlineNumber');
        expect(xml).toContain('<DurationFormat>7</DurationFormat>');
        expect(xml).toContain('<DefaultTaskType>');
        expect(xml).toContain('<CurrencyDigits>2</CurrencyDigits>');
        expect(result.value.mediaType).toBe('application/xml');
        expect(result.value.filename).toBe('Field-delivery.xml');
    });

    it('round-trips through import (same tasks, durations, dependencies, calendars)', async () => {
        const { ids } = await accepted();
        const result = await exportGanttMspdi(snapshotOf(model), { ...exportOptions, acceptedLossIds: ids });
        if (!result.ok) throw new Error('export');
        const back = await importGanttMspdi(result.value.bytes, { ...options, sourceId: 'round-trip' });
        expect(back.ok).toBe(true);
        if (!back.ok) return;
        expect(back.value.model.tasks.map((t) => [t.name, t.kind, t.parentId === null])).toEqual(model.tasks.map((t) => [t.name, t.kind, t.parentId === null]));
        expect(back.value.model.tasks.find((t) => t.name === 'Build on site')!.duration).toMatchObject({ value: '28800' });
        expect(back.value.model.tasks.find((t) => t.name === 'Build on site')!.completion).toEqual({ physical: '0.25' });
        expect(back.value.model.dependencies).toHaveLength(1);
        expect(back.value.model.calendars[0]!.week.map((w) => w.shifts.length > 0)).toEqual([true, true, true, true, true, false, false]);
        expect(back.value.model.assignments).toHaveLength(1);
        expect(back.value.model.resources[0]).toMatchObject({ name: 'Site team', kind: 'work', capacity: { defaultUnits: '1' } });
    });

    it('validates the options: profile, zone, policy and baseline slots', async () => {
        const s = snapshotOf(model);
        expect((await exportGanttMspdi(s, { ...exportOptions, profile: 'x' as never })).ok).toBe(false);
        const zone = await exportGanttMspdi(s, { ...exportOptions, sourceZone: 'Nope/Zone' });
        expect(!zone.ok && zone.diagnostics[0]!.code).toBe('mspdi-source-zone');
        const policy = await exportGanttMspdi(s, { ...exportOptions, datePolicy: 'utc' as never });
        expect(!policy.ok && policy.diagnostics[0]!.code).toBe('mspdi-date-policy');
        const slot = await exportGanttMspdi(s, { ...exportOptions, baselineSlots: [{ baselineId: 'missing', slot: 0 }] });
        expect(!slot.ok && slot.diagnostics[0]!.code).toBe('mspdi-baseline-slots');
        const range = await exportGanttMspdi(s, { ...exportOptions, baselineSlots: [{ baselineId: 'a', slot: 11 }] });
        expect(!range.ok && range.diagnostics[0]!.code).toBe('mspdi-baseline-slots');
    });

    it('writes dates as project-local time in the source zone', async () => {
        const { ids } = await accepted({ sourceZone: 'Europe/Madrid' });
        expect(ids).toContain('converted:mspdi-source-zone');
        const result = await exportGanttMspdi(snapshotOf(model), { ...exportOptions, sourceZone: 'Europe/Madrid', acceptedLossIds: ids });
        expect(result.ok && new TextDecoder().decode(result.value.bytes)).toContain('<ManualStart>2026-11-17T09:00:00</ManualStart>');
    });
    it('writes baseline slots, lead (negative) lags and dated calendar exceptions', async () => {
        const input = fixtureInput() as unknown as Record<string, unknown> & { calendars: Record<string, unknown>[]; dependencies: Record<string, unknown>[] };
        const withExtras = {
            ...input,
            baselines: [
                {
                    id: 'plan-a',
                    name: 'Plan A',
                    capturedAt: '2026-11-01T00:00:00Z',
                    context: { documentId: 'fixture-plan', editRevision: 0, editVersion: 1, settingsRevision: 0 },
                    tasks: [{ task: { projectId: 'delivery', taskId: 'build' }, start: '2026-11-16T08:00:00Z', finish: '2026-11-16T17:00:00Z', duration: { basis: 'working', unit: 'second', value: '28800' }, segments: [] }],
                    assignments: [],
                    calendars: [],
                    costs: [],
                    projectSettings: []
                }
            ],
            calendars: [{ ...input.calendars[0], overrides: [{ id: 'holiday', name: 'Holiday', priority: 1, rule: { kind: 'dates', start: '2026-11-20', end: '2026-11-20' }, shifts: [] }] }],
            dependencies: [{ ...input.dependencies[0], lag: { kind: 'duration', value: { value: 1, unit: 'hour' }, sign: -1, calendar: { kind: 'successor' } } }]
        };
        const created = createGanttModel(withExtras as unknown as GanttModelInput);
        if (!created.ok) throw new Error(created.diagnostics.map((d) => d.message).join('\n'));
        const snapshot = snapshotOf(created.value);
        const settings = { ...exportOptions, baselineSlots: [{ baselineId: 'plan-a', slot: 3 }] };
        const first = await exportGanttMspdi(snapshot, settings);
        const ids = first.ok ? [] : first.diagnostics.filter((d) => d.code === 'loss-review-required').map((d) => d.recoveries[0]!.id);
        const result = await exportGanttMspdi(snapshot, { ...settings, acceptedLossIds: ids });
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        const xml = new TextDecoder().decode(result.value.bytes);
        expect(xml).toContain('<Baseline><Number>3</Number>');
        expect(xml).toContain('<LinkLag>-600</LinkLag>');
        expect(xml).toMatch(/<WeekDay><DayType>0<\/DayType><DayWorking>0<\/DayWorking><TimePeriod><FromDate>2026-11-20T00:00:00<\/FromDate><ToDate>2026-11-20T23:59:00<\/ToDate>/);
        // It reads back: the lead lag, the baseline slot and the exception.
        const back = await importGanttMspdi(result.value.bytes, { ...options, sourceId: 'extras' });
        expect(back.ok).toBe(true);
        if (!back.ok) return;
        expect(back.value.model.dependencies[0]!.lag).toMatchObject({ sign: -1 });
        expect(back.value.model.baselines).toHaveLength(1);
        expect(back.value.model.calendars[0]!.overrides).toHaveLength(1);
        expect(back.value.model.calendars[0]!.overrides[0]!.rule).toMatchObject({ kind: 'dates', start: '2026-11-20', end: '2026-11-20' });
    });
});
