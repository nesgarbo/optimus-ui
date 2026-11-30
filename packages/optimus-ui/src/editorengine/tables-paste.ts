import { Fragment, Slice } from './model';
import type { Node } from './model';
import type { NodeType } from './schema';
import type { EditorState, Transaction } from './state';
import type { EditorView } from './view';
import { TableMap } from './tables-map';
import type { Rect } from './tables-map';
import { tableNodeTypes } from './tables-schema';
import { CellSelection } from './tables-selection';
import { isInTable, removeColSpan, roleOf, selectionCell } from './tables-util';

/**
 * A rectangular block of cells, as `pastedCells` reads it from a slice: one fragment of cells for
 * every row.
 *
 * @group Interface
 */
export interface ClipboardCells {
    width: number;
    height: number;
    rows: Fragment[];
}

/**
 * Fits a slice into a node of the given type - a row or a cell - and returns what went in. Open
 * ends are closed: a half-copied cell is pasted as the cell it was cut from, and content a cell
 * cannot hold is flattened to text.
 */
function fitSlice(nodeType: NodeType, slice: Slice): Node {
    const content = slice.content;

    if (nodeType.validContent(content)) return nodeType.create(null, content);

    const inner = nodeType.contentMatch.defaultType;

    if (inner && inner.isTextblock) {
        let inline = content;

        if (!content.content.every((child) => child.isInline)) {
            const text = content.textBetween(0, content.size, '\n');

            inline = text ? Fragment.from(nodeType.schema.text(text)) : Fragment.empty;
        }

        const wrapped = nodeType.createAndFill(null, Fragment.from(inner.create(null, inline)));

        if (wrapped) return wrapped;
    }

    return nodeType.createAndFill()!;
}

/**
 * The rectangle of cells a slice holds, or null when its outermost nodes are not table rows or
 * cells. Ragged rows are padded with empty cells.
 *
 * @group Function
 */
export function pastedCells(slice: Slice): ClipboardCells | null {
    if (slice.size === 0) return null;

    let { content, openStart, openEnd } = slice;

    while (content.childCount === 1 && ((openStart > 0 && openEnd > 0) || roleOf(content.child(0)) === 'table')) {
        openStart--;
        openEnd--;
        content = content.child(0).content;
    }

    const first = content.child(0);
    const role = roleOf(first);
    const schema = first.type.schema;
    const rows: Fragment[] = [];

    if (role === 'row') {
        for (let i = 0; i < content.childCount; i++) rows.push(content.child(i).content);
    } else if (role === 'cell' || role === 'header_cell') {
        rows.push(content);
    } else {
        return null;
    }

    return ensureRectangular(schema, rows);
}

function ensureRectangular(schema: Parameters<typeof tableNodeTypes>[0], rows: Fragment[]): ClipboardCells {
    const widths: number[] = [];

    for (let i = 0; i < rows.length; i++) {
        const row = rows[i];

        for (let j = row.childCount - 1; j >= 0; j--) {
            const { rowspan, colspan } = row.child(j).attrs;

            for (let r = i; r < i + rowspan; r++) widths[r] = (widths[r] || 0) + colspan;
        }
    }

    let width = 0;

    for (let r = 0; r < widths.length; r++) width = Math.max(width, widths[r]);

    for (let r = 0; r < widths.length; r++) {
        if (r >= rows.length) rows.push(Fragment.empty);

        if (widths[r] < width) {
            const empty = tableNodeTypes(schema).cell.createAndFill()!;
            const cells: Node[] = [];

            for (let i = widths[r]; i < width; i++) cells.push(empty);

            rows[r] = rows[r].append(Fragment.from(cells));
        }
    }

    return { height: rows.length, width, rows };
}

/**
 * Clips a block of cells to a size, repeating it when it is smaller. Cells that would stick out
 * at the edges lose the excess colspan or rowspan.
 *
 * @group Function
 */
