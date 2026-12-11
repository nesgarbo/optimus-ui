/**
 * The `primeui-gantt-data-1` data workbook: 21 sheets with canonical JSON cells, written and read with the module's own zip and XML code.
 * Every data row carries its qualified native scope, its id and the canonical JSON record as literal string cells, so exact decimals and
 * typed identifiers never pass through spreadsheet number coercion. Formulas, macros and external relationships reject. Pure TypeScript.
 */
import type { GanttArtifact, GanttImportCandidate, GanttModel, GanttModelInput, GanttReadonly, GanttResult, GanttSnapshot, GanttXlsxExportOptions, GanttXlsxImportOptions } from '@openng/optimus-ui/types/gantt';
import { child, childrenOf, parseXml, type XmlElement } from './io-xml';
import { artifact, canonicalJson, cloneJson, createBounds, createCandidate, diagnostic, failure, fileStem, LossLedger, loss, lossReview, run, stop, success, utf8, xmlEscape, type Bounds, type Loss } from './io-util';
import { createGanttModel } from './model';
import { defaultCompressor, readZipDirectory, readZipEntry, writeZip, type ZipEntry } from './zip';

/** The profile identifier of the data workbook. */
export const GANTT_XLSX_PROFILE = 'primeui-gantt-data-1';

/** The 21 data sheets, in workbook order. Empty tables are still written. */
export const GANTT_XLSX_SHEETS = [
    'Projects',
    'Tasks',
    'Dependencies',
    'Calendars',
    'Workweeks',
    'Exceptions',
    'Resources',
    'Capacities',
    'Assignments',
    'Contours',
    'Actuals',
    'Segments',
    'Baselines',
    'BaselineTasks',
    'BaselineAssignments',
    'BaselineCalendars',
    'Rates',
    'Costs',
    'CostPeriods',
    'ExternalIds',
    'Timephased'
] as const;

type Sheet = (typeof GANTT_XLSX_SHEETS)[number];
type Rec = Record<string, unknown>;

/** Excel's cell and row capacity. */
export const XLSX_CELL_LIMIT = 32_767;
export const XLSX_ROW_LIMIT = 1_048_576;
const DEFAULT_COMPRESSED = 64 * 1024 * 1024;
const DEFAULT_EXPANDED = 256 * 1024 * 1024;
const DEFAULT_ROWS = 1_000_000;
const DEFAULT_SHEETS = 100;
const SCHEMA = '1.0';
const SHEET_NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const MEDIA = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

type Row = readonly [scope: string, id: string, json: string];

const columnName = (index: number): string => String.fromCharCode(65 + index);

/** The canonical JSON text of a cell: sorted keys, no spreadsheet coercion. */
const fl = (value: unknown): string => canonicalJson(value);

function cell(text: string): string {
    if (text.length > XLSX_CELL_LIMIT) {
        stop('format-unsupported', 'Excel cells support at most 32,767 UTF-16 characters. This record requires native JSON; no value is truncated.', { path: '$.xlsx.cell' }, 'unsupported');
    }
    return text;
}

/** The shape of the MSPDI time-phased provenance kept in the `primeui.gantt.mspdi` extension. */
function isMspdiSeries(value: unknown): boolean {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const data = value as Rec;
    if (typeof data['sourceId'] !== 'string' || typeof data['digest'] !== 'string' || !/^[a-f0-9]{64}$/.test(data['digest']) || !Array.isArray(data['series'])) return false;
    for (const entry of data['series'] as Rec[]) {
        if (!entry || typeof entry !== 'object') return false;
        const owner = entry['owner'] as Rec | undefined;
        const range = entry['range'] as Rec | undefined;
        const provenance = entry['provenance'] as Rec | undefined;
        if (!owner || !['task', 'assignment'].includes(owner['kind'] as string) || typeof owner['id'] !== 'string' || typeof owner['projectId'] !== 'string') return false;
        if (!['remaining-work', 'actual-work', 'baseline-work', 'actual-cost', 'baseline-cost'].includes(entry['kind'] as string)) return false;
        if (!range || !Number.isFinite(Date.parse(range['start'] as string)) || !Number.isFinite(Date.parse(range['end'] as string)) || Date.parse(range['end'] as string) <= Date.parse(range['start'] as string)) return false;
        if (!provenance || provenance['profile'] !== 'mspdi-project-2007-plus-1' || provenance['sourceId'] !== data['sourceId'] || !Number.isSafeInteger(provenance['sourceRevision'])) return false;
    }
    return true;
}

const lossAt = (ledger: LossLedger, path: string, disposition: Loss['disposition'], message: string): void => ledger.add(loss(disposition, path, message, path));

interface Sheets {
    readonly header: string;
    readonly rows: Record<Sheet, Row[]>;
}

/**
 * Decomposes a model into the data sheets. Every row carries its qualified native scope (canonical JSON), its id and the canonical JSON of the
 * record; nested facts (segments, actuals, workweeks, exceptions, capacity, contour, baseline children, cost periods) have their own sheets.
 * What the profile cannot carry (extensions, structured custom values, scenarios, versions, leveling decisions) becomes a reviewed loss.
 */
