/**
 * `exportPlugin()`: the rows of the grid as CSV, an Excel workbook (`.xlsx`), an HTML document or a table to print. The file follows what the
 * user sees: the sort, the filters and the visible columns. The scope picks the rows (`view`, `page`, `selection`, `all`).
 */
import type {
    DataGridExportResult,
    DataGridColumnDef,
    DataGridCsvOptions,
    DataGridCsvResult,
    DataGridExportApi,
    DataGridExportFormat,
    DataGridExportOptions,
    DataGridExportRows,
    DataGridExportScope,
    DataGridFlatRow,
    DataGridHtmlOptions,
    DataGridHtmlResult,
    DataGridLocaleText,
    DataGridPlugin,
    DataGridPrintOptions,
    DataGridPrintResult,
    DataGridXlsxOptions,
    DataGridXlsxResult,
    RowIndex,
    XlsxColumn,
    XlsxColumnType,
    XlsxRow,
    XlsxSheetInput
} from '@openng/optimus-ui/types/datagrid';
import { selectionBlock } from './clipboard';
import { createDataGridEngine, type DataGridEngine } from './engine';
import { csvLines, guardFormula, utf16le, utf8, writeXlsx } from './io';
import { defineDataGridPlugin } from './plugin';
import { aggregateValues, defaultAggregation, normalizeKey } from './rows';
import { keyReader } from './transactions';
import { isDataRowId, structureBaseOf } from './row-structure';
import { countText } from './text';

/** Most rows an export holds unless `exportLimit` says otherwise. */
export const EXPORT_LIMIT = 1_000_000;
/** Most rows a print holds unless `printLimit` says otherwise. */
export const PRINT_LIMIT = 100_000;

/** The text of a file name: `download` when none is given. */
const fileNameOf = (options: DataGridExportOptions): string => (options.fileName && options.fileName.trim() !== '' ? options.fileName : 'download');

/** Reads a limit: a number of zero or more, else the default (a bare attribute is the empty text, which is no number). */
export function readLimit(value: unknown, fallback: number): number {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : fallback;
}

/** A raw value as the text a file holds: dates are ISO text so the file does not depend on a locale. */
export function rawText(value: unknown): string {
    if (value === null || value === undefined) return '';
    if (value instanceof Date) {
        if (Number.isNaN(value.getTime())) return '';
        const midnight = value.getHours() === 0 && value.getMinutes() === 0 && value.getSeconds() === 0 && value.getMilliseconds() === 0;
        return midnight ? `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}` : value.toISOString();
    }
    if (typeof value === 'object') {
        try {
            return JSON.stringify(value);
        } catch {
            return String(value);
        }
    }
    return String(value);
}

const CURRENCY_SYMBOLS: Readonly<Record<string, string>> = { EUR: '€', GBP: '£', JPY: '¥', USD: '$' };

/** The Excel number format that matches the `Intl.NumberFormat` options of a column, or undefined (Excel's General) when there is none. */
export function excelFormatOf(format: DataGridColumnDef['format']): string | undefined {
    if (!format || !('style' in format || 'minimumFractionDigits' in format || 'maximumFractionDigits' in format || 'useGrouping' in format)) return undefined;
    const f = format as Intl.NumberFormatOptions;
    if (f.notation === 'compact' || f.style === 'unit') return undefined;
    const currency = f.style === 'currency' ? (f.currency ?? '').toUpperCase() : '';
    const defaultDigits = currency === 'JPY' ? 0 : currency ? 2 : f.style === 'percent' ? 0 : undefined;
    const digits = f.minimumFractionDigits ?? f.maximumFractionDigits ?? defaultDigits;
    const decimals = digits !== undefined && digits > 0 ? `.${'0'.repeat(digits)}` : '';
    if (f.style === 'percent') return `0${decimals}%`;
    const grouped = f.useGrouping === true || (f.useGrouping !== false && (currency !== '' || f.style === 'decimal'));
    const body = `${grouped ? '#,##0' : '0'}${decimals}`;
    if (currency) return `"${CURRENCY_SYMBOLS[currency] ?? currency}"${body}`;
    if (f.style === 'decimal' || f.minimumFractionDigits !== undefined || f.maximumFractionDigits !== undefined || f.useGrouping !== undefined) return body;
    return undefined;
}

