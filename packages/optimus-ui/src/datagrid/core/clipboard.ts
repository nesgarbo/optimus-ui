/**
 * The clipboard: what a copy puts on it (tab separated text and an HTML table, with the formula guard) and what a paste reads from it
 * (tab separated rows with quoted values, or an HTML table), written into editable cells through `editingPlugin()`.
 */
import type { DataGridCopyResult, DataGridFormulaGuard, DataGridPasteEvent } from '@openng/optimus-ui/types/datagrid';
import { cellsOfRange } from './cell-utils';
import type { DataGridEngine } from './engine';
import { guardFormula, unguardFormula } from './io';
import { resolveRanges, type DataGridResolvedRange } from './selection';
import { countText } from './text';

/** Cells a copy may hold before `copyRequest` is emitted instead. */
export const DEFAULT_COPY_LIMIT = 100_000;

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Reading                                                                                                                              */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/**
 * Reads clipboard text as tab separated rows: quoted values (a quote is doubled), values with tabs and line breaks inside quotes, both kinds
 * of line ending. A trailing line break adds no row. The quote of the formula guard is taken off.
 */
export function parseClipboardText(text: string): string[][] {
    const rows: string[][] = [];
    let row: string[] = [];
    let cell = '';
    let quoted = false;
    let open = false;
    const endCell = (): void => {
        row.push(unguardFormula(cell));
        cell = '';
    };
    for (let i = 0; i < text.length; i++) {
        const char = text[i] as string;
        if (quoted) {
            if (char === '"') {
                if (text[i + 1] === '"') {
                    cell += '"';
                    i++;
                } else quoted = false;
            } else cell += char;
            continue;
        }
        if (char === '"' && cell === '') {
            quoted = true;
            open = true;
        } else if (char === '\t') {
            endCell();
            open = true;
        } else if (char === '\n' || char === '\r') {
            if (char === '\r' && text[i + 1] === '\n') i++;
            endCell();
            rows.push(row);
            row = [];
            open = false;
        } else {
            cell += char;
            open = true;
        }
    }
    if (open || cell !== '') {
        endCell();
        rows.push(row);
    }
    return rows;
}

const ENTITIES: Readonly<Record<string, string>> = { amp: '&', apos: "'", gt: '>', lt: '<', nbsp: ' ', quot: '"' };

function decodeEntities(text: string): string {
    return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
        if (entity[0] === '#') {
            const code = entity[1]?.toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
            return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
        }
        return ENTITIES[entity.toLowerCase()] ?? match;
    });
}

/** Reads the first table of an HTML text: only the text of its cells is kept, nothing in it runs or loads. Null when there is no table. */
export function parseClipboardHtml(html: string): string[][] | null {
    const table = /<table\b[\s\S]*?<\/table>/i.exec(html)?.[0];
    if (!table) return null;
    const rows: string[][] = [];
    for (const tr of table.match(/<tr\b[\s\S]*?<\/tr>/gi) ?? []) {
        const cells: string[] = [];
        for (const match of tr.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)) {
            const inner = (match[1] ?? '')
                .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '')
                .replace(/<br\s*\/?>/gi, '\n')
                .replace(/<\/(p|div)>/gi, '\n')
                .replace(/<[^>]*>/g, '');
            cells.push(
                unguardFormula(
                    decodeEntities(inner)
                        .replace(/\n+$/, '')
                        .replace(/[ \t\r\f\v]+/g, ' ')
                        .trim()
                )
            );
        }
        if (cells.length) rows.push(cells);
    }
    return rows.length ? rows : null;
}