function toSheets(source: Rec, ledger: LossLedger): Sheets {
    const model = cloneJson(source);
    const rows = Object.fromEntries(GANTT_XLSX_SHEETS.map((name) => [name, [] as Row[]])) as Record<Sheet, Row[]>;
    const put = (sheet: Sheet, scope: unknown, id: string, json: unknown): void => {
        rows[sheet].push([cell(fl(scope)), cell(id), cell(fl(json))]);
    };
    const strip = (value: unknown, path: string): void => {
        if (!value || typeof value !== 'object') return;
        if (Array.isArray(value)) {
            value.forEach((item, index) => strip(item, `${path}.${index}`));
            return;
        }
        const record = value as Rec;
        for (const [key, inner] of Object.entries(record)) {
            if (key === 'extension' && inner && typeof inner === 'object') {
                lossAt(ledger, `${path}.extension`, record['kind'] === 'extension' || (inner as Rec)['requiredForCalculation'] ? 'blocked' : 'omitted', 'Unknown record extensions require native JSON.');
                delete record[key];
            } else if (key !== 'data' && key !== 'extensions') strip(inner, `${path}.${key}`);
        }
    };
    strip(model, '$');
    const jsonFields = new Set(((model['customFields'] as Rec[]) ?? []).filter((field) => field['valueType'] === 'json').map((field) => `${String(field['namespace'])}:${String(field['name'])}`));
    const structured = (record: Rec, path: string): void => {
        const data = record['data'] as Rec | undefined;
        if (!data) return;
        for (const [key, value] of Object.entries(data)) {
            if ((value !== null && typeof value === 'object') || jsonFields.has(key)) {
                lossAt(ledger, `${path}.${String(record['id'])}.data.${key}`, 'omitted', 'Structured custom values require native JSON.');
                delete data[key];
            }
        }
    };
    const list = (name: string): Rec[] => (model[name] as Rec[]) ?? [];
    for (const project of list('projects')) put('Projects', { documentId: model['id'] }, project['id'] as string, project);
    for (const task of list('tasks')) {
        structured(task, '$.tasks');
        const { actuals, segments, ...rest } = task as Rec & { actuals?: unknown; segments?: Rec[] };
        put('Tasks', { projectId: task['projectId'] }, task['id'] as string, rest);
        if (actuals) put('Actuals', { kind: 'task', projectId: task['projectId'], taskId: task['id'] }, task['id'] as string, actuals);
        for (const segment of segments ?? []) put('Segments', { projectId: task['projectId'], taskId: task['id'] }, segment['id'] as string, segment);
    }
    for (const dependency of list('dependencies')) put('Dependencies', { projectId: dependency['projectId'] }, dependency['id'] as string, dependency);
    for (const calendar of list('calendars')) {
        const { overrides, workweeks, ...rest } = calendar as Rec & { overrides?: Rec[]; workweeks?: Rec[] };
        put('Calendars', { documentId: model['id'] }, calendar['id'] as string, rest);
        for (const week of workweeks ?? []) put('Workweeks', { calendarId: calendar['id'] }, week['id'] as string, week);
        for (const exception of overrides ?? []) put('Exceptions', { calendarId: calendar['id'] }, exception['id'] as string, exception);
    }
    for (const resource of list('resources')) {
        const { capacity, ...rest } = resource;
        put('Resources', resource['scope'], resource['id'] as string, rest);
        const scope = resource['scope'] as Rec;
        if (capacity)
            put('Capacities', { resource: scope['kind'] === 'document' ? { resourceId: resource['id'], scope: 'document' } : { projectId: scope['projectId'], resourceId: resource['id'], scope: 'project' } }, resource['id'] as string, capacity);
    }
    for (const assignment of list('assignments')) {
        structured(assignment, '$.assignments');
        const { actualPeriods, actualWork, contour, materialPeriods, ...rest } = assignment as Rec & { actualPeriods?: unknown; actualWork?: unknown; contour?: unknown; materialPeriods?: unknown };
        const id = assignment['id'] as string;
        put('Assignments', { projectId: assignment['projectId'] }, id, rest);
        put('Contours', { assignmentId: id, projectId: assignment['projectId'] }, id, contour);
        if (actualWork || actualPeriods) put('Actuals', { assignmentId: id, kind: 'assignment', projectId: assignment['projectId'] }, id, { ...(actualWork ? { actualWork } : {}), ...(actualPeriods ? { actualPeriods } : {}) });
        if (materialPeriods) put('Timephased', { assignmentId: id, kind: 'material', projectId: assignment['projectId'] }, id, materialPeriods);
    }
    for (const baseline of list('baselines')) {
        const { assignments, calendars, tasks, ...rest } = baseline as Rec & { assignments?: Rec[]; calendars?: Rec[]; tasks?: Rec[] };
        put('Baselines', { documentId: model['id'] }, baseline['id'] as string, rest);
        for (const entry of tasks ?? []) {
            const ref = entry['task'] as Rec;
            put('BaselineTasks', { baselineId: baseline['id'], projectId: ref['projectId'] }, ref['taskId'] as string, entry);
        }
        for (const entry of assignments ?? []) {
            structured(entry, '$.baselineAssignments');
            put('BaselineAssignments', { baselineId: baseline['id'], projectId: entry['projectId'] }, entry['id'] as string, entry);
        }
        for (const entry of calendars ?? []) put('BaselineCalendars', { baselineId: baseline['id'] }, entry['id'] as string, entry);
    }
    for (const table of list('rateTables')) put('Rates', table['resource'], table['id'] as string, table);
    for (const cost of list('costs')) {
        const series = (cost['series'] as Rec[]) ?? [];
        put('Costs', cost['owner'], cost['id'] as string, { ...cost, series: series.map(({ periods: _periods, ...entry }) => entry) });
        series.forEach((entry, seriesIndex) => {
            ((entry['periods'] as unknown[]) ?? []).forEach((period, index) => put('CostPeriods', { costId: cost['id'], seriesIndex }, String(index), period));
        });
    }
    for (const entry of list('externalIds')) put('ExternalIds', { entity: entry['entity'], fileId: entry['fileId'], ...(entry['projectId'] ? { projectId: entry['projectId'] } : {}), system: entry['system'] }, entry['localId'] as string, entry);
    for (const extension of list('extensions')) {
        if (extension['namespace'] === 'primeui.gantt.mspdi' && extension['version'] === 1 && isMspdiSeries(extension['data'])) {
            const data = extension['data'] as Rec;
            if (Array.isArray(data['series'])) put('Timephased', { kind: 'mspdi', namespace: extension['namespace'] }, 'mspdi', { digest: data['digest'], series: data['series'], sourceId: data['sourceId'] });
            if (Array.isArray(data['opaque']) && data['opaque'].length) lossAt(ledger, '$.extensions.primeui.gantt.mspdi.opaque', 'omitted', 'Opaque XML provenance requires native JSON.');
        } else lossAt(ledger, `$.extensions.${String(extension['namespace'])}`, 'omitted', 'Extension data requires native JSON.');
    }
    for (const name of ['scenarios', 'versions', 'levelingDecisions']) {
        if (list(name).length) lossAt(ledger, `$.${name}`, 'omitted', 'Captured scenario/version/leveling state requires native JSON.');
    }
    const header = fl({
        ...(model['currency'] ? { currency: model['currency'] } : {}),
        customFields: ((model['customFields'] as Rec[]) ?? []).filter((field) => field['valueType'] !== 'json'),
        editRevision: model['editRevision'],
        editVersion: model['editVersion'],
        id: model['id'],
        name: model['name'],
        profile: GANTT_XLSX_PROFILE,
        provenance: model['provenance'],
        schemaVersion: model['schemaVersion'],
        settingsRevision: model['settingsRevision']
    });
    return { header: cell(header), rows };
}

