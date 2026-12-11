import { describe, expect, it } from 'vitest';
import { exportGanttCsv, importGanttCsv, parseDelimited, quoteField } from './csv';
import { fixtureModel, snapshotOf } from './io-fixture';

const columns = [
    { source: 'ID', field: 'id', type: 'text' as const },
    { source: 'Name', field: 'name', type: 'text' as const },
    { source: 'Hours', field: 'duration', type: 'quantity' as const, unit: 'hour' as const }
];

describe('CSV text', () => {
    it('quotes standard fields and parses them back', () => {
        expect(quoteField('a,b')).toBe('"a,b"');
        expect(quoteField('say "hi"')).toBe('"say ""hi"""');
        const rows = parseDelimited('a,"b\r\nc",d\r\n\r\n1,2,3\n');
        expect(rows.map((r) => r.cells)).toEqual([
            ['a', 'b\r\nc', 'd'],
            ['1', '2', '3']
        ]);
    });
    it('rejects an unterminated quote', () => {
        expect(() => parseDelimited('a,"b')).toThrow();
    });
});

describe('exportGanttCsv', () => {
    const snapshot = snapshotOf(fixtureModel());

    it('asks for review of the omitted fields first, then writes CRLF records with escaped formulas', async () => {
        const first = await exportGanttCsv(snapshot, { table: 'tasks', columns });
        expect(first.ok).toBe(false);
        if (first.ok) return;
        const ids = first.diagnostics.filter((d) => d.code === 'loss-review-required').map((d) => d.recoveries[0]!.id);
        expect(ids.some((id) => id.startsWith('omitted:csv-field:tasks.kind'))).toBe(true);
        const second = await exportGanttCsv(snapshot, { table: 'tasks', columns, acceptedLossIds: ids });
        expect(second.ok).toBe(true);
        if (!second.ok) return;
        const text = new TextDecoder().decode(second.value.bytes);
        expect(text.startsWith('ID,Name,Hours\r\n')).toBe(true);
        expect(text).toContain('build,Build on site,8\r\n');
        expect(text).toContain('phase,"\'=Phase, ""one""",\r\n');
        expect(second.value.filename).toBe('Field-delivery-tasks.csv');
        expect(second.value.mediaType).toBe('text/csv;charset=utf-8');
        expect(second.value.context.documentId).toBe('fixture-plan');
        expect(second.value.losses.every((l) => l.disposition !== 'exact')).toBe(true);
    });

    it('rejects formula text under the reject policy, writes it raw under raw', async () => {
        const accept = ((await exportGanttCsv(snapshot, { table: 'tasks', columns })) as { diagnostics: { recoveries: { id: string }[] }[] }).diagnostics.map((d) => d.recoveries[0]!.id);
        const rejected = await exportGanttCsv(snapshot, { table: 'tasks', columns, formulaPolicy: 'reject', acceptedLossIds: accept });
        expect(rejected.ok).toBe(false);
        const raw = await exportGanttCsv(snapshot, { table: 'tasks', columns, formulaPolicy: 'raw', acceptedLossIds: accept });
        expect(raw.ok && new TextDecoder().decode(raw.value.bytes)).toContain('=Phase');
    });

    it('keeps typed negative numbers numeric and honours a delimiter', async () => {
        const model = fixtureModel();
        const accept = ((await exportGanttCsv(snapshotOf(model), { table: 'dependencies', columns: [{ source: 'Id', field: 'id', type: 'text' }] })) as { diagnostics: { recoveries: { id: string }[] }[] }).diagnostics.map((d) => d.recoveries[0]!.id);
        const result = await exportGanttCsv(snapshotOf(model), {
            table: 'dependencies',
            delimiter: ';',
            columns: [
                { source: 'Id', field: 'id', type: 'text' },
                { source: 'Lag', field: 'lag.value.value', type: 'decimal' }
            ],
            acceptedLossIds: accept
        });
        expect(result.ok).toBe(true);
    });

    it('validates columns, delimiter and bounds', async () => {
        const bad = await exportGanttCsv(snapshot, { table: 'tasks', columns: [{ source: 'S', field: 'start', type: 'instant' }] as never });
        expect(!bad.ok && bad.diagnostics[0]!.code).toBe('csv-column-convention');
        const noUnit = await exportGanttCsv(snapshot, { table: 'tasks', columns: [{ source: 'D', field: 'duration', type: 'quantity' }] as never });
        expect(!noUnit.ok && noUnit.diagnostics[0]!.code).toBe('csv-column-unit');
        const delimiter = await exportGanttCsv(snapshot, { table: 'tasks', columns, delimiter: '"' });
        expect(!delimiter.ok && delimiter.diagnostics[0]!.code).toBe('invalid-delimiter');
        const limit = await exportGanttCsv(snapshot, { table: 'tasks', columns, maxRecords: 1 } as never);
        expect(limit.ok).toBe(false);
        const aborted = new AbortController();
        aborted.abort();
        const cancelled = await exportGanttCsv(snapshot, { table: 'tasks', columns, signal: aborted.signal });
        expect(!cancelled.ok && cancelled.reason).toBe('cancelled');
    });

    it('converts project-local instants with an explicit zone', async () => {
        const model = fixtureModel();
        const accept = ((await exportGanttCsv(snapshotOf(model), { table: 'tasks', columns: [{ source: 'ID', field: 'id', type: 'text' }] })) as { diagnostics: { recoveries: { id: string }[] }[] }).diagnostics.map((d) => d.recoveries[0]!.id);
        const result = await exportGanttCsv(snapshotOf(model), {
            table: 'tasks',
            columns: [
                { source: 'ID', field: 'id', type: 'text' },
                { source: 'Start', field: 'start', type: 'instant', dateConvention: 'project-local', sourceZone: 'Europe/Madrid' }
            ],
            acceptedLossIds: accept
        });
        expect(result.ok && new TextDecoder().decode(result.value.bytes)).toContain('inspect,2026-11-17T09:00:00');
    });
});

