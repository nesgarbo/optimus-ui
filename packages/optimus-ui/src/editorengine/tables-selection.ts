import { Decoration, DecorationSet } from './decorations';
import { Fragment, Slice } from './model';
import type { Node, ResolvedPos } from './model';
import { NodeSelection, Selection, TextSelection } from './state';
import type { EditorState, Transaction } from './state';
import type { Mapping } from './transform';
import { TableMap } from './tables-map';
import { inSameTable, pointsAtCell, removeColSpan, roleOf } from './tables-util';

/**
 * The first cell of the range a cell selection reports as its own: its content. Like
 * prosemirror-tables, a cell selection claims the head cell's content as its `$from` and `$to`, so
 * code that only knows ordinary selections finds the caret-ish end of the selection inside a cell.
 */
function headCellRange($anchorCell: ResolvedPos, $headCell: ResolvedPos): [ResolvedPos, ResolvedPos] {
    const table = $anchorCell.node(-1);
    const tableStart = $anchorCell.start(-1);

    TableMap.get(table).rectBetween($anchorCell.pos - tableStart, $headCell.pos - tableStart);

    const cell = $headCell.nodeAfter;

    if (!cell) throw new RangeError(`No cell with offset ${$headCell.pos - tableStart} found`);

    const doc = $anchorCell.node(0);
    const from = $headCell.pos + 1;

    return [doc.resolve(from), doc.resolve(from + cell.content.size)];
}

/**
 * A selection of a rectangle of table cells. It is created by dragging across cells or by
 * shift-clicking, and the cells it covers are painted with the `selectedCell` class by the table
 * plugin. The editor does not draw it as text, so it reports itself as not `visible`.
 *
 * @group Interface
 */
export class CellSelection extends Selection {
    /**
     * The cell the selection started in.
     */
    readonly $anchorCell: ResolvedPos;

    /**
     * The cell the selection was extended to.
     */
    readonly $headCell: ResolvedPos;

    /**
     * Both arguments must be positions right before a cell, in the same table. The head defaults to
     * the anchor, which selects one cell.
     */
    constructor($anchorCell: ResolvedPos, $headCell: ResolvedPos = $anchorCell) {
        const [$from, $to] = headCellRange($anchorCell, $headCell);

        super($from, $to);

        this.$anchorCell = $anchorCell;
        this.$headCell = $headCell;
    }

    override get visible(): boolean {
        return false;
    }

    map(doc: Node, mapping: Mapping): Selection {
        const $anchorCell = doc.resolve(mapping.map(this.$anchorCell.pos));
        const $headCell = doc.resolve(mapping.map(this.$headCell.pos));

        if (pointsAtCell($anchorCell) && pointsAtCell($headCell) && inSameTable($anchorCell, $headCell)) {
            const tableChanged = this.$anchorCell.node(-1) !== $anchorCell.node(-1);

            if (tableChanged && this.isRowSelection()) return CellSelection.rowSelection($anchorCell, $headCell);

            if (tableChanged && this.isColSelection()) return CellSelection.colSelection($anchorCell, $headCell);

            return new CellSelection($anchorCell, $headCell);
        }

        return TextSelection.between($anchorCell, $headCell);
    }

