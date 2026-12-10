/**
 * The column model: columns registered by header cells or given as data, their width, order, frozen edge and visibility, and the layout
 * that turns `width`, `flex`, `minWidth` and `maxWidth` into pixels for a container.
 */
import type { DataGridColumn, DataGridColumnDef, DataGridColumnGroup, DataGridColumnLayout, DataGridColumnModel, DataGridColumnPosition, DataGridColumnState } from '@openng/optimus-ui/types/datagrid';
import { clamp } from './util';

/** Width of a column that names no `width`, no `flex` and has not been resized. */
export const DEFAULT_COLUMN_WIDTH = 150;
/** Smallest width a column can be resized to when it names no `minWidth`. */
export const DEFAULT_COLUMN_MIN_WIDTH = 40;

/** A change of the column model: `structure` adds, removes, hides or reshapes columns; `layout` changes widths, order or frozen edges only. */
export type DataGridColumnChangeKind = 'structure' | 'layout';

interface Registration {
    readonly def: DataGridColumnDef;
    readonly orderKey: number;
    readonly id: number;
}

interface Entry {
    readonly field: string;
    readonly regs: Registration[];
    userWidth?: number | undefined;
    userHidden?: boolean | undefined;
    userFrozen?: false | 'start' | 'end' | undefined;
}

/** The column model of one grid. Implements the contract's `DataGridColumnModel` and adds the pieces the engine and its plugins need. */
export class DataGridColumns implements DataGridColumnModel {
    readonly #entries = new Map<string, Entry>();
    readonly #listeners = new Set<(kind: DataGridColumnChangeKind) => void>();
    readonly #pending = new Map<string, DataGridColumnState>();
    readonly #orphans = new Map<string, { width: number | undefined; hidden: boolean | undefined; frozen: false | 'start' | 'end' | undefined; position: number }>();
    #declared: readonly string[] | null = null;
    #userOrder: string[] | null = null;
    #seq = 0;
    #version = 0;
    #structureVersion = 0;
    #hideBelowWidth: number | null = null;
    #groupHidden: ReadonlySet<string> = new Set();
    #overlayHidden: ReadonlySet<string> = new Set();
    #cache: { version: number; fields: string[]; visible: string[]; start: string[]; center: string[]; end: string[] } | null = null;

    get version(): number {
        return this.#version;
    }

    /** Version that changes only when the set of columns or their visibility changes, not on a resize or a move. */
    get structureVersion(): number {
        return this.#structureVersion;
    }

    /** Calls `listener` after every change of the model. Returns the function that stops it. */
    onChange(listener: (kind: DataGridColumnChangeKind) => void): () => void {
        this.#listeners.add(listener);
        return () => this.#listeners.delete(listener);
    }

    #registering = false;

    /** True while a registration or the removal of one reports its change: the header cells setting the columns up, not a change the user made. */
    get registering(): boolean {
        return this.#registering;
    }

