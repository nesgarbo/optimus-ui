import { describe, expect, it } from 'vitest';
import type { GanttModel, GanttModelInput } from '@openng/optimus-ui/types/gantt';
import { buildModel, createGanttModel, deserializeGanttModel, inspectGanttDocument, isGanttId, serializeGanttModel } from './model';
import { deliveryPlan } from './testing/delivery-plan';

const base = (extra: Partial<GanttModelInput> = {}): GanttModelInput => ({
    id: 'plan',
    projects: [{ anchor: '2026-11-16T08:00:00Z', id: 'delivery', name: 'Delivery', zone: 'UTC' }],
    ...extra
});

const created = (input: GanttModelInput): GanttModel => {
    const result = createGanttModel(input);
    if (!result.ok) throw new Error(result.diagnostics.map(({ message }) => message).join('\n'));
    return result.value;
};

const onCalendar = (calendars: object[]): GanttModelInput => ({ calendars: calendars as never, id: 'plan', projects: [{ anchor: '2026-11-16T08:00:00Z', calendarId: 'c', id: 'delivery', name: 'Delivery', zone: 'UTC' }] });

const codes = (input: GanttModelInput): string[] => {
    const result = createGanttModel(input);
    return result.ok ? [] : result.diagnostics.map(({ code }) => code);
};