export function clipCells({ width, height, rows }: ClipboardCells, newWidth: number, newHeight: number): ClipboardCells {
    if (width !== newWidth) {
        const added: number[] = [];
        const newRows: Fragment[] = [];

        for (let row = 0; row < rows.length; row++) {
            const frag = rows[row];
            const cells: Node[] = [];

            for (let col = added[row] || 0, i = 0; col < newWidth; i++) {
                let cell = frag.child(i % frag.childCount);

                if (col + cell.attrs['colspan'] > newWidth) cell = cell.type.createChecked(removeColSpan(cell.attrs, cell.attrs['colspan'], col + cell.attrs['colspan'] - newWidth), cell.content);

                cells.push(cell);
                col += cell.attrs['colspan'];

                for (let j = 1; j < cell.attrs['rowspan']; j++) added[row + j] = (added[row + j] || 0) + cell.attrs['colspan'];
            }

            newRows.push(Fragment.from(cells));
        }

        rows = newRows;
        width = newWidth;
    }

    if (height !== newHeight) {
        const newRows: Fragment[] = [];

        for (let row = 0, i = 0; row < newHeight; row++, i++) {
            const cells: Node[] = [];
            const source = rows[i % height];

            for (let j = 0; j < source.childCount; j++) {
                let cell = source.child(j);

                if (row + cell.attrs['rowspan'] > newHeight) cell = cell.type.create({ ...cell.attrs, rowspan: Math.max(1, newHeight - cell.attrs['rowspan']) }, cell.content);

                cells.push(cell);
            }

            newRows.push(Fragment.from(cells));
        }

        rows = newRows;
        height = newHeight;
    }

    return { width, height, rows };
}

/**
 * Adds the rows and columns a paste needs to fit. Returns whether it added any.
 */
function growTable(tr: Transaction, map: TableMap, table: Node, start: number, width: number, height: number, mapFrom: number): boolean {
    const types = tableNodeTypes(tr.doc.type.schema);
    let empty: Node | null | undefined;
    let emptyHead: Node | null | undefined;

    if (width > map.width) {
        for (let row = 0, rowEnd = 0; row < map.height; row++) {
            const rowNode = table.child(row);

            rowEnd += rowNode.nodeSize;

            const cells: Node[] = [];
            let add: Node;

            if (rowNode.lastChild == null || rowNode.lastChild.type === types.cell) add = empty || (empty = types.cell.createAndFill())!;
            else add = emptyHead || (emptyHead = types.header_cell.createAndFill())!;

            for (let i = map.width; i < width; i++) cells.push(add);

            tr.insert(tr.mapping.slice(mapFrom).map(rowEnd - 1 + start), cells);
        }
    }

    if (height > map.height) {
        const cells: Node[] = [];

        for (let i = 0, rowStart = (map.height - 1) * map.width; i < Math.max(map.width, width); i++) {
            const header = i >= map.width ? false : table.nodeAt(map.map[rowStart + i])!.type === types.header_cell;

            cells.push(header ? emptyHead || (emptyHead = types.header_cell.createAndFill())! : empty || (empty = types.cell.createAndFill())!);
        }

        const emptyRow = types.row.create(null, Fragment.from(cells));
        const rows: Node[] = [];

        for (let i = map.height; i < height; i++) rows.push(emptyRow);

        tr.insert(tr.mapping.slice(mapFrom).map(start + table.nodeSize - 2), rows);
    }

    return !!(empty || emptyHead);
}

function isolateHorizontal(tr: Transaction, map: TableMap, table: Node, start: number, left: number, right: number, top: number, mapFrom: number): boolean {
    if (top === 0 || top === map.height) return false;

    let found = false;

    for (let col = left; col < right; col++) {
        const index = top * map.width + col;
        const pos = map.map[index];

        if (map.map[index - map.width] === pos) {
            found = true;

            const cell = table.nodeAt(pos)!;
            const { top: cellTop, left: cellLeft } = map.findCell(pos);

            tr.setNodeMarkup(tr.mapping.slice(mapFrom).map(pos + start), null, { ...cell.attrs, rowspan: top - cellTop });
            tr.insert(tr.mapping.slice(mapFrom).map(map.positionAt(top, cellLeft, table) + start), cell.type.createAndFill({ ...cell.attrs, rowspan: cellTop + cell.attrs['rowspan'] - top })!);

            col += cell.attrs['colspan'] - 1;
        }
    }

    return found;
}

