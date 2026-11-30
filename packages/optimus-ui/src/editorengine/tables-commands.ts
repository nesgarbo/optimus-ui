import { Fragment, Slice } from './model';
import type { Attrs, Node, ResolvedPos } from './model';
import type { NodeType } from './schema';
import { TextSelection } from './state';
import type { Command, EditorState, Transaction } from './state';
import { TableMap } from './tables-map';
import type { Rect } from './tables-map';
import { tableNodeTypes } from './tables-schema';
import type { TableNodeTypes } from './tables-schema';
import { CellSelection } from './tables-selection';
import { addColSpan, cellAround, cellWrapping, columnIsHeader, isInTable, moveCellForward, removeColSpan, removeNodes, roleOf, rowIsHeader, selectionCell } from './tables-util';

/**
 * The selected rectangle of a table with everything needed to edit it: the map, the table node and
 * the position where the table's content starts (right after its opening token).
 *
 * @group Interface
 */
export interface TableRect extends Rect {
    tableStart: number;
    map: TableMap;
    table: Node;
}

/**
 * The rectangle of cells the selection covers - the current cell for a text selection - with the
 * table map, the table node and its content start.
 *
 * @group Function
 */
export function selectedRect(state: EditorState): TableRect {
    const sel = state.selection;
    const $pos = selectionCell(state);
    const table = $pos.node(-1);
    const tableStart = $pos.start(-1);
    const map = TableMap.get(table);
    const rect = sel instanceof CellSelection ? map.rectBetween(sel.$anchorCell.pos - tableStart, sel.$headCell.pos - tableStart) : map.findCell($pos.pos - tableStart);

    return { ...rect, tableStart, map, table };
}

/**
 * Adds a column at a grid index of a table. A cell that spans over the new column grows by one;
 * otherwise a cell is inserted in every row, of the type of the neighbouring column.
 *
 * @group Function
 */
export function addColumn(tr: Transaction, { map, tableStart, table }: TableRect, col: number): Transaction {
    let refColumn: number | null = col > 0 ? -1 : 0;

    if (columnIsHeader(map, table, col + refColumn)) refColumn = col === 0 || col === map.width ? null : 0;

    for (let row = 0; row < map.height; row++) {
        const index = row * map.width + col;

        if (col > 0 && col < map.width && map.map[index - 1] === map.map[index]) {
            const pos = map.map[index];
            const cell = table.nodeAt(pos)!;

            tr.setNodeMarkup(tr.mapping.map(tableStart + pos), null, addColSpan(cell.attrs, col - map.colCount(pos)));

            row += cell.attrs['rowspan'] - 1;
        } else {
            const type: NodeType = refColumn == null ? tableNodeTypes(table.type.schema).cell : table.nodeAt(map.map[index + refColumn])!.type;
            const pos = map.positionAt(row, col, table);

            tr.insert(tr.mapping.map(tableStart + pos), type.createAndFill()!);
        }
    }

    return tr;
}

/**
 * Adds a column before the one the selection starts in.
 *
 * @group Function
 */
export const addColumnBefore: Command = (state, dispatch) => {
    if (!isInTable(state)) return false;

    if (dispatch) {
        const rect = selectedRect(state);

        dispatch(addColumn(state.tr, rect, rect.left));
    }

    return true;
};

/**
 * Adds a column after the one the selection ends in.
 *
 * @group Function
 */
export const addColumnAfter: Command = (state, dispatch) => {
    if (!isInTable(state)) return false;

    if (dispatch) {
        const rect = selectedRect(state);

        dispatch(addColumn(state.tr, rect, rect.right));
    }

    return true;
};

/**
 * Removes the column at a grid index: cells that span it shrink, the others are deleted.
 *
 * @group Function
 */