    /**
     * The selected cells as a slice of rows, clipped to the selected rectangle. A selection that
     * covers the whole table gives the table itself.
     */
    override content(): Slice {
        const table = this.$anchorCell.node(-1);
        const map = TableMap.get(table);
        const tableStart = this.$anchorCell.start(-1);
        const rect = map.rectBetween(this.$anchorCell.pos - tableStart, this.$headCell.pos - tableStart);
        const seen = new Set<number>();
        const rows: Node[] = [];

        for (let row = rect.top; row < rect.bottom; row++) {
            const rowContent: Node[] = [];

            for (let index = row * map.width + rect.left, col = rect.left; col < rect.right; col++, index++) {
                const pos = map.map[index];

                if (seen.has(pos)) continue;

                seen.add(pos);

                const cellRect = map.findCell(pos);
                let cell = table.nodeAt(pos);

                if (!cell) throw new RangeError(`No cell with offset ${pos} found`);

                const extraLeft = rect.left - cellRect.left;
                const extraRight = cellRect.right - rect.right;

                if (extraLeft > 0 || extraRight > 0) {
                    let attrs = cell.attrs;

                    if (extraLeft > 0) attrs = removeColSpan(attrs, 0, extraLeft);

                    if (extraRight > 0) attrs = removeColSpan(attrs, attrs['colspan'] - extraRight, extraRight);

                    if (cellRect.left < rect.left) {
                        const filled = cell.type.createAndFill(attrs);

                        if (!filled) throw new RangeError(`Could not create cell with attrs ${JSON.stringify(attrs)}`);

                        cell = filled;
                    } else {
                        cell = cell.type.create(attrs, cell.content);
                    }
                }

                if (cellRect.top < rect.top || cellRect.bottom > rect.bottom) {
                    const attrs = { ...cell.attrs, rowspan: Math.min(cellRect.bottom, rect.bottom) - Math.max(cellRect.top, rect.top) };

                    cell = cellRect.top < rect.top ? cell.type.createAndFill(attrs)! : cell.type.create(attrs, cell.content);
                }

                rowContent.push(cell);
            }

            rows.push(table.child(row).copy(Fragment.from(rowContent)));
        }

        const fragment = this.isColSelection() && this.isRowSelection() ? Fragment.from(table) : Fragment.from(rows);

        return new Slice(fragment, 1, 1);
    }

    /**
     * Replaces the head cell's content with the slice and clears every other selected cell. Cells
     * are never removed: clearing leaves the content the cell type fills itself with.
     */
    override replace(tr: Transaction, content: Slice = Slice.empty): void {
        const mapFrom = tr.mapping.maps.length;
        const cells: Array<{ pos: number; size: number }> = [];
        cells.push({ pos: this.$headCell.pos, size: this.$headCell.nodeAfter!.content.size });

        this.forEachCell((cell, pos) => {
            if (pos !== this.$headCell.pos) cells.push({ pos, size: cell.content.size });
        });

        for (let i = 0; i < cells.length; i++) {
            const mapping = tr.mapping.slice(mapFrom);
            const from = mapping.map(cells[i].pos + 1);
            const to = mapping.map(cells[i].pos + 1 + cells[i].size);

            fillCell(tr, from, to, i ? Slice.empty : content);
        }

        const $end = tr.doc.resolve(tr.mapping.slice(mapFrom).map(this.to));
        const sel = Selection.findFrom($end, -1);

        if (sel) tr.setSelection(sel);
    }

    override replaceWith(tr: Transaction, node: Node): void {
        this.replace(tr, new Slice(Fragment.from(node), 0, 0));
    }

    /**
     * Calls a function with each selected cell and the position before it.
     */
    forEachCell(f: (node: Node, pos: number) => void): void {
        const table = this.$anchorCell.node(-1);
        const map = TableMap.get(table);
        const tableStart = this.$anchorCell.start(-1);
        const cells = map.cellsInRect(map.rectBetween(this.$anchorCell.pos - tableStart, this.$headCell.pos - tableStart));

        for (let i = 0; i < cells.length; i++) f(table.nodeAt(cells[i])!, tableStart + cells[i]);
    }

    /**
     * Whether the selection spans every column of the table - that is, whole rows.
     */
    isRowSelection(): boolean {
        const table = this.$anchorCell.node(-1);
        const map = TableMap.get(table);
        const tableStart = this.$anchorCell.start(-1);
        const anchorLeft = map.colCount(this.$anchorCell.pos - tableStart);
        const headLeft = map.colCount(this.$headCell.pos - tableStart);

        if (Math.min(anchorLeft, headLeft) > 0) return false;

        const anchorRight = anchorLeft + this.$anchorCell.nodeAfter!.attrs['colspan'];
        const headRight = headLeft + this.$headCell.nodeAfter!.attrs['colspan'];

        return Math.max(anchorRight, headRight) === map.width;
    }