describe('createGanttModel', () => {
    it('materializes the first-plan model (Design, one working day) and its defaults', () => {
        const model = created(base({ tasks: [{ id: 'design', name: 'Design', duration: { value: 1, unit: 'day' } }] }));
        expect(model.schemaVersion).toEqual({ major: 1, minor: 0 });
        expect(model.editVersion).toBe(1);
        expect(model.editRevision).toBe(0);
        expect(model.settingsRevision).toBe(0);
        const [project] = model.projects;
        expect(project.direction).toBe('forward');
        expect(project.settings).toMatchObject({
            defaultTaskMode: 'auto',
            defaultEffortMode: 'fixed-duration',
            participation: 'independent',
            resourceCalendars: 'intersect',
            lagCalendar: 'successor',
            hoursPerDay: '8',
            hoursPerWeek: '40',
            physicalRollup: 'duration-weighted',
            timezoneRules: { provider: 'host-intl', version: 'host-unspecified', pinned: false }
        });
        const [task] = model.tasks;
        expect(task).toMatchObject({ active: true, constraint: { kind: 'asap' }, effortMode: 'fixed-duration', kind: 'task', mode: 'auto', order: 0, parentId: null, placement: 'scheduled', priority: 500, projectId: 'delivery', segments: [] });
        expect(task.duration).toEqual({ basis: 'working', unit: 'second', value: '28800' });
        expect(model.calendars).toHaveLength(1);
        expect(project.calendarId).toBe(model.calendars[0].id);
    });
    it('materializes omitted IDs once and never replaces explicit ones', () => {
        const model = created(base({ tasks: [{ name: 'A' }, { id: 'explicit', name: 'B' }, { name: 'C' }] }));
        expect(model.tasks[1].id).toBe('explicit');
        expect(isGanttId(model.tasks[0].id)).toBe(true);
        expect(new Set(model.tasks.map(({ id }) => id)).size).toBe(3);
        expect(model.tasks.map(({ order }) => order)).toEqual([0, 1, 2]);
        expect(isGanttId(created({ projects: base().projects }).id)).toBe(true);
    });
    it('treats an optional field set to undefined as omitted', () => {
        const model = created(base({ tasks: [{ id: 'a', name: 'A', mode: undefined, priority: undefined, duration: undefined }] }));
        expect(model.tasks[0].mode).toBe('auto');
        expect(model.tasks[0].priority).toBe(500);
        expect('duration' in model.tasks[0]).toBe(false);
    });
    it('normalizes durations and work exactly to decimal seconds with the project conversions', () => {
        const model = created({
            id: 'plan',
            projects: [{ anchor: '2026-11-16T08:00:00Z', id: 'p', name: 'P', settings: { hoursPerDay: '6', hoursPerWeek: '30' }, zone: 'UTC' }],
            tasks: [
                { id: 'a', name: 'A', duration: { value: 1, unit: 'day' }, work: { value: 2, unit: 'day' } },
                { id: 'b', name: 'B', duration: { value: '0.5', unit: 'hour', basis: 'elapsed' } },
                { id: 'c', name: 'C', duration: { value: 1, unit: 'week', basis: 'elapsed' } }
            ]
        });
        expect(model.tasks[0].duration).toEqual({ basis: 'working', unit: 'second', value: '21600' });
        expect(model.tasks[0].work).toEqual({ unit: 'second', value: '43200' });
        expect(model.tasks[1].duration).toEqual({ basis: 'elapsed', unit: 'second', value: '1800' });
        expect(model.tasks[2].duration?.value).toBe('604800');
    });
    it('gives a milestone a zero working duration and checks it', () => {
        const model = created(base({ tasks: [{ id: 'm', kind: 'milestone', name: 'Ship' }] }));
        expect(model.tasks[0].duration).toEqual({ basis: 'working', unit: 'second', value: '0' });
        expect(codes(base({ tasks: [{ id: 'm', kind: 'milestone', name: 'Ship', duration: { value: 1, unit: 'hour' } }] }))).toEqual(['invalid-input']);
    });
    it('keeps authored data keys through declared custom fields and rejects the rest', () => {
        const field = { id: 'site', name: 'site', namespace: 'biz', owner: 'task' as const, required: false, valueType: 'text' as const };
        expect(created(base({ customFields: [field], tasks: [{ id: 'a', name: 'A', data: { 'biz:site': 'Porto' } }] })).tasks[0].data).toEqual({ 'biz:site': 'Porto' });
        expect(codes(base({ tasks: [{ id: 'a', name: 'A', data: { 'biz:site': 'Porto' } }] }))).toContain('unknown-custom-field');
        expect(codes(base({ customFields: [field], tasks: [{ id: 'a', name: 'A', data: { 'biz:site': 4 as never } }] }))).toContain('invalid-input');
        expect(codes(base({ customFields: [{ ...field, required: true }], tasks: [{ id: 'a', name: 'A' }] }))).toContain('custom-field-required');
    });
    it('validates ranges, references and enums', () => {
        expect(codes({ projects: [] })).toContain('invalid-input');
        expect(codes({ projects: [{ anchor: '2026-11-16T08:00:00Z', id: 'p', name: 'P', zone: 'Mars/Base' }] })).toContain('invalid-zone');
        expect(codes({ projects: [{ anchor: '2026-11-16T08:00:00', id: 'p', name: 'P', zone: 'UTC' }] })).toContain('invalid-input');
        expect(codes(base({ tasks: [{ id: 'a', name: 'A', mode: 'maybe' as never }] }))).toContain('invalid-input');
        expect(codes(base({ tasks: [{ id: 'a', name: 'A', projectId: 'ghost' }] }))).toContain('invalid-reference');
        expect(
            codes(
                base({
                    tasks: [
                        { id: 'a', name: 'A' },
                        { id: 'a', name: 'B' }
                    ]
                })
            )
        ).toContain('duplicate-id');
        expect(codes(base({ tasks: [{ id: '', name: 'A' }] }))).toContain('invalid-id');
        expect(codes(base({ tasks: [{ id: 'a', name: 'A', duration: { value: Number.MAX_SAFE_INTEGER + 2, unit: 'second' } }] }))).toContain('invalid-input');
        expect(codes(base({ tasks: [{ id: 'a', name: 'A', completion: { physical: '1.5' } }] }))).toContain('invalid-input');
    });
    it('states the date-order error with its documented message and path', () => {
        const result = createGanttModel(base({ tasks: [{ id: 'a', name: 'A', mode: 'manual', start: '2026-11-17T09:00:00Z', finish: '2026-11-16T09:00:00Z' }] }));
        expect(result.ok).toBe(false);
        expect(result.diagnostics[0]).toMatchObject({ code: 'invalid-input', message: 'The task finish cannot precede its start.', path: '$.dates' });
    });
    it('checks the outline: parents are summaries in the same project, no cycles, distinct sibling orders', () => {
        const tasks = (list: GanttModelInput['tasks']) => base({ tasks: list });
        expect(
            codes(
                tasks([
                    { id: 's', kind: 'summary', name: 'S' },
                    { id: 'a', name: 'A', parentId: 's' }
                ])
            )
        ).toEqual([]);
        expect(
            codes(
                tasks([
                    { id: 'a', name: 'A' },
                    { id: 'b', name: 'B', parentId: 'a' }
                ])
            )
        ).toContain('invalid-parent-kind');
        expect(codes(tasks([{ id: 'b', name: 'B', parentId: 'ghost' }]))).toContain('invalid-reference');
        expect(
            codes(
                tasks([
                    { id: 's', kind: 'summary', name: 'S', parentId: 't' },
                    { id: 't', kind: 'summary', name: 'T', parentId: 's' }
                ])
            )
        ).toContain('hierarchy-cycle');
        expect(
            codes(
                tasks([
                    { id: 'a', name: 'A', order: 1 },
                    { id: 'b', name: 'B', order: 1 }
                ])
            )
        ).toContain('duplicate-order');
    });
    it('keeps materialized orders clear of explicit ones', () => {
        const model = created(
            base({
                tasks: [
                    { id: 'a', name: 'A', order: 0 },
                    { id: 'b', name: 'B' },
                    { id: 'c', name: 'C', order: 2 },
                    { id: 'd', name: 'D' }
                ]
            })
        );
        expect(model.tasks.map(({ order }) => order)).toEqual([0, 1, 2, 3]);
    });
    it('materializes dependencies with a zero successor-calendar working lag', () => {
        const model = created(
            base({
                tasks: [
                    { id: 'a', name: 'A' },
                    { id: 'b', name: 'B' }
                ],
                dependencies: [
                    {
                        id: 'l',
                        projectId: 'delivery',
                        from: { projectId: 'delivery', taskId: 'a' },
                        to: { projectId: 'delivery', taskId: 'b' },
                        type: 'FS',
                        lag: { kind: 'duration', sign: 1, value: { value: 1, unit: 'hour' }, calendar: { kind: 'successor' } }
                    }
                ]
            })
        );
        expect(model.dependencies[0].lag).toEqual({ calendar: { kind: 'successor' }, kind: 'duration', sign: 1, value: { basis: 'working', unit: 'second', value: '3600' } });
    });
    it('rejects self links, unknown tasks and bad lags', () => {
        const link = (from: string, to: string, lag?: unknown) =>
            base({
                tasks: [
                    { id: 'a', name: 'A' },
                    { id: 'b', name: 'B' }
                ],
                dependencies: [{ id: 'l', projectId: 'delivery', from: { projectId: 'delivery', taskId: from }, to: { projectId: 'delivery', taskId: to }, type: 'FS', lag: lag as never }]
            });
        expect(codes(link('a', 'a'))).toContain('dependency-self-link');
        expect(codes(link('a', 'ghost'))).toContain('invalid-reference');
        expect(codes(link('a', 'b', { kind: 'duration', sign: 2, value: { value: 1, unit: 'hour' }, calendar: { kind: 'successor' } }))).toContain('invalid-input');
        expect(codes(link('a', 'b', { kind: 'ratio', basis: 'predecessor-working-duration', ratio: '-0.5', calendar: { kind: 'project' } }))).toEqual([]);
        expect(codes(link('a', 'b', { kind: 'duration', sign: 1, value: { value: 1, unit: 'hour' }, calendar: { kind: 'named', calendarId: 'nope' } }))).toContain('invalid-input');
    });
    it('validates assignments against tasks and resources', () => {
        const input = (assignment: Record<string, unknown>) =>
            base({
                resources: [{ id: 'ada', kind: 'work', name: 'Ada', scope: { kind: 'project', projectId: 'delivery' } }],
                tasks: [{ id: 'a', name: 'A' }],
                assignments: [{ id: 'x', projectId: 'delivery', task: { projectId: 'delivery', taskId: 'a' }, resource: { scope: 'project', projectId: 'delivery', resourceId: 'ada' }, ...assignment } as never]
            });
        const model = created(input({}));
        expect(model.assignments[0]).toMatchObject({ contour: { kind: 'flat' }, kind: 'work', participation: 'driving', units: '1' });
        expect(model.resources[0].capacity).toEqual({ defaultUnits: '1', periods: [] });
        expect(codes(input({ resource: { scope: 'document', resourceId: 'ada' } }))).toContain('invalid-reference');
        expect(codes(input({ units: '-1' }))).toContain('invalid-input');
        expect(
            codes(
                input({
                    contour: {
                        kind: 'units',
                        periods: [
                            { range: { start: '2026-11-16T09:00:00Z', end: '2026-11-16T12:00:00Z' }, units: '1' },
                            { range: { start: '2026-11-16T11:00:00Z', end: '2026-11-16T13:00:00Z' }, units: '1' }
                        ]
                    }
                })
            )
        ).toContain('invalid-input');
    });
    it('rejects calendars with a cycle, a bad shift or equal-priority overlapping overrides', () => {
        const shift = { start: '09:00:00', end: '17:00:00', endDay: 0 as const };
        const calendar = (extra: object) => onCalendar([{ id: 'c', name: 'C', zone: 'UTC', week: [{ day: 1, shifts: [shift] }], ...extra }]);
        expect(codes(calendar({}))).toEqual([]);
        expect(codes(calendar({ week: [{ day: 1, shifts: [{ start: '17:00:00', end: '09:00:00', endDay: 0 }] }] }))).toContain('invalid-input');
        expect(codes(calendar({ week: [{ day: 1, shifts: [shift, { start: '16:00:00', end: '18:00:00', endDay: 0 }] }] }))).toContain('invalid-input');
        expect(
            codes(
                calendar({
                    week: [
                        { day: 1, shifts: [] },
                        { day: 1, shifts: [] }
                    ]
                })
            )
        ).toContain('invalid-input');
        expect(codes(calendar({ baseId: 'c' }))).toContain('calendar-cycle');
        expect(codes(calendar({ baseId: 'nope' }))).toContain('invalid-reference');
        const overrides = (a: number, b: number) => [
            { id: 'one', priority: a, reason: 'x', rule: { kind: 'dates', start: '2026-11-16', end: '2026-11-16' }, shifts: [] },
            { id: 'two', priority: b, reason: 'y', rule: { kind: 'dates', start: '2026-11-16', end: '2026-11-20' }, shifts: [shift] }
        ];
        expect(codes(calendar({ overrides: overrides(10, 5) }))).toEqual([]);
        expect(codes(calendar({ overrides: overrides(10, 10) }))).toEqual(['calendar-overlap']);
        expect(codes(calendar({ overrides: [{ id: 'bad', priority: 1, reason: '', rule: { kind: 'dates', start: '2026-02-30', end: '2026-03-01' }, shifts: [] }] }))).toContain('invalid-input');
    });
    it('accepts an overnight shift of up to 24 hours', () => {
        expect(codes(onCalendar([{ id: 'c', name: 'C', zone: 'UTC', week: [{ day: 1, shifts: [{ start: '22:00:00', end: '06:00:00', endDay: 1 }] }] }]))).toEqual([]);
        expect(codes(onCalendar([{ id: 'c', name: 'C', zone: 'UTC', week: [{ day: 1, shifts: [{ start: '08:00:00', end: '09:00:00', endDay: 1 }] }] }]))).toContain('invalid-input');
    });
    it('freezes the model it returns', () => {
        const model = created(base({ tasks: [{ id: 'a', name: 'A' }] }));
        expect(Object.isFrozen(model)).toBe(true);
        expect(Object.isFrozen(model.tasks[0])).toBe(true);
    });
});