/** Reads what a paste carries: the text, or the table of the HTML when there is no text beside it. */
export function readClipboard(data: { html?: string | null | undefined; text?: string | null | undefined }): string[][] {
    if (data.text !== undefined && data.text !== null && data.text.trim() !== '') return parseClipboardText(data.text);
    if (data.html) return parseClipboardHtml(data.html) ?? [];
    return [];
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Copy                                                                                                                                 */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** Quotes a copied value that holds a tab, a line break or a quote, so the columns stay in place. */
export function quoteClipboardCell(text: string): string {
    return /[\t\r\n"]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const escapeHtml = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** What the last copy of any grid on the page put on the clipboard, to paste typed values between grids. */
let lastCopy: { text: string; values: unknown[][] } | null = null;

/** The typed values of the last copy when `text` is what it put on the clipboard, else null. */
export function valuesOfLastCopy(text: string): unknown[][] | null {
    return lastCopy && lastCopy.text === text ? lastCopy.values : null;
}

/** Forgets the last copy. */
export function forgetLastCopy(): void {
    lastCopy = null;
}

export interface DataGridCopyOptions {
    formulaGuard?: DataGridFormulaGuard;
    /** Starts the copy with the visible column titles. */
    headers?: boolean;
    limit?: number;
}

export interface DataGridSelectionBlock {
    /** Fields of the columns, in order. */
    readonly fields: string[];
    /** Rows of the block: the key and the view index of each. */
    readonly rows: Array<{ index: number; key: string | number | bigint }>;
}

/**
 * Gathers the cells of the selection as a block: ranges on the same rows go side by side and ranges on the same columns one below the other.
 * Ranges that share neither are not copied (null). With only row selection the block is the selected rows across every visible column.
 */
export function selectionBlock(engine: DataGridEngine): DataGridSelectionBlock | null | 'refused' {
    const selection = engine.getSelection();
    const visible = engine.columns.visible();
    const resolved = resolveRanges(engine, selection.ranges);
    if (resolved.length === 0) {
        if (selection.ranges.length > 0) return null;
        if (!selection.all && selection.keys.size === 0) return null;
        const rows: DataGridSelectionBlock['rows'] = [];
        for (let i = 0; i < engine.getRowCount(); i++) {
            if (engine.getRowKind(i) !== 'data') continue;
            const key = engine.getKey(i);
            if (engine.isSelected(key)) rows.push({ index: i, key });
        }
        return rows.length ? { fields: [...visible], rows } : null;
    }
    const rowsOf = (range: DataGridResolvedRange): DataGridSelectionBlock['rows'] => cellsOfRange(engine, range).map((row, i) => ({ index: range.rowStart + i, key: (row[0] as { key: string | number | bigint }).key }));
    if (resolved.length === 1) {
        const [range] = resolved as [DataGridResolvedRange];
        return { fields: visible.slice(range.colStart, range.colEnd + 1), rows: rowsOf(range) };
    }
    const first = resolved[0] as DataGridResolvedRange;
    if (resolved.every((r) => r.rowStart === first.rowStart && r.rowEnd === first.rowEnd)) {
        const ordered = [...resolved].sort((a, b) => a.colStart - b.colStart);
        return { fields: ordered.flatMap((r) => visible.slice(r.colStart, r.colEnd + 1)), rows: rowsOf(first) };
    }
    if (resolved.every((r) => r.colStart === first.colStart && r.colEnd === first.colEnd)) {
        const ordered = [...resolved].sort((a, b) => a.rowStart - b.rowStart);
        return { fields: visible.slice(first.colStart, first.colEnd + 1), rows: ordered.flatMap((r) => rowsOf(r)) };
    }
    return 'refused';
}

/**
 * Builds the copy of the selection: tab separated text and an HTML table, with the formula guard. Returns null when nothing is selected, when
 * the ranges share neither rows nor columns (announced), or when the selection holds more cells than the limit (`copyRequest` is emitted).
 */
export function copySelection(engine: DataGridEngine, options: DataGridCopyOptions = {}): DataGridCopyResult | null {
    const block = selectionBlock(engine);
    if (block === 'refused') {
        const text = engine.localeText().rangesNotCopied;
        if (text) engine.announce(text);
        return null;
    }
    if (!block || block.rows.length === 0 || block.fields.length === 0) return null;
    const cells = block.rows.length * block.fields.length;
    if (cells > (options.limit ?? DEFAULT_COPY_LIMIT)) {
        engine.events.emit('copyRequest', { cells, columns: block.fields.length, rows: block.rows.length });
        return null;
    }
    const guard = options.formulaGuard;
    const lines: string[] = [];
    const htmlRows: string[] = [];
    const values: unknown[][] = [];
    if (options.headers) {
        const titles = block.fields.map((field) => guardFormula(engine.titleOf(field), guard, field));
        lines.push(titles.map(quoteClipboardCell).join('\t'));
        htmlRows.push(`<tr>${titles.map((title) => `<th>${escapeHtml(title)}</th>`).join('')}</tr>`);
    }
    for (const row of block.rows) {
        const texts = block.fields.map((field) => guardFormula(engine.getFormatted(row.index, field), guard, field));
        lines.push(texts.map(quoteClipboardCell).join('\t'));
        htmlRows.push(`<tr>${texts.map((text) => `<td>${escapeHtml(text)}</td>`).join('')}</tr>`);
        values.push(block.fields.map((field) => engine.getValue(row.index, field)));
    }
    const text = lines.join('\n');
    const html = `<table>${htmlRows.join('')}</table>`;
    lastCopy = { text, values };
    engine.announce(countText(engine.localeText().cellsCopied, cells, engine.getLocale()));
    return { cells, columns: block.fields.length, html, rows: block.rows.length, text };
}

/**
 * Cuts the selection: copies it, then clears the editable cells it covered as one change. Without `editingPlugin()`, or over the copy limit,
 * nothing is cleared. Cells of columns that are not editable and rows that `cellEditable` locks stay as they are.
 */
export function cutSelection(engine: DataGridEngine, options: DataGridCopyOptions = {}): DataGridCopyResult | null {
    const result = copySelection(engine, options);
    if (!result) return null;
    const editing = engine.use('editing');
    if (!editing) return result;
    const block = selectionBlock(engine);
    if (!block || block === 'refused') return result;
    const cells = block.rows.flatMap((row) => block.fields.map((field) => ({ field, key: row.key })));
    editing.clear(cells);
    return result;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Paste                                                                                                                                */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/**
 * Pastes clipboard data at the active cell (or the first cell of the selection). The rows go to the application through `cellsPaste`; with
 * `editingPlugin()` they are also written into editable cells as one change with the origin `paste`. Text that a grid on the page just copied
 * is written with its typed values. Returns false when there is nowhere to paste.
 */
export function pasteClipboard(engine: DataGridEngine, data: { html?: string | null | undefined; text?: string | null | undefined }): boolean {
    const rows = readClipboard(data);
    if (rows.length === 0) return false;
    const active = engine.getActiveCell();
    const range = resolveRanges(engine, engine.getSelection().ranges)[0];
    let target: { field: string; key: string | number | bigint } | null = active ? { field: active.field, key: active.key } : null;
    if (!target && range) {
        const field = engine.columns.visible()[range.colStart];
        if (field !== undefined && engine.getRowKind(range.rowStart) === 'data') target = { field, key: engine.getKey(range.rowStart) };
    }
    if (!target) return false;
    const typed = data.text ? valuesOfLastCopy(data.text.replace(/\r?\n$/, '')) : null;
    const values = typed && typed.length === rows.length ? typed : undefined;
    const editing = engine.use('editing');
    if (editing) {
        editing.paste(target, rows, values);
        return true;
    }
    let prevented = false;
    const event: DataGridPasteEvent = {
        get defaultPrevented() {
            return prevented;
        },
        preventDefault() {
            prevented = true;
        },
        rows,
        rowsBeyond: [],
        target: { field: target.field, rowKey: target.key },
        ...(values ? { values: values as unknown[][] } : {})
    };
    engine.events.emit('cellsPaste', event);
    return true;
}
