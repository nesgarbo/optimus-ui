/**
 * The geometry and the data rules of the spreadsheet that need no component: where the rows and columns are, merged cells,
 * the rows that a filter hides, and the order of a sort.
 *
 * @module spreadsheet-layout
 */
import type { SpreadsheetChart, SpreadsheetMerge, SpreadsheetSheet } from '@openng/optimus-ui/types/spreadsheet';
import { fromA1 } from './spreadsheet-data';
import { SheetError, type SheetValue } from './spreadsheet-formula';

/** The position of each edge from the sizes, so that `edges[i]` is where item `i` starts and the last is the total. */
export function edges(sizes: readonly number[]): number[] {
    const out: number[] = [];
    let at = 0;

    for (const size of sizes) {
        out.push(at);
        at += size;
    }

    out.push(at);

    return out;
}

/** The item that has a position in it: the last one that starts at or before it. Items of no size are passed over. */
export function indexAt(edgeList: readonly number[], position: number): number {
    const count = edgeList.length - 1;
    let low = 0;
    let high = count - 1;

    while (low < high) {
        const mid = (low + high + 1) >> 1;

        if (edgeList[mid] <= position) low = mid;
        else high = mid - 1;
    }

    // An item of no size starts where the next one does: the one that has the position is the last of them with a size.
    while (low < count - 1 && edgeList[low + 1] === edgeList[low]) low++;

    return Math.max(0, low);
}

/** The merged range that has a cell in it. */
export function mergeAt(merges: readonly SpreadsheetMerge[], row: number, col: number): SpreadsheetMerge | undefined {
    return merges.find((m) => row >= m.startRow && row <= m.endRow && col >= m.startColumn && col <= m.endColumn);
}

/** `true` when two ranges have a cell in common. */
export function overlaps(a: SpreadsheetMerge, b: SpreadsheetMerge): boolean {
    return a.startRow <= b.endRow && b.startRow <= a.endRow && a.startColumn <= b.endColumn && b.startColumn <= a.endColumn;
}

/** What a filter compares: the value as text, and the empty string for nothing. */
export function filterKey(value: SheetValue): string {
    if (value === null) return '';
    if (value instanceof SheetError) return value.code;
    if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';

    return String(value);
}

/** The rows that the filter of a sheet hides. */
export function hiddenRows(sheet: SpreadsheetSheet | null, valueOf: (row: number, col: number) => SheetValue): Set<number> {
    const hidden = new Set<number>();
    const filter = sheet?.filter;

    if (!filter?.exclude) return hidden;

    const active = Object.entries(filter.exclude)
        .filter(([, values]) => values.length)
        .map(([col, values]) => [Number(col), new Set(values)] as const);

    if (!active.length) return hidden;

    for (let r = filter.startRow + 1; r <= filter.endRow; r++) {
        if (active.some(([col, values]) => values.has(filterKey(valueOf(r, col))))) hidden.add(r);
    }

    return hidden;
}

/** Orders two values for a sort: numbers, then text, then booleans, and an empty cell or an error always last. */
export function compareForSort(a: SheetValue, b: SheetValue, descending: boolean): number {
    const empty = (v: SheetValue) => v === null || v === '' || v instanceof SheetError;

    if (empty(a) || empty(b)) return empty(a) && empty(b) ? 0 : empty(a) ? 1 : -1;

    const rank = (v: SheetValue) => (typeof v === 'number' ? 0 : typeof v === 'string' ? 1 : 2);
    let order: number;

    if (rank(a) !== rank(b)) order = rank(a) - rank(b);
    else if (typeof a === 'string') order = a.localeCompare(b as string, undefined, { sensitivity: 'base', numeric: true });
    else order = Number(a) - Number(b);

    return descending ? -order : order;
}

/** The rows and columns of the cells that are filled in: the range that a sort or a filter works on when nothing is selected. */
export function usedRange(sheet: SpreadsheetSheet | null): SpreadsheetMerge | null {
    let endRow = -1;
    let endColumn = -1;

    for (const [r, row] of Object.entries(sheet?.cellData ?? {})) {
        for (const [c, cell] of Object.entries(row)) {
            if (cell.v === undefined && !cell.f) continue;

            endRow = Math.max(endRow, Number(r));
            endColumn = Math.max(endColumn, Number(c));
        }
    }

    return endRow < 0 ? null : { startRow: 0, startColumn: 0, endRow, endColumn };
}

/** The range of cells of a chart. */
export function chartBounds(chart: SpreadsheetChart): SpreadsheetMerge | null {
    const [a, b] = chart.range.split(':');
    const from = fromA1(a ?? '');
    const to = fromA1(b ?? a ?? '');

    if (!from || !to) return null;

    return { startRow: Math.min(from.row, to.row), endRow: Math.max(from.row, to.row), startColumn: Math.min(from.column, to.column), endColumn: Math.max(from.column, to.column) };
}

/** What a chart draws, read from its range: the first column is the categories and the first row the names of the series. */
export function chartData(chart: SpreadsheetChart, valueOf: (row: number, col: number) => SheetValue): { categories: string[]; series: { name: string; values: number[] }[] } | null {
    const b = chartBounds(chart);

    if (!b || b.endColumn <= b.startColumn) return null;

    // The first row is names when none of its cells but the first is a number.
    const first = Array.from({ length: b.endColumn - b.startColumn }, (_, i) => valueOf(b.startRow, b.startColumn + 1 + i));
    const header = first.every((v) => typeof v !== 'number');
    const firstData = header ? b.startRow + 1 : b.startRow;
    const categories: string[] = [];

    for (let r = firstData; r <= b.endRow; r++) categories.push(filterKey(valueOf(r, b.startColumn)));

    const series = first.map((name, i) => ({
        name: header ? filterKey(name) || `Series ${i + 1}` : `Series ${i + 1}`,
        values: categories.map((_, j) => {
            const v = valueOf(firstData + j, b.startColumn + 1 + i);

            return typeof v === 'number' ? v : 0;
        })
    }));

    return { categories, series };
}