describe('canonical model (the Setup page deliveryPlan)', () => {
    it('is accepted unchanged: every record keeps its identity', () => {
        const built = buildModel(deliveryPlan, { materialize: false });
        expect(built.diagnostics).toEqual([]);
        const model = built.model!;
        expect(model.tasks).toHaveLength(4);
        expect(model.tasks[0]).toBe(deliveryPlan.tasks[0]);
        expect(model.dependencies[1]).toBe(deliveryPlan.dependencies[1]);
        expect(model.assignments[0]).toBe(deliveryPlan.assignments[0]);
        expect(model.calendars[0]).toBe(deliveryPlan.calendars[0]);
    });
    it('createGanttModel also accepts it and preserves explicit values', () => {
        const model = created(structuredClone(deliveryPlan) as never);
        expect(model.id).toBe('delivery-2026');
        expect(model.projects[0].settings.horizon).toEqual({ end: '2027-01-01T00:00:00Z', start: '2026-11-01T00:00:00Z' });
        expect(model.tasks[1].duration).toEqual({ basis: 'working', unit: 'second', value: '28800' });
        expect(model.tasks[3].priority).toBe(500);
        expect(model.tasks[3].order).toBe(2);
    });
    it('rejects an edit that breaks a reference', () => {
        const broken = structuredClone(deliveryPlan);
        broken.dependencies[0].to = { projectId: 'release', taskId: 'ghost' };
        const result = buildModel(broken, { materialize: false });
        expect(result.model).toBeNull();
        expect(result.diagnostics[0].code).toBe('invalid-reference');
    });
});