    /**
     * Whether the selection spans every row of the table - that is, whole columns.
     */
    isColSelection(): boolean {
        const anchorTop = this.$anchorCell.index(-1);
        const headTop = this.$headCell.index(-1);

        if (Math.min(anchorTop, headTop) > 0) return false;

        const anchorBottom = anchorTop + this.$anchorCell.nodeAfter!.attrs['rowspan'];
        const headBottom = headTop + this.$headCell.nodeAfter!.attrs['rowspan'];

        return Math.max(anchorBottom, headBottom) === this.$headCell.node(-1).childCount;
    }

    eq(other: Selection): boolean {
        return other instanceof CellSelection && other.$anchorCell.pos === this.$anchorCell.pos && other.$headCell.pos === this.$headCell.pos;
    }

    /**
     * A selection of whole columns: the two cells are moved to the top and bottom edge of the table.
     */
    static colSelection($anchorCell: ResolvedPos, $headCell: ResolvedPos = $anchorCell): CellSelection {
        const table = $anchorCell.node(-1);
        const map = TableMap.get(table);
        const tableStart = $anchorCell.start(-1);
        const anchorRect = map.findCell($anchorCell.pos - tableStart);
        const headRect = map.findCell($headCell.pos - tableStart);
        const doc = $anchorCell.node(0);

        if (anchorRect.top <= headRect.top) {
            if (anchorRect.top > 0) $anchorCell = doc.resolve(tableStart + map.map[anchorRect.left]);

            if (headRect.bottom < map.height) $headCell = doc.resolve(tableStart + map.map[map.width * (map.height - 1) + headRect.right - 1]);
        } else {
            if (headRect.top > 0) $headCell = doc.resolve(tableStart + map.map[headRect.left]);

            if (anchorRect.bottom < map.height) $anchorCell = doc.resolve(tableStart + map.map[map.width * (map.height - 1) + anchorRect.right - 1]);
        }

        return new CellSelection($anchorCell, $headCell);
    }

    /**
     * A selection of whole rows: the two cells are moved to the left and right edge of the table.
     */
    static rowSelection($anchorCell: ResolvedPos, $headCell: ResolvedPos = $anchorCell): CellSelection {
        const table = $anchorCell.node(-1);
        const map = TableMap.get(table);
        const tableStart = $anchorCell.start(-1);
        const anchorRect = map.findCell($anchorCell.pos - tableStart);
        const headRect = map.findCell($headCell.pos - tableStart);
        const doc = $anchorCell.node(0);

        if (anchorRect.left <= headRect.left) {
            if (anchorRect.left > 0) $anchorCell = doc.resolve(tableStart + map.map[anchorRect.top * map.width]);

            if (headRect.right < map.width) $headCell = doc.resolve(tableStart + map.map[map.width * (headRect.top + 1) - 1]);
        } else {
            if (headRect.left > 0) $headCell = doc.resolve(tableStart + map.map[headRect.top * map.width]);

            if (anchorRect.right < map.width) $anchorCell = doc.resolve(tableStart + map.map[map.width * (anchorRect.top + 1) - 1]);
        }

        return new CellSelection($anchorCell, $headCell);
    }

    /**
     * A cell selection between two cell positions of a document.
     */
    static create(doc: Node, anchorCell: number, headCell: number = anchorCell): CellSelection {
        return new CellSelection(doc.resolve(anchorCell), doc.resolve(headCell));
    }
}

/**
 * Puts a slice into one cell, replacing what range `from`..`to` held. A slice that does not fit
 * the cell as it is - loose text, say - goes into the first block of a freshly emptied cell.
 */