const escapeHtml = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const SAFE_HREF = /^(https?:|mailto:)/i;

/** Whether an address may become a link: only http, https and mailto; `javascript:` and every other scheme stay text. */
export function isSafeHref(href: string): boolean {
    return SAFE_HREF.test([...href.trim()].filter((char) => char.charCodeAt(0) > 32).join(''));
}

const HTML_STYLE =
    'body{font:14px system-ui,sans-serif;margin:24px}table{border-collapse:collapse}th,td{border:1px solid #d4d4d8;padding:4px 8px;text-align:start}th{background:#f4f4f5}td.n{text-align:end;font-variant-numeric:tabular-nums}tr.g td{font-weight:600}td[title]{text-decoration:underline dotted}' +
    Array.from({ length: 16 }, (_, level) => `tr.g[data-level="${level}"] td:first-child{padding-inline-start:${6 + 16 * level}px}`).join('');

const LEVEL_STYLE = Array.from({ length: 16 }, (_, level) => `tr.g[data-level="${level}"] td:first-child{padding-inline-start:${6 + 16 * level}px}`).join('');

/** The style of the table `print` lays out: the page of the browser, not a document to open. */
const PRINT_STYLE = `
body { margin: 0; font: 10pt system-ui, -apple-system, 'Segoe UI', sans-serif; color: #000; }
h1 { font-size: 14pt; margin: 0 0 8pt; }
table { width: 100%; border-collapse: collapse; }
thead { display: table-header-group; }
th, td { padding: 3px 6px; border-bottom: 1px solid #ccc; text-align: start; white-space: nowrap; }
th { font-weight: 600; border-bottom: 1px solid #000; }
td.n { text-align: end; font-variant-numeric: tabular-nums; }
tr { break-inside: avoid; }
tr.g td { font-weight: 600; background: #f3f4f6; }
${LEVEL_STYLE}
`;