type Cells = { id: string; json: string; scope: string };

/** Rebuilds the model input from the sheets: every child row names its exact scoped owner, and nothing may be ignored or duplicated. */
function fromSheets(headerText: string, sheets: Record<Sheet, Cells[]>, parse: (text: string) => unknown): Rec {
    const header = parse(headerText) as Rec;
    const allowed = ['profile', 'schemaVersion', 'editVersion', 'id', 'name', 'editRevision', 'settingsRevision', 'currency', 'customFields', 'provenance'];
    if (!header || typeof header !== 'object' || Object.keys(header).some((key) => !allowed.includes(key))) stop('source-invalid', 'Document collections belong in their declared sheets, not in the metadata header.', { path: '$.Projects.header' });
    const version = header['schemaVersion'] as Rec | undefined;
    if (header['profile'] !== GANTT_XLSX_PROFILE || version?.['major'] !== 1 || version?.['minor'] !== 0) stop('unsupported-schema', 'Expected primeui-gantt-data-1 and native schema 1.0.', { path: '$.Projects.header' }, 'unsupported');
    const { profile: _profile, ...meta } = header;
    const out: Rec & Record<string, Rec[]> = {
        ...meta,
        assignments: [],
        baselines: [],
        calendars: [],
        costs: [],
        dependencies: [],
        externalIds: [],
        extensions: [],
        levelingDecisions: [],
        projects: [],
        rateTables: [],
        resources: [],
        scenarios: [],
        tasks: [],
        versions: []
    } as never;
    const nested: Record<string, string[]> = {
        Assignments: ['contour', 'actualWork', 'actualPeriods', 'materialPeriods'],
        Baselines: ['tasks', 'assignments', 'calendars'],
        Calendars: ['workweeks', 'overrides'],
        Resources: ['capacity'],
        Tasks: ['segments', 'actuals']
    };
    const read = (sheet: Sheet): { data: Rec; id: string; scope: Rec }[] =>
        sheets[sheet].map((row) => {
            const data = parse(row.json) as Rec;
            if (nested[sheet]?.some((key) => Object.hasOwn(data, key))) stop('source-invalid', 'Nested facts must use their declared child sheets; duplicate payloads cannot be ignored.', { path: `$.${sheet}.json` });
            return { data, id: row.id, scope: parse(row.scope) as Rec };
        });
    const same = (scope: unknown, expected: unknown, id: string, actual: string): void => {
        if (fl(scope) !== fl(expected) || id !== actual) stop('invalid-reference', 'Sheet scope/identity must exactly match the native record.', { path: '$.scope' });
    };
    const owner = <T extends Rec>(items: T[], match: (item: T) => boolean): T => {
        const found = items.find(match);
        if (!found) stop('invalid-reference', 'Child row names a missing scoped owner.', { path: '$.scope' });
        return found;
    };
    const collide = (present: unknown, message: string, path: string): void => {
        if (present) stop('identity-collision', message, { path });
    };
    for (const row of read('Projects')) {
        same(row.scope, { documentId: out['id'] }, row.id, row.data['id'] as string);
        out['projects']!.push(row.data);
    }
    for (const row of read('Tasks')) {
        same(row.scope, { projectId: row.data['projectId'] }, row.id, row.data['id'] as string);
        out['tasks']!.push({ ...row.data, segments: [] });
    }
    for (const row of read('Dependencies')) {
        same(row.scope, { projectId: row.data['projectId'] }, row.id, row.data['id'] as string);
        out['dependencies']!.push(row.data);
    }
    for (const row of read('Calendars')) {
        same(row.scope, { documentId: out['id'] }, row.id, row.data['id'] as string);
        out['calendars']!.push({ ...row.data, overrides: [], workweeks: [] });
    }
    for (const [sheet, key] of [
        ['Workweeks', 'workweeks'],
        ['Exceptions', 'overrides']
    ] as const) {
        for (const row of read(sheet)) {
            const calendar = owner(out['calendars']!, (item) => item['id'] === row.scope['calendarId']);
            same(row.scope, { calendarId: calendar['id'] }, row.id, row.data['id'] as string);
            (calendar[key] as Rec[]).push(row.data);
        }
    }
    for (const row of read('Resources')) {
        same(row.scope, row.data['scope'], row.id, row.data['id'] as string);
        out['resources']!.push(row.data);
    }
    const resourceMatches = (item: Rec, ref: Rec): boolean => {
        const scope = item['scope'] as Rec;
        return item['id'] === ref['resourceId'] && (scope['kind'] === 'document' ? ref['scope'] === 'document' : ref['scope'] === 'project' && scope['projectId'] === ref['projectId']);
    };
    for (const row of read('Capacities')) {
        const ref = row.scope['resource'] as Rec;
        const resource = owner(out['resources']!, (item) => resourceMatches(item, ref));
        same(row.scope, { resource: ref }, row.id, resource['id'] as string);
        collide(resource['capacity'], 'Duplicate capacity row.', '$.Capacities');
        resource['capacity'] = row.data;
    }
    for (const row of read('Assignments')) {
        same(row.scope, { projectId: row.data['projectId'] }, row.id, row.data['id'] as string);
        out['assignments']!.push(row.data);
    }
    const assignmentOf = (scope: Rec): Rec => owner(out['assignments']!, (item) => item['id'] === scope['assignmentId'] && item['projectId'] === scope['projectId']);
    for (const row of read('Contours')) {
        const assignment = assignmentOf(row.scope);
        same(row.scope, { assignmentId: assignment['id'], projectId: assignment['projectId'] }, row.id, assignment['id'] as string);
        collide(assignment['contour'], 'Duplicate contour row.', '$.Contours');
        assignment['contour'] = row.data;
    }
    for (const row of read('Actuals')) {
        if (row.scope['kind'] === 'task') {
            const task = owner(out['tasks']!, (item) => item['id'] === row.scope['taskId'] && item['projectId'] === row.scope['projectId']);
            same(row.scope, { kind: 'task', projectId: task['projectId'], taskId: task['id'] }, row.id, task['id'] as string);
            collide(task['actuals'], 'Duplicate task actual row.', '$.Actuals');
            task['actuals'] = row.data;
        } else if (row.scope['kind'] === 'assignment') {
            const assignment = assignmentOf(row.scope);
            same(row.scope, { assignmentId: assignment['id'], kind: 'assignment', projectId: assignment['projectId'] }, row.id, assignment['id'] as string);
            collide(assignment['actualPeriods'] || assignment['actualWork'], 'Duplicate assignment actual row.', '$.Actuals');
            if (Object.keys(row.data).some((key) => !['actualWork', 'actualPeriods'].includes(key)))
                stop('source-invalid', 'Assignment actual rows contain only actualWork and actualPeriods; identities belong in Assignments.', { path: '$.Actuals.json' });
            Object.assign(assignment, row.data);
        } else stop('unsupported-semantics', 'Unknown actual owner kind.', { path: '$.Actuals' }, 'unsupported');
    }
    for (const row of read('Segments')) {
        const task = owner(out['tasks']!, (item) => item['id'] === row.scope['taskId'] && item['projectId'] === row.scope['projectId']);
        same(row.scope, { projectId: task['projectId'], taskId: task['id'] }, row.id, row.data['id'] as string);
        (task['segments'] as Rec[]).push(row.data);
    }
    for (const row of read('Baselines')) {
        same(row.scope, { documentId: out['id'] }, row.id, row.data['id'] as string);
        out['baselines']!.push({ ...row.data, assignments: [], calendars: [], tasks: [] });
    }
    for (const [sheet, key] of [
        ['BaselineTasks', 'tasks'],
        ['BaselineAssignments', 'assignments'],
        ['BaselineCalendars', 'calendars']
    ] as const) {
        for (const row of read(sheet)) {
            const baseline = owner(out['baselines']!, (item) => item['id'] === row.scope['baselineId']);
            const projectId = sheet === 'BaselineTasks' ? (row.data['task'] as Rec)['projectId'] : row.data['projectId'];
            same(row.scope, { baselineId: baseline['id'], ...(sheet === 'BaselineCalendars' ? {} : { projectId }) }, row.id, sheet === 'BaselineTasks' ? ((row.data['task'] as Rec)['taskId'] as string) : (row.data['id'] as string));
            (baseline[key] as Rec[]).push(row.data);
        }
    }
    for (const row of read('Rates')) {
        same(row.scope, row.data['resource'], row.id, row.data['id'] as string);
        out['rateTables']!.push(row.data);
    }
    for (const row of read('Costs')) {
        same(row.scope, row.data['owner'], row.id, row.data['id'] as string);
        out['costs']!.push({
            ...row.data,
            series: (row.data['series'] as Rec[]).map((entry) => {
                if (Object.hasOwn(entry, 'periods')) stop('source-invalid', 'Cost periods belong in CostPeriods.', { path: '$.Costs.json' });
                return { ...entry, periods: [] };
            })
        });
    }
    for (const row of read('CostPeriods')) {
        const cost = owner(out['costs']!, (item) => item['id'] === row.scope['costId']);
        const series = (cost['series'] as Rec[])[Number(row.scope['seriesIndex'])];
        if (!series || !Number.isSafeInteger(row.scope['seriesIndex'])) stop('invalid-reference', 'Unknown cost series index.', { path: '$.CostPeriods' });
        same(row.scope, { costId: cost['id'], seriesIndex: row.scope['seriesIndex'] }, row.id, String((series['periods'] as unknown[]).length));
        (series['periods'] as unknown[]).push(row.data);
    }
    for (const row of read('ExternalIds')) {
        same(row.scope, { entity: row.data['entity'], fileId: row.data['fileId'], ...(row.data['projectId'] ? { projectId: row.data['projectId'] } : {}), system: row.data['system'] }, row.id, row.data['localId'] as string);
        out['externalIds']!.push(row.data);
    }
    for (const row of read('Timephased')) {
        if (row.scope['kind'] === 'material') {
            const assignment = assignmentOf(row.scope);
            same(row.scope, { assignmentId: assignment['id'], kind: 'material', projectId: assignment['projectId'] }, row.id, assignment['id'] as string);
            collide(assignment['materialPeriods'], 'Duplicate material series.', '$.Timephased');
            assignment['materialPeriods'] = row.data as never;
        } else if (row.scope['kind'] === 'mspdi') {
            if (!isMspdiSeries(row.data)) stop('unsupported-semantics', 'Unsupported MSPDI series/provenance shape.', { path: '$.Timephased' }, 'unsupported');
            same(row.scope, { kind: 'mspdi', namespace: 'primeui.gantt.mspdi' }, row.id, 'mspdi');
            collide(out['extensions']!.length, 'Duplicate MSPDI series.', '$.Timephased');
            out['extensions']!.push({ data: { ...row.data, opaque: [] }, namespace: 'primeui.gantt.mspdi', requiredForCalculation: false, version: 1 });
        } else stop('unsupported-semantics', 'Unknown time-phased provenance kind.', { path: '$.Timephased' }, 'unsupported');
    }
    return out;
}