describe('native JSON', () => {
    it('round-trips the model byte-for-byte and deterministically', () => {
        const model = created(structuredClone(deliveryPlan) as never);
        const first = serializeGanttModel(model);
        expect(first.ok).toBe(true);
        const text = (first as { value: string }).value;
        const loaded = deserializeGanttModel(text);
        expect(loaded.ok).toBe(true);
        expect(serializeGanttModel((loaded as { value: GanttModel }).value)).toEqual({ diagnostics: [], ok: true, value: text });
        expect(Object.keys(JSON.parse(text)).slice(0, 6)).toEqual(['schemaVersion', 'editVersion', 'id', 'name', 'editRevision', 'settingsRevision']);
    });
    it('orders the same content identically regardless of key order', () => {
        const a = serializeGanttModel(created(base({ tasks: [{ id: 'a', name: 'A', duration: { value: 1, unit: 'hour' } }] })));
        const b = serializeGanttModel(created({ tasks: [{ duration: { unit: 'hour', value: 1 }, name: 'A', id: 'a' }], projects: base().projects, id: 'plan', calendars: undefined }));
        expect(a).toEqual(b);
    });
    it('keeps exact quantities and typed readiness fields', () => {
        const model = created(base({ tasks: [{ id: 'a', name: 'A', duration: { value: '0.000000001', unit: 'second' } }], currency: { currency: 'EUR', fractionDigits: 2, roundAt: 'line', rounding: 'half-even' } }));
        const loaded = deserializeGanttModel((serializeGanttModel(model) as { value: string }).value);
        expect(loaded.ok && loaded.value.tasks[0].duration?.value).toBe('0.000000001');
        expect(loaded.ok && loaded.value.currency).toEqual({ currency: 'EUR', fractionDigits: 2, roundAt: 'line', rounding: 'half-even' });
    });
    it('rejects malformed JSON, oversize documents and unsupported schemas atomically', () => {
        expect(deserializeGanttModel('{').ok).toBe(false);
        expect(deserializeGanttModel('{').diagnostics[0].code).toBe('source-invalid');
        expect(deserializeGanttModel('{"a":1}', { maxBytes: 3 }).diagnostics[0].code).toBe('limit-exceeded');
        expect(deserializeGanttModel('[[[[[[1]]]]]]', { maxDepth: 3 }).diagnostics[0].code).toBe('limit-exceeded');
        const future = deserializeGanttModel(JSON.stringify({ ...deliveryPlan, schemaVersion: { major: 2, minor: 0 } }));
        expect(future).toMatchObject({ ok: false, reason: 'unsupported' });
        const broken = deserializeGanttModel(
            JSON.stringify({
                ...deliveryPlan,
                tasks: [
                    { id: 'x', projectId: 'release', name: 'X', kind: 'task', parentId: 'ghost', order: 0, active: true, placement: 'scheduled', mode: 'auto', effortMode: 'fixed-duration', constraint: { kind: 'asap' }, priority: 500, segments: [] }
                ],
                dependencies: [],
                assignments: []
            })
        );
        expect(broken.ok).toBe(false);
    });
    it('inspects a document it cannot edit and keeps its bytes', () => {
        const text = JSON.stringify({ schemaVersion: { major: 2, minor: 3 }, id: 'future', name: 'Future plan', projects: [{}], tasks: [{}, {}] });
        const result = inspectGanttDocument(text);
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        expect(result.value).toMatchObject({ detectedVersion: { major: 2, minor: 3 }, editable: false, summary: { id: 'future', name: 'Future plan', projectCount: 1, taskCount: 2 } });
        expect(new TextDecoder().decode(result.value.sourceBytes)).toBe(text);
        expect(result.value.diagnostics[0].code).toBe('unsupported-schema');
        expect(inspectGanttDocument('nope').ok).toBe(false);
    });
});