export function removeColumn(tr: Transaction, { map, table, tableStart }: TableRect, col: number): void {
    const mapStart = tr.mapping.maps.length;

    for (let row = 0; row < map.height;) {
        const index = row * map.width + col;
        const pos = map.map[index];
        const cell = table.nodeAt(pos)!;
        const attrs = cell.attrs;

        if ((col > 0 && map.map[index - 1] === pos) || (col < map.width - 1 && map.map[index + 1] === pos)) {
            tr.setNodeMarkup(tr.mapping.slice(mapStart).map(tableStart + pos), null, removeColSpan(attrs, col - map.colCount(pos)));
        } else {
            const start = tr.mapping.slice(mapStart).map(tableStart + pos);

            removeNodes(tr, start, start + cell.nodeSize);
        }

        row += attrs['rowspan'];
    }
}

/**
 * Removes the selected columns. Refuses when they are every column of the table.
 *
 * @group Function
 */
export const deleteColumn: Command = (state, dispatch) => {
    if (!isInTable(state)) return false;

    if (dispatch) {
        const rect = selectedRect(state);
        const tr = state.tr;

        if (rect.left === 0 && rect.right === rect.map.width) return false;

        for (let i = rect.right - 1; ; i--) {
            removeColumn(tr, rect, i);

            if (i === rect.left) break;

            const table = rect.tableStart ? tr.doc.nodeAt(rect.tableStart - 1) : tr.doc;

            if (!table) throw new RangeError('No table found');

            rect.table = table;
            rect.map = TableMap.get(table);
        }

        dispatch(tr);
    }

    return true;
};

/**
 * Adds a row at a grid index of a table, extending the cells that span over it.
 *
 * @group Function
 */
export function addRow(tr: Transaction, { map, tableStart, table }: TableRect, row: number): Transaction {
    let rowPos = tableStart;

    for (let i = 0; i < row; i++) rowPos += table.child(i).nodeSize;

    const cells: Node[] = [];
    let refRow: number | null = row > 0 ? -1 : 0;

    if (rowIsHeader(map, table, row + refRow)) refRow = row === 0 || row === map.height ? null : 0;

    for (let col = 0, index = map.width * row; col < map.width; col++, index++) {
        if (row > 0 && row < map.height && map.map[index] === map.map[index - map.width]) {
            const pos = map.map[index];
            const attrs = table.nodeAt(pos)!.attrs;

            tr.setNodeMarkup(tableStart + pos, null, { ...attrs, rowspan: attrs['rowspan'] + 1 });

            col += attrs['colspan'] - 1;
        } else {
            const type = refRow == null ? tableNodeTypes(table.type.schema).cell : table.nodeAt(map.map[index + refRow * map.width])?.type;
            const node = type?.createAndFill();

            if (node) cells.push(node);
        }
    }

    tr.insert(rowPos, tableNodeTypes(table.type.schema).row.create(null, cells));

    return tr;
}

/**
 * Adds a row before the one the selection starts in.
 *
 * @group Function
 */
export const addRowBefore: Command = (state, dispatch) => {
    if (!isInTable(state)) return false;

    if (dispatch) {
        const rect = selectedRect(state);

        dispatch(addRow(state.tr, rect, rect.top));
    }

    return true;
};

/**
 * Adds a row after the one the selection ends in.
 *
 * @group Function
 */
export const addRowAfter: Command = (state, dispatch) => {
    if (!isInTable(state)) return false;

    if (dispatch) {
        const rect = selectedRect(state);

        dispatch(addRow(state.tr, rect, rect.bottom));
    }

    return true;
};

/**
 * Removes the row at an index. A cell that hangs down from a row above shrinks; one that starts
 * here and hangs into the next row moves down into it.
 *
 * @group Function
 */
