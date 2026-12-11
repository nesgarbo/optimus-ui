import { describe, expect, it } from 'vitest';
import { fixtureModel, snapshotOf } from './io-fixture';
import { utf8 } from './io-util';
import { exportGanttXlsx, GANTT_XLSX_PROFILE, GANTT_XLSX_SHEETS, importGanttXlsx } from './xlsx';
import { readZipDirectory, readZipEntry, writeZip } from './zip';

async function exportAll(model = fixtureModel()): Promise<Uint8Array> {
    const snapshot = snapshotOf(model);
    const first = await exportGanttXlsx(snapshot);
    const ids = first.ok ? [] : first.diagnostics.filter((d) => d.code === 'loss-review-required').map((d) => d.recoveries[0]!.id);
    const second = await exportGanttXlsx(snapshot, { acceptedLossIds: ids });
    if (!second.ok) throw new Error(second.diagnostics.map((d) => d.message).join('\n'));
    return second.value.bytes;
}

const text = async (bytes: Uint8Array, name: string): Promise<string> => new TextDecoder().decode(await readZipEntry(bytes, readZipDirectory(bytes).get(name)!));

describe('exportGanttXlsx', () => {
    it('lists nonexact losses first and then writes the 21 data sheets', async () => {
        const snapshot = snapshotOf(fixtureModel({ extensions: [{ namespace: 'x.y', version: 1, requiredForCalculation: false, data: {} }] } as never));
        const first = await exportGanttXlsx(snapshot);
        expect(first.ok).toBe(false);
        expect(!first.ok && first.diagnostics.some((d) => d.recoveries[0]?.id === 'omitted:$.extensions.x.y')).toBe(true);
        const bytes = await exportAll();
        const directory = readZipDirectory(bytes);
        expect(GANTT_XLSX_SHEETS).toHaveLength(21);
        for (let i = 1; i <= 21; i++) expect(directory.has(`xl/worksheets/sheet${i}.xml`)).toBe(true);
        const workbook = await text(bytes, 'xl/workbook.xml');
        for (const name of GANTT_XLSX_SHEETS) expect(workbook).toContain(`name="${name}"`);
    });

    it('writes profile, schema and sheet name in row 1 and scope, id, json in row 2, all as literal strings', async () => {
        const bytes = await exportAll();
        const tasks = await text(bytes, 'xl/worksheets/sheet2.xml');
        expect(tasks).toContain('<c r="A1" t="inlineStr"><is><t xml:space="preserve">primeui-gantt-data-1</t></is></c>');
        expect(tasks).toContain('<c r="B1" t="inlineStr"><is><t xml:space="preserve">1.0</t></is></c>');
        expect(tasks).toContain('<c r="C1" t="inlineStr"><is><t xml:space="preserve">Tasks</t></is></c>');
        expect(tasks).toContain('>scope<');
        expect(tasks).toContain('{&quot;projectId&quot;:&quot;delivery&quot;}');
        expect(tasks).not.toMatch(/<c [^>]*t="n"/);
        const projects = await text(bytes, 'xl/worksheets/sheet1.xml');
        expect(projects).toContain('<c r="D1"');
        expect(projects).toContain('&quot;id&quot;:&quot;fixture-plan&quot;');
    });

    it('rejects an unsupported profile, too few sheets allowed, aborted and oversized cells', async () => {
        const snapshot = snapshotOf(fixtureModel());
        const profile = await exportGanttXlsx(snapshot, { profile: 'x' as never });
        expect(!profile.ok && profile.diagnostics[0]!.code).toBe('xlsx-profile');
        const sheets = await exportGanttXlsx(snapshot, { maxSheets: 5 });
        expect(!sheets.ok && sheets.diagnostics[0]!.code).toBe('limit-exceeded');
        const model = fixtureModel({ tasks: [{ id: 'big', name: 'x'.repeat(40_000), duration: { value: 1, unit: 'hour' } }] as never, dependencies: [], assignments: [] });
        const big = await exportGanttXlsx(snapshotOf(model), {});
        expect(!big.ok && big.diagnostics[0]!.code).toBe('format-unsupported');
        expect(!big.ok && big.diagnostics[0]!.message).toContain('native JSON');
    });
});