function sheetXml(rows: readonly (readonly string[])[]): string {
    const out: string[] = [`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="${SHEET_NS}"><sheetData>`];
    rows.forEach((row, r) => {
        out.push(`<row r="${r + 1}">`);
        row.forEach((text, c) => {
            if (text !== '') out.push(`<c r="${columnName(c)}${r + 1}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(text)}</t></is></c>`);
        });
        out.push('</row>');
    });
    out.push('</sheetData></worksheet>');
    return out.join('');
}

/**
 * Exports every data sheet from one detached accepted revision. Records that the profile cannot carry (scenarios, versions, leveling
 * decisions, extension records, structured custom values) are reported as omitted losses that must be accepted. Does not download.
 */
export function exportGanttXlsx(snapshot: GanttReadonly<GanttSnapshot>, options: GanttXlsxExportOptions = {}): Promise<GanttResult<GanttArtifact>> {
    return run(async () => {
        const bounds = createBounds(options);
        bounds.check();
        if (options.profile !== undefined && options.profile !== GANTT_XLSX_PROFILE) stop('xlsx-profile', `The profile must be ${GANTT_XLSX_PROFILE}.`, { path: '$.profile' });
        const maxSheets = positive(options.maxSheets, DEFAULT_SHEETS, 'maxSheets');
        const maxRows = Math.min(positive(options.maxRowsPerSheet, DEFAULT_ROWS, 'maxRowsPerSheet'), XLSX_ROW_LIMIT);
        const maxCompressed = positive(options.maxCompressedBytes, DEFAULT_COMPRESSED, 'maxCompressedBytes');
        const maxExpanded = positive(options.maxExpandedBytes, DEFAULT_EXPANDED, 'maxExpandedBytes');
        if (GANTT_XLSX_SHEETS.length > maxSheets) stop('limit-exceeded', `The profile has ${GANTT_XLSX_SHEETS.length} sheets; maxSheets is ${maxSheets}.`, { path: '$.maxSheets' });
        const model = snapshot.model as unknown as Rec;
        const ledger = new LossLedger();
        const count = ['projects', 'tasks', 'dependencies', 'calendars', 'resources', 'assignments', 'baselines', 'rateTables', 'costs', 'externalIds'].reduce((sum, name) => sum + ((model[name] as unknown[] | undefined)?.length ?? 0), 0);
        if (count > bounds.maxRecords) stop('limit-exceeded', `The document has more than ${bounds.maxRecords} records.`, { path: '$.maxRecords' });
        const { header, rows: sheets } = toSheets(model, ledger);
        const losses = ledger.all;
        const pending = lossReview(losses, options.acceptedLossIds);
        if (pending.length) return failure('invalid', pending);

        const entries: ZipEntry[] = [];
        const add = (name: string, text: string): void => {
            entries.push({ chunks: [utf8(text)], name });
        };
        let expanded = 0;
        add(
            '[Content_Types].xml',
            `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${GANTT_XLSX_SHEETS.map((_name, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`
        );
        add(
            '_rels/.rels',
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'
        );
        add(
            'xl/workbook.xml',
            `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="${SHEET_NS}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${GANTT_XLSX_SHEETS.map((name, i) => `<sheet name="${name}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`
        );
        add(
            'xl/_rels/workbook.xml.rels',
            `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${GANTT_XLSX_SHEETS.map((_name, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${GANTT_XLSX_SHEETS.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`
        );
        add(
            'xl/styles.xml',
            `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="${SHEET_NS}"><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`
        );
        GANTT_XLSX_SHEETS.forEach((name, index) => {
            const data = sheets[name];
            if (data.length + 2 > maxRows) stop('limit-exceeded', `${name} needs ${data.length + 2} rows; the limit is ${maxRows}.`, { path: `$.${name}` });
            const first = [GANTT_XLSX_PROFILE, SCHEMA, name, ...(name === 'Projects' ? [header] : [])];
            const xml = sheetXml([first, ['scope', 'id', 'json'], ...data]);
            expanded += xml.length;
            if (expanded > maxExpanded) stop('limit-exceeded', `The workbook expands beyond ${maxExpanded} bytes.`, { path: '$.maxExpandedBytes' });
            add(`xl/worksheets/sheet${index + 1}.xml`, xml);
            bounds.progress('Writing sheets', index + 1, GANTT_XLSX_SHEETS.length);
        });
        const bytes = await writeZip(entries, defaultCompressor());
        if (bytes.length > maxCompressed) stop('limit-exceeded', `The workbook is ${bytes.length} bytes; maxCompressedBytes is ${maxCompressed}.`, { path: '$.maxCompressedBytes' });
        bounds.check();
        return success(artifact(snapshot, { bytes, filename: `${fileStem((model['name'] as string) ?? '', 'gantt')}.xlsx`, losses, mediaType: MEDIA }));
    });
}