export function removeRow(tr: Transaction, { map, table, tableStart }: TableRect, row: number): void {
    let rowPos = 0;

    for (let i = 0; i < row; i++) rowPos += table.child(i).nodeSize;

    const nextRow = rowPos + table.child(row).nodeSize;
    const mapFrom = tr.mapping.maps.length;

    tr.delete(rowPos + tableStart, nextRow + tableStart);

    const seen = new Set<number>();

    for (let col = 0, index = row * map.width; col < map.width; col++, index++) {
        const pos = map.map[index];

        if (seen.has(pos)) continue;

        seen.add(pos);

        if (row > 0 && pos === map.map[index - map.width]) {
            const attrs = table.nodeAt(pos)!.attrs;

            tr.setNodeMarkup(tr.mapping.slice(mapFrom).map(pos + tableStart), null, { ...attrs, rowspan: attrs['rowspan'] - 1 });

            col += attrs['colspan'] - 1;
        } else if (row < map.height && pos === map.map[index + map.width]) {
            const cell = table.nodeAt(pos)!;
            const attrs = cell.attrs;
            const copy = cell.type.create({ ...attrs, rowspan: cell.attrs['rowspan'] - 1 }, cell.content);
            const newPos = map.positionAt(row + 1, col, table);

            tr.insert(tr.mapping.slice(mapFrom).map(tableStart + newPos), copy);

            col += attrs['colspan'] - 1;
        }
    }
}

/**
 * Removes the selected rows. Refuses when they are every row of the table.
 *
 * @group Function
 */
export const deleteRow: Command = (state, dispatch) => {
    if (!isInTable(state)) return false;

    if (dispatch) {
        const rect = selectedRect(state);
        const tr = state.tr;

        if (rect.top === 0 && rect.bottom === rect.map.height) return false;

        for (let i = rect.bottom - 1; ; i--) {
            removeRow(tr, rect, i);

            if (i === rect.top) break;

            const table = rect.tableStart ? tr.doc.nodeAt(rect.tableStart - 1) : tr.doc;

            if (!table) throw new RangeError('No table found');

            rect.table = table;
            rect.map = TableMap.get(rect.table);
        }

        dispatch(tr);
    }

    return true;
};

function isEmpty(cell: Node): boolean {
    const c = cell.content;

    return c.childCount === 1 && c.child(0).isTextblock && c.child(0).childCount === 0;
}

function cellsOverlapRectangle({ width, height, map }: TableMap, rect: Rect): boolean {
    let indexTop = rect.top * width + rect.left;
    let indexLeft = indexTop;
    let indexBottom = (rect.bottom - 1) * width + rect.left;
    let indexRight = indexTop + (rect.right - rect.left - 1);

    for (let i = rect.top; i < rect.bottom; i++) {
        if ((rect.left > 0 && map[indexLeft] === map[indexLeft - 1]) || (rect.right < width && map[indexRight] === map[indexRight + 1])) return true;

        indexLeft += width;
        indexRight += width;
    }

    for (let i = rect.left; i < rect.right; i++) {
        if ((rect.top > 0 && map[indexTop] === map[indexTop - width]) || (rect.bottom < height && map[indexBottom] === map[indexBottom + width])) return true;

        indexTop++;
        indexBottom++;
    }

    return false;
}

/**
 * Merges the selected cells into one. Only available when their outline is a rectangle that no
 * other cell sticks out of.
 *
 * @group Function
 */
