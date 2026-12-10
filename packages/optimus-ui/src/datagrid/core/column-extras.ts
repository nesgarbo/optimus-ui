/**
 * The rest of the column behaviour: column groups (segments, `groupShow`), fitting to content, resizing a group, and moving a column across
 * the frozen boundary. The measuring of text is the UI's: every function that needs a width takes a measurement callback.
 */
import type { DataGridColumnGroupDef, DataGridColumnGroupSegment, DataGridColumnResizeResult, DataGridMeasureColumn } from '@openng/optimus-ui/types/datagrid';
import type { DataGridEngine } from './engine';
import { clamp } from './util';

/** Rows `autosizeColumns` measures besides the ones on screen, spread evenly over the data. */
export const AUTOSIZE_SAMPLE_ROWS = 1000;

/** Space added to a measured width for the padding of the cell, in pixels. */
export const AUTOSIZE_PADDING = 0;

/**
 * The rows to measure: the ones in the window, plus up to `limit` others spread evenly over the data, so a large grid is not measured in full.
 * Returns view indexes in ascending order, each once.
 */
export function sampleRowsToMeasure(rowCount: number, window: { start: number; end: number }, limit = AUTOSIZE_SAMPLE_ROWS): number[] {
    const out = new Set<number>();
    const start = clamp(window.start, 0, Math.max(0, rowCount));
    const end = clamp(window.end, start, Math.max(0, rowCount));
    for (let i = start; i < end; i++) out.add(i);
    const others = rowCount - (end - start);
    if (others > 0 && limit > 0) {
        const step = Math.max(1, others / limit);
        for (let n = 0; n < Math.min(limit, others); n++) {
            let at = Math.floor(n * step);
            // Skip over the window: the n-th other row.
            if (at >= start) at += end - start;
            if (at < rowCount) out.add(at);
        }
    }
    return [...out].sort((a, b) => a - b);
}

/** A group as the model keeps it. */
interface GroupState {
    readonly def: DataGridColumnGroupDef;
    expanded: boolean;
}

/** The column groups of a grid over its columns. */
export class DataGridColumnGroups {
    readonly #engine: DataGridEngine;
    readonly #groups = new Map<string, GroupState>();

    constructor(engine: DataGridEngine) {
        this.#engine = engine;
        engine.columns.onChange((kind) => {
            if (kind === 'structure') this.#sync();
        });
    }

    /** Registers a group. Its `expanded` starts at the definition's, open when it says nothing. */
    register(def: DataGridColumnGroupDef): () => void {
        this.#groups.set(def.id, { def, expanded: def.expanded !== false });
        this.#sync();
        return () => {
            this.#groups.delete(def.id);
            this.#sync();
        };
    }

    isExpanded(id: string): boolean {
        return this.#groups.get(id)?.expanded ?? true;
    }

    setExpanded(id: string, expanded: boolean): void {
        const group = this.#groups.get(id);
        if (!group || group.expanded === expanded) return;
        group.expanded = expanded;
        this.#sync();
    }

    /** The fields a group covers, hidden columns included: `colSpan` columns from its first one, in the order they were declared (a reorder does not change the membership). */
    covered(id: string): string[] {
        const group = this.#groups.get(id);
        if (!group) return [];
        const fields = this.#engine.columns.documentOrder();
        const at = fields.indexOf(group.def.startField);
        if (at < 0) return [];
        return fields.slice(at, at + Math.max(1, group.def.colSpan ?? 1));
    }

    /**
     * The segments of every group over the visible columns. A hidden column leaves the span, a group with no visible column has no segment,
     * and a group the frozen boundary or a reorder splits has one segment per run of neighbours.
     */
    segments(): DataGridColumnGroupSegment[] {
        const visible = this.#engine.columns.visible();
        const out: DataGridColumnGroupSegment[] = [];
        for (const [id, group] of this.#groups) {
            const shown = new Set(this.covered(id).filter((field) => visible.includes(field)));
            let run: string[] = [];
            let segment = 0;
            const flush = (): void => {
                if (run.length === 0) return;
                out.push({ colSpan: run.length, fields: run, group: id, segment: segment++, startField: run[0] as string });
                run = [];
            };
            void group;
            for (const field of visible) {
                if (shown.has(field)) run.push(field);
                else flush();
            }
            flush();
        }
        return out;
    }

    /** Hides the columns a collapsed group takes away: `groupShow: 'open'` columns while it is closed, `closed` ones while it is open. */
    #sync(): void {
        const hidden = new Set<string>();
        for (const [id, group] of this.#groups) {
            if (group.def.collapsible !== true) continue;
            for (const field of this.covered(id)) {
                const show = this.#engine.getColumnDef(field)?.groupShow ?? group.def.groupShow;
                if ((show === 'open' && !group.expanded) || (show === 'closed' && group.expanded)) hidden.add(field);
            }
        }
        this.#engine.columns.setGroupHidden(hidden);
    }
}