function isolateVertical(tr: Transaction, map: TableMap, table: Node, start: number, top: number, bottom: number, left: number, mapFrom: number): boolean {
    if (left === 0 || left === map.width) return false;

    let found = false;

    for (let row = top; row < bottom; row++) {
        const index = row * map.width + left;
        const pos = map.map[index];

        if (map.map[index - 1] === pos) {
            found = true;

            const cell = table.nodeAt(pos)!;
            const cellLeft = map.colCount(pos);
            const updatePos = tr.mapping.slice(mapFrom).map(pos + start);

            tr.setNodeMarkup(updatePos, null, removeColSpan(cell.attrs, left - cellLeft, cell.attrs['colspan'] - (left - cellLeft)));
            tr.insert(updatePos + cell.nodeSize, cell.type.createAndFill(removeColSpan(cell.attrs, 0, left - cellLeft))!);

            row += cell.attrs['rowspan'] - 1;
        }
    }

    return found;
}

/**
 * Pastes a block of cells (as `pastedCells` reads it) into a table, with its top-left corner at the
 * given rectangle. The table grows as needed and merged cells at the edges of the pasted area are
 * split. The pasted cells end up selected.
 *
 * @group Function
 */
export function insertCells(state: EditorState, dispatch: (tr: Transaction) => void, tableStart: number, rect: Rect, cells: ClipboardCells): void {
    let table = tableStart ? state.doc.nodeAt(tableStart - 1) : state.doc;

    if (!table) throw new Error('No table found');

    let map = TableMap.get(table);
    const { top, left } = rect;
    const right = left + cells.width;
    const bottom = top + cells.height;
    const tr = state.tr;
    let mapFrom = 0;

    function recomp(): void {
        table = tableStart ? tr.doc.nodeAt(tableStart - 1) : tr.doc;

        if (!table) throw new Error('No table found');

        map = TableMap.get(table);
        mapFrom = tr.mapping.maps.length;
    }

    if (growTable(tr, map, table, tableStart, right, bottom, mapFrom)) recomp();

    if (isolateHorizontal(tr, map, table, tableStart, left, right, top, mapFrom)) recomp();

    if (isolateHorizontal(tr, map, table, tableStart, left, right, bottom, mapFrom)) recomp();

    if (isolateVertical(tr, map, table, tableStart, top, bottom, left, mapFrom)) recomp();

    if (isolateVertical(tr, map, table, tableStart, top, bottom, right, mapFrom)) recomp();

    for (let row = top; row < bottom; row++) {
        const from = map.positionAt(row, left, table);
        const to = map.positionAt(row, right, table);

        tr.replace(tr.mapping.slice(mapFrom).map(from + tableStart), tr.mapping.slice(mapFrom).map(to + tableStart), new Slice(cells.rows[row - top], 0, 0));
    }

    recomp();

    tr.setSelection(new CellSelection(tr.doc.resolve(tableStart + map.positionAt(top, left, table)), tr.doc.resolve(tableStart + map.positionAt(bottom - 1, right - 1, table))));
    dispatch(tr);
}

/**
 * Pastes cells into a table: into the selected cells (the pasted block is clipped or repeated to
 * cover them), or at the current cell. Anything that is not made of cells goes into a cell
 * selection as the content of every selected cell, and is left to the default paste elsewhere.
 *
 * @group Function
 */
export function handlePaste(view: EditorView, _event: ClipboardEvent, slice: Slice): boolean {
    if (!isInTable(view.state)) return false;

    let cells = pastedCells(slice);
    const sel = view.state.selection;
    const dispatch = (tr: Transaction): void => view.dispatch(tr);

    if (sel instanceof CellSelection) {
        if (!cells) cells = { width: 1, height: 1, rows: [Fragment.from(fitSlice(tableNodeTypes(view.state.schema).cell, slice))] };

        const table = sel.$anchorCell.node(-1);
        const start = sel.$anchorCell.start(-1);
        const rect = TableMap.get(table).rectBetween(sel.$anchorCell.pos - start, sel.$headCell.pos - start);

        cells = clipCells(cells, rect.right - rect.left, rect.bottom - rect.top);
        insertCells(view.state, dispatch, start, rect, cells);

        return true;
    }

    if (cells) {
        const $cell = selectionCell(view.state);
        const start = $cell.start(-1);

        insertCells(view.state, dispatch, start, TableMap.get($cell.node(-1)).findCell($cell.pos - start), cells);

        return true;
    }

    return false;
}