    register(def: DataGridColumnDef, orderKey?: number): () => void {
        const field = def.field;
        let entry = this.#entries.get(field);
        if (!entry) this.#entries.set(field, (entry = { field, regs: [] }));
        const reg: Registration = { def, orderKey: orderKey ?? this.#seq, id: ++this.#seq };
        entry.regs.push(reg);
        const orphan = this.#orphans.get(field);
        if (orphan) {
            // The header cell registered its field again at once (an input changed): the widths, hidden and frozen state the user set stay.
            this.#orphans.delete(field);
            entry.userWidth = orphan.width;
            entry.userHidden = orphan.hidden;
            entry.userFrozen = orphan.frozen;
            if (orphan.position >= 0) this.#placeAt(field, orphan.position);
        }
        const pending = this.#pending.get(field);
        if (pending) {
            this.#pending.delete(field);
            entry.userWidth = pending.width;
            entry.userHidden = pending.hidden;
            entry.userFrozen = pending.frozen;
            this.#placeAt(field, pending.position);
        }
        this.#registering = true;
        try {
            this.#changed('structure');
        } finally {
            this.#registering = false;
        }
        let removed = false;
        return () => {
            if (removed) return;
            removed = true;
            const current = this.#entries.get(field);
            if (!current) return;
            const index = current.regs.indexOf(reg);
            if (index >= 0) current.regs.splice(index, 1);
            if (current.regs.length === 0) {
                if (current.userWidth !== undefined || current.userHidden !== undefined || current.userFrozen !== undefined || this.#userOrder) {
                    const kept = { width: current.userWidth, hidden: current.userHidden, frozen: current.userFrozen, position: this.#userOrder ? this.#userOrder.indexOf(field) : -1 };
                    this.#orphans.set(field, kept);
                    queueMicrotask(() => {
                        if (this.#orphans.get(field) === kept) this.#orphans.delete(field);
                    });
                }
                this.#entries.delete(field);
                if (this.#userOrder) this.#userOrder = this.#userOrder.filter((f) => f !== field);
            }
            this.#registering = true;
            try {
                this.#changed('structure');
            } finally {
                this.#registering = false;
            }
        };
    }

    unregister(field: string): void {
        if (this.#entries.delete(field)) {
            if (this.#userOrder) this.#userOrder = this.#userOrder.filter((f) => f !== field);
            this.#changed('structure');
        }
    }

    /** Replaces every registration of a field with one definition, for the columns given as data. */
    has(field: string): boolean {
        return this.#entries.has(field);
    }

    setOrder(fields: readonly string[]): void {
        this.#declared = [...fields];
        this.#changed('layout');
    }

    documentOrder(): readonly string[] {
        const all = [...this.#entries.values()].map((entry) => ({ field: entry.field, key: this.#orderKeyOf(entry) }));
        const declared = this.#declared;
        if (declared) {
            const rank = new Map(declared.map((f, i) => [f, i] as const));
            return all
                .sort((a, b) => {
                    const ra = rank.get(a.field);
                    const rb = rank.get(b.field);
                    if (ra !== undefined && rb !== undefined) return ra - rb;
                    if (ra !== undefined) return -1;
                    if (rb !== undefined) return 1;
                    return a.key - b.key;
                })
                .map((item) => item.field);
        }
        return all.sort((a, b) => a.key - b.key).map((item) => item.field);
    }

    fields(): readonly string[] {
        return this.#snapshot().fields;
    }

    visible(): readonly string[] {
        return this.#snapshot().visible;
    }

    frozenStart(): readonly string[] {
        return this.#snapshot().start;
    }

    center(): readonly string[] {
        return this.#snapshot().center;
    }

    frozenEnd(): readonly string[] {
        return this.#snapshot().end;
    }

    get(field: string): DataGridColumn | undefined {
        const entry = this.#entries.get(field);
        if (!entry) return undefined;
        return this.#column(entry);
    }

    /** The definition a field is registered with, or undefined. */
    def(field: string): DataGridColumnDef | undefined {
        const entry = this.#entries.get(field);
        return entry ? this.#defOf(entry) : undefined;
    }

    /** Whether the user resized the column: a resized column stops sharing the free room by `flex`. */
    isResized(field: string): boolean {
        return this.#entries.get(field)?.userWidth !== undefined;
    }

    /** Whether the user hid the column, which `hideBelow` does not count. */
    isUserHidden(field: string): boolean {
        const entry = this.#entries.get(field);
        if (!entry) return false;
        return entry.userHidden ?? this.#defOf(entry).hidden ?? false;
    }

    position(field: string): DataGridColumnPosition | null {
        const snap = this.#snapshot();
        for (const group of ['start', 'center', 'end'] as const) {
            const list = group === 'start' ? snap.start : group === 'center' ? snap.center : snap.end;
            const index = list.indexOf(field);
            if (index >= 0) return { group, index, size: list.length };
        }
        return null;
    }

    move(field: string, toPosition: number): void {
        if (!this.#entries.has(field)) return;
        const order = [...this.fields()];
        const from = order.indexOf(field);
        const target = clamp(Math.trunc(toPosition), 0, order.length - 1);
        if (from === target) return;
        order.splice(from, 1);
        order.splice(target, 0, field);
        this.#userOrder = order;
        this.#changed('layout');
    }

    reorder(field: string, toIndex: number): boolean {
        const entry = this.#entries.get(field);
        if (!entry || this.#defOf(entry).reorderable === false) return false;
        const pos = this.position(field);
        if (!pos) return false;
        const snap = this.#snapshot();
        const group = pos.group === 'start' ? snap.start : pos.group === 'center' ? snap.center : snap.end;
        const others = group.filter((f) => f !== field);
        const target = clamp(Math.trunc(toIndex), 0, others.length);
        if (target === pos.index) return false;
        const order = this.fields().filter((f) => f !== field);
        let at: number;
        if (target < others.length) at = order.indexOf(others[target] as string);
        else at = others.length ? order.indexOf(others[others.length - 1] as string) + 1 : order.length;
        order.splice(at, 0, field);
        this.#userOrder = order;
        this.#changed('layout');
        return true;
    }

    setFrozen(field: string, frozen: false | 'start' | 'end'): void {
        const entry = this.#entries.get(field);
        if (!entry || this.#column(entry).frozen === frozen) return;
        entry.userFrozen = frozen;
        this.#changed('layout');
    }

    setHidden(field: string, hidden: boolean): void {
        const entry = this.#entries.get(field);
        if (!entry || this.isUserHidden(field) === hidden) return;
        entry.userHidden = hidden;
        this.#changed('structure');
    }

    /** Hides or shows several columns as one change. */
    setHiddenMany(fields: readonly string[], hidden: boolean): void {
        let changed = false;
        for (const field of fields) {
            const entry = this.#entries.get(field);
            if (!entry || this.isUserHidden(field) === hidden) continue;
            entry.userHidden = hidden;
            changed = true;
        }
        if (changed) this.#changed('structure');
    }

    setWidth(field: string, width: number): void {
        const entry = this.#entries.get(field);
        if (!entry || !Number.isFinite(width)) return;
        const column = this.#column(entry);
        const next = clamp(width, column.minWidth, column.maxWidth);
        if (entry.userWidth === next) return;
        entry.userWidth = next;
        this.#changed('layout');
    }

    /** Tells the model how wide the grid is, so `hideBelow` columns hide below their width. Null stops hiding. */
    setHideBelowWidth(width: number | null): void {
        if (this.#hideBelowWidth === width) return;
        this.#hideBelowWidth = width;
        this.#changed('structure');
    }

    /** Hides the columns a collapsed (or expanded) column group takes away, by `groupShow`. Not part of the column state: the group owns it. */
    setGroupHidden(fields: ReadonlySet<string>): void {
        if (fields.size === this.#groupHidden.size && [...fields].every((field) => this.#groupHidden.has(field))) return;
        this.#groupHidden = fields;
        this.#changed('structure');
    }

    /** Hides the declared columns while the pivot shows the columns it generated. Not part of the column state: the pivot owns it. */
    setOverlayHidden(fields: ReadonlySet<string>): void {
        if (fields.size === this.#overlayHidden.size && [...fields].every((field) => this.#overlayHidden.has(field))) return;
        this.#overlayHidden = fields;
        this.#changed('structure');
    }

    getState(): DataGridColumnState[] {
        return this.fields().map((field, position) => {
            const entry = this.#entries.get(field) as Entry;
            const column = this.#column(entry);
            return { field, frozen: column.frozen, hidden: this.isUserHidden(field), position, width: column.width };
        });
    }

    applyState(state: readonly DataGridColumnState[]): void {
        const known = state.filter((item) => this.#entries.has(item.field));
        for (const item of state) {
            if (!this.#entries.has(item.field)) {
                this.#pending.set(item.field, item);
                continue;
            }
            const entry = this.#entries.get(item.field) as Entry;
            entry.userWidth = Number.isFinite(item.width) ? item.width : undefined;
            entry.userHidden = item.hidden;
            entry.userFrozen = item.frozen;
        }
        if (known.length) {
            const rest = this.documentOrder().filter((f) => !known.some((k) => k.field === f));
            const ordered = [...known].sort((a, b) => a.position - b.position).map((k) => k.field);
            this.#userOrder = [...ordered, ...rest];
        }
        this.#changed('structure');
    }

    /** Sets the full display order of the columns, as a drag or a keyboard move leaves it. Unknown fields are ignored. */
    applyOrder(fields: readonly string[]): void {
        const known = fields.filter((field) => this.#entries.has(field));
        const rest = [...this.fields()].filter((field) => !known.includes(field));
        this.#userOrder = [...known, ...rest];
        this.#changed('layout');
    }

    /** Removes every column, for a grid that was given new columns as data. */
    clear(): void {
        this.#entries.clear();
        this.#userOrder = null;
        this.#declared = null;
        this.#changed('structure');
    }

    #placeAt(field: string, position: number): void {
        const order = this.#userOrder ?? [...this.documentOrder()];
        const without = order.filter((f) => f !== field);
        without.splice(clamp(position, 0, without.length), 0, field);
        this.#userOrder = without;
    }

    #orderKeyOf(entry: Entry): number {
        return (entry.regs[0] as Registration).orderKey;
    }

    #defOf(entry: Entry): DataGridColumnDef {
        return (entry.regs[entry.regs.length - 1] as Registration).def;
    }

    #hiddenBelow(def: DataGridColumnDef): boolean {
        return this.#hideBelowWidth !== null && def.hideBelow !== undefined && this.#hideBelowWidth < def.hideBelow;
    }

    #column(entry: Entry): DataGridColumn {
        const def = this.#defOf(entry);
        const minWidth = def.minWidth ?? DEFAULT_COLUMN_MIN_WIDTH;
        const maxWidth = def.maxWidth ?? Number.POSITIVE_INFINITY;
        const base = entry.userWidth ?? def.width ?? DEFAULT_COLUMN_WIDTH;
        return {
            def,
            field: entry.field,
            frozen: entry.userFrozen ?? def.frozen ?? false,
            hidden: (entry.userHidden ?? def.hidden ?? false) || this.#hiddenBelow(def) || this.#groupHidden.has(entry.field) || this.#overlayHidden.has(entry.field),
            maxWidth,
            minWidth,
            width: clamp(base, minWidth, Math.max(minWidth, maxWidth))
        };
    }

    #snapshot() {
        if (this.#cache && this.#cache.version === this.#version) return this.#cache;
        let fields: string[];
        const documentOrder = this.documentOrder();
        if (this.#userOrder) {
            const known = new Set(this.#userOrder);
            fields = [...this.#userOrder.filter((f) => this.#entries.has(f)), ...documentOrder.filter((f) => !known.has(f))];
        } else fields = [...documentOrder];
        const visible: string[] = [];
        const start: string[] = [];
        const center: string[] = [];
        const end: string[] = [];
        for (const field of fields) {
            const column = this.#column(this.#entries.get(field) as Entry);
            if (column.hidden) continue;
            if (column.frozen === 'start') start.push(field);
            else if (column.frozen === 'end') end.push(field);
            else center.push(field);
        }
        visible.push(...start, ...center, ...end);
        return (this.#cache = { version: this.#version, fields, visible, start, center, end });
    }

    #changed(kind: DataGridColumnChangeKind): void {
        this.#version++;
        if (kind === 'structure') this.#structureVersion++;
        this.#cache = null;
        for (const listener of [...this.#listeners]) listener(kind);
    }
}

/** What `layoutColumns` needs besides the columns. */
export interface DataGridLayoutOptions {
    /** Whether columns without `flex` grow to fill the container when they are narrower than it, true by default. */
    readonly fillWidth?: boolean;
}

/**
 * Turns the widths of the visible columns into pixels for a container.
 *
 * A column with a `width` (or one the user resized) keeps it; the columns with `flex` share what is left in proportion to their `flex`;
 * with no `flex` and a total narrower than the container, every column grows in proportion to its width. `minWidth` and `maxWidth` hold
 * everywhere. Widths that add up to more than the container scroll sideways, so nothing shrinks below its own width.
 */
export function layoutColumns(model: DataGridColumns, containerWidth: number, options: DataGridLayoutOptions = {}): DataGridColumnLayout {
    const fields = model.visible();
    const widths = new Map<string, number>();
    const flexFields: string[] = [];
    let fixed = 0;
    for (const field of fields) {
        const column = model.get(field) as DataGridColumn;
        const flex = column.def.flex ?? 0;
        if (flex > 0 && column.def.width === undefined && !model.isResized(field)) flexFields.push(field);
        else {
            widths.set(field, column.width);
            fixed += column.width;
        }
    }
    const container = Number.isFinite(containerWidth) && containerWidth > 0 ? containerWidth : 0;
    if (flexFields.length) {
        const free = Math.max(0, container - fixed);
        const shares = distributeFlex(
            flexFields.map((field) => {
                const column = model.get(field) as DataGridColumn;
                return { field, flex: column.def.flex as number, min: column.minWidth, max: column.maxWidth };
            }),
            free
        );
        // The original paints whole pixels: the shares are rounded on the running total so the columns still fill the container exactly.
        let running = 0;
        let rounded = 0;
        for (const [field, width] of shares) {
            running += width;
            const whole = Math.round(running) - rounded;
            rounded += whole;
            widths.set(field, Number.isInteger(width) ? width : Math.max(whole, 0));
        }
    } else if (options.fillWidth !== false && container > fixed && fixed > 0) {
        const grown = growProportionally(
            fields.map((field) => {
                const column = model.get(field) as DataGridColumn;
                return { field, width: column.width, max: column.maxWidth };
            }),
            container
        );
        for (const [field, width] of grown) widths.set(field, width);
    }
    const offsets = new Map<string, number>();
    let total = 0;
    const ordered = new Map<string, number>();
    for (const field of fields) {
        const width = widths.get(field) as number;
        ordered.set(field, width);
        offsets.set(field, total);
        total += width;
    }
    return { offsets, totalWidth: total, widths: ordered };
}

function distributeFlex(items: ReadonlyArray<{ field: string; flex: number; min: number; max: number }>, free: number): Map<string, number> {
    const result = new Map<string, number>();
    let open = [...items];
    let room = free;
    // A column that would fall outside its limits is fixed at the limit and the room is shared again among the rest.
    for (let pass = 0; pass <= items.length && open.length; pass++) {
        const totalFlex = open.reduce((sum, item) => sum + item.flex, 0);
        let violated = false;
        for (const item of open) {
            const share = (room * item.flex) / totalFlex;
            if (share < item.min || share > item.max) {
                const bound = share < item.min ? item.min : item.max;
                result.set(item.field, bound);
                room -= bound;
                open = open.filter((o) => o !== item);
                violated = true;
                break;
            }
        }
        if (!violated) {
            for (const item of open) result.set(item.field, (room * item.flex) / totalFlex);
            open = [];
        }
    }
    return result;
}

function growProportionally(items: ReadonlyArray<{ field: string; width: number; max: number }>, container: number): Map<string, number> {
    const result = new Map<string, number>();
    let open = [...items];
    let room = container;
    for (let pass = 0; pass <= items.length && open.length; pass++) {
        const total = open.reduce((sum, item) => sum + item.width, 0);
        const factor = room / total;
        let capped = false;
        for (const item of open) {
            if (item.width * factor > item.max) {
                result.set(item.field, item.max);
                room -= item.max;
                open = open.filter((o) => o !== item);
                capped = true;
                break;
            }
        }
        if (!capped) {
            for (const item of open) result.set(item.field, item.width * factor);
            open = [];
        }
    }
    return result;
}

/**
 * Widths that give the visible columns the proportions they have and make them fill a container, `sizeColumnsToFit()` of the root. The
 * result keeps `minWidth` and `maxWidth`. Apply the widths with `setWidth` to keep them as the user's own.
 */
export function fitColumnWidths(model: DataGridColumns, containerWidth: number): Map<string, number> {
    const items = model.visible().map((field) => {
        const column = model.get(field) as DataGridColumn;
        return { field, width: column.width, max: column.maxWidth, min: column.minWidth };
    });
    const result = new Map<string, number>();
    let open = [...items];
    let room = containerWidth;
    for (let pass = 0; pass <= items.length && open.length; pass++) {
        const total = open.reduce((sum, item) => sum + item.width, 0);
        const factor = total > 0 ? room / total : 1;
        let hit = false;
        for (const item of open) {
            const width = item.width * factor;
            if (width < item.min || width > item.max) {
                const bound = width < item.min ? item.min : item.max;
                result.set(item.field, bound);
                room -= bound;
                open = open.filter((o) => o !== item);
                hit = true;
                break;
            }
        }
        if (!hit) {
            for (const item of open) result.set(item.field, item.width * factor);
            open = [];
        }
    }
    return result;
}

/** The group of a frozen edge, for code that reads a `frozen` value as a group. */
export function groupOfFrozen(frozen: false | 'start' | 'end'): DataGridColumnGroup {
    return frozen === false ? 'center' : frozen;
}

/** Fills the optional parts of a column definition list: a plain field name becomes `{ field }`. Identity for a definition. */
export function defineColumns<TRow = unknown>(...columns: ReadonlyArray<DataGridColumnDef<TRow> | string>): DataGridColumnDef<TRow>[] {
    return columns.map((column) => (typeof column === 'string' ? { field: column } : column));
}