/** The items of a list of column groups that overlap the window of drawn columns or start in a frozen column. */
export function columnGroupsInView<T>(engine: DataGridEngine, items: readonly T[], start: (item: T) => string | undefined, span: (item: T) => number): readonly T[] {
    const window = engine.getWindow();
    const center = engine.columns.center();
    const drawn = new Set<string>([...engine.columns.frozenStart(), ...center.slice(window.colStart, window.colEnd), ...engine.columns.frozenEnd()]);
    const fields = engine.columns.fields();
    return items.filter((item) => {
        const first = start(item);
        if (first === undefined) return false;
        const at = fields.indexOf(first);
        if (at < 0) return false;
        const frozen = new Set([...engine.columns.frozenStart(), ...engine.columns.frozenEnd()]);
        if (frozen.has(first)) return true;
        for (let i = at; i < at + Math.max(1, span(item)); i++) if (drawn.has(fields[i] as string)) return true;
        return false;
    });
}

/** Fits the named columns (every visible one when none) to the widths the callback measured. Each column reports `columnResizeEnd`. */
export function autosizeColumns(engine: DataGridEngine, fields: readonly string[] | undefined, measure: DataGridMeasureColumn, originalEvent?: Event): DataGridColumnResizeResult[] {
    const names = fields ?? engine.columns.visible();
    const results: DataGridColumnResizeResult[] = [];
    engine.batch(() => {
        for (const field of names) {
            const column = engine.columns.get(field);
            if (!column || column.hidden || column.def.resizable === false) continue;
            const measured = measure(field);
            if (measured === null || !Number.isFinite(measured)) continue;
            const previousWidth = engine.getColumnWidth(field);
            const width = clamp(Math.ceil(measured + AUTOSIZE_PADDING), column.minWidth, column.maxWidth);
            if (width === previousWidth) continue;
            engine.columns.setWidth(field, width);
            const result: DataGridColumnResizeResult = { columnIndex: engine.columns.visible().indexOf(field), delta: width - previousWidth, field, neighbor: null, previousWidth, width };
            results.push(result);
            engine.events.emit('columnResizeEnd', { ...result, ...(originalEvent ? { originalEvent } : {}) });
        }
    });
    return results;
}

/** Resizes the columns of a group to a total width, as the column resize mode spreads it. */
export function resizeColumnGroup(engine: DataGridEngine, fields: readonly string[], width: number, originalEvent?: Event): DataGridColumnResizeResult[] {
    const columns = fields.map((field) => engine.columns.get(field)).filter((column): column is NonNullable<typeof column> => column !== undefined && !column.hidden && column.def.resizable !== false);
    if (columns.length === 0 || !Number.isFinite(width)) return [];
    const before = new Map(columns.map((column) => [column.field, engine.getColumnWidth(column.field)] as const));
    const total = [...before.values()].reduce((sum, w) => sum + w, 0);
    const wanted = clamp(
        width,
        columns.reduce((sum, c) => sum + c.minWidth, 0),
        columns.reduce((sum, c) => sum + c.maxWidth, 0)
    );
    // Share the new total by the widths the columns had, then hand what a limit cut off to the columns that still have room.
    const next = new Map<string, number>();
    let remaining = wanted;
    let open = [...columns];
    let weight = total;
    for (let pass = 0; pass < columns.length && open.length > 0; pass++) {
        const settled: typeof open = [];
        for (const column of open) {
            const share = weight > 0 ? (remaining * (before.get(column.field) as number)) / weight : remaining / open.length;
            const bounded = clamp(share, column.minWidth, column.maxWidth);
            if (bounded !== share) {
                next.set(column.field, bounded);
                settled.push(column);
            }
        }
        if (settled.length === 0) {
            for (const column of open) next.set(column.field, Math.round(((remaining * (before.get(column.field) as number)) / weight) * 100) / 100);
            break;
        }
        for (const column of settled) {
            remaining -= next.get(column.field) as number;
            weight -= before.get(column.field) as number;
        }
        open = open.filter((column) => !settled.includes(column));
    }
    const results: DataGridColumnResizeResult[] = [];
    // In fit mode the column after the group gives or takes the difference.
    const lastField = columns[columns.length - 1]?.field as string;
    const zone = engine.columns.position(lastField);
    let neighbor: { field: string; width: number } | null = null;
    engine.batch(() => {
        let used = 0;
        for (const column of columns) used += next.get(column.field) ?? (before.get(column.field) as number);
        const delta = used - total;
        if (engine.options.columnResizeMode === 'fit' && zone) {
            const list = zone.group === 'start' ? engine.columns.frozenStart() : zone.group === 'center' ? engine.columns.center() : engine.columns.frozenEnd();
            const after = list[list.indexOf(lastField) + 1];
            const other = after === undefined ? undefined : engine.columns.get(after);
            if (other && other.def.resizable !== false) {
                const otherBefore = engine.getColumnWidth(other.field);
                const otherWidth = clamp(otherBefore - delta, other.minWidth, other.maxWidth);
                if (otherWidth !== otherBefore) {
                    engine.columns.setWidth(other.field, otherWidth);
                    neighbor = { field: other.field, width: otherWidth };
                }
            }
        }
        for (const column of columns) {
            const widthNow = next.get(column.field) ?? (before.get(column.field) as number);
            const previousWidth = before.get(column.field) as number;
            if (widthNow === previousWidth) continue;
            engine.columns.setWidth(column.field, widthNow);
            const result: DataGridColumnResizeResult = { columnIndex: engine.columns.visible().indexOf(column.field), delta: widthNow - previousWidth, field: column.field, neighbor, previousWidth, width: widthNow };
            results.push(result);
            engine.events.emit('columnResizeEnd', { ...result, ...(originalEvent ? { originalEvent } : {}) });
        }
    });
    return results;
}
