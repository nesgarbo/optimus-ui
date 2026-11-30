import { Fragment, Slice } from './model';
import type { Attrs, Node, ResolvedPos } from './model';
import { PluginKey } from './state';
import type { EditorState, Transaction } from './state';
import { TableMap } from './tables-map';
import type { Rect } from './tables-map';
import { tableNodeTypes } from './tables-schema';

/**
 * The table editing plugin's key. Its state is the anchor cell of a mouse drag in progress, or
 * null.
 *
 * @group Interface
 */
export const tableEditingKey = new PluginKey<number | null>('selectingCells');

export function roleOf(node: Node): string | undefined {
    return node.type.spec['tableRole'];
}

/**
 * The position right before the cell the given position is inside, or null when it is not in one.
 *
 * @group Function
 */
export function cellAround($pos: ResolvedPos): ResolvedPos | null {
    for (let d = $pos.depth - 1; d > 0; d--) if (roleOf($pos.node(d)) === 'row') return $pos.node(0).resolve($pos.before(d + 1));

    return null;
}

/**
 * The cell node a position is inside of.
 */
export function cellWrapping($pos: ResolvedPos): Node | null {
    for (let d = $pos.depth; d > 0; d--) {
        const role = roleOf($pos.node(d));

        if (role === 'cell' || role === 'header_cell') return $pos.node(d);
    }

    return null;
}

/**
 * Whether the selection head is inside a table.
 *
 * @group Function
 */
export function isInTable(state: EditorState): boolean {
    const $head = state.selection.$head;

    for (let d = $head.depth; d > 0; d--) if (roleOf($head.node(d)) === 'row') return true;

    return false;
}

/**
 * The position before the cell the selection is in - the head cell for a cell selection.
 */
export function selectionCell(state: EditorState): ResolvedPos {
    const sel = state.selection as unknown as { $anchorCell?: ResolvedPos; $headCell?: ResolvedPos; node?: Node };

    if (sel.$anchorCell && sel.$headCell) return sel.$anchorCell.pos > sel.$headCell.pos ? sel.$anchorCell : sel.$headCell;

    if (sel.node && roleOf(sel.node) === 'cell') return state.selection.$anchor;

    const $cell = cellAround(state.selection.$head) || cellNear(state.selection.$head);

    if ($cell) return $cell;

    throw new RangeError(`No cell found around position ${state.selection.head}`);
}

/**
 * The nearest cell to a position that is not inside one: the one right after or right before it,
 * looking through the first and last children.
 *
 * @group Function
 */
export function cellNear($pos: ResolvedPos): ResolvedPos | undefined {
    for (let after = $pos.nodeAfter, pos = $pos.pos; after; after = after.firstChild, pos++) {
        const role = roleOf(after);

        if (role === 'cell' || role === 'header_cell') return $pos.doc.resolve(pos);
    }

    for (let before = $pos.nodeBefore, pos = $pos.pos; before; before = before.lastChild, pos--) {
        const role = roleOf(before);

        if (role === 'cell' || role === 'header_cell') return $pos.doc.resolve(pos - before.nodeSize);
    }

    return undefined;
}

/**
 * Whether the position sits directly before a cell.
 *
 * @group Function
 */
export function pointsAtCell($pos: ResolvedPos): boolean {
    return roleOf($pos.parent) === 'row' && !!$pos.nodeAfter;
}

/**
 * The position right after the cell that starts at the given position.
 */
export function moveCellForward($pos: ResolvedPos): ResolvedPos {
    return $pos.node(0).resolve($pos.pos + $pos.nodeAfter!.nodeSize);
}

/**
 * Whether two cell positions belong to the same table.
 *
 * @group Function
 */
export function inSameTable($cellA: ResolvedPos, $cellB: ResolvedPos): boolean {
    return $cellA.depth === $cellB.depth && $cellA.pos >= $cellB.start(-1) && $cellA.pos <= $cellB.end(-1);
}

