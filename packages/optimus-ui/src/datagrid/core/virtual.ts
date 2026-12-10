/**
 * Virtualization math, pure and with no DOM: which rows and columns a viewport shows, how tall rows of their own heights are, how a tall list
 * scales its scroll range, and the scroll offsets that bring a row or a cell into view.
 */
import type { DATA_GRID_DENSITY_ROW_HEIGHTS as DensityRowHeights, DataGridDensity, DataGridRowHeightMode, DataGridRowWindow, DataGridScrollAlign } from '@openng/optimus-ui/types/datagrid';
import { clamp } from './util';

/** Row height in px when the grid sets none. */
export const DEFAULT_ROW_HEIGHT = 40;
/** Rows drawn beyond the window on each side. */
export const DEFAULT_OVERSCAN = 5;
/** Rows drawn before the first row in view when no overscan is set. */
export const DEFAULT_OVERSCAN_BEFORE = 4;
/** Columns drawn beyond the window on each side. */
export const DEFAULT_COLUMN_OVERSCAN = 2;
/** The height past which the scroll range is scaled. Browsers cap an element's height near 33 million px; the original grid caps at 8,900,000 (about 222,500 rows at the default row height). */
export const DEFAULT_MAX_SCROLL_HEIGHT = 8_900_000;

/** Row heights of the density presets; `standard` keeps the `rowHeight` of the grid. */
export const DATA_GRID_DENSITY_ROW_HEIGHTS: DensityRowHeights = Object.freeze({ comfortable: 48, compact: 32 });

/** The height of a plain row for a density and a `rowHeight`. A density other than `standard` wins over `rowHeight`. */
export function baseRowHeight(density: DataGridDensity | undefined, rowHeight: number | null | undefined): number {
    if (density === 'compact' || density === 'comfortable') return DATA_GRID_DENSITY_ROW_HEIGHTS[density];
    return typeof rowHeight === 'number' && Number.isFinite(rowHeight) && rowHeight > 0 ? rowHeight : DEFAULT_ROW_HEIGHT;
}

