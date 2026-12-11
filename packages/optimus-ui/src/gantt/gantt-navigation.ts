/** A key press, reduced to what navigation reads. */
export interface GanttKeyPress {
    readonly alt: boolean;
    /** Ctrl, or Cmd on a Mac. */
    readonly ctrl: boolean;
    readonly key: string;
    readonly shift: boolean;
}

/** Where focus is in the Grid body. */
export interface GanttGridPosition {
    readonly col: number;
    /** The number of columns. */
    readonly cols: number;
    readonly row: number;
    /** The number of rows. */
    readonly rows: number;
    readonly rtl: boolean;
}

/** The result of a navigation key: a cell, the header (Up from the first row), or nothing. */
export type GanttGridMove = { readonly col: number; readonly row: number } | { readonly header: true } | null;

/** Rows a Page key moves. */
export const PAGE_ROWS = 10;

const clamp = (value: number, low: number, high: number): number => Math.max(low, Math.min(high, value));

/**
 * The cell the navigation keys of the Grid reach: Up/Down one row (Up from the first row goes to the header), Left/Right one column in the direction of the arrow,
 * Home/End the first or last column, Ctrl+Home/End the first cell of the first row or the last cell of the last row, Page Up/Down ten rows. A key with Alt, or any other
 * key, is not navigation (`null`). Ctrl+Up and Ctrl+Down are expansion keys, so they are not navigation either.
 */
export function gridNavigate(position: GanttGridPosition, press: GanttKeyPress): GanttGridMove {
    if (press.alt) return null;
    const { col, cols, row, rows, rtl } = position;
    if (rows <= 0 || cols <= 0) return null;
    const last = { col: cols - 1, row: rows - 1 };
    switch (press.key) {
        case 'ArrowDown':
            return press.ctrl ? null : { col, row: Math.min(row + 1, last.row) };
        case 'ArrowUp':
            if (press.ctrl) return null;
            return row <= 0 ? { header: true } : { col, row: row - 1 };
        case 'ArrowLeft':
            return { col: clamp(col + (rtl ? 1 : -1), 0, last.col), row };
        case 'ArrowRight':
            return { col: clamp(col + (rtl ? -1 : 1), 0, last.col), row };
        case 'Home':
            return press.ctrl ? { col: 0, row: 0 } : { col: 0, row };
        case 'End':
            return press.ctrl ? { col: last.col, row: last.row } : { col: last.col, row };
        case 'PageUp':
            return { col, row: clamp(row - PAGE_ROWS, 0, last.row) };
        case 'PageDown':
            return { col, row: clamp(row + PAGE_ROWS, 0, last.row) };
        default:
            return null;
    }
}

/** The row a Timeline bar key reaches: Up/Down the neighbor, Ctrl+Home/End the first or last, Page Up/Down ten rows; Home/End and Left/Right stay on the row. `null` for other keys. */
export function timelineNavigate(row: number, rows: number, press: GanttKeyPress): number | null {
    if (press.alt || rows <= 0) return null;
    const last = rows - 1;
    switch (press.key) {
        case 'ArrowDown':
            return press.ctrl ? null : Math.min(row + 1, last);
        case 'ArrowUp':
            return press.ctrl ? null : Math.max(row - 1, 0);
        case 'Home':
            return press.ctrl ? 0 : row;
        case 'End':
            return press.ctrl ? last : row;
        case 'PageUp':
            return clamp(row - PAGE_ROWS, 0, last);
        case 'PageDown':
            return clamp(row + PAGE_ROWS, 0, last);
        case 'ArrowLeft':
        case 'ArrowRight':
            return row;
        default:
            return null;
    }
}

/** What an Alt chord does on a Grid cell. */
export type GanttGridChord = 'collapse' | 'expand' | 'indent' | 'outdent' | 'expand-all' | 'collapse-all' | null;

/**
 * The row-structure chords of the Grid: Alt+Left/Right collapse or expand the focused summary (mirrored in RTL), Alt+Shift+= and Alt+Shift+- expand or collapse it in both
 * directions, Alt+Shift+* expands every summary, Ctrl+Up/Ctrl+Down collapse or expand every summary, and Alt+Shift+Right/Left indent or outdent (mirrored in RTL).
 */
export function gridChord(press: { readonly alt: boolean; readonly code?: string; readonly ctrl: boolean; readonly key: string; readonly shift: boolean }, rtl: boolean): GanttGridChord {
    if (press.ctrl && !press.alt && !press.shift) {
        if (press.key === 'ArrowUp') return 'collapse-all';
        if (press.key === 'ArrowDown') return 'expand-all';
        return null;
    }
    if (!press.alt || press.ctrl) return null;
    if (press.shift) {
        if (press.key === 'ArrowRight') return rtl ? 'outdent' : 'indent';
        if (press.key === 'ArrowLeft') return rtl ? 'indent' : 'outdent';
        if (press.key === '*' || press.code === 'Digit8' || press.code === 'NumpadMultiply') return 'expand-all';
        if (press.key === '=' || press.key === '+' || press.code === 'Equal' || press.code === 'NumpadAdd') return 'expand';
        if (press.key === '-' || press.key === '_' || press.code === 'Minus' || press.code === 'NumpadSubtract') return 'collapse';
        return null;
    }
    if (press.key === 'ArrowLeft') return rtl ? 'expand' : 'collapse';
    if (press.key === 'ArrowRight') return rtl ? 'collapse' : 'expand';
    return null;
}
