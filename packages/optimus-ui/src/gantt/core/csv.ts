/**
 * CSV interchange of one native table. `exportGanttCsv` writes the selected table as UTF-8 machine values (decimal dots, CRLF, a header,
 * standard quoting, UTC instants); `importGanttCsv` maps explicit typed columns into a detached candidate that replaces only that table.
 * Pure TypeScript: no Angular, no DOM.
 */
import type {
    GanttArtifact,
    GanttCsvColumn,
    GanttCsvExportOptions,
    GanttCsvImportOptions,
    GanttCsvMapping,
    GanttCsvTable,
    GanttImportCandidate,
    GanttModel,
    GanttModelInput,
    GanttProjectRecord,
    GanttReadonly,
    GanttResult,
    GanttSnapshot,
    GanttTimeUnit
} from '@openng/optimus-ui/types/gantt';
import { decimalFromNumber, decimalMultiply } from './decimal';
import {
    artifact,
    canonicalJson,
    conversionsOf,
    createBounds,
    createCandidate,
    decimalDivide,
    DEFAULT_CONVERSIONS,
    depthOf,
    diagnostic,
    failure,
    formatDecimal,
    formatLocal,
    fileStem,
    instantMs,
    isValidZone,
    LossLedger,
    loss,
    lossReview,
    parseDecimal,
    quantitySeconds,
    resolveLocal,
    run,
    stop,
    success,
    toInstant,
    unitSeconds,
    utf8,
    type Bounds,
    type Conversions,
    type Loss
} from './io-util';
import { createGanttModel } from './model';

/** The native tables a CSV operation can select. */
export const GANTT_CSV_TABLES: readonly GanttCsvTable[] = ['projects', 'tasks', 'dependencies', 'calendars', 'resources', 'assignments', 'baselines', 'rateTables', 'costs', 'externalIds'];

const COLUMN_TYPES: readonly GanttCsvColumn['type'][] = ['text', 'integer', 'decimal', 'boolean', 'quantity', 'instant', 'date', 'json'];
const TIME_UNITS: readonly GanttTimeUnit[] = ['second', 'minute', 'hour', 'day', 'week'];
const FORMULA_START = /^[=+\-@\t\r]/;
const MAX_CELL_DIAGNOSTICS = 100;

type Record_ = Record<string, unknown>;
type FormulaPolicy = 'escape' | 'reject' | 'raw';

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Delimited text                                                                                                                       */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** Checks a delimiter: one character that is not a quote or a line break. Throws a diagnostic otherwise. */
export function checkDelimiter(delimiter: string | undefined, fallback = ','): string {
    const value = delimiter ?? fallback;
    if ([...value].length !== 1 || value === '"' || value === '\r' || value === '\n') stop('invalid-delimiter', 'The delimiter must be one character that is not a quote or a line break.', { path: '$.delimiter' });
    return value;
}

/** A field written with standard quoting: quoted when it holds the delimiter, a quote or a line break; quotes double. */
export function quoteField(text: string, delimiter = ','): string {
    return text.includes(delimiter) || text.includes('"') || text.includes('\n') || text.includes('\r') ? `"${text.replace(/"/g, '""')}"` : text;
}

export interface DelimitedRow {
    readonly cells: readonly string[];
    /** One-based line of the record start. */
    readonly line: number;
}

/**
 * Parses delimited text with standard quoting (RFC 4180): quoted fields hold delimiters and line breaks, `""` is one quote, CRLF, LF and
 * CR end a record. A blank line is skipped. Throws a diagnostic for an unterminated quote or a quote inside an unquoted field.
 */