/** How rows get their heights, from the `rowHeight` input. */
export function rowHeightModeOf(rowHeight: unknown): DataGridRowHeightMode {
    if (rowHeight === 'auto') return 'auto';
    if (typeof rowHeight === 'function') return 'function';
    return 'fixed';
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Row layouts                                                                                                                          */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** The heights of a list of rows and where each one starts. */
export interface DataGridRowLayout {
    readonly count: number;
    readonly totalHeight: number;
    heightOf(index: number): number;
    /** Index of the row that covers an offset from the top of the list, clamped to the list. -1 for an empty list. */
    indexAtOffset(offset: number): number;
    /** Distance from the top of the list to the start of a row. `offsetOf(count)` is the total height. */
    offsetOf(index: number): number;
}

/** Every row has one height: O(1) for any number of rows. */
export class FixedRowLayout implements DataGridRowLayout {
    readonly count: number;
    readonly #height: number;

    constructor(count: number, height: number = DEFAULT_ROW_HEIGHT) {
        this.count = Math.max(0, Math.trunc(count));
        this.#height = height > 0 ? height : DEFAULT_ROW_HEIGHT;
    }

    get totalHeight(): number {
        return this.count * this.#height;
    }

    heightOf(index: number): number {
        return index >= 0 && index < this.count ? this.#height : 0;
    }

    offsetOf(index: number): number {
        return clamp(index, 0, this.count) * this.#height;
    }

    indexAtOffset(offset: number): number {
        if (this.count === 0) return -1;
        return clamp(Math.floor(offset / this.#height), 0, this.count - 1);
    }
}

/**
 * Rows of their own heights, with a Fenwick tree over the heights: an offset and a row at an offset both cost O(log n), and a measured
 * height is one update. A row whose height is not known counts as `estimatedHeight` until `setHeight` is called for it.
 */
export class VariableRowLayout implements DataGridRowLayout {
    #count: number;
    #heights: Float64Array;
    #tree: Float64Array;
    #measured: Uint8Array;
    #total = 0;
    #estimated: number;

    constructor(count: number, estimatedHeight: number = DEFAULT_ROW_HEIGHT) {
        this.#estimated = estimatedHeight > 0 ? estimatedHeight : DEFAULT_ROW_HEIGHT;
        this.#count = Math.max(0, Math.trunc(count));
        this.#heights = new Float64Array(this.#count);
        this.#tree = new Float64Array(this.#count + 1);
        this.#measured = new Uint8Array(this.#count);
        this.#fill();
    }

    get count(): number {
        return this.#count;
    }

    get totalHeight(): number {
        return this.#total;
    }

    /** Whether a height was set for a row, rather than assumed. */
    isMeasured(index: number): boolean {
        return this.#measured[index] === 1;
    }

    /** Sets the height of a row. Returns whether it changed, so the caller knows to lay out again. */
    setHeight(index: number, height: number): boolean {
        if (index < 0 || index >= this.#count || !(height >= 0) || !Number.isFinite(height)) return false;
        const delta = height - (this.#heights[index] as number);
        this.#measured[index] = 1;
        if (delta === 0) return false;
        this.#heights[index] = height;
        this.#total += delta;
        for (let i = index + 1; i <= this.#count; i += i & -i) this.#tree[i] = (this.#tree[i] as number) + delta;
        return true;
    }

    heightOf(index: number): number {
        return index >= 0 && index < this.#count ? (this.#heights[index] as number) : 0;
    }

    offsetOf(index: number): number {
        let i = clamp(Math.trunc(index), 0, this.#count);
        let sum = 0;
        while (i > 0) {
            sum += this.#tree[i] as number;
            i -= i & -i;
        }
        return sum;
    }

    indexAtOffset(offset: number): number {
        if (this.#count === 0) return -1;
        if (offset <= 0) return 0;
        if (offset >= this.#total) return this.#count - 1;
        let position = 0;
        let remaining = offset;
        let bit = 1;
        while (bit * 2 <= this.#count) bit *= 2;
        for (; bit > 0; bit = Math.floor(bit / 2)) {
            const next = position + bit;
            if (next <= this.#count && (this.#tree[next] as number) <= remaining) {
                position = next;
                remaining -= this.#tree[next] as number;
            }
        }
        return Math.min(position, this.#count - 1);
    }

    #fill(): void {
        this.#heights.fill(this.#estimated);
        this.#total = this.#count * this.#estimated;
        // The tree of equal heights, built in O(n).
        for (let i = 1; i <= this.#count; i++) {
            this.#tree[i] = (this.#tree[i] as number) + this.#estimated;
            const parent = i + (i & -i);
            if (parent <= this.#count) this.#tree[parent] = (this.#tree[parent] as number) + (this.#tree[i] as number);
        }
    }
}

/** What `createRowLayout` reads to give rows their heights. */
export interface DataGridRowLayoutInput {
    readonly count: number;
    /** Height of a plain row, from `rowHeight` and the density. */
    readonly baseHeight: number;
    /** Height assumed for an `auto` row until it is measured. The base height when absent. */
    readonly estimatedHeight?: number;
    /** The heights that are known, by row index: from a `rowHeight` function (`null` or `undefined` is a plain row) or measured. */
    readonly heightAt?: (index: number) => number | null | undefined;
    readonly mode: DataGridRowHeightMode;
}

/**
 * Builds the layout for a number of rows. A fixed mode gives the O(1) layout. A function or `auto` mode gives the Fenwick layout, filled
 * from `heightAt`; in `auto` mode a row `heightAt` does not know is assumed `estimatedHeight` high and never shorter than a plain row once
 * measured.
 */
export function createRowLayout(input: DataGridRowLayoutInput): DataGridRowLayout {
    if (input.mode === 'fixed') return new FixedRowLayout(input.count, input.baseHeight);
    const estimated = input.mode === 'auto' ? (input.estimatedHeight ?? input.baseHeight) : input.baseHeight;
    const layout = new VariableRowLayout(input.count, estimated);
    if (input.heightAt) {
        for (let i = 0; i < input.count; i++) {
            const known = input.heightAt(i);
            if (typeof known === 'number' && known > 0) layout.setHeight(i, input.mode === 'auto' ? Math.max(known, input.baseHeight) : known);
            else if (input.mode === 'function') layout.setHeight(i, input.baseHeight);
        }
    }
    return layout;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Scaling of tall lists                                                                                                                */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/**
 * Where the scroll bar and the list agreed last, for a scaled list. A small move from here (up to four viewports) is followed pixel for pixel, so a
 * wheel turn moves a few rows; a long jump (a drag of the thumb) maps the bar to the whole list again. Without it every pixel of a ten million row
 * list would be 45 px of rows.
 */
export interface DataGridScaleAnchor {
    /** The scroll position of the element. */
    readonly top: number;
    /** The position in the list, in px. */
    readonly virtual: number;
    readonly virtualHeight: number;
    readonly viewportHeight: number;
}

/** The map between the scroll position of the element and the position in the list when the list is taller than a browser allows. */
export interface DataGridScrollScale {
    /** Whether the scroll range is scaled. */
    readonly scaled: boolean;
    /** The height to give the scrolling element in px. */
    readonly physicalHeight: number;
    /** The height of the list in px. */
    readonly virtualHeight: number;
    /** A scroll position of the element as a position in the list. */
    toVirtual(scrollTop: number): number;
    /** A position in the list as a scroll position of the element. */
    toPhysical(virtualTop: number): number;
    /** The anchor this scale follows, when it is scaled and one holds for this list and viewport. */
    readonly anchor: DataGridScaleAnchor | null;
    /** True when `scrollTop` is too far from the anchor (or there is none): the bar maps to the whole list again and `anchorAt` makes the new anchor. */
    needsAnchor(scrollTop: number): boolean;
    /** The anchor for a scroll position, mapped over the whole list. */
    anchorAt(scrollTop: number): DataGridScaleAnchor;
}

/**
 * Scales the scroll range of a list taller than `maxHeight`, so the scroll bar still spans every row and `scrollToRow` still lands on the
 * exact row. Under the limit the map is the identity. `viewportHeight` is the height of the whole scrolling element, as the original takes it.
 * The motion follows the original's virtualizer: near the anchor the list moves with the bar pixel for pixel, and it is stretched to meet the
 * end of the list when the bar nears its own end.
 */
export function createScrollScale(virtualHeight: number, viewportHeight: number, maxHeight: number = DEFAULT_MAX_SCROLL_HEIGHT, held?: DataGridScaleAnchor | null): DataGridScrollScale {
    if (virtualHeight <= maxHeight) {
        return {
            anchor: null,
            anchorAt: (top) => ({ top, virtual: top, viewportHeight, virtualHeight }),
            needsAnchor: () => false,
            physicalHeight: virtualHeight,
            scaled: false,
            toPhysical: (v) => v,
            toVirtual: (p) => p,
            virtualHeight
        };
    }
    const maxVirtual = Math.max(0, virtualHeight - viewportHeight);
    const maxPhysical = Math.max(1, maxHeight - viewportHeight);
    const factor = maxVirtual / maxPhysical;
    const reach = viewportHeight * 4;
    const anchor = held && held.virtualHeight === virtualHeight && held.viewportHeight === viewportHeight ? held : null;
    const whole = (p: number): number => clamp(p * factor, 0, maxVirtual);
    const near = (p: number, a: DataGridScaleAnchor): number => {
        const delta = p - a.top;
        if (Math.abs(delta) > reach) return whole(p);
        if (delta === 0) return a.virtual;
        if (delta > 0) return clamp(a.top + reach >= maxPhysical ? a.virtual + (delta * (maxVirtual - a.virtual)) / (maxPhysical - a.top) : a.virtual + delta, 0, maxVirtual);
        return clamp(a.top - reach <= 0 ? a.virtual * (p / a.top) : a.virtual + delta, 0, maxVirtual);
    };
    return {
        anchor,
        anchorAt: (top) => {
            const p = clamp(top, 0, maxPhysical);
            return { top: p, viewportHeight, virtual: whole(p), virtualHeight };
        },
        needsAnchor: (top) => !anchor || Math.abs(clamp(top, 0, maxPhysical) - anchor.top) > reach,
        physicalHeight: maxHeight,
        scaled: true,
        toPhysical: (v) => Math.round(clamp(v / factor, 0, maxPhysical)),
        toVirtual: (p) => {
            const clamped = clamp(p, 0, maxPhysical);
            return anchor ? near(clamped, anchor) : whole(clamped);
        },
        virtualHeight
    };
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* The row window                                                                                                                       */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** What the row window needs besides the layout. */
export interface DataGridRowWindowInput {
    /** Rows drawn beyond the view on each side. */
    readonly overscan?: number;
    readonly scale?: DataGridScrollScale;
    readonly scrollTop: number;
    /** Height of the scrolling rows' viewport: the body without the frozen rows and the header. */
    readonly viewportHeight: number;
}

/** The rows to draw, and where. `rowEnd` is exclusive; `first` and `last` are the rows really in view, without the overscan. */
export interface DataGridComputedRowWindow {
    /** The rows in view, inclusive; -1 for both when there are no rows. */
    readonly range: DataGridRowWindow;
    /** Distance of the first drawn row from the top of the scrolling element, in px. */
    readonly offsetY: number;
    readonly rowEnd: number;
    readonly rowStart: number;
    /** Height of the scrolling element, scaled for a tall list. */
    readonly scrollHeight: number;
    /** The position of the first row in view in the list, in px (the scroll position, unless the list is scaled). */
    readonly virtualTop: number;
}

/**
 * The rows a viewport shows. Draws the rows in view plus `overscan` on each side. A tall list is scaled: rows are found by the position in the
 * list and placed relative to the scroll position of the element.
 */
export function computeRowWindow(layout: DataGridRowLayout, input: DataGridRowWindowInput): DataGridComputedRowWindow {
    const overscan = Math.max(0, Math.trunc(input.overscan ?? DEFAULT_OVERSCAN));
    // The original draws four rows before the first row in view and five after the last (a set overscan is the same on both sides).
    const before = input.overscan === undefined ? DEFAULT_OVERSCAN_BEFORE : overscan;
    const scale = input.scale ?? createScrollScale(layout.totalHeight, input.viewportHeight);
    if (layout.count === 0) return { offsetY: 0, range: { first: -1, last: -1 }, rowEnd: 0, rowStart: 0, scrollHeight: 0, virtualTop: 0 };
    const viewportHeight = Math.max(0, input.viewportHeight);
    const virtualTop = scale.toVirtual(clamp(input.scrollTop, 0, Math.max(0, scale.physicalHeight - viewportHeight)));
    const first = layout.indexAtOffset(virtualTop);
    // The last row that starts before the bottom edge of the view.
    let last = layout.indexAtOffset(virtualTop + viewportHeight - 1e-6);
    if (viewportHeight === 0) last = first;
    const rowStart = Math.max(0, first - before);
    const rowEnd = Math.min(layout.count, last + 1 + overscan);
    const offsetY = scale.scaled ? input.scrollTop + (layout.offsetOf(rowStart) - virtualTop) : layout.offsetOf(rowStart);
    return { offsetY, range: { first, last }, rowEnd, rowStart, scrollHeight: scale.physicalHeight, virtualTop };
}

/** How many rows fit in a viewport when the first one is `fromIndex`: at least one. Page Up and Page Down move by this. */
export function rowsPerPage(layout: DataGridRowLayout, fromIndex: number, viewportHeight: number): number {
    if (layout.count === 0) return 1;
    const start = clamp(fromIndex, 0, layout.count - 1);
    const top = layout.offsetOf(start);
    const end = layout.indexAtOffset(top + Math.max(0, viewportHeight) - 1e-6);
    return Math.max(1, end - start);
}

/** The scroll offset that brings a row into view. */
export interface DataGridRowScrollInput {
    /** Where the row ends up; `start` when unset, as the first visible row. */
    readonly align?: DataGridScrollAlign | undefined;
    readonly index: number;
    readonly scale?: DataGridScrollScale;
    readonly scrollTop: number;
    readonly viewportHeight: number;
}

/** The `scrollTop` that puts the row `index` where `align` says, clamped to the list. Gives the current `scrollTop` for `nearest` when the row is in view. */
export function scrollTopForRow(layout: DataGridRowLayout, input: DataGridRowScrollInput): number {
    if (layout.count === 0) return 0;
    const scale = input.scale ?? createScrollScale(layout.totalHeight, input.viewportHeight);
    const index = clamp(Math.trunc(input.index), 0, layout.count - 1);
    const top = layout.offsetOf(index);
    const height = layout.heightOf(index);
    const viewport = Math.max(0, input.viewportHeight);
    const currentVirtual = scale.toVirtual(input.scrollTop);
    let target: number;
    switch (input.align ?? 'start') {
        case 'center':
            target = top - (viewport - height) / 2;
            break;
        case 'end':
            target = top + height - viewport;
            break;
        case 'nearest':
            if (top >= currentVirtual && top + height <= currentVirtual + viewport) return input.scrollTop;
            target = top < currentVirtual ? top : top + height - viewport;
            break;
        default:
            target = top;
    }
    const maxVirtual = Math.max(0, layout.totalHeight - viewport);
    return scale.toPhysical(clamp(target, 0, maxVirtual));
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* The column window                                                                                                                    */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** The widths of a list of columns with the offset of each, for a window over thousands of them. */
export class DataGridColumnTrack {
    readonly count: number;
    readonly totalWidth: number;
    readonly #offsets: Float64Array;
    readonly #widths: Float64Array;

    constructor(widths: ArrayLike<number>) {
        this.count = widths.length;
        this.#widths = Float64Array.from(widths as ArrayLike<number>);
        this.#offsets = new Float64Array(this.count + 1);
        for (let i = 0; i < this.count; i++) this.#offsets[i + 1] = (this.#offsets[i] as number) + (this.#widths[i] as number);
        this.totalWidth = this.#offsets[this.count] as number;
    }

    widthOf(index: number): number {
        return (this.#widths[index] as number | undefined) ?? 0;
    }

    offsetOf(index: number): number {
        return this.#offsets[clamp(Math.trunc(index), 0, this.count)] as number;
    }

    /** Index of the column that covers an offset, clamped; -1 for no columns. */
    indexAtOffset(offset: number): number {
        if (this.count === 0) return -1;
        if (offset <= 0) return 0;
        if (offset >= this.totalWidth) return this.count - 1;
        let lo = 0;
        let hi = this.count - 1;
        while (lo < hi) {
            const mid = (lo + hi + 1) >> 1;
            if ((this.#offsets[mid] as number) <= offset) lo = mid;
            else hi = mid - 1;
        }
        return lo;
    }
}

export interface DataGridColumnWindowInput {
    /** Width of the frozen end columns. */
    readonly frozenEndWidth?: number;
    /** Width of the frozen start columns. */
    readonly frozenStartWidth?: number;
    /** Columns drawn beyond the view on each side. */
    readonly overscan?: number;
    readonly scrollLeft: number;
    /** Width of the whole viewport, frozen columns included. */
    readonly viewportWidth: number;
}

export interface DataGridComputedColumnWindow {
    /** End of the drawn center columns, exclusive. */
    readonly colEnd: number;
    /** First drawn center column. */
    readonly colStart: number;
    /** The center columns really in view, inclusive; -1 for both when there are none. */
    readonly range: { readonly first: number; readonly last: number };
    /** Distance of the first drawn column from the start of the center track. */
    readonly offsetX: number;
    readonly totalWidth: number;
}

/** The center columns to draw. The frozen columns are always drawn, and the center viewport is what they leave of the width. */
export function computeColumnWindow(track: DataGridColumnTrack, input: DataGridColumnWindowInput): DataGridComputedColumnWindow {
    if (track.count === 0) return { colEnd: 0, colStart: 0, offsetX: 0, range: { first: -1, last: -1 }, totalWidth: 0 };
    const overscan = Math.max(0, Math.trunc(input.overscan ?? DEFAULT_COLUMN_OVERSCAN));
    const view = Math.max(0, input.viewportWidth - (input.frozenStartWidth ?? 0) - (input.frozenEndWidth ?? 0));
    const left = clamp(input.scrollLeft, 0, Math.max(0, track.totalWidth - view));
    const first = track.indexAtOffset(left);
    const last = view === 0 ? first : track.indexAtOffset(left + view - 1e-6);
    const colStart = Math.max(0, first - overscan);
    const colEnd = Math.min(track.count, last + 1 + overscan);
    return { colEnd, colStart, offsetX: track.offsetOf(colStart), range: { first, last }, totalWidth: track.totalWidth };
}

/** What the horizontal scroll target needs. */
export interface DataGridColumnScrollInput {
    readonly align?: DataGridScrollAlign | undefined;
    readonly frozenEndWidth?: number;
    readonly frozenStartWidth?: number;
    /** Index among the center columns. */
    readonly index: number;
    readonly scrollLeft: number;
    readonly viewportWidth: number;
}

/** The `scrollLeft` that brings a center column into view, `nearest` by default. A frozen column never needs a scroll. */
export function scrollLeftForColumn(track: DataGridColumnTrack, input: DataGridColumnScrollInput): number {
    if (track.count === 0) return 0;
    const index = clamp(Math.trunc(input.index), 0, track.count - 1);
    const left = track.offsetOf(index);
    const width = track.widthOf(index);
    const view = Math.max(0, input.viewportWidth - (input.frozenStartWidth ?? 0) - (input.frozenEndWidth ?? 0));
    let target: number;
    switch (input.align ?? 'nearest') {
        case 'start':
            target = left;
            break;
        case 'center':
            target = left - (view - width) / 2;
            break;
        case 'end':
            target = left + width - view;
            break;
        default:
            if (left >= input.scrollLeft && left + width <= input.scrollLeft + view) return input.scrollLeft;
            target = left < input.scrollLeft ? left : left + width - view;
    }
    return clamp(target, 0, Math.max(0, track.totalWidth - view));
}

/** The rows a fixed height list drew last: kept while they still cover the view, as the original keeps them. */
export interface DataGridHeldRowWindow {
    readonly rowCount: number;
    readonly rowEnd: number;
    readonly rowStart: number;
    readonly viewportHeight: number;
}

/**
 * The rows to draw for a list of fixed row height, following the original: the rows drawn last stay while the rows in view are inside them (no
 * row is added or removed per scroll step); when the view leaves them, four rows before the first in view and four after the last are drawn. The
 * view is the whole scrolling element, header included, as the original takes it. `held` is the window of the last call.
 */
export function holdRowWindow(
    layout: DataGridRowLayout,
    input: { held: DataGridHeldRowWindow | null; overscan: number; rowHeight: number; scale: DataGridScrollScale; scrollTop: number; viewportHeight: number }
): { offsetY: number; window: DataGridHeldRowWindow } | null {
    const count = layout.count;
    if (count === 0) return null;
    const e = input.rowHeight;
    const vh = input.viewportHeight;
    const scale = input.scale;
    const maxTop = Math.max(0, scale.physicalHeight - vh);
    const y = clamp(input.scrollTop, 0, maxTop);
    const endRow = Math.max(0, count - vh / e);
    const rowFloat = clamp(scale.toVirtual(y) / e, 0, endRow);
    const first = Math.floor(rowFloat);
    const fraction = rowFloat - first;
    const rowsEnd = Math.min(count, first + Math.ceil(fraction + vh / e - 1e-9));
    let v = scale.scaled ? y - fraction * e : first * e;
    let fit = Number.POSITIVE_INFINITY;
    if (scale.scaled) {
        fit = Math.floor((scale.physicalHeight - v) / e + 1e-9);
        if (fit < 1) {
            fit = 1;
            v = scale.physicalHeight - e;
        }
    }
    const placed = (row: number): number => v - (first - row) * e;
    const held = input.held;
    if (held && held.rowCount === count && held.viewportHeight === vh && first >= held.rowStart && rowsEnd <= held.rowEnd && held.rowEnd - first <= fit) {
        return { offsetY: placed(held.rowStart), window: held };
    }
    const rowStart = Math.max(0, first - input.overscan);
    const rowEnd = Math.max(Math.min(count, first + 1), Math.min(count, rowsEnd + input.overscan, first + fit));
    return { offsetY: placed(rowStart), window: { rowCount: count, rowEnd, rowStart, viewportHeight: vh } };
}