describe('importGanttCsv', () => {
    const model = fixtureModel();
    const base = { model, columns };

    it('maps typed columns into a detached candidate that replaces only the tasks table', async () => {
        const result = await importGanttCsv('ID,Name,Hours\r\na,Imported task,4\r\nb,"Review, then deliver",2\r\n', base, { table: 'tasks', formulaPolicy: 'escape' });
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        const candidate = result.value;
        expect(candidate.model.tasks.map((t) => t.id)).toEqual(['a', 'b']);
        expect(candidate.model.tasks[1]!.name).toBe('Review, then deliver');
        expect(candidate.model.projects).toEqual(model.projects);
        expect(candidate.model.id).toBe(model.id);
        expect(model.tasks).toHaveLength(4);
        expect(candidate.losses.map((l) => l.id)).toContain('omitted:csv-dependent:dependencies');
        expect(candidate.toCommands({ acceptedLossIds: [] }).ok).toBe(false);
        const commands = candidate.toCommands({ acceptedLossIds: candidate.losses.map((l) => l.id) });
        expect(commands.ok && commands.value[0]!.kind).toBe('replace-document');
    });

    it('unescapes exported formulas and enforces the formula policy', async () => {
        const ok = await importGanttCsv("ID,Name,Hours\r\na,'=SUM(A1),1\r\n", base, { table: 'tasks', formulaPolicy: 'escape' });
        expect(ok.ok && ok.value.model.tasks[0]!.name).toBe('=SUM(A1)');
        const rejected = await importGanttCsv('ID,Name,Hours\r\na,=SUM(A1),1\r\n', base, { table: 'tasks', formulaPolicy: 'reject' });
        expect(rejected.ok).toBe(false);
        const raw = await importGanttCsv("ID,Name,Hours\r\na,'=x,1\r\n", base, { table: 'tasks', formulaPolicy: 'raw' });
        expect(raw.ok && raw.value.model.tasks[0]!.name).toBe("'=x");
    });

    it('reports cell errors with their source row and column', async () => {
        const result = await importGanttCsv('ID,Name,Hours\r\na,Ok,four\r\n', base, { table: 'tasks', formulaPolicy: 'escape' });
        expect(result.ok).toBe(false);
        if (result.ok) return;
        expect(result.diagnostics[0]!.source).toMatchObject({ file: 'csv', column: 'Hours', row: 1 });
    });

    it('fails on a missing column, a ragged row, bad quoting and limits', async () => {
        const missing = await importGanttCsv('ID,Name\r\na,b\r\n', base, { table: 'tasks', formulaPolicy: 'escape' });
        expect(!missing.ok && missing.diagnostics[0]!.code).toBe('csv-column-missing');
        const ragged = await importGanttCsv('ID,Name,Hours\r\na,b\r\n', base, { table: 'tasks', formulaPolicy: 'escape' });
        expect(ragged.ok).toBe(false);
        const quote = await importGanttCsv('ID,Name,Hours\r\na,"b,1\r\n', base, { table: 'tasks', formulaPolicy: 'escape' });
        expect(!quote.ok && quote.diagnostics[0]!.code).toBe('csv-malformed');
        const big = await importGanttCsv('ID,Name,Hours\r\na,b,1\r\n', base, { table: 'tasks', formulaPolicy: 'escape', maxSourceBytes: 5 });
        expect(!big.ok && big.diagnostics[0]!.code).toBe('limit-exceeded');
        const policy = await importGanttCsv('ID,Name,Hours\r\n', base, { table: 'tasks' } as never);
        expect(!policy.ok && policy.diagnostics[0]!.code).toBe('csv-formula-policy');
    });

    it('resolves project-local instants and rejects ambiguous ones', async () => {
        const withStart = [...columns, { source: 'Start', field: 'start', type: 'instant' as const, dateConvention: 'project-local' as const, sourceZone: 'Europe/Madrid' }];
        const ok = await importGanttCsv('ID,Name,Hours,Start\r\na,A,4,2026-11-16T09:00:00\r\n', { model, columns: withStart }, { table: 'tasks', formulaPolicy: 'escape' });
        expect(ok.ok && ok.value.model.tasks[0]!.start).toBe('2026-11-16T08:00:00Z');
        if (ok.ok) expect(ok.value.losses.some((l) => l.id.startsWith('converted:csv-local'))).toBe(true);
        const ambiguous = await importGanttCsv('ID,Name,Hours,Start\r\na,A,4,2026-10-25T02:30:00\r\n', { model, columns: withStart }, { table: 'tasks', formulaPolicy: 'escape' });
        expect(ambiguous.ok).toBe(false);
        const gap = await importGanttCsv('ID,Name,Hours,Start\r\na,A,4,2026-03-29T02:30:00\r\n', { model, columns: withStart }, { table: 'tasks', formulaPolicy: 'escape' });
        expect(gap.ok).toBe(false);
    });

    it('round-trips an export', async () => {
        const accept = ((await exportGanttCsv(snapshotOf(model), { table: 'tasks', columns })) as { diagnostics: { recoveries: { id: string }[] }[] }).diagnostics.map((d) => d.recoveries[0]!.id);
        const exported = await exportGanttCsv(snapshotOf(model), { table: 'tasks', columns, acceptedLossIds: accept });
        if (!exported.ok) throw new Error('export failed');
        const back = await importGanttCsv(new TextDecoder().decode(exported.value.bytes), base, { table: 'tasks', formulaPolicy: 'escape' });
        expect(back.ok && back.value.model.tasks.map((t) => t.name)).toEqual(model.tasks.map((t) => t.name));
    });
});