describe('importGanttXlsx', () => {
    it('round-trips a document exactly', async () => {
        const model = fixtureModel();
        const result = await importGanttXlsx(await exportAll(model), { profile: GANTT_XLSX_PROFILE });
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        const candidate = result.value;
        expect(candidate.profile).toBe(GANTT_XLSX_PROFILE);
        expect(candidate.model.id).toBe(model.id);
        expect(candidate.model.tasks).toEqual(model.tasks);
        expect(candidate.model.projects).toEqual(model.projects);
        expect(candidate.model.dependencies).toEqual(model.dependencies);
        expect(candidate.model.calendars).toEqual(model.calendars);
        expect(candidate.model.resources).toEqual(model.resources);
        expect(candidate.model.assignments).toEqual(model.assignments);
        expect(candidate.model.currency).toEqual(model.currency);
        expect(candidate.toCommands({ acceptedLossIds: [] }).ok).toBe(true);
    });

    it('requires the profile and refuses what it cannot read', async () => {
        const bytes = await exportAll();
        const noProfile = await importGanttXlsx(bytes, {} as never);
        expect(!noProfile.ok && noProfile.diagnostics[0]!.code).toBe('xlsx-profile');
        const notZip = await importGanttXlsx(utf8('hello world, this is not an archive at all'), { profile: GANTT_XLSX_PROFILE });
        expect(!notZip.ok && notZip.diagnostics[0]!.code).toBe('archive-invalid');
        const damaged = bytes.slice();
        const at = readZipDirectory(bytes).get('xl/worksheets/sheet2.xml')!.dataAt + 5;
        damaged[at] = (damaged[at]! ^ 0xff) & 0xff;
        const bad = await importGanttXlsx(damaged, { profile: GANTT_XLSX_PROFILE });
        expect(!bad.ok && ['archive-damaged', 'archive-invalid'].includes(bad.diagnostics[0]!.code)).toBe(true);
        const small = await importGanttXlsx(bytes, { profile: GANTT_XLSX_PROFILE, maxCompressedBytes: 100 });
        expect(!small.ok && small.diagnostics[0]!.code).toBe('limit-exceeded');
        const expanded = await importGanttXlsx(bytes, { profile: GANTT_XLSX_PROFILE, maxExpandedBytes: 100 });
        expect(!expanded.ok && expanded.diagnostics[0]!.code).toBe('limit-exceeded');
        const sheets = await importGanttXlsx(bytes, { profile: GANTT_XLSX_PROFILE, maxSheets: 3 });
        expect(!sheets.ok && sheets.diagnostics[0]!.code).toBe('limit-exceeded');
        const rows = await importGanttXlsx(bytes, { profile: GANTT_XLSX_PROFILE, maxRowsPerSheet: 2 });
        expect(!rows.ok && rows.diagnostics[0]!.code).toBe('limit-exceeded');
    });

    async function rewrite(bytes: Uint8Array, edit: (name: string, xml: string) => string): Promise<Uint8Array> {
        const directory = readZipDirectory(bytes);
        const entries = [];
        for (const [name, item] of directory) entries.push({ name, chunks: [utf8(edit(name, new TextDecoder().decode(await readZipEntry(bytes, item))))] });
        return writeZip(entries);
    }

    it('rejects formulas, external relationships, wrong headers and mismatched scopes with their location', async () => {
        const bytes = await exportAll();
        const formula = await rewrite(bytes, (name, xml) => (name.endsWith('sheet2.xml') ? xml.replace('<row r="3">', '<row r="3"><c r="D3"><f>1+1</f></c>') : xml));
        const f = await importGanttXlsx(formula, { profile: GANTT_XLSX_PROFILE });
        expect(!f.ok && f.diagnostics[0]!.code).toBe('xlsx-formula');
        const external = await rewrite(bytes, (name, xml) => (name === 'xl/_rels/workbook.xml.rels' ? xml.replace('Target="styles.xml"', 'Target="http://evil" TargetMode="External"') : xml));
        const e = await importGanttXlsx(external, { profile: GANTT_XLSX_PROFILE });
        expect(!e.ok && e.diagnostics[0]!.code).toBe('xlsx-external-relationship');
        const header = await rewrite(bytes, (name, xml) => (name.endsWith('sheet3.xml') ? xml.replace('>scope<', '>owner<') : xml));
        const h = await importGanttXlsx(header, { profile: GANTT_XLSX_PROFILE });
        expect(!h.ok && h.diagnostics[0]!.source).toMatchObject({ file: 'xlsx', sheet: 'Dependencies', row: 2 });
        const scope = await rewrite(bytes, (name, xml) => (name.endsWith('sheet2.xml') ? xml.replace('{&quot;projectId&quot;:&quot;delivery&quot;}', '{&quot;projectId&quot;:&quot;other&quot;}') : xml));
        const s = await importGanttXlsx(scope, { profile: GANTT_XLSX_PROFILE });
        expect(!s.ok && s.diagnostics[0]!.code).toBe('invalid-reference');
        const doctype = await rewrite(bytes, (name, xml) => (name.endsWith('sheet4.xml') ? xml.replace('<worksheet', '<!DOCTYPE x [<!ENTITY a "b">]><worksheet') : xml));
        const d = await importGanttXlsx(doctype, { profile: GANTT_XLSX_PROFILE });
        expect(!d.ok && d.diagnostics[0]!.code).toBe('xml-dtd');
        const missing = await rewrite(bytes, (name, xml) => (name === 'xl/workbook.xml' ? xml.replace('name="Timephased"', 'name="Other"') : xml));
        const m = await importGanttXlsx(missing, { profile: GANTT_XLSX_PROFILE });
        expect(!m.ok && m.diagnostics[0]!.code).toBe('xlsx-sheet-missing');
    });

    it('rejects a macro-enabled workbook and number cells in a data column', async () => {
        const bytes = await exportAll();
        const macro = await rewrite(bytes, (name, xml) => (name === '[Content_Types].xml' ? xml.replace('application/xml', 'application/vnd.ms-excel.sheet.macroEnabled.main+xml') : xml));
        const m = await importGanttXlsx(macro, { profile: GANTT_XLSX_PROFILE });
        expect(!m.ok && m.diagnostics[0]!.code).toBe('xlsx-active-content');
        const numeric = await rewrite(bytes, (name, xml) => (name.endsWith('sheet2.xml') ? xml.replace(/<c r="B3" t="inlineStr"><is><t xml:space="preserve">([^<]*)<\/t><\/is><\/c>/, '<c r="B3"><v>12</v></c>') : xml));
        const n = await importGanttXlsx(numeric, { profile: GANTT_XLSX_PROFILE });
        expect(!n.ok && n.diagnostics[0]!.code).toBe('xlsx-cell-type');
    });

    it('reads shared strings (a workbook re-saved by a spreadsheet application)', async () => {
        const bytes = await exportAll();
        const shared: string[] = [];
        const converted = await rewrite(bytes, (name, xml) => {
            if (!name.startsWith('xl/worksheets/')) return xml;
            return xml.replace(/<c r="([A-Z]+\d+)" t="inlineStr"><is><t xml:space="preserve">([^<]*)<\/t><\/is><\/c>/g, (_all, ref: string, value: string) => {
                shared.push(value);
                return `<c r="${ref}" t="s"><v>${shared.length - 1}</v></c>`;
            });
        });
        const withShared = await rewrite(converted, (name, xml) => xml);
        const entries = [...readZipDirectory(withShared)].map(([name]) => name);
        expect(entries).not.toContain('xl/sharedStrings.xml');
        const directory = readZipDirectory(converted);
        const all = [];
        for (const [name, item] of directory) all.push({ name, chunks: [await readZipEntry(converted, item)] });
        all.push({
            name: 'xl/sharedStrings.xml',
            chunks: [utf8(`<?xml version="1.0"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${shared.map((value) => `<si><t xml:space="preserve">${value}</t></si>`).join('')}</sst>`)]
        });
        const result = await importGanttXlsx(await writeZip(all), { profile: GANTT_XLSX_PROFILE });
        expect(result.ok && result.value.model.tasks.length).toBe(4);
    });
});