/**
 * The rectangle of the cell that starts at a resolved position.
 */
export function findCell($pos: ResolvedPos): Rect {
    return TableMap.get($pos.node(-1)).findCell($pos.pos - $pos.start(-1));
}

/**
 * The column the cell that starts at a resolved position begins in.
 */
export function colCount($pos: ResolvedPos): number {
    return TableMap.get($pos.node(-1)).colCount($pos.pos - $pos.start(-1));
}

/**
 * The position before the cell next to the given one along an axis, or null.
 */
export function nextCell($pos: ResolvedPos, axis: 'horiz' | 'vert', dir: number): ResolvedPos | null {
    const table = $pos.node(-1);
    const map = TableMap.get(table);
    const tableStart = $pos.start(-1);
    const moved = map.nextCell($pos.pos - tableStart, axis, dir);

    return moved == null ? null : $pos.node(0).resolve(tableStart + moved);
}

/**
 * The attributes of a cell after `n` of its columns, starting at `pos`, were taken away.
 */
export function removeColSpan(attrs: Attrs, pos: number, n = 1): Attrs {
    const result: Record<string, any> = { ...attrs, colspan: attrs['colspan'] - n };

    if (result['colwidth']) {
        result['colwidth'] = result['colwidth'].slice();
        result['colwidth'].splice(pos, n);

        if (!result['colwidth'].some((w: number) => w > 0)) result['colwidth'] = null;
    }

    return result;
}

/**
 * The attributes of a cell after `n` columns were added to it at `pos`.
 */
export function addColSpan(attrs: Attrs, pos: number, n = 1): Attrs {
    const result: Record<string, any> = { ...attrs, colspan: attrs['colspan'] + n };

    if (result['colwidth']) {
        result['colwidth'] = result['colwidth'].slice();

        for (let i = 0; i < n; i++) result['colwidth'].splice(pos, 0, 0);
    }

    return result;
}

/**
 * Whether every cell of a column is a header cell.
 */
export function columnIsHeader(map: TableMap, table: Node, col: number): boolean {
    const headerCell = tableNodeTypes(table.type.schema).header_cell;

    for (let row = 0; row < map.height; row++) if (table.nodeAt(map.map[col + row * map.width])!.type !== headerCell) return false;

    return true;
}

/**
 * Whether every cell of a row is a header cell.
 */
export function rowIsHeader(map: TableMap, table: Node, row: number): boolean {
    const headerCell = tableNodeTypes(table.type.schema).header_cell;

    for (let col = 0; col < map.width; col++) if (table.nodeAt(map.map[col + row * map.width])?.type !== headerCell) return false;

    return true;
}

/**
 * The closest table around a resolved position.
 */
export function findTable($pos: ResolvedPos): { node: Node; pos: number; start: number; depth: number } | null {
    for (let depth = $pos.depth; depth >= 0; depth--) {
        const node = $pos.node(depth);

        if (roleOf(node) === 'table') return { node, pos: depth === 0 ? 0 : $pos.before(depth), start: $pos.start(depth), depth };
    }

    return null;
}

/**
 * Deletes the nodes between two block positions of the same parent. When the parent could not do
 * without them - the only block of the document, the last row of a table - it is given whatever
 * the schema requires in their place, which is what a plain `tr.delete` would not manage.
 */
export function removeNodes(tr: Transaction, from: number, to: number): void {
    try {
        tr.replaceExact(from, to, Slice.empty);

        return;
    } catch {
        /* The parent needs something in there: fall through and fill it. */
    }

    const $from = tr.doc.resolve(from);
    const $to = tr.doc.resolve(to);
    const parent = $from.parent;
    const match = parent.type.contentMatch.matchFragment(parent.content, 0, $from.index());
    const filler = match && match.fillBefore(parent.content.cutByIndex($to.index(), parent.childCount), true);

    if (filler) tr.replaceExact(from, to, new Slice(Fragment.from(filler), 0, 0));
}