function positive(value: number | undefined, fallback: number, name: string): number {
    if (value === undefined) return fallback;
    if (!Number.isSafeInteger(value) || value <= 0) stop('invalid-limit', `${name} must be a positive safe integer.`, { path: `$.${name}` });
    return value;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Import                                                                                                                               */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

const cellSource = (sheet: string, row: number, column: string): { column: string; file: string; row: number; sheet: string } => ({ column, file: 'xlsx', row, sheet });

function textOf(element: XmlElement | undefined): string {
    if (!element) return '';
    if (element.name === 't') return element.text;
    return element.children.map(textOf).join('') || element.text;
}

interface ParsedSheet {
    readonly rows: { readonly cells: Map<string, string>; readonly number: number }[];
}

function parseSheet(name: string, xml: string, shared: readonly string[], bounds: Bounds, maxRows: number): ParsedSheet {
    const root = parseXml(xml, bounds);
    if (root.name !== 'worksheet') stop('xlsx-sheet-invalid', `${name} is not a worksheet.`, { source: { file: 'xlsx', sheet: name } });
    const data = child(root, 'sheetData');
    const out: ParsedSheet['rows'] = [];
    for (const rowElement of childrenOf(data, 'row')) {
        const number = Number(rowElement.attrs['r'] ?? out.length + 1);
        if (!Number.isInteger(number) || number < 1) stop('xlsx-sheet-invalid', `${name} has a row without a valid number.`, { source: { file: 'xlsx', sheet: name } });
        if (number > maxRows) stop('limit-exceeded', `${name} has more than ${maxRows} rows.`, { path: '$.maxRowsPerSheet', source: { file: 'xlsx', sheet: name, row: number } });
        const cells = new Map<string, string>();
        for (const cell of childrenOf(rowElement, 'c')) {
            const ref = cell.attrs['r'] ?? '';
            const column = /^[A-Z]+/.exec(ref)?.[0];
            if (!column) stop('xlsx-sheet-invalid', `${name} has a cell without a reference.`, { source: cellSource(name, number, '?') });
            if (child(cell, 'f')) stop('xlsx-formula', `${name}!${ref} holds a formula. Formulas are not supported.`, { source: cellSource(name, number, column) });
            const type = cell.attrs['t'] ?? 'n';
            let value: string;
            if (type === 'inlineStr') value = textOf(child(cell, 'is'));
            else if (type === 's') {
                const index = Number(child(cell, 'v')?.text);
                if (!Number.isInteger(index) || index < 0 || index >= shared.length) stop('xlsx-sheet-invalid', `${name}!${ref} refers to a missing shared string.`, { source: cellSource(name, number, column) });
                value = shared[index] as string;
            } else if (type === 'str') value = child(cell, 'v')?.text ?? '';
            else stop('xlsx-cell-type', `${name}!${ref} is not a literal string cell. Native values are never read as numbers.`, { source: cellSource(name, number, column) });
            cells.set(column, value);
        }
        out.push({ cells, number });
    }
    return { rows: out };
}

function parseJsonCell(text: string, sheet: string, row: number, column: string, bounds: Bounds): unknown {
    if (text.length > XLSX_CELL_LIMIT) stop('xlsx-cell-too-large', `${sheet}!${column}${row} exceeds ${XLSX_CELL_LIMIT} characters.`, { source: cellSource(sheet, row, column) });
    if (utf8(text).length > bounds.maxExtensionBytes) stop('limit-exceeded', `${sheet}!${column}${row} exceeds the extension size limit.`, { source: cellSource(sheet, row, column) });
    try {
        return JSON.parse(text) as unknown;
    } catch {
        return stop('xlsx-json-invalid', `${sheet}!${column}${row} does not hold valid JSON.`, { source: cellSource(sheet, row, column) });
    }
}

/**
 * Reads only the declared data profile, validates every sheet, header and scope reference, and returns a detached candidate. A malformed
 * archive, a formula, a macro, an external relationship or a mismatched scope fails before any candidate exists.
 */
export function importGanttXlsx(bytes: Uint8Array, options: GanttXlsxImportOptions): Promise<GanttResult<GanttImportCandidate>> {
    return run(async () => {
        const bounds = createBounds(options);
        bounds.check();
        if (options?.profile !== GANTT_XLSX_PROFILE) stop('xlsx-profile', `The profile must be ${GANTT_XLSX_PROFILE}.`, { path: '$.profile' });
        if (!(bytes instanceof Uint8Array)) stop('xlsx-source-invalid', 'The workbook must be bytes.');
        const maxCompressed = positive(options.maxCompressedBytes, DEFAULT_COMPRESSED, 'maxCompressedBytes');
        const maxExpanded = positive(options.maxExpandedBytes, DEFAULT_EXPANDED, 'maxExpandedBytes');
        const maxSheets = positive(options.maxSheets, DEFAULT_SHEETS, 'maxSheets');
        const maxRows = Math.min(positive(options.maxRowsPerSheet, DEFAULT_ROWS, 'maxRowsPerSheet'), XLSX_ROW_LIMIT);
        if (bytes.length > maxCompressed) stop('limit-exceeded', `The workbook is ${bytes.length} bytes; maxCompressedBytes is ${maxCompressed}.`, { path: '$.maxCompressedBytes' });
        const directory = readZipDirectory(bytes);
        let expanded = 0;
        for (const item of directory.values()) expanded += item.size;
        if (expanded > maxExpanded) stop('limit-exceeded', `The archive expands to ${expanded} bytes; maxExpandedBytes is ${maxExpanded}.`, { path: '$.maxExpandedBytes' });
        for (const name of directory.keys()) {
            if (/vbaProject|\/macros?\/|externalLinks\/|embeddings\/|oleObject/i.test(name)) stop('xlsx-active-content', `The workbook contains ${name}. Macros, embedded objects and external links are not supported.`, { path: '$' });
        }
        const read = async (name: string): Promise<string | null> => {
            const item = directory.get(name);
            if (!item) return null;
            bounds.check();
            return new TextDecoder('utf-8', { fatal: true }).decode(await readZipEntry(bytes, item, Math.min(bounds.maxSourceBytes, maxExpanded)));
        };
        const decode = async (name: string): Promise<string | null> => {
            try {
                return await read(name);
            } catch (error) {
                if (error instanceof TypeError) return stop('xlsx-encoding', `${name} is not valid UTF-8.`, { path: '$' });
                throw error;
            }
        };
        const types = await decode('[Content_Types].xml');
        if (types === null) stop('archive-invalid', 'The archive has no [Content_Types].xml.');
        if (/macroEnabled|vbaProject/i.test(types)) stop('xlsx-active-content', 'The workbook is macro enabled. Macros are not supported.', { path: '$' });
        const workbookXml = await decode('xl/workbook.xml');
        const relsXml = await decode('xl/_rels/workbook.xml.rels');
        if (workbookXml === null || relsXml === null) stop('xlsx-workbook-invalid', 'The archive has no workbook part.', { path: '$' });
        const rels = parseXml(relsXml, bounds);
        const targets = new Map<string, string>();
        for (const rel of childrenOf(rels, 'Relationship')) {
            if ((rel.attrs['TargetMode'] ?? '').toLowerCase() === 'external') stop('xlsx-external-relationship', 'The workbook has an external relationship. External relationships are not supported.', { path: '$' });
            targets.set(rel.attrs['Id'] as string, (rel.attrs['Target'] as string).replace(/^\/?(?:xl\/)?/, 'xl/'));
        }
        for (const name of directory.keys()) {
            if (name.endsWith('.rels') && name !== 'xl/_rels/workbook.xml.rels') {
                const text = await decode(name);
                if (text && /TargetMode\s*=\s*["']External["']/i.test(text)) stop('xlsx-external-relationship', `${name} has an external relationship. External relationships are not supported.`, { path: '$' });
            }
        }
        const workbook = parseXml(workbookXml, bounds);
        const declared = childrenOf(child(workbook, 'sheets'), 'sheet');
        if (declared.length > maxSheets) stop('limit-exceeded', `The workbook has ${declared.length} sheets; maxSheets is ${maxSheets}.`, { path: '$.maxSheets' });
        const byName = new Map<string, string>();
        for (const sheet of declared) {
            const target = targets.get(sheet.attrs['id'] ?? '');
            if (target) byName.set(sheet.attrs['name'] as string, target);
        }
        let shared: string[] = [];
        const sharedXml = await decode('xl/sharedStrings.xml');
        if (sharedXml) shared = childrenOf(parseXml(sharedXml, bounds), 'si').map(textOf);

        const rowsOf = new Map<Sheet, ParsedSheet>();
        for (const [index, name] of GANTT_XLSX_SHEETS.entries()) {
            const target = byName.get(name);
            if (!target) stop('xlsx-sheet-missing', `The workbook has no ${name} sheet. The profile requires all ${GANTT_XLSX_SHEETS.length} sheets.`, { source: { file: 'xlsx', sheet: name } });
            const xml = await decode(target);
            if (xml === null) stop('xlsx-sheet-missing', `The ${name} sheet part is missing.`, { source: { file: 'xlsx', sheet: name } });
            const parsed = parseSheet(name, xml, shared, bounds, maxRows);
            const [first, second] = parsed.rows;
            const head = (row: typeof first, column: string): string => row?.cells.get(column) ?? '';
            if (head(first, 'A') !== GANTT_XLSX_PROFILE) stop('xlsx-header-invalid', `${name}!A1 must be ${GANTT_XLSX_PROFILE}.`, { source: cellSource(name, 1, 'A') });
            if (head(first, 'B') !== SCHEMA) stop('xlsx-header-invalid', `${name}!B1 must be the native schema ${SCHEMA}.`, { source: cellSource(name, 1, 'B') });
            if (head(first, 'C') !== name) stop('xlsx-header-invalid', `${name}!C1 must name the sheet.`, { source: cellSource(name, 1, 'C') });
            if (head(second, 'A') !== 'scope' || head(second, 'B') !== 'id' || head(second, 'C') !== 'json') stop('xlsx-header-invalid', `${name} row 2 must name scope, id and json.`, { source: { file: 'xlsx', row: 2, sheet: name } });
            rowsOf.set(name, parsed);
            bounds.progress('Reading sheets', index + 1, GANTT_XLSX_SHEETS.length);
        }

        const projects = rowsOf.get('Projects') as ParsedSheet;
        const headerText = projects.rows[0]!.cells.get('D') ?? '';
        const sheets = Object.fromEntries(
            GANTT_XLSX_SHEETS.map((name) => {
                const parsed = (rowsOf.get(name) as ParsedSheet).rows.slice(2);
                const out: Cells[] = [];
                for (const row of parsed) {
                    const cells = [row.cells.get('A'), row.cells.get('B'), row.cells.get('C')];
                    if (row.cells.size !== 3 || cells.some((value) => value === undefined)) stop('source-invalid', 'Each data row needs scope, id and canonical JSON cells.', { path: '$.row', source: { file: 'xlsx', row: row.number, sheet: name } });
                    out.push({ id: cells[1] as string, json: cells[2] as string, scope: cells[0] as string });
                }
                return [name, out];
            })
        ) as Record<Sheet, Cells[]>;
        let total = 0;
        for (const rows of Object.values(sheets)) total += rows.length;
        if (total > bounds.maxRecords) stop('limit-exceeded', `The workbook holds more than ${bounds.maxRecords} records.`, { path: '$.maxRecords' });
        const parse = (text: string): unknown => parseJsonCell(text, 'xlsx', 0, 'C', bounds);
        const input = fromSheets(headerText, sheets, parse) as unknown as GanttModelInput;
        bounds.progress('Validating candidate', total, total);
        const built = createGanttModel(input);
        if (!built.ok) return failure('invalid', [...built.diagnostics.map((d) => diagnostic(d.code, d.message, { ...d, source: d.source ?? { file: 'xlsx' } }))]);
        return success(createCandidate({ diagnostics: built.diagnostics, idMap: built.value.externalIds, losses: [], model: built.value, profile: GANTT_XLSX_PROFILE }), built.diagnostics);
    });
}