export const mergeCells: Command = (state, dispatch) => {
    const sel = state.selection;

    if (!(sel instanceof CellSelection) || sel.$anchorCell.pos === sel.$headCell.pos) return false;

    const rect = selectedRect(state);
    const { map } = rect;

    if (cellsOverlapRectangle(map, rect)) return false;

    if (dispatch) {
        const tr = state.tr;
        const seen = new Set<number>();
        let content = Fragment.empty;
        let mergedPos: number | undefined;
        let mergedCell: Node | undefined;

        for (let row = rect.top; row < rect.bottom; row++) {
            for (let col = rect.left; col < rect.right; col++) {
                const cellPos = map.map[row * map.width + col];
                const cell = rect.table.nodeAt(cellPos);

                if (seen.has(cellPos) || !cell) continue;

                seen.add(cellPos);

                if (mergedPos == null) {
                    mergedPos = cellPos;
                    mergedCell = cell;
                } else {
                    if (!isEmpty(cell)) content = content.append(cell.content);

                    const mapped = tr.mapping.map(cellPos + rect.tableStart);

                    removeNodes(tr, mapped, mapped + cell.nodeSize);
                }
            }
        }

        if (mergedPos == null || mergedCell == null) return true;

        tr.setNodeMarkup(mergedPos + rect.tableStart, null, {
            ...addColSpan(mergedCell.attrs, mergedCell.attrs['colspan'], rect.right - rect.left - mergedCell.attrs['colspan']),
            rowspan: rect.bottom - rect.top
        });

        if (content.size > 0) {
            const end = mergedPos + 1 + mergedCell.content.size;
            const start = isEmpty(mergedCell) ? mergedPos + 1 : end;

            tr.replaceWith(start + rect.tableStart, end + rect.tableStart, content);
        }

        tr.setSelection(new CellSelection(tr.doc.resolve(mergedPos + rect.tableStart)));
        dispatch(tr);
    }

    return true;
};

/**
 * Splits a cell with a colspan or rowspan greater than one into single cells of the same type.
 *
 * @group Function
 */
export const splitCell: Command = (state, dispatch) => {
    const nodeTypes = tableNodeTypes(state.schema);

    return splitCellWithType(({ node }) => nodeTypes[roleOf(node) as 'cell' | 'header_cell'])(state, dispatch);
};

/**
 * Splits a cell into single cells whose type a function decides - to turn the new cells of a
 * header into data cells, say.
 *
 * @group Function
 */
export function splitCellWithType(getCellType: (info: { node: Node; row: number; col: number }) => NodeType): Command {
    return (state, dispatch) => {
        const sel = state.selection;
        let cellNode: Node | null | undefined;
        let cellPos: number | undefined;

        if (!(sel instanceof CellSelection)) {
            cellNode = cellWrapping(sel.$from);

            if (!cellNode) return false;

            cellPos = cellAround(sel.$from)?.pos;
        } else {
            if (sel.$anchorCell.pos !== sel.$headCell.pos) return false;

            cellNode = sel.$anchorCell.nodeAfter;
            cellPos = sel.$anchorCell.pos;
        }

        if (cellNode == null || cellPos == null) return false;

        if (cellNode.attrs['colspan'] === 1 && cellNode.attrs['rowspan'] === 1) return false;

        if (dispatch) {
            let baseAttrs: Attrs = cellNode.attrs;
            const attrs: Attrs[] = [];
            const colwidth = baseAttrs['colwidth'];

            if (baseAttrs['rowspan'] > 1) baseAttrs = { ...baseAttrs, rowspan: 1 };

            if (baseAttrs['colspan'] > 1) baseAttrs = { ...baseAttrs, colspan: 1 };

            const rect = selectedRect(state);
            const tr = state.tr;

            for (let i = 0; i < rect.right - rect.left; i++) attrs.push(colwidth ? { ...baseAttrs, colwidth: colwidth && colwidth[i] ? [colwidth[i]] : null } : baseAttrs);

            let lastCell: number | undefined;

            for (let row = rect.top; row < rect.bottom; row++) {
                let pos = rect.map.positionAt(row, rect.left, rect.table);

                if (row === rect.top) pos += cellNode.nodeSize;

                for (let col = rect.left, i = 0; col < rect.right; col++, i++) {
                    if (col === rect.left && row === rect.top) continue;

                    tr.insert((lastCell = tr.mapping.map(pos + rect.tableStart, 1)), getCellType({ node: cellNode, row, col }).createAndFill(attrs[i])!);
                }
            }

            tr.setNodeMarkup(cellPos, getCellType({ node: cellNode, row: rect.top, col: rect.left }), attrs[0]);

            if (sel instanceof CellSelection) tr.setSelection(new CellSelection(tr.doc.resolve(sel.$anchorCell.pos), lastCell ? tr.doc.resolve(lastCell) : undefined));

            dispatch(tr);
        }

        return true;
    };
}