export function fillCell(tr: Transaction, from: number, to: number, slice: Slice): void {
    if (slice.size) {
        try {
            tr.replaceExact(from, to, slice);

            return;
        } catch {
            /* Falls through to the empty-then-insert path. */
        }
    }

    const cell = tr.doc.resolve(from).parent;
    const base = cell.type.createAndFill();

    if (!base) return;

    if (!(to - from === base.content.size && cell.content.eq(base.content))) tr.replaceExact(from, to, new Slice(base.content, 0, 0));

    if (!slice.size) return;

    const inside = tr.doc.resolve(from + 1).parent.isTextblock ? from + 1 : from;

    tr.replace(inside, inside, slice);
}

/**
 * Paints each selected cell of a cell selection with the `selectedCell` class.
 */
export function drawCellSelection(state: EditorState): DecorationSet | null {
    if (!(state.selection instanceof CellSelection)) return null;

    const cells: Decoration[] = [];

    state.selection.forEachCell((node, pos) => {
        cells.push(Decoration.node(pos, pos + node.nodeSize, { class: 'selectedCell' }));
    });

    return DecorationSet.create(state.doc, cells);
}

function isCellBoundarySelection({ $from, $to }: { $from: ResolvedPos; $to: ResolvedPos }): boolean {
    if ($from.pos === $to.pos || $from.pos < $to.pos - 6) return false;

    let afterFrom = $from.pos;
    let beforeTo = $to.pos;
    let depth = $from.depth;

    for (; depth >= 0; depth--, afterFrom++) if ($from.after(depth + 1) < $from.end(depth)) break;

    for (let d = $to.depth; d >= 0; d--, beforeTo--) if ($to.before(d + 1) > $to.start(d)) break;

    return afterFrom === beforeTo && /row|table/.test(roleOf($from.node(depth)) ?? '');
}

function isTextSelectionAcrossCells({ $from, $to }: { $from: ResolvedPos; $to: ResolvedPos }): boolean {
    let fromCellBoundaryNode: Node | undefined;
    let toCellBoundaryNode: Node | undefined;

    for (let i = $from.depth; i > 0; i--) {
        const node = $from.node(i);
        const role = roleOf(node);

        if (role === 'cell' || role === 'header_cell') {
            fromCellBoundaryNode = node;

            break;
        }
    }

    for (let i = $to.depth; i > 0; i--) {
        const node = $to.node(i);
        const role = roleOf(node);

        if (role === 'cell' || role === 'header_cell') {
            toCellBoundaryNode = node;

            break;
        }
    }

    return fromCellBoundaryNode !== toCellBoundaryNode && $to.parentOffset === 0;
}

/**
 * Rewrites selections that point at the table structure itself - a selected cell, row or table, or
 * a text selection that merely brushes the edge of a cell - into cell or text selections.
 */
export function normalizeSelection(state: EditorState, tr: Transaction | null | undefined, allowTableNodeSelection: boolean): Transaction | null | undefined {
    const sel = (tr || state).selection;
    const doc = (tr || state).doc;
    let normalize: Selection | undefined;
    let role: string | undefined;

    if (sel instanceof NodeSelection && (role = roleOf(sel.node))) {
        if (role === 'cell' || role === 'header_cell') {
            normalize = CellSelection.create(doc, sel.from);
        } else if (role === 'row') {
            const $cell = doc.resolve(sel.from + 1);

            normalize = CellSelection.rowSelection($cell, $cell);
        } else if (!allowTableNodeSelection) {
            const map = TableMap.get(sel.node);
            const start = sel.from + 1;
            const lastCell = start + map.map[map.width * map.height - 1];

            normalize = CellSelection.create(doc, start + 1, lastCell);
        }
    } else if (sel instanceof TextSelection && isCellBoundarySelection(sel)) {
        normalize = TextSelection.create(doc, sel.from);
    } else if (sel instanceof TextSelection && isTextSelectionAcrossCells(sel)) {
        normalize = TextSelection.create(doc, sel.$from.start(), sel.$from.end());
    }

    if (normalize) (tr ||= state.tr).setSelection(normalize);

    return tr;
}
