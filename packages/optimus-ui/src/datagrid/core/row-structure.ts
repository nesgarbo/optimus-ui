/**
 * The ids of the view rows and the structure bound to a row index.
 *
 * A row index lists ids. A plain data row is its source row (its slot), so an index of a flat grid is a list of slots. The rows a plugin adds
 * (group headers, group footers, detail panels, loading placeholders) carry a kind in the three high bits of the id and a payload in the
 * rest: the ordinal of the group, or the slot of the row the panel belongs to. Every id fits a `Uint32Array`.
 */
import type { DataGridRowKind, DataGridRowStructure, DataGridStructureBase, RowIndex, RowIndexStructure } from '@openng/optimus-ui/types/datagrid';

/** Bits an id keeps for its payload. */
export const ROW_ID_PAYLOAD_BITS = 29;
/** Largest payload (the highest source row or group ordinal). */
export const ROW_ID_PAYLOAD_MASK = 0x1fffffff;

/** The kinds an id can carry. */
export const ROW_ID_DATA = 0;
export const ROW_ID_GROUP = 1;
export const ROW_ID_FOOTER = 2;
export const ROW_ID_DETAIL = 3;
export const ROW_ID_LOADING = 4;

/** Makes the id of a row that is not a data row. */
export function makeRowId(kind: number, payload: number): number {
    return ((kind << ROW_ID_PAYLOAD_BITS) | (payload & ROW_ID_PAYLOAD_MASK)) >>> 0;
}

/** The kind an id carries: 0 for a data row. */
export function rowIdKind(id: number): number {
    return id >>> ROW_ID_PAYLOAD_BITS;
}

/** The ordinal of a group, or the slot of the row a panel belongs to. */
export function rowIdPayload(id: number): number {
    return id & ROW_ID_PAYLOAD_MASK;
}

/** Whether an id is the slot of a data row. */
export function isDataRowId(id: number): boolean {
    return id <= ROW_ID_PAYLOAD_MASK;
}

/** The kind of view row an id names, as `getRowKind` answers. A group footer is a `group` row too. */
export function rowKindOfId(id: number): DataGridRowKind {
    switch (id >>> ROW_ID_PAYLOAD_BITS) {
        case ROW_ID_GROUP:
        case ROW_ID_FOOTER:
            return 'group';
        case ROW_ID_DETAIL:
            return 'detail';
        case ROW_ID_LOADING:
            return 'loading';
        default:
            return 'data';
    }
}

/** The structure bases the bound structures of an index come from, so a derived index can bind the same base again. */
const BASES = new WeakMap<RowIndexStructure, DataGridStructureBase>();

/** The base a bound structure was made from, if it was made by `bindStructure`. */
export function structureBaseOf(structure: RowIndexStructure | undefined): DataGridStructureBase | undefined {
    return structure ? BASES.get(structure) : undefined;
}

/** Binds a structure base to the view rows of an index: reads of a view row become reads of the id the index holds there. */
export function bindStructure(base: DataGridStructureBase, index: RowIndex): RowIndexStructure {
    let details: readonly number[] | null = null;
    const pinnedAt = (viewIndex: number): boolean => viewIndex < (index.pinned ?? 0) || viewIndex >= index.length - (index.pinnedBottom ?? 0);
    const structure: RowIndexStructure = {
        aggregateAt: (viewIndex, field) => (viewIndex >= 0 && viewIndex < index.length ? base.aggregateOfId(index.order[viewIndex] as number, field) : undefined),
        dataRowCount: base.dataRows.length,
        detailRows: () => {
            if (details) return details;
            const out: number[] = [];
            for (let i = 0; i < index.length; i++) if (rowIdKind(index.order[i] as number) === ROW_ID_DETAIL) out.push(i);
            return (details = out);
        },
        groupKey: (ordinal) => base.groupKey(ordinal),
        groupLabel: (ordinal) => base.groupLabel(ordinal),
        rollsUp: base.rollsUp || undefined,
        structureAt: (viewIndex) => {
            if (viewIndex < 0 || viewIndex >= index.length) return null;
            const id = index.order[viewIndex] as number;
            if (pinnedAt(viewIndex) && isDataRowId(id)) return null;
            const depth = index.depths?.[viewIndex] ?? 0;
            return base.structureOfId(id, depth) ?? panelStructure(id, depth);
        }
    };
    BASES.set(structure, base);
    return structure;
}

/** The text a group key is made from: values that print the same share a key. */
export function groupValueText(value: unknown): string {
    if (value === null || value === undefined || value === '') return '';
    if (typeof value === 'number') return Number.isNaN(value) ? '' : String(value);
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? '' : value.toISOString();
    if (typeof value === 'object') {
        try {
            return JSON.stringify(value);
        } catch {
            return String(value);
        }
    }
    return String(value);
}

/** A key from the values down to a group, outermost first. `groupKey(['Electronics'])` opens that group in `expandedGroups`. */
export function groupKey(path: readonly unknown[]): string {
    return `\u0001group:${JSON.stringify(path.map(groupValueText))}`;
}

/** The structure of a row that has none of its own: used by the engine for rows of a flat grid. */
export function flatStructure(kind: DataGridRowKind, level: number): DataGridRowStructure {
    return { expanded: null, kind, level, posInSet: 1, setSize: 1 };
}

/** The structure of a detail panel or a loading placeholder: a child of the row above it, one level deeper than that row. */
export function panelStructure(id: number, depth: number): DataGridRowStructure | null {
    const kind = rowKindOfId(id);
    return kind === 'detail' || kind === 'loading' ? flatStructure(kind, depth + 1) : null;
}

const ROOTS = new WeakMap<RowIndex, Int32Array>();

/** Whether a row index is a tree that pages by its root nodes. */
export function pagesByRoots(index: RowIndex): boolean {
    return structureBaseOf(index.structure)?.pageByRoots === true && index.depths !== undefined;
}

/** The view rows that start a root node (depth 0), ascending: the units a tree is cut into pages by. */
export function rootStarts(index: RowIndex): Int32Array {
    let cached = ROOTS.get(index);
    if (cached) return cached;
    const out: number[] = [];
    const depths = index.depths;
    if (depths) for (let i = 0; i < index.length; i++) if (depths[i] === 0) out.push(i);
    cached = Int32Array.from(out);
    ROOTS.set(index, cached);
    return cached;
}

/** What the pages are cut from: the rows, or the root nodes of a tree. */
export function pageUnits(index: RowIndex): number {
    return pagesByRoots(index) ? rootStarts(index).length : index.length;
}