/**
 * A command that sets an attribute of the selected cells, available only when the current cell
 * does not already have that value.
 *
 * @group Function
 */
export function setCellAttr(name: string, value: unknown): Command {
    return (state, dispatch) => {
        if (!isInTable(state)) return false;

        const $cell = selectionCell(state);

        if ($cell.nodeAfter!.attrs[name] === value) return false;

        if (dispatch) {
            const tr = state.tr;

            if (state.selection instanceof CellSelection) {
                state.selection.forEachCell((node, pos) => {
                    if (node.attrs[name] !== value) tr.setNodeMarkup(pos, null, { ...node.attrs, [name]: value });
                });
            } else {
                tr.setNodeMarkup($cell.pos, null, { ...$cell.nodeAfter!.attrs, [name]: value });
            }

            dispatch(tr);
        }

        return true;
    };
}

function deprecatedToggleHeader(type: 'row' | 'column' | 'cell'): Command {
    return (state, dispatch) => {
        if (!isInTable(state)) return false;

        if (dispatch) {
            const types = tableNodeTypes(state.schema);
            const rect = selectedRect(state);
            const tr = state.tr;
            const cells = rect.map.cellsInRect(type === 'column' ? { left: rect.left, top: 0, right: rect.right, bottom: rect.map.height } : type === 'row' ? { left: 0, top: rect.top, right: rect.map.width, bottom: rect.bottom } : rect);
            const nodes = cells.map((pos) => rect.table.nodeAt(pos)!);

            for (let i = 0; i < cells.length; i++) if (nodes[i].type === types.header_cell) tr.setNodeMarkup(rect.tableStart + cells[i], types.cell, nodes[i].attrs);

            /* Nothing was a header: turn every one of them into one instead. */
            if (!tr.docChanged) for (let i = 0; i < cells.length; i++) tr.setNodeMarkup(rect.tableStart + cells[i], types.header_cell, nodes[i].attrs);

            dispatch(tr);
        }

        return true;
    };
}

function isHeaderEnabledByType(type: 'row' | 'column', rect: TableRect, types: TableNodeTypes): boolean {
    const cellPositions = rect.map.cellsInRect({ left: 0, top: 0, right: type === 'row' ? rect.map.width : 1, bottom: type === 'column' ? rect.map.height : 1 });

    for (const position of cellPositions) {
        const cell = rect.table.nodeAt(position);

        if (cell && cell.type !== types.header_cell) return false;
    }

    return true;
}

/**
 * Toggles a row, a column or the selected cells between header and data cells. With
 * `useDeprecatedLogic` every cell of the row or column is toggled; without it only the first row
 * or column is treated as the header, and the other axis' header is left alone.
 *
 * @group Function
 */
export function toggleHeader(type: 'row' | 'column' | 'cell', options?: { useDeprecatedLogic?: boolean }): Command {
    if (options?.useDeprecatedLogic) return deprecatedToggleHeader(type);

    return (state, dispatch) => {
        if (!isInTable(state)) return false;

        if (dispatch) {
            const types = tableNodeTypes(state.schema);
            const rect = selectedRect(state);
            const tr = state.tr;
            const isHeaderRowEnabled = isHeaderEnabledByType('row', rect, types);
            const isHeaderColumnEnabled = isHeaderEnabledByType('column', rect, types);
            const selectionStartsAt = (type === 'column' ? isHeaderRowEnabled : type === 'row' ? isHeaderColumnEnabled : false) ? 1 : 0;
            const cellsRect: Rect = type === 'column' ? { left: 0, top: selectionStartsAt, right: 1, bottom: rect.map.height } : type === 'row' ? { left: selectionStartsAt, top: 0, right: rect.map.width, bottom: 1 } : rect;
            const newType = type === 'column' ? (isHeaderColumnEnabled ? types.cell : types.header_cell) : type === 'row' ? (isHeaderRowEnabled ? types.cell : types.header_cell) : types.cell;

            for (const relativeCellPos of rect.map.cellsInRect(cellsRect)) {
                const cellPos = relativeCellPos + rect.tableStart;
                const cell = tr.doc.nodeAt(cellPos);

                if (cell) tr.setNodeMarkup(cellPos, newType, cell.attrs);
            }

            dispatch(tr);
        }

        return true;
    };
}