export function parseDelimited(text: string, delimiter = ',', bounds?: Bounds): DelimitedRow[] {
    const rows: DelimitedRow[] = [];
    let cells: string[] = [];
    let cell = '';
    let quoted = false;
    let touched = false;
    let line = 1;
    let rowLine = 1;
    const endRow = (): void => {
        cells.push(cell);
        if (!(cells.length === 1 && cells[0] === '' && !touched)) rows.push({ cells, line: rowLine });
        cells = [];
        cell = '';
        touched = false;
    };
    for (let i = 0; i < text.length; i++) {
        const char = text[i] as string;
        if (bounds && (i & 0xffff) === 0) bounds.check();
        if (quoted) {
            if (char === '"') {
                if (text[i + 1] === '"') {
                    cell += '"';
                    i++;
                } else quoted = false;
            } else {
                if (char === '\n') line++;
                cell += char;
            }
        } else if (char === '"') {
            if (cell !== '') stop('csv-malformed', `A quote appears inside an unquoted field on line ${line}.`, { source: { file: 'csv', line } });
            quoted = true;
            touched = true;
        } else if (char === delimiter) {
            cells.push(cell);
            cell = '';
            touched = true;
        } else if (char === '\r' || char === '\n') {
            if (char === '\r' && text[i + 1] === '\n') i++;
            endRow();
            line++;
            rowLine = line;
        } else {
            cell += char;
            touched = true;
        }
    }
    if (quoted) stop('csv-malformed', 'A quoted field is not closed.', { source: { file: 'csv', line: rowLine } });
    if (touched || cell !== '' || cells.length > 0) endRow();
    return rows;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Columns and tables                                                                                                                   */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** Validates typed columns. Throws one diagnostic per problem class so the caller can fix the mapping. */
export function checkColumns(columns: readonly GanttCsvColumn[], table: unknown): void {
    if (!GANTT_CSV_TABLES.includes(table as GanttCsvTable)) stop('csv-table-invalid', `table must be one of: ${GANTT_CSV_TABLES.join(', ')}.`, { path: '$.table' });
    if (!Array.isArray(columns) || columns.length === 0) stop('csv-columns-invalid', 'columns must list at least one typed column.', { path: '$.columns' });
    const sources = new Set<string>();
    const fields = new Set<string>();
    columns.forEach((column, index) => {
        const at = `$.columns[${index}]`;
        if (typeof column?.source !== 'string' || column.source === '') stop('csv-column-source', 'A column needs a nonempty source header.', { path: `${at}.source` });
        if (typeof column.field !== 'string' || column.field === '' || column.field.split('.').some((part: string) => part === '')) stop('csv-column-field', `Column "${column.source}" needs a native field path.`, { path: `${at}.field` });
        if (!COLUMN_TYPES.includes(column.type)) stop('csv-column-type', `Column "${column.source}" has an unsupported type.`, { path: `${at}.type` });
        if (sources.has(column.source)) stop('csv-column-duplicate', `The source header "${column.source}" is mapped twice.`, { path: `${at}.source` });
        if (fields.has(column.field)) stop('csv-column-duplicate', `The native field "${column.field}" is mapped twice.`, { path: `${at}.field` });
        sources.add(column.source);
        fields.add(column.field);
        if (column.type === 'quantity' && !TIME_UNITS.includes(column.unit as GanttTimeUnit)) stop('csv-column-unit', `Quantity column "${column.source}" requires a unit.`, { path: `${at}.unit` });
        if (column.type === 'instant') {
            if (column.dateConvention !== 'instant' && column.dateConvention !== 'project-local')
                stop('csv-column-convention', `Instant column "${column.source}" requires dateConvention 'instant' or 'project-local'.`, { path: `${at}.dateConvention` });
            if (column.dateConvention === 'project-local' && !isValidZone(column.sourceZone)) stop('csv-column-zone', `Project-local column "${column.source}" requires an IANA sourceZone.`, { path: `${at}.sourceZone` });
        }
    });
}

const getPath = (record: unknown, path: string): unknown => {
    let value: unknown = record;
    for (const key of path.split('.')) {
        if (value === null || typeof value !== 'object') return undefined;
        value = (value as Record_)[key];
    }
    return value;
};

const setPath = (record: Record_, path: string, value: unknown): void => {
    const parts = path.split('.');
    let target = record;
    for (const key of parts.slice(0, -1)) {
        if (key === '__proto__' || key === 'constructor' || key === 'prototype') return;
        const next = target[key];
        if (next === null || typeof next !== 'object') target[key] = {};
        target = target[key] as Record_;
    }
    const last = parts[parts.length - 1] as string;
    if (last === '__proto__' || last === 'constructor' || last === 'prototype') return;
    target[last] = value;
};

/** The conversions of the project that owns a record (by `projectId` or its task), or the sole project, or the defaults. */
function conversionsFor(model: GanttReadonly<GanttModel>, record: unknown): Conversions {
    const r = record as { projectId?: string; task?: { projectId?: string }; settings?: unknown; id?: string };
    const id = r?.projectId ?? r?.task?.projectId ?? (model.projects.length === 1 ? model.projects[0]?.id : undefined);
    const project = model.projects.find((p: GanttReadonly<GanttProjectRecord>) => p.id === id);
    return project ? conversionsOf(project.settings) : DEFAULT_CONVERSIONS;
}

const tableOf = (model: GanttReadonly<GanttModel>, table: GanttCsvTable): readonly unknown[] => model[table] as readonly unknown[];

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Export                                                                                                                               */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

interface Cell {
    readonly lossy?: boolean;
    readonly text: string;
}

function exportCell(column: GanttCsvColumn, value: unknown, record: unknown, model: GanttReadonly<GanttModel>, policy: FormulaPolicy, where: string): Cell {
    if (value === undefined || value === null) return { text: '' };
    switch (column.type) {
        case 'text': {
            const text = String(value);
            return { text: guard(text, policy, where) };
        }
        case 'integer': {
            if (typeof value !== 'number' || !Number.isSafeInteger(value)) stop('csv-value-invalid', `${where} is not an integer.`, { path: where });
            return { text: String(value) };
        }
        case 'decimal': {
            const scaled = typeof value === 'number' ? decimalFromNumber(value) : parseDecimal(String(value));
            if (scaled === null) stop('csv-value-invalid', `${where} is not a decimal.`, { path: where });
            return { text: formatDecimal(scaled) };
        }
        case 'boolean':
            return { text: value ? 'true' : 'false' };
        case 'quantity': {
            const quantity = value as { basis?: 'working' | 'elapsed'; unit: GanttTimeUnit; value: number | string };
            const conversions = conversionsFor(model, record);
            const seconds = quantity && typeof quantity === 'object' ? quantitySeconds(quantity, conversions) : null;
            if (seconds === null) stop('csv-value-invalid', `${where} is not a quantity.`, { path: where });
            const per = unitSeconds(column.unit as GanttTimeUnit, quantity.basis ?? 'working', conversions);
            const converted = decimalDivide(seconds, per);
            const exact = decimalMultiply(converted, per) === seconds;
            return { lossy: !exact, text: formatDecimal(converted) };
        }
        case 'instant': {
            const ms = typeof value === 'string' ? instantMs(value) : Number.NaN;
            if (Number.isNaN(ms)) stop('csv-value-invalid', `${where} is not an instant.`, { path: where });
            return { text: column.dateConvention === 'project-local' ? formatLocal(ms, column.sourceZone as string) : toInstant(ms) };
        }
        case 'date':
            return { text: String(value) };
        case 'json': {
            const text = canonicalJson(value);
            return { text: guard(text, policy, where) };
        }
    }
}

function guard(text: string, policy: FormulaPolicy, where: string): string {
    if (!FORMULA_START.test(text)) return text;
    if (policy === 'raw') return text;
    if (policy === 'reject') stop('csv-formula-rejected', `${where} holds formula-like text.`, { path: where });
    return `'${text}`;
}

/**
 * Writes the selected native table as UTF-8 comma-separated machine values with CRLF records and standard quoting. Formula-like text
 * escapes by default; numeric negatives stay numeric. Fields and tables the columns leave out are reported as omitted losses that
 * must be accepted through `acceptedLossIds`.
 */
export function exportGanttCsv(snapshot: GanttReadonly<GanttSnapshot>, options: GanttCsvExportOptions): Promise<GanttResult<GanttArtifact>> {
    return run(async () => {
        const bounds = createBounds(options);
        bounds.check();
        const delimiter = checkDelimiter(options.delimiter);
        const policy = options.formulaPolicy ?? 'escape';
        if (!['escape', 'reject', 'raw'].includes(policy)) stop('csv-formula-policy', "formulaPolicy must be 'escape', 'reject' or 'raw'.", { path: '$.formulaPolicy' });
        const columns = options.columns;
        checkColumns(columns, options.table);
        const model = snapshot.model;
        const records = tableOf(model, options.table);
        if (records.length > bounds.maxRecords) stop('limit-exceeded', `The table has ${records.length} records; the limit is ${bounds.maxRecords}.`, { path: '$.maxRecords' });
        const lines: string[] = [columns.map((column) => quoteField(column.source, delimiter)).join(delimiter)];
        const ledger = new LossLedger();
        let size = lines[0]!.length;
        for (let index = 0; index < records.length; index++) {
            bounds.check();
            const record = records[index];
            const cells = columns.map((column) => {
                const where = `$.${options.table}[${index}].${column.field}`;
                const cell = exportCell(column, getPath(record, column.field), record, model, policy, where);
                if (cell.lossy) ledger.add(loss('converted', `csv-precision:${options.table}.${column.field}`, `Column "${column.source}" rounds an exact quantity to nine fractional digits.`, `$.${options.table}.${column.field}`));
                return quoteField(cell.text, delimiter);
            });
            const line = cells.join(delimiter);
            size += line.length + 2;
            if (size > bounds.maxSourceBytes) stop('limit-exceeded', `The output exceeds ${bounds.maxSourceBytes} bytes.`, { path: '$.maxSourceBytes' });
            lines.push(line);
            if ((index & 0xfff) === 0) bounds.progress('Writing CSV', index, records.length);
        }
        const covered = new Set(columns.map((column) => column.field.split('.')[0] as string));
        const seen = new Set<string>();
        for (const record of records) for (const [key, value] of Object.entries(record as Record_)) if (value !== undefined && !covered.has(key)) seen.add(key);
        for (const key of [...seen].sort()) ledger.add(loss('omitted', `csv-field:${options.table}.${key}`, `CSV omits the "${key}" field of the ${options.table} table.`, `$.${options.table}[*].${key}`));
        const others = GANTT_CSV_TABLES.filter((name) => name !== options.table && tableOf(model, name).length > 0);
        if (others.length || model.scenarios.length || model.versions.length || model.extensions.length || model.provenance.length || model.levelingDecisions.length || model.customFields.length)
            ledger.add(loss('omitted', 'csv-document', `CSV holds only the ${options.table} table; the rest of the document is not exported.`, '$'));
        const losses = ledger.all;
        const pending = lossReview(losses, options.acceptedLossIds);
        if (pending.length) return failure('invalid', pending);
        bounds.progress('Writing CSV', records.length, records.length);
        const bytes = utf8(`${lines.join('\r\n')}\r\n`);
        return success(artifact(snapshot, { bytes, filename: `${fileStem(model.name, 'gantt')}-${options.table}.csv`, losses, mediaType: 'text/csv;charset=utf-8' }));
    });
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Import                                                                                                                               */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

class Cells {
    readonly diagnostics: ReturnType<typeof diagnostic>[] = [];
    count = 0;
    add(code: string, message: string, row: number, column: string): void {
        this.count++;
        if (this.diagnostics.length < MAX_CELL_DIAGNOSTICS) this.diagnostics.push(diagnostic(code, message, { path: `$.rows[${row}].${column}`, source: { column, file: 'csv', line: row + 1, row } }));
    }
}

function importCell(column: GanttCsvColumn, raw: string, policy: FormulaPolicy, bounds: Bounds, row: number, sink: Cells, losses: LossLedger): unknown {
    let text = raw;
    if (text === '') return undefined;
    const fail = (message: string): undefined => {
        sink.add('csv-value-invalid', message, row, column.source);
        return undefined;
    };
    switch (column.type) {
        case 'text':
        case 'json': {
            if (policy === 'escape' && text.startsWith("'") && FORMULA_START.test(text.slice(1))) text = text.slice(1);
            else if (policy === 'reject' && FORMULA_START.test(text)) return fail(`"${column.source}" holds formula-like text.`);
            if (column.type === 'text') return text;
            if (utf8(text).length > bounds.maxExtensionBytes) return fail(`"${column.source}" exceeds the extension size limit.`);
            try {
                const value = JSON.parse(text) as unknown;
                if (depthOf(value) > bounds.maxDepth) return fail(`"${column.source}" exceeds the nesting depth limit.`);
                return value;
            } catch {
                return fail(`"${column.source}" is not valid JSON.`);
            }
        }
        case 'integer': {
            if (!/^-?\d+$/.test(text.trim())) return fail(`"${column.source}" is not an integer: ${JSON.stringify(text)}.`);
            const value = Number(text);
            return Number.isSafeInteger(value) ? value : fail(`"${column.source}" is outside the safe integer range.`);
        }
        case 'decimal': {
            const scaled = parseDecimal(text);
            return scaled === null ? fail(`"${column.source}" is not an exact decimal with at most nine fractional digits.`) : formatDecimal(scaled);
        }
        case 'boolean': {
            const lower = text.trim().toLowerCase();
            if (['true', '1', 'yes'].includes(lower)) return true;
            if (['false', '0', 'no'].includes(lower)) return false;
            return fail(`"${column.source}" is not a boolean.`);
        }
        case 'quantity': {
            const scaled = parseDecimal(text);
            return scaled === null ? fail(`"${column.source}" is not an exact decimal quantity.`) : { unit: column.unit, value: formatDecimal(scaled) };
        }
        case 'date':
            return /^\d{4}-\d{2}-\d{2}$/.test(text.trim()) && !Number.isNaN(Date.parse(`${text.trim()}T00:00:00Z`)) && new Date(`${text.trim()}T00:00:00Z`).toISOString().startsWith(text.trim())
                ? text.trim()
                : fail(`"${column.source}" is not a YYYY-MM-DD date.`);
        case 'instant': {
            if (column.dateConvention === 'instant') {
                const ms = instantMs(text.trim());
                return Number.isNaN(ms) ? fail(`"${column.source}" is not an RFC 3339 instant with an offset.`) : toInstant(ms);
            }
            const resolved = resolveLocal(text, column.sourceZone as string);
            if (resolved.ok === false)
                return fail(resolved.reason === 'invalid' ? `"${column.source}" is not a local date and time.` : `"${column.source}" is ${resolved.reason === 'ambiguous' ? 'ambiguous' : 'a nonexistent time'} in ${column.sourceZone}.`);
            losses.add(loss('converted', `csv-local:${column.field}`, `Project-local "${column.source}" values were resolved in ${column.sourceZone}.`, `$.columns.${column.source}`));
            return toInstant(resolved.ms);
        }
    }
}

/**
 * Replacing a table leaves records of other tables that refer to what is gone (dependencies and assignments of replaced tasks,
 * assignments of replaced resources). They are dropped from the candidate and reported as omitted losses, never left dangling.
 */
function pruneDependents(base: GanttReadonly<GanttModel>, next: Record_, table: GanttCsvTable, replaced: readonly Record_[], ledger: LossLedger): void {
    if (table === 'tasks') {
        const project = base.projects.length === 1 ? base.projects[0]?.id : undefined;
        const keys = new Set(replaced.map((task) => `${(task['projectId'] as string | undefined) ?? project}\u0000${task['id'] as string}`));
        const has = (ref: { projectId: string; taskId: string }): boolean => keys.has(`${ref.projectId}\u0000${ref.taskId}`);
        const dependencies = base.dependencies.filter((dep) => has(dep.from) && has(dep.to));
        const assignments = base.assignments.filter((assignment) => has(assignment.task));
        if (dependencies.length < base.dependencies.length) ledger.add(loss('omitted', 'csv-dependent:dependencies', 'Dependencies of tasks that the CSV does not contain were dropped.', '$.dependencies'));
        if (assignments.length < base.assignments.length) ledger.add(loss('omitted', 'csv-dependent:assignments', 'Assignments of tasks that the CSV does not contain were dropped.', '$.assignments'));
        next['dependencies'] = dependencies;
        next['assignments'] = assignments;
    } else if (table === 'resources') {
        const keys = new Set(replaced.map((resource) => `${(resource['scope'] as { kind: string; projectId?: string } | undefined)?.kind ?? ''}\u0000${resource['id'] as string}`));
        const assignments = base.assignments.filter((assignment) => keys.has(`${assignment.resource.scope}\u0000${assignment.resource.resourceId}`));
        if (assignments.length < base.assignments.length) ledger.add(loss('omitted', 'csv-dependent:assignments', 'Assignments of resources that the CSV does not contain were dropped.', '$.assignments'));
        next['assignments'] = assignments;
    }
}

/**
 * Maps explicit CSV columns into one detached native table, validates the complete candidate through the model factory and leaves every
 * store unchanged. The base `model` supplies scope, referenced records and unit conversions; only the selected table is replaced.
 */
export function importGanttCsv(text: string, mapping: GanttCsvMapping, options: GanttCsvImportOptions): Promise<GanttResult<GanttImportCandidate>> {
    return run(async () => {
        const bounds = createBounds(options);
        bounds.check();
        if (typeof text !== 'string') stop('csv-source-invalid', 'The CSV source must be text.');
        const delimiter = checkDelimiter(options.delimiter);
        const policy = options.formulaPolicy;
        if (!['escape', 'reject', 'raw'].includes(policy)) stop('csv-formula-policy', "formulaPolicy is required: 'escape', 'reject' or 'raw'.", { path: '$.formulaPolicy' });
        const columns = mapping.columns;
        checkColumns(columns, options.table);
        if (!mapping.model) stop('csv-model-required', 'The mapping needs a base model.', { path: '$.mapping.model' });
        if (text.length > bounds.maxSourceBytes || utf8(text).length > bounds.maxSourceBytes) stop('limit-exceeded', `The CSV exceeds ${bounds.maxSourceBytes} bytes.`, { path: '$.maxSourceBytes' });
        const source = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
        bounds.progress('Parsing CSV', 0);
        const rows = parseDelimited(source, delimiter, bounds);
        if (rows.length === 0) stop('csv-empty', 'The CSV has no header row.');
        const header = rows[0]!.cells.map((cell) => cell.trim());
        const records = rows.length - 1;
        if (records > bounds.maxRecords) stop('limit-exceeded', `The CSV has ${records} records; the limit is ${bounds.maxRecords}.`, { path: '$.maxRecords' });
        const positions = columns.map((column) => {
            const at = header.indexOf(column.source);
            if (at < 0) stop('csv-column-missing', `The header has no "${column.source}" column.`, { path: `$.columns.${column.source}`, source: { column: column.source, file: 'csv', line: 1 } });
            return at;
        });
        const sink = new Cells();
        const ledger = new LossLedger();
        const out: Record_[] = [];
        for (let r = 1; r < rows.length; r++) {
            if ((r & 0x3ff) === 0) {
                bounds.check();
                bounds.progress('Mapping CSV', r, records);
            }
            const row = rows[r]!;
            if (row.cells.length !== header.length) {
                sink.add('csv-row-width', `Line ${row.line} has ${row.cells.length} fields; the header has ${header.length}.`, r, '*');
                continue;
            }
            const record: Record_ = {};
            columns.forEach((column, c) => {
                const value = importCell(column, row.cells[positions[c] as number] as string, policy, bounds, r, sink, ledger);
                if (value !== undefined) setPath(record, column.field, value);
            });
            out.push(record);
        }
        if (sink.count > 0) {
            const extra = sink.count > sink.diagnostics.length ? [diagnostic('csv-more-errors', `${sink.count - sink.diagnostics.length} more cell errors were not listed.`, { severity: 'info' })] : [];
            return failure('invalid', [...sink.diagnostics, ...extra]);
        }
        bounds.progress('Validating candidate', records, records);
        const base = mapping.model as GanttReadonly<GanttModel>;
        const next: Record_ = { ...(base as unknown as Record_), [options.table]: out };
        pruneDependents(base, next, options.table, out, ledger);
        const built = createGanttModel(next as unknown as GanttModelInput);
        if (!built.ok) return failure('invalid', built.diagnostics);
        return success(createCandidate({ diagnostics: built.diagnostics, idMap: built.value.externalIds, losses: ledger.all as readonly Loss[], model: built.value, profile: `csv:${options.table}` }), built.diagnostics);
    });
}