/** The exporter. */
export function exportPlugin(): DataGridPlugin<undefined, DataGridExportApi> {
    return defineDataGridPlugin<undefined, DataGridExportApi>(
        'export',
        (context) => {
            const engine = context.engine as DataGridEngine;
            const limits = { exportLimit: EXPORT_LIMIT, printLimit: PRINT_LIMIT };

            /** The slots of the rows of an index, each once: a frozen row that is also in the body is not written twice. */
            const slotsOf = (index: RowIndex): number[] => {
                const seen = new Set<number>();
                const slots: number[] = [];
                // Group headers, footers and detail panels are not rows of data. Rows hidden by a closed group are rows of the view all the same.
                const hidden = structureBaseOf(index.structure)?.dataRows;
                if (hidden) {
                    for (let i = 0; i < hidden.length; i++) {
                        const slot = hidden[i] as number;
                        if (!seen.has(slot)) {
                            seen.add(slot);
                            slots.push(slot);
                        }
                    }
                    return slots;
                }
                for (let i = 0; i < index.length; i++) {
                    const slot = index.order[i] as number;
                    if (!isDataRowId(slot) || seen.has(slot)) continue;
                    seen.add(slot);
                    slots.push(slot);
                }
                return slots;
            };

            const slotsOfScope = (scope: DataGridExportScope): number[] => {
                switch (scope) {
                    case 'all':
                        return Array.from({ length: engine.getSource().rowCount }, (_, i) => i);
                    case 'page':
                        return slotsOf(engine.getRowIndex());
                    case 'selection': {
                        const selection = engine.getSelection();
                        const unpaged = slotsOf(engine.getUnpagedRowIndex());
                        const block = selection.ranges.length > 0 ? selectionBlock(engine) : null;
                        if (block && block !== 'refused') return block.rows.map((row) => engine.getSource().rowOfKey(row.key)).filter((slot) => slot >= 0);
                        return unpaged.filter((slot) => engine.isSelected(engine.getSource().getKey(slot)));
                    }
                    default:
                        return slotsOf(engine.getUnpagedRowIndex());
                }
            };

            const scopeOf = (options: DataGridExportOptions): DataGridExportScope => (options.selectionOnly === true ? 'selection' : (options.scope ?? 'view'));

            const holdsData = (field: string): boolean => {
                if (engine.getColumnDef(field)?.valueGetter) return true;
                const source = engine.getSource();
                const n = Math.min(source.rowCount, 50);
                if (n === 0) return true;
                for (let i = 0; i < n; i++) if (engine.getValueOfRow(i, field) !== undefined) return true;
                return false;
            };

            const fields = (options: DataGridExportOptions): readonly string[] => {
                if (options.fields) return options.fields;
                if (scopeOf(options) === 'selection' && engine.getSelection().ranges.length > 0) {
                    const block = selectionBlock(engine);
                    if (block && block !== 'refused') return block.fields.filter((field) => engine.getColumnDef(field)?.exportable !== false);
                }
                const visible = engine.columns.visible();
                if (visible.length === 0) {
                    // With no columns declared the export takes the keys of the first row.
                    const first = engine.getSource().rowCount > 0 ? engine.getItemOfRow(0) : undefined;
                    return first !== null && typeof first === 'object' ? Object.keys(first as object) : [];
                }
                return visible.filter((field) => engine.getColumnDef(field)?.exportable !== false && holdsData(field));
            };

            const headerOf = (field: string, options: DataGridExportOptions): string => {
                const mapped = options.headers?.[field];
                if (mapped !== undefined) return mapped;
                if (options.headerText === 'field') return field;
                const def = engine.getColumnDef(field);
                return def?.exportHeader ?? options.titleOf?.(field) ?? engine.titleOf(field);
            };

            const rows = (scope: DataGridExportScope): DataGridExportRows => {
                const slots = slotsOfScope(scope);
                return { at: (index) => slots[index] as number, count: slots.length };
            };

            const cellText = (slot: number, field: string, formatted: boolean): string => (formatted ? engine.getFormattedOfRow(slot, field) : rawText(engine.getValueOfRow(slot, field)));

            /**
             * The rows of a grouped view in order, as the original writes them: a line for every group (its value in the first column and the aggregates
             * of the columns that have one) above its rows. Null when nothing is grouped, or the scope is not the view.
             */
            const groupedRows = (options: DataGridExportOptions): readonly DataGridFlatRow[] | null => {
                if (scopeOf(options) !== 'view') return null;
                const group = engine.use('group');
                if (!group || group.isPaused() || group.getGroupBy().length === 0) return null;
                const flat = group.flatRows().filter((row) => row.kind !== 'footer');
                return flat.some((row) => row.kind === 'group') ? flat : null;
            };

            const csvChunks = function* (options: DataGridCsvOptions = {}): Generator<string> {
                const list = fields(options);
                const scoped = rows(scopeOf(options));
                const flat = groupedRows(options);
                const formatted = options.formatted === true;
                const groupCell = (row: DataGridFlatRow, field: string): string => {
                    if (field === list[0]) return formatted ? engine.formatValue(row.field ?? field, row.value, 'label') : rawText(row.value);
                    const value = row.aggregates?.[field];
                    if (value === undefined || value === null) return '';
                    return formatted ? engine.formatValue(field, value, 'aggregate') : rawText(typeof value === 'number' ? Number(value.toPrecision(15)) : value);
                };
                yield* csvLines({
                    cell: (row, field) => {
                        const entry = flat?.[row];
                        if (!entry) return cellText(scoped.at(row), field, formatted);
                        return entry.kind === 'group' ? groupCell(entry, field) : cellText(entry.slot as number, field, formatted);
                    },
                    ...(options.chunkRows !== undefined ? { chunkRows: options.chunkRows } : {}),
                    fields: list,
                    ...(options.formulaGuard !== undefined ? { formulaGuard: options.formulaGuard } : {}),
                    header: (field) => headerOf(field, options),
                    rowCount: flat ? flat.length : scoped.count,
                    ...(options.separator !== undefined ? { separator: options.separator } : {})
                });
            };

            const csv = (options: DataGridCsvOptions = {}): DataGridCsvResult => {
                const parts = [...csvChunks(options)];
                if (options.bom !== false && options.encoding !== 'utf-16le') parts.unshift('﻿');
                return { fileName: `${fileNameOf(options)}.csv`, parts, rows: rows(scopeOf(options)).count };
            };

            const typeOf = (field: string, def: DataGridColumnDef | undefined): XlsxColumnType => {
                const type = engine.getDataType(field);
                if (type === 'number') return (def?.format as Intl.NumberFormatOptions | undefined)?.style === 'percent' ? 'percent' : 'number';
                if (type === 'date') return 'date';
                if (type === 'boolean') return 'boolean';
                return 'string';
            };

            const xlsxSheet = (options: DataGridXlsxOptions = {}): XlsxSheetInput => {
                const list = fields(options);
                const scoped = rows(scopeOf(options));
                const formatted = options.formatted === true;
                const columns: XlsxColumn[] = list.map((field) => {
                    const def = engine.getColumnDef(field);
                    const type = typeOf(field, def);
                    const format = def?.exportFormat ?? excelFormatOf(def?.format);
                    const aggregate = def?.aggregate;
                    return {
                        field,
                        ...(format !== undefined ? { format } : {}),
                        title: headerOf(field, options),
                        ...(options.totals && typeof aggregate === 'string' ? { total: aggregate } : {}),
                        type,
                        ...(options.timeZone === 'UTC' ? { utc: true } : {}),
                        width: Math.max(8, Math.round(engine.getColumnWidth(field) / 7))
                    };
                });
                const valueAt = (slot: number, field: string, type: XlsxColumnType): unknown => {
                    const value = engine.getValueOfRow(slot, field);
                    if (type === 'string' && formatted) return engine.getFormattedOfRow(slot, field);
                    return value === undefined ? null : value;
                };
                const totalRow = (): XlsxRow => {
                    const values: unknown[] = list.map((field) => {
                        const def = engine.getColumnDef(field);
                        if (def?.aggregate === undefined) return null;
                        const column = new Array<unknown>(scoped.count);
                        for (let i = 0; i < scoped.count; i++) column[i] = engine.getValueOfRow(scoped.at(i), field);
                        return aggregateValues(column, def.aggregate ?? defaultAggregation(engine.getDataType(field)), { field, valuesOf: () => [] }) ?? null;
                    });
                    const label = options.totalLabel ?? 'Total';
                    const at = list.findIndex((field) => engine.getColumnDef(field)?.aggregate === undefined);
                    if (at >= 0) values[at] = label;
                    return { kind: 'total', level: 0, values };
                };
                const dataCount = scoped.count;
                const sheet: XlsxSheetInput = {
                    columns,
                    ...(options.chunkRows !== undefined ? { chunkRows: options.chunkRows } : {}),
                    ...(options.compress ? { compress: options.compress } : {}),
                    name: options.sheetName ?? fileNameOf(options),
                    row: (index) => (index >= dataCount ? totalRow() : { kind: 'data', level: 0, values: list.map((field, c) => valueAt(scoped.at(index), field, (columns[c] as XlsxColumn).type)) }),
                    rowCount: dataCount + (options.totals && dataCount > 0 ? 1 : 0),
                    ...(options.yield ? { yield: options.yield } : {})
                };
                return sheet;
            };

            const xlsx = async (options: DataGridXlsxOptions = {}): Promise<DataGridXlsxResult> => {
                const sheet = xlsxSheet(options);
                const bytes = await (options.writer ?? writeXlsx)(sheet);
                return { bytes, fileName: `${fileNameOf(options)}.xlsx`, rows: rows(scopeOf(options)).count };
            };

            const tableHtml = function* (options: DataGridHtmlOptions, guard: boolean): Generator<string, number> {
                const list = fields(options);
                const scoped = rows(scopeOf(options));
                const flat = groupedRows(options);
                const numeric = list.map((field) => {
                    const def = engine.getColumnDef(field);
                    const type = engine.getDataType(field);
                    return def?.align === 'end' || ((type === 'number' || type === 'bigint') && def?.align === undefined);
                });
                yield `<table><thead><tr>${list.map((field) => `<th>${escapeHtml(guard ? guardFormula(headerOf(field, options), options.formulaGuard, field) : headerOf(field, options))}</th>`).join('')}</tr></thead><tbody>`;
                let chunk = '';
                const count = flat ? flat.length : scoped.count;
                for (let r = 0; r < count; r++) {
                    const entry = flat?.[r];
                    if (entry?.kind === 'group') {
                        // A group line: its value, then the shown aggregates of the columns that have one.
                        let line = `<tr class="g" data-level="${entry.level - 1}">`;
                        list.forEach((field, c) => {
                            let text = '';
                            if (c === 0) text = engine.formatValue(entry.field ?? field, entry.value, 'label');
                            else if (entry.aggregates?.[field] !== undefined && entry.aggregates[field] !== null) text = engine.formatValue(field, entry.aggregates[field], 'aggregate');
                            line += `<td${numeric[c] && c > 0 ? ' class="n"' : ''}>${escapeHtml(guard ? guardFormula(text, options.formulaGuard, field) : text)}</td>`;
                        });
                        chunk += `${line}</tr>`;
                    } else {
                        const slot = entry ? (entry.slot as number) : scoped.at(r);
                        let line = entry ? `<tr data-level="${entry.level - 1}">` : '<tr>';
                        list.forEach((field, c) => {
                            const value = engine.getValueOfRow(slot, field);
                            const shown = engine.getFormattedOfRow(slot, field);
                            const text = guard ? guardFormula(options.formatted === false ? rawText(value) : shown, options.formulaGuard, field) : shown;
                            const extra = options.cell?.({ field, text, value });
                            const classes = [numeric[c] ? 'n' : '', extra?.class ?? ''].filter(Boolean).join(' ');
                            const body = extra?.href && isSafeHref(extra.href) ? `<a href="${escapeHtml(extra.href)}">${escapeHtml(text)}</a>` : escapeHtml(text);
                            line += `<td${classes ? ` class="${escapeHtml(classes)}"` : ''}${extra?.note ? ` title="${escapeHtml(extra.note)}"` : ''}>${body}</td>`;
                        });
                        chunk += `${line}</tr>`;
                    }
                    if ((r + 1) % 2000 === 0) {
                        yield chunk;
                        chunk = '';
                    }
                }
                yield `${chunk}</tbody></table>`;
                return count;
            };

            const documentHtml = function* (options: DataGridHtmlOptions, guard: boolean, forPrint = false): Generator<string, number> {
                const lang = engine.getLocale() ?? 'en';
                const title = forPrint ? (options.title !== undefined ? `<title>${escapeHtml(options.title)}</title>` : '') : `<title>${escapeHtml(options.title ?? fileNameOf(options))}</title>`;
                yield `<!doctype html><html lang="${escapeHtml(lang)}"><head><meta charset="utf-8">${title}<style>${forPrint ? PRINT_STYLE : HTML_STYLE}</style></head><body>${options.title !== undefined ? `<h1>${escapeHtml(options.title)}</h1>` : ''}`;
                const count = yield* tableHtml(options, guard);
                yield '</body></html>';
                return count;
            };

            const htmlChunks = (options: DataGridHtmlOptions = {}): Generator<string, number> => documentHtml({ formatted: true, ...options }, true);

            const html = (options: DataGridHtmlOptions = {}): DataGridHtmlResult => {
                const generator = htmlChunks(options);
                let text = '';
                for (;;) {
                    const step = generator.next();
                    if (step.done) return { fileName: `${fileNameOf(options)}.html`, rows: step.value, text };
                    text += step.value;
                }
            };

            const printable = (options: DataGridPrintOptions = {}): DataGridPrintResult => {
                const scope = scopeOf(options);
                const count = rows(scope).count;
                if (count > limits.printLimit) {
                    engine.events.emit('printRequest', { columns: fields(options).length, limit: limits.printLimit, rows: count, scope });
                    return { html: '', rows: 0 };
                }
                const generator = documentHtml({ formatted: true, ...options }, false, true);
                let text = '';
                for (;;) {
                    const step = generator.next();
                    if (step.done) return { html: text, rows: step.value };
                    text += step.value;
                }
            };

            const data = (options: DataGridExportOptions = {}): { data: readonly unknown[]; fields: readonly string[] } => {
                const scoped = rows(scopeOf(options));
                return { data: Array.from({ length: scoped.count }, (_, i) => engine.getItemOfRow(scoped.at(i))), fields: fields(options) };
            };

            const MIME: Readonly<Record<DataGridExportFormat, string>> = {
                csv: 'text/csv;charset=utf-8;',
                html: 'text/html;charset=utf-8',
                xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            };

            /**
             * Server and infinite data: the rows are read through `getRows` in requests of 5,000 (the selected keys in one), and a grid made of them
             * writes the file, so it follows the columns, the formats and the headers of this one.
             */
            const runOnServer = async (format: DataGridExportFormat, options: DataGridCsvOptions | DataGridXlsxOptions | DataGridHtmlOptions): Promise<DataGridExportResult | null> => {
                const server = engine.use('server');
                if (!server) return null;
                const scope = scopeOf(options);
                const selection = engine.getSelection();
                const total = engine.getSource().rowCount;
                const page = engine.use('pagination')?.getState();
                let count: number;
                if (scope === 'selection') count = selection.all ? Math.max(0, total - selection.keys.size) : selection.keys.size;
                else if (scope === 'page' && page?.paginator) count = Math.min(page.rows, Math.max(0, total - page.first));
                else count = total;
                if (count === 0) return null;
                if (count > limits.exportLimit) {
                    engine.events.emit('exportRequest', { format, limit: limits.exportLimit, options: options as DataGridCsvOptions | DataGridXlsxOptions, rows: count, scope });
                    return null;
                }
                const reader = keyReader(engine.getDataKey() || undefined);
                let fetched: unknown[];
                if (scope === 'selection' && !selection.all) fetched = await server.fetchRows({ keys: [...selection.keys] });
                else {
                    fetched = await server.fetchRows({ chunk: 5000, limit: limits.exportLimit + 1, start: scope === 'page' && page?.paginator ? page.first : 0 });
                    if (scope === 'page' && page?.paginator) fetched = fetched.slice(0, page.rows);
                    else if (fetched.length > limits.exportLimit) {
                        engine.events.emit('exportRequest', { format, limit: limits.exportLimit, options: options as DataGridCsvOptions | DataGridXlsxOptions, rows: fetched.length, scope });
                        return null;
                    }
                    if (scope === 'selection') {
                        const left = new Set([...selection.keys].map((key) => normalizeKey(key)));
                        fetched = fetched.filter((row, i) => !left.has(normalizeKey(reader(row, i))));
                    }
                }
                if (fetched.length === 0) return null;
                const copy = createDataGridEngine({
                    data: fetched as never[],
                    ...(engine.getDataKey() ? { dataKey: engine.getDataKey() } : {}),
                    exportLimit: Number.MAX_SAFE_INTEGER,
                    plugins: [exportPlugin()],
                    ...(engine.getLocale() ? { locale: engine.getLocale() as string } : {})
                });
                for (const field of engine.columns.visible()) {
                    const def = engine.getColumnDef(field);
                    if (def) copy.registerColumn(def);
                }
                if (options.exportFunction) {
                    options.exportFunction({ data: fetched, fields: fields({ ...options, scope: 'all' }) });
                    return null;
                }
                const written = await (copy.use('export') as DataGridExportApi).run(format, { ...options, scope: 'all' });
                if (written) engine.announce(countText(engine.localeText().exportReady, written.rows, engine.getLocale(), { file: written.fileName }));
                return written;
            };

            const run: DataGridExportApi['run'] = async (format, options = {}) => {
                if (engine.getDataMode() !== 'client') return runOnServer(format, options);
                const scope = scopeOf(options);
                const count = rows(scope).count;
                if (count === 0) return null;
                if (count > limits.exportLimit) {
                    engine.events.emit('exportRequest', { format, limit: limits.exportLimit, options: options as DataGridCsvOptions | DataGridXlsxOptions, rows: count, scope });
                    return null;
                }
                if (options.exportFunction) {
                    options.exportFunction(data(options));
                    return null;
                }
                let blob: Blob;
                let fileName: string;
                if (format === 'csv') {
                    const result = csv(options as DataGridCsvOptions);
                    fileName = result.fileName;
                    if ((options as DataGridCsvOptions).encoding === 'utf-16le') {
                        blob = new Blob([utf16le(result.parts.join(''), (options as DataGridCsvOptions).bom !== false) as BlobPart], { type: 'text/csv;charset=utf-16le' });
                    } else blob = new Blob([...result.parts], { type: MIME.csv });
                } else if (format === 'xlsx') {
                    const result = await xlsx(options as DataGridXlsxOptions);
                    fileName = result.fileName;
                    blob = new Blob([result.bytes as BlobPart], { type: MIME.xlsx });
                } else {
                    const result = html(options as DataGridHtmlOptions);
                    fileName = result.fileName;
                    blob = new Blob([utf8(result.text) as BlobPart], { type: MIME.html });
                }
                const text: DataGridLocaleText = engine.localeText();
                engine.announce(countText(text.exportReady, count, engine.getLocale(), { file: fileName }));
                return { blob, fileName, format, rows: count };
            };

            const api: DataGridExportApi = {
                csv,
                csvChunks,
                data,
                fields,
                getLimits: () => ({ ...limits }),
                html,
                htmlChunks,
                printable,
                rows,
                run,
                setLimits(next) {
                    if ('exportLimit' in next) limits.exportLimit = readLimit(next.exportLimit, EXPORT_LIMIT);
                    if ('printLimit' in next) limits.printLimit = readLimit(next.printLimit, PRINT_LIMIT);
                },
                xlsx,
                xlsxSheet
            };

            const command =
                (format: DataGridExportFormat) =>
                ({ args }: { args?: Readonly<Record<string, unknown>> }) =>
                    run(format, (args ?? {}) as DataGridCsvOptions);
            context.registerCommand('export.csv', command('csv'), { args: exportArgs(), description: 'Write the rows of the scope as a CSV file.' });
            context.registerCommand('export.xlsx', command('xlsx'), {
                args: { ...exportArgs(), 'sheetName?': 'string: the name of the sheet', 'totals?': 'boolean: add a totals row' },
                description: 'Write the rows of the scope as an Excel workbook.'
            });
            context.registerCommand('export.html', command('html'), { args: { ...exportArgs(), 'title?': 'string: the title of the document' }, description: 'Write the rows of the scope as an HTML document.' });
            return api;
        },
        { contributes: { commands: ['export.csv', 'export.xlsx', 'export.html'] }, modes: ['client', 'server', 'infinite'] }
    );
}

function exportArgs(): Record<string, string> {
    return {
        'fields?': 'array: the fields to export, in order',
        'fileName?': 'string: the name of the file, without an extension',
        'formatted?': 'boolean: write the text the grid shows instead of the raw value',
        'headerText?': "string: 'title' or 'field'",
        'scope?': "string: 'view', 'page', 'selection' or 'all'",
        'selectionOnly?': 'boolean: the same as scope selection'
    };
}

/** The announcement that a file is ready: `{file} is ready, {count} rows`. */
export function describeExportReady(labels: DataGridLocaleText, file: string, count: number, locale?: string): string {
    return countText(labels.exportReady, count, locale, { file });
}
