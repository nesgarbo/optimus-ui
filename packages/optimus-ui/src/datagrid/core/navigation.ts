/**
 * The keyboard model of the grid, after the ARIA grid pattern: one tab stop, arrows, Home and End, Ctrl or Cmd with Home and End, Page Up
 * and Page Down. These are pure functions over positions; the engine keeps the active cell and applies them.
 *
 * A position is a row and a column index. Body rows count from 0 (view rows of the page, frozen rows included); header rows are negative:
 * -1 is the header row nearest the body, and a grid with column groups has more header rows above it.
 */
import type { DataGridKeyInput } from '@openng/optimus-ui/types/datagrid';
import { clamp } from './util';

/** A cell by position. */
export interface DataGridNavPosition {
    /** Index into the visible columns, in display order. */
    readonly col: number;
    /** Body rows from 0, header rows negative. */
    readonly row: number;
}

/** What the movement keys need to know about the grid. */
export interface DataGridNavMetrics {
    /** Number of visible columns. */
    readonly colCount: number;
    /** Number of header rows, 1 or more. */
    readonly headerRows: number;
    /** Rows of the body in the view: the page, frozen rows included. */
    readonly rowCount: number;
    /** Rows that fit the viewport, for Page Up and Page Down. */
    readonly pageRows: number;
    /** Whether the grid is right to left: the left arrow goes to the next column. */
    readonly rtl?: boolean;
    /** `cell` walks the cells with Tab; `grid` leaves the grid. */
    readonly tabNavigation?: 'cell' | 'grid';
}

/** What a movement key did. */
export type DataGridNavResult =
    /** The key moved the active cell, or stopped at an edge: either way the grid used it. */
    | { readonly kind: 'move'; readonly position: DataGridNavPosition }
    /** Tab left the grid (past the last or before the first cell). */
    | { readonly kind: 'leave' }
    /** Not a movement key. */
    | { readonly kind: 'none' };

/** The keys that move the active cell. */
export const DATA_GRID_MOVEMENT_KEYS: ReadonlySet<string> = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown']);

/** Whether a key press moves the active cell. */
export function isMovementKey(input: DataGridKeyInput): boolean {
    return DATA_GRID_MOVEMENT_KEYS.has(input.key) && !input.altKey;
}

/** The last valid row, -1 for a grid with no body rows. */
function lastRow(metrics: DataGridNavMetrics): number {
    return metrics.rowCount - 1;
}

/** Keeps a position inside the grid: a header row or a body row that exists, a column that exists. */
export function clampPosition(position: DataGridNavPosition, metrics: DataGridNavMetrics): DataGridNavPosition {
    const maxRow = Math.max(lastRow(metrics), -1);
    return {
        col: clamp(position.col, 0, Math.max(0, metrics.colCount - 1)),
        row: clamp(position.row, -metrics.headerRows, maxRow)
    };
}

/**
 * The position after a movement key. The grid stops at the first header row and at the last row, and never wraps. A body of no rows keeps the
 * cell in the header rows. Tab moves only with `tabNavigation: 'cell'`.
 */
export function navigate(position: DataGridNavPosition, input: DataGridKeyInput, metrics: DataGridNavMetrics): DataGridNavResult {
    const mod = input.ctrlKey || input.metaKey;
    const maxCol = Math.max(0, metrics.colCount - 1);
    const maxRow = Math.max(lastRow(metrics), -1);
    const rtl = metrics.rtl === true;
    const move = (row: number, col: number): DataGridNavResult => ({ kind: 'move', position: clampPosition({ col, row }, metrics) });
    if (input.key === 'Tab') {
        if (metrics.tabNavigation !== 'cell' || mod || input.altKey) return { kind: 'none' };
        const step = input.shiftKey ? -1 : 1;
        let { row, col } = position;
        col += step;
        if (col > maxCol) {
            col = 0;
            row += 1;
        } else if (col < 0) {
            col = maxCol;
            row -= 1;
        }
        if (row > maxRow || row < -metrics.headerRows) return { kind: 'leave' };
        return move(row, col);
    }
    if (input.altKey || !DATA_GRID_MOVEMENT_KEYS.has(input.key)) return { kind: 'none' };
    switch (input.key) {
        case 'ArrowUp':
            return move(position.row - 1, position.col);
        case 'ArrowDown':
            return move(position.row + 1, position.col);
        case 'ArrowLeft':
            return move(position.row, position.col + (rtl ? 1 : -1));
        case 'ArrowRight':
            return move(position.row, position.col + (rtl ? -1 : 1));
        case 'Home':
            return mod ? move(-metrics.headerRows, 0) : move(position.row, 0);
        case 'End':
            return mod ? move(maxRow >= 0 ? maxRow : -1, maxCol) : move(position.row, maxCol);
        case 'PageUp':
            return move(position.row < 0 ? position.row : Math.max(0, position.row - Math.max(1, metrics.pageRows)), position.col);
        default:
            // PageDown: from a header row it goes into the body.
            return move(position.row < 0 ? Math.min(maxRow, Math.max(0, metrics.pageRows - 1)) : position.row + Math.max(1, metrics.pageRows), position.col);
    }
}

/** A relative move by rows and columns, clamped to the grid: `moveActiveCell(rows, columns)`. */
export function moveBy(position: DataGridNavPosition, rows: number, columns: number, metrics: DataGridNavMetrics): DataGridNavPosition {
    return clampPosition({ col: position.col + Math.trunc(columns), row: position.row + Math.trunc(rows) }, metrics);
}

/** Whether a position is a cell of the header. */
export function isHeaderRow(row: number): boolean {
    return row < 0;
}

/** The position that holds the one tab stop of the grid when no cell is active: the first header cell. */
export function firstTabStop(metrics: DataGridNavMetrics): DataGridNavPosition {
    return { col: 0, row: -metrics.headerRows };
}

/** The `tabindex` of a cell: 0 for the one that holds the tab stop, -1 for every other. */
export function tabIndexOf(position: DataGridNavPosition, stop: DataGridNavPosition): 0 | -1 {
    return position.row === stop.row && position.col === stop.col ? 0 : -1;
}
