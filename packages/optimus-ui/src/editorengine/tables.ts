import { Plugin } from './state';
import type { Selection } from './state';
import type { EditorView } from './view';
import type { ResolvedPos } from './model';
import { fixTables } from './tables-fix';
import { handleKeyDown, handleMouseDown } from './tables-input';
import { handlePaste } from './tables-paste';
import { CellSelection, drawCellSelection, normalizeSelection } from './tables-selection';
import { cellAround, inSameTable, tableEditingKey } from './tables-util';

export { TableMap } from './tables-map';
export type { Rect, TableProblem } from './tables-map';
export { tableNodeTypes, tableNodes } from './tables-schema';
export type { CellAttributeSpec, TableNodeTypes, TableNodesOptions } from './tables-schema';
export { CellSelection, drawCellSelection, fillCell, normalizeSelection } from './tables-selection';
export {
    addColSpan,
    cellAround,
    cellNear,
    cellWrapping,
    colCount,
    columnIsHeader,
    findCell,
    findTable,
    inSameTable,
    isInTable,
    moveCellForward,
    nextCell,
    pointsAtCell,
    removeColSpan,
    rowIsHeader,
    selectionCell,
    tableEditingKey
} from './tables-util';
export { changedDescendants, fixTables, fixTablesKey } from './tables-fix';
export {
    addColumn,
    addColumnAfter,
    addColumnBefore,
    addRow,
    addRowAfter,
    addRowBefore,
    deleteCellSelection,
    deleteColumn,
    deleteRow,
    deleteTable,
    goToNextCell,
    mergeCells,
    removeColumn,
    removeRow,
    selectedRect,
    setCellAttr,
    splitCell,
    splitCellWithType,
    toggleHeader,
    toggleHeaderCell,
    toggleHeaderColumn,
    toggleHeaderRow
} from './tables-commands';
export type { TableRect } from './tables-commands';
export { clipCells, handlePaste, insertCells, pastedCells } from './tables-paste';
export type { ClipboardCells } from './tables-paste';
export { handleKeyDown, handleMouseDown } from './tables-input';
export { ResizeState, TableView, columnResizing, columnResizingPluginKey, updateColumnsOnResize } from './tables-resize';
export type { ColumnResizingOptions, TableViewConstructor } from './tables-resize';

/**
 * The size of a node, in the positions it takes up in the document.
 *
 * @group Function
 */
export function nodeSize(node: { nodeSize: number }): number {
    return node.nodeSize;
}

/**
 * What {@link tableEditing} is configured with.
 *
 * @group Interface
 */
export interface TableEditingOptions {
    /**
     * Whether a table can be selected as a node. When false (the default) a node selection of a
     * table becomes a cell selection of all its cells.
     */
    allowTableNodeSelection?: boolean;
}

/**
 * The plugin that makes tables editable: it creates cell selections from mouse drags, shift-clicks
 * and shift-arrows, paints the selected cells with the `selectedCell` class, handles arrow keys
 * across cell borders, clears cells on Backspace and Delete, pastes whole cells into a table and
 * keeps tables well formed after every transaction.
 *
 * Put it near the end of the plugin list: it handles the mouse and arrow keys broadly, and other
 * plugins - a gap cursor, column resizing - should get a turn first.
 *
 * @group Function
 */
export function tableEditing({ allowTableNodeSelection = false }: TableEditingOptions = {}): Plugin<number | null> {
    return new Plugin<number | null>({
        key: tableEditingKey,
        state: {
            init() {
                return null;
            },
            apply(tr, cur) {
                const set = tr.getMeta(tableEditingKey) as number | undefined;

                if (set != null) return set === -1 ? null : set;

                if (cur == null || !tr.docChanged) return cur;

                const { deleted, pos } = tr.mapping.mapResult(cur);

                return deleted ? null : pos;
            }
        },
        props: {
            decorations: drawCellSelection,
            handleDOMEvents: {
                mousedown: (view, event) => {
                    handleMouseDown(view, event);
                }
            },
            createSelectionBetween(view: EditorView, $anchor: ResolvedPos, $head: ResolvedPos): Selection | null {
                /* While the mouse drags across cells the cell selection is the truth, whatever the DOM says. */
                if (tableEditingKey.getState(view.state) != null) return view.state.selection;

                const $anchorCell = cellAround($anchor);
                const $headCell = cellAround($head);

                if ($anchorCell && $headCell && $anchorCell.pos !== $headCell.pos && inSameTable($anchorCell, $headCell)) {
                    try {
                        return new CellSelection($anchorCell, $headCell);
                    } catch {
                        return null;
                    }
                }

                return null;
            },
            handleKeyDown,
            handlePaste
        },
        appendTransaction(_transactions, oldState, state) {
            return normalizeSelection(state, fixTables(state, oldState), allowTableNodeSelection);
        }
    });
}