/**
 * Toggles whether the selected row holds header cells.
 *
 * @group Function
 */
export const toggleHeaderRow: Command = toggleHeader('row', { useDeprecatedLogic: true });

/**
 * Toggles whether the selected column holds header cells.
 *
 * @group Function
 */
export const toggleHeaderColumn: Command = toggleHeader('column', { useDeprecatedLogic: true });

/**
 * Toggles whether the selected cells are header cells.
 *
 * @group Function
 */
export const toggleHeaderCell: Command = toggleHeader('cell', { useDeprecatedLogic: true });

function findNextCell($cell: ResolvedPos, dir: number): number | null {
    if (dir < 0) {
        const before = $cell.nodeBefore;

        if (before) return $cell.pos - before.nodeSize;

        for (let row = $cell.index(-1) - 1, rowEnd = $cell.before(); row >= 0; row--) {
            const rowNode = $cell.node(-1).child(row);
            const lastChild = rowNode.lastChild;

            if (lastChild) return rowEnd - 1 - lastChild.nodeSize;

            rowEnd -= rowNode.nodeSize;
        }
    } else {
        if ($cell.index() < $cell.parent.childCount - 1) return $cell.pos + $cell.nodeAfter!.nodeSize;

        const table = $cell.node(-1);

        for (let row = $cell.indexAfter(-1), rowStart = $cell.after(); row < table.childCount; row++) {
            const rowNode = table.child(row);

            if (rowNode.childCount) return rowStart + 1;

            rowStart += rowNode.nodeSize;
        }
    }

    return null;
}

/**
 * A command that moves the selection to the next (direction 1) or previous (direction -1) cell,
 * in document order. It fails at the first and last cell.
 *
 * @group Function
 */
export function goToNextCell(direction: number): Command {
    return (state, dispatch) => {
        if (!isInTable(state)) return false;

        const cell = findNextCell(selectionCell(state), direction);

        if (cell == null) return false;

        if (dispatch) {
            const $cell = state.doc.resolve(cell);

            dispatch(state.tr.setSelection(TextSelection.between($cell, moveCellForward($cell))).scrollIntoView());
        }

        return true;
    };
}

/**
 * Deletes the table around the selection.
 *
 * @group Function
 */
export const deleteTable: Command = (state, dispatch) => {
    const $pos = state.selection.$anchor;

    for (let d = $pos.depth; d > 0; d--) {
        if (roleOf($pos.node(d)) === 'table') {
            if (dispatch) {
                const tr = state.tr;

                removeNodes(tr, $pos.before(d), $pos.after(d));
                dispatch(tr.scrollIntoView());
            }

            return true;
        }
    }

    return false;
};

/**
 * Clears the content of the selected cells, keeping the cells. Does nothing for cells that are
 * already empty.
 *
 * @group Function
 */
export const deleteCellSelection: Command = (state, dispatch) => {
    const sel = state.selection;

    if (!(sel instanceof CellSelection)) return false;

    if (dispatch) {
        const tr = state.tr;
        const baseContent = tableNodeTypes(state.schema).cell.createAndFill()!.content;

        sel.forEachCell((cell, pos) => {
            if (!cell.content.eq(baseContent)) tr.replaceExact(tr.mapping.map(pos + 1), tr.mapping.map(pos + cell.nodeSize - 1), new Slice(baseContent, 0, 0));
        });

        if (tr.docChanged) dispatch(tr);
    }

    return true;
};
