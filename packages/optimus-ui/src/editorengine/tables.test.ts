import { describe, expect, it } from 'vitest';
import { DOMParser, DOMSerializer } from './dom';
import { Fragment, Slice } from './model';
import type { Node } from './model';
import { Schema } from './schema';
import { EditorState, NodeSelection, Selection, TextSelection } from './state';
import type { Command, Plugin, Transaction } from './state';
import type { EditorView } from './view';
import {
    CellSelection,
    TableMap,
    TableView,
    addColumnAfter,
    addColumnBefore,
    addRowAfter,
    addRowBefore,
    cellAround,
    cellNear,
    clipCells,
    columnResizing,
    columnResizingPluginKey,
    deleteCellSelection,
    deleteColumn,
    deleteRow,
    deleteTable,
    fixTables,
    fixTablesKey,
    goToNextCell,
    handleKeyDown,
    handlePaste,
    inSameTable,
    insertCells,
    isInTable,
    mergeCells,
    pastedCells,
    pointsAtCell,
    selectedRect,
    setCellAttr,
    splitCell,
    splitCellWithType,
    tableEditing,
    tableEditingKey,
    tableNodeTypes,
    tableNodes,
    toggleHeader,
    toggleHeaderCell,
    toggleHeaderColumn,
    toggleHeaderRow,
    updateColumnsOnResize
} from './tables';

const schema = new Schema({
    nodes: {
        doc: { content: 'block+' },
        paragraph: { content: 'inline*', group: 'block', parseDOM: [{ tag: 'p' }], toDOM: () => ['p', 0] },
        text: { group: 'inline' },
        ...tableNodes({
            tableGroup: 'block',
            cellContent: 'block+',
            cellAttributes: {
                background: {
                    default: null,
                    getFromDOM: (dom) => dom.style.backgroundColor || null,
                    setDOMAttr: (value, attrs) => {
                        if (value) attrs['style'] = `${attrs['style'] || ''}background-color: ${value};`;
                    }
                }
            }
        })
    }
});

const { paragraph, table_cell: tdType, table_header: thType, table_row: trType, table: tableType } = schema.nodes;

const p = (text = '') => paragraph.create(null, text ? schema.text(text) : undefined);
const td = (text = '', attrs: Record<string, unknown> | null = null) => tdType.create(attrs, p(text));
const th = (text = '', attrs: Record<string, unknown> | null = null) => thType.create(attrs, p(text));
const tr = (...cells: Node[]) => trType.create(null, cells);
const tbl = (...rows: Node[]) => tableType.create(null, rows);
const doc = (...blocks: Node[]) => schema.topNodeType.create(null, blocks);

/** A table at the start of the document: its content starts at 1. */
const TABLE_START = 1;

const grid = (...rows: string[][]) => tbl(...rows.map((cells) => tr(...cells.map((text) => td(text)))));

/** The text of a table as rows of cells, with span and header markers. */
function describeTable(table: Node): string[][] {
    const rows: string[][] = [];

    table.forEach((row) => {
        const cells: string[] = [];

        row.forEach((cell) => {
            const { colspan, rowspan } = cell.attrs;

            cells.push(`${cell.type === thType ? '!' : ''}${cell.textContent}${colspan > 1 || rowspan > 1 ? `{${colspan}x${rowspan}}` : ''}`);
        });
        rows.push(cells);
    });

    return rows;
}

const firstTable = (state: EditorState) => state.doc.firstChild!;

/** The position before the cell at a grid slot of the first table. */
function cellPos(state: EditorState, row: number, col: number): number {
    const map = TableMap.get(firstTable(state));

    return TABLE_START + map.map[row * map.width + col];
}

/** A state whose caret is in the cell at a grid slot. */
function stateIn(d: Node, row = 0, col = 0, plugins: Plugin[] = []): EditorState {
    const base = EditorState.create({ doc: d, plugins });
    const pos = cellPos(base, row, col);

    return EditorState.create({ doc: d, plugins, selection: TextSelection.create(d, pos + 2) });
}

function cellSelect(state: EditorState, anchor: [number, number], head: [number, number] = anchor): EditorState {
    return state.apply(state.tr.setSelection(CellSelection.create(state.doc, cellPos(state, ...anchor), cellPos(state, ...head))));
}

function run(state: EditorState, command: Command): EditorState {
    let next: EditorState | null = null;
    const ok = command(state, (t) => {
        next = state.apply(t);
    });

    expect(ok).toBe(true);
    expect(next).not.toBeNull();

    return next as unknown as EditorState;
}

const html = (node: Node) => {
    const holder = document.createElement('div');

    holder.appendChild(DOMSerializer.fromSchema(schema).serializeFragment(Fragment.from(node)));

    return holder.innerHTML;
};

/*
 * A table with merged cells:
 *   A{2x1} | B{1x2}
 *   C      | D      (B hangs down from the first row)
 */
const merged = () => tbl(tr(td('A', { colspan: 2 }), td('B', { rowspan: 2 })), tr(td('C'), td('D')));

describe('engine tables: schema', () => {
    it('exposes the table roles the app finds the nodes by', () => {
        const types = tableNodeTypes(schema);

        expect(types.table).toBe(tableType);
        expect(types.row).toBe(trType);
        expect(types.cell).toBe(tdType);
        expect(types.header_cell).toBe(thType);
        expect(tableType.spec['tableRole']).toBe('table');
        expect(tableType.spec.isolating).toBe(true);
        expect(tdType.spec.isolating).toBe(true);
        expect(tdType.defaultAttrs).toEqual({ colspan: 1, rowspan: 1, colwidth: null, background: null });
    });

    it('finds the types of a schema that renames them', () => {
        const specs = tableNodes({ tableGroup: 'block', cellContent: 'block+' });
        const renamed = new Schema({
            nodes: {
                doc: { content: 'block+' },
                paragraph: { content: 'inline*', group: 'block', toDOM: () => ['p', 0] },
                text: { group: 'inline' },
                table: { ...specs.table, content: 'tableRow+' },
                tableRow: { ...specs.table_row, content: '(tableCell | tableHeader)*' },
                tableCell: specs.table_cell,
                tableHeader: specs.table_header
            }
        });
        const types = tableNodeTypes(renamed);

        expect([types.table.name, types.row.name, types.cell.name, types.header_cell.name]).toEqual(['table', 'tableRow', 'tableCell', 'tableHeader']);
    });

    it('writes a plain table and cell attributes to the DOM', () => {
        expect(html(grid(['a']))).toBe('<table><tbody><tr><td><p>a</p></td></tr></tbody></table>');
        expect(html(tbl(tr(td('a', { colspan: 2, colwidth: [10, 20], background: 'red' }), th('b', { rowspan: 3 }))))).toBe(
            '<table><tbody><tr><td colspan="2" data-colwidth="10,20" style="background-color: red;"><p>a</p></td><th rowspan="3"><p>b</p></th></tr></tbody></table>'
        );
    });

    it('reads colspan, rowspan, colwidth and extra attributes from the DOM', () => {
        const holder = document.createElement('div');

        holder.innerHTML = '<table><tbody><tr><td colspan="2" data-colwidth="10,20" style="background-color: red">a</td><th rowspan="2">b</th></tr><tr><td data-colwidth="5,6">c</td></tr></tbody></table>';

        const parsed = DOMParser.fromSchema(schema).parse(holder);
        const table = parsed.firstChild!;
        const [a, b] = [table.child(0).child(0), table.child(0).child(1)];

        expect(table.type).toBe(tableType);
        expect(a.attrs).toMatchObject({ colspan: 2, rowspan: 1, colwidth: [10, 20], background: 'red' });
        expect(b.type).toBe(thType);
        expect(b.attrs).toMatchObject({ colspan: 1, rowspan: 2, colwidth: null });
        /* A colwidth list that does not match the colspan is dropped. */
        expect(table.child(1).child(0).attrs['colwidth']).toBeNull();
    });
});

describe('engine tables: TableMap', () => {
    it('maps a plain grid', () => {
        const table = grid(['a', 'b'], ['c', 'd']);
        const map = TableMap.get(table);

        expect([map.width, map.height]).toEqual([2, 2]);
        expect(map.problems).toBeNull();
        /* Each cell is `<td><p>x</p></td>` = 5 positions; a row opens one position before its first cell. */
        expect(map.map).toEqual([1, 6, 13, 18]);
        expect(map.findCell(6)).toEqual({ left: 1, top: 0, right: 2, bottom: 1 });
        expect(map.colCount(18)).toBe(1);
        expect(map.nextCell(1, 'horiz', 1)).toBe(6);
        expect(map.nextCell(1, 'horiz', -1)).toBeNull();
        expect(map.nextCell(1, 'vert', 1)).toBe(13);
        expect(map.nextCell(18, 'vert', 1)).toBeNull();
        expect(map.rectBetween(6, 13)).toEqual({ left: 0, top: 0, right: 2, bottom: 2 });
        expect(map.cellsInRect({ left: 0, top: 1, right: 2, bottom: 2 })).toEqual([13, 18]);
        expect(TableMap.get(table)).toBe(map);
        expect(() => map.findCell(3)).toThrow(RangeError);
    });

    it('accounts for colspan and rowspan', () => {
        const table = merged();
        const map = TableMap.get(table);
        const a = 1;
        const b = a + table.child(0).child(0).nodeSize;
        const c = table.child(0).nodeSize + 1;
        const d = c + table.child(1).child(0).nodeSize;

        expect([map.width, map.height]).toEqual([3, 2]);
        expect(map.problems).toBeNull();
        expect(map.map).toEqual([a, a, b, c, d, b]);
        expect(map.findCell(a)).toEqual({ left: 0, top: 0, right: 2, bottom: 1 });
        expect(map.findCell(b)).toEqual({ left: 2, top: 0, right: 3, bottom: 2 });
        expect(map.nextCell(d, 'horiz', 1)).toBe(b);
        expect(map.nextCell(b, 'vert', -1)).toBeNull();
        expect(map.nextCell(c, 'vert', -1)).toBe(a);
        /* A cell that starts above the rectangle is not part of it. */
        expect(map.cellsInRect({ left: 0, top: 1, right: 3, bottom: 2 })).toEqual([c, d]);
        expect(map.cellsInRect({ left: 0, top: 0, right: 3, bottom: 2 })).toEqual([a, b, c, d]);
        expect(map.positionAt(1, 2, table)).toBe(table.child(0).nodeSize + table.child(1).nodeSize - 1);
    });

    it('reports malformed tables', () => {
        const short = TableMap.get(tbl(tr(td('a'), td('b')), tr(td('c'))));

        expect(short.problems).toEqual([{ type: 'missing', row: 1, n: 1 }]);

        const overlong = TableMap.get(tbl(tr(td('a', { rowspan: 3 }))));

        expect(overlong.problems?.[0]).toMatchObject({ type: 'overlong_rowspan', n: 2 });

        const collision = TableMap.get(tbl(tr(td('x'), td('y', { rowspan: 2 })), tr(td('z', { colspan: 2 }))));

        expect(collision.problems?.some((problem) => problem.type === 'collision')).toBe(true);
    });

    it('flags column widths that disagree within a column', () => {
        const map = TableMap.get(tbl(tr(td('a', { colwidth: [100] })), tr(td('b', { colwidth: [150] })), tr(td('c', { colwidth: [150] }))));

        expect(map.problems?.[0]).toMatchObject({ type: 'colwidth mismatch', colwidth: [150] });
    });

    it('refuses a node that is not a table', () => {
        expect(() => TableMap.get(p('x'))).toThrow(RangeError);
    });
});

describe('engine tables: positions and rectangles', () => {
    const d = doc(grid(['a', 'b'], ['c', 'd']), p('after'));

    it('finds the cell around and near a position', () => {
        const inCell = d.resolve(3);

        expect(cellAround(inCell)?.pos).toBe(2);
        expect(cellAround(d.resolve(0))).toBeNull();
        expect(cellNear(d.resolve(0))?.pos).toBe(2);
        expect(cellNear(d.resolve(26))?.pos).toBe(19);
        expect(pointsAtCell(d.resolve(2))).toBe(true);
        expect(pointsAtCell(d.resolve(3))).toBe(false);
        expect(inSameTable(d.resolve(2), d.resolve(14))).toBe(true);
        expect(inSameTable(d.resolve(2), d.resolve(d.content.size))).toBe(false);
    });

    it('detects whether the selection is in a table', () => {
        expect(isInTable(stateIn(d))).toBe(true);
        expect(isInTable(EditorState.create({ doc: d, selection: TextSelection.create(d, d.content.size - 2) }))).toBe(false);
    });

    it('computes the selected rectangle', () => {
        const rect = selectedRect(stateIn(d, 1, 1));

        expect(rect).toMatchObject({ left: 1, right: 2, top: 1, bottom: 2, tableStart: TABLE_START });
        expect(rect.map.width).toBe(2);
        expect(rect.table).toBe(d.firstChild);
        expect(rect.map.map[1 * rect.map.width + 1]).toBe(18);

        const spanning = selectedRect(cellSelect(stateIn(d), [0, 0], [1, 1]));

        expect(spanning).toMatchObject({ left: 0, right: 2, top: 0, bottom: 2 });
    });

    it('throws outside a table', () => {
        expect(() => selectedRect(EditorState.create({ doc: d, selection: TextSelection.create(d, d.content.size - 2) }))).toThrow(RangeError);
    });
});

describe('engine tables: CellSelection', () => {
    const d = doc(grid(['a', 'b', 'c'], ['d', 'e', 'f'], ['g', 'h', 'i']));
    const base = () => EditorState.create({ doc: d });

    it('is created between two cells and reports them', () => {
        const state = base();
        const sel = CellSelection.create(d, cellPos(state, 0, 0), cellPos(state, 1, 1));

        expect(sel.$anchorCell.pos).toBe(cellPos(state, 0, 0));
        expect(sel.$headCell.pos).toBe(cellPos(state, 1, 1));
        expect(sel.visible).toBe(false);
        expect(sel instanceof Selection).toBe(true);
        /* Like prosemirror-tables, the head cell's content is the range code that knows only text selections sees. */
        expect(sel.from).toBe(cellPos(state, 1, 1) + 1);
        expect(sel.to).toBe(cellPos(state, 1, 1) + 1 + d.nodeAt(cellPos(state, 1, 1))!.content.size);
        expect(sel.$head.parent.type).toBe(tdType);
    });

    it('visits every cell of the rectangle once, with its position', () => {
        const state = base();
        const sel = CellSelection.create(d, cellPos(state, 0, 1), cellPos(state, 1, 2));
        const seen: Array<[string, number]> = [];

        sel.forEachCell((node, pos) => seen.push([node.textContent, pos]));

        expect(seen.map(([text]) => text)).toEqual(['b', 'c', 'e', 'f']);

        for (const [text, pos] of seen) expect(d.nodeAt(pos)!.textContent).toBe(text);
    });

    it('visits a merged cell once', () => {
        const mergedDoc = doc(merged());
        const state = EditorState.create({ doc: mergedDoc });
        const sel = CellSelection.create(mergedDoc, cellPos(state, 0, 0), cellPos(state, 1, 2));
        const seen: string[] = [];

        sel.forEachCell((node) => seen.push(node.textContent));

        expect(seen).toEqual(['A', 'B', 'C', 'D']);

        /* The head cell sets the rectangle: stopping at D leaves B (in the third column) out. */
        const narrow: string[] = [];

        CellSelection.create(mergedDoc, cellPos(state, 0, 0), cellPos(state, 1, 1)).forEachCell((node) => narrow.push(node.textContent));

        expect(narrow).toEqual(['A', 'C', 'D']);
    });

    it('knows when it covers whole rows or columns', () => {
        const state = base();
        const at = (anchor: [number, number], head: [number, number]) => CellSelection.create(d, cellPos(state, ...anchor), cellPos(state, ...head));

        expect(at([1, 0], [1, 2]).isRowSelection()).toBe(true);
        expect(at([1, 0], [1, 2]).isColSelection()).toBe(false);
        expect(at([0, 1], [2, 1]).isColSelection()).toBe(true);
        expect(at([0, 1], [2, 1]).isRowSelection()).toBe(false);
        expect(at([0, 0], [2, 2]).isRowSelection() && at([0, 0], [2, 2]).isColSelection()).toBe(true);
        expect(at([0, 0], [1, 1]).isRowSelection()).toBe(false);
    });

    it('builds row and column selections', () => {
        const state = base();
        const row = CellSelection.rowSelection(d.resolve(cellPos(state, 1, 1)));
        const col = CellSelection.colSelection(d.resolve(cellPos(state, 1, 1)));

        expect([row.$anchorCell.pos, row.$headCell.pos]).toEqual([cellPos(state, 1, 0), cellPos(state, 1, 2)]);
        expect([col.$anchorCell.pos, col.$headCell.pos]).toEqual([cellPos(state, 0, 1), cellPos(state, 2, 1)]);
        expect(row.isRowSelection()).toBe(true);
        expect(col.isColSelection()).toBe(true);
    });

    it('compares', () => {
        const state = base();
        const a = CellSelection.create(d, cellPos(state, 0, 0), cellPos(state, 1, 1));

        expect(a.eq(CellSelection.create(d, cellPos(state, 0, 0), cellPos(state, 1, 1)))).toBe(true);
        expect(a.eq(CellSelection.create(d, cellPos(state, 0, 0), cellPos(state, 1, 0)))).toBe(false);
        expect(a.eq(TextSelection.create(d, 3))).toBe(false);
    });

    it('gives the rectangle as a slice of rows', () => {
        const state = base();
        const slice = CellSelection.create(d, cellPos(state, 0, 1), cellPos(state, 1, 2)).content();

        expect([slice.openStart, slice.openEnd]).toEqual([1, 1]);
        expect(slice.content.childCount).toBe(2);
        expect(slice.content.child(0).type).toBe(trType);
        expect(describeTable(tableType.create(null, slice.content))).toEqual([
            ['b', 'c'],
            ['e', 'f']
        ]);
    });

    it('gives the whole table when every cell is selected', () => {
        const state = base();
        const slice = CellSelection.create(d, cellPos(state, 0, 0), cellPos(state, 2, 2)).content();

        expect(slice.content.childCount).toBe(1);
        expect(slice.content.firstChild!.type).toBe(tableType);
    });

    it('clips merged cells at the edge of the copied rectangle', () => {
        const mergedDoc = doc(merged());
        const state = EditorState.create({ doc: mergedDoc });
        /* Only the second column of the merged "A" cell and nothing else. */
        const slice = CellSelection.create(mergedDoc, cellPos(state, 1, 0), cellPos(state, 1, 1)).content();

        expect(describeTable(tableType.create(null, slice.content))).toEqual([['C', 'D']]);

        const wide = CellSelection.create(mergedDoc, cellPos(state, 0, 0), cellPos(state, 0, 0)).content();

        expect(describeTable(tableType.create(null, wide.content))).toEqual([['A{2x1}']]);
    });

    it('maps through edits that keep the table and degrades to text when it cannot', () => {
        const state = cellSelect(base(), [0, 1], [1, 1]);
        const t = state.tr;

        t.insert(0, p('before'));

        const mapped = t.selection;

        expect(mapped).toBeInstanceOf(CellSelection);
        expect((mapped as CellSelection).$anchorCell.pos).toBe(cellPos(state, 0, 1) + 8);

        const gone = state.tr;

        gone.replaceExact(0, gone.doc.content.size, new Slice(Fragment.from(p('x')), 0, 0));

        expect(gone.selection).toBeInstanceOf(TextSelection);
    });

    it('clears every cell when the selection is replaced', () => {
        const state = cellSelect(base(), [0, 0], [1, 1]);
        const next = state.apply(state.tr.deleteSelection());

        expect(describeTable(firstTable(next))).toEqual([
            ['', '', 'c'],
            ['', '', 'f'],
            ['g', 'h', 'i']
        ]);
        expect(firstTable(next).childCount).toBe(3);
        /* Nothing was removed: still one empty paragraph per cell. */
        expect(firstTable(next).child(0).child(0).childCount).toBe(1);
        expect(next.selection).toBeInstanceOf(TextSelection);
    });

    it('puts a replacement into the head cell and clears the others', () => {
        const state = cellSelect(base(), [0, 0], [1, 1]);
        const next = state.apply(state.tr.replaceSelectionWith(schema.text('X')));

        expect(describeTable(firstTable(next))).toEqual([
            ['', '', 'c'],
            ['', 'X', 'f'],
            ['g', 'h', 'i']
        ]);
    });

    it('puts block content into the head cell as well', () => {
        const state = cellSelect(base(), [0, 0], [0, 1]);
        const next = state.apply(state.tr.replaceSelection(new Slice(Fragment.from([p('one'), p('two')]), 0, 0)));

        expect(firstTable(next).child(0).child(1).childCount).toBe(2);
        expect(firstTable(next).child(0).child(1).textContent).toBe('onetwo');
        expect(firstTable(next).child(0).child(0).textContent).toBe('');
    });

    it('clears cells with Backspace and Delete, leaving empty cells alone', () => {
        const state = cellSelect(base(), [1, 0], [1, 2]);
        const next = run(state, deleteCellSelection);

        expect(describeTable(firstTable(next))).toEqual([
            ['a', 'b', 'c'],
            ['', '', ''],
            ['g', 'h', 'i']
        ]);
        expect(deleteCellSelection(stateIn(d), () => undefined)).toBe(false);

        const dispatched: Transaction[] = [];

        expect(deleteCellSelection(next, (t) => dispatched.push(t))).toBe(true);
        expect(dispatched).toHaveLength(0);
    });
});

describe('engine tables: adding rows and columns', () => {
    const d = doc(grid(['a', 'b'], ['c', 'd']));

    it('adds a row before and after', () => {
        const before = run(stateIn(d, 1, 0), addRowBefore);
        const after = run(stateIn(d, 0, 1), addRowAfter);

        expect(describeTable(firstTable(before))).toEqual([
            ['a', 'b'],
            ['', ''],
            ['c', 'd']
        ]);
        expect(describeTable(firstTable(after))).toEqual([
            ['a', 'b'],
            ['', ''],
            ['c', 'd']
        ]);
        expect(TableMap.get(firstTable(after)).problems).toBeNull();
    });

    it('adds a row at the very start and the very end', () => {
        expect(describeTable(firstTable(run(stateIn(d, 0, 0), addRowBefore)))).toEqual([
            ['', ''],
            ['a', 'b'],
            ['c', 'd']
        ]);
        expect(describeTable(firstTable(run(stateIn(d, 1, 1), addRowAfter)))).toEqual([
            ['a', 'b'],
            ['c', 'd'],
            ['', '']
        ]);
    });

    it('adds a column before and after', () => {
        const before = run(stateIn(d, 0, 1), addColumnBefore);
        const after = run(stateIn(d, 0, 0), addColumnAfter);

        expect(describeTable(firstTable(before))).toEqual([
            ['a', '', 'b'],
            ['c', '', 'd']
        ]);
        expect(describeTable(firstTable(after))).toEqual([
            ['a', '', 'b'],
            ['c', '', 'd']
        ]);
        expect(describeTable(firstTable(run(stateIn(d, 0, 0), addColumnBefore)))).toEqual([
            ['', 'a', 'b'],
            ['', 'c', 'd']
        ]);
        expect(describeTable(firstTable(run(stateIn(d, 0, 1), addColumnAfter)))).toEqual([
            ['a', 'b', ''],
            ['c', 'd', '']
        ]);
    });

    it('adds after the whole selection when several cells are selected', () => {
        const state = cellSelect(stateIn(d), [0, 0], [0, 1]);

        expect(describeTable(firstTable(run(state, addColumnAfter)))).toEqual([
            ['a', 'b', ''],
            ['c', 'd', '']
        ]);
        expect(describeTable(firstTable(run(cellSelect(stateIn(d), [0, 0], [1, 0]), addRowAfter)))).toEqual([
            ['a', 'b'],
            ['c', 'd'],
            ['', '']
        ]);
    });

    it('keeps a header row a header row and copies the cell type of the neighbour', () => {
        const headed = doc(tbl(tr(th('h1'), th('h2')), tr(td('a'), td('b'))));
        const state = stateIn(headed, 1, 0);

        expect(describeTable(firstTable(run(state, addRowBefore)))).toEqual([
            ['!h1', '!h2'],
            ['', ''],
            ['a', 'b']
        ]);
        expect(describeTable(firstTable(run(stateIn(headed, 0, 0), addRowAfter)))).toEqual([
            ['!h1', '!h2'],
            ['', ''],
            ['a', 'b']
        ]);
        /* Above a header row the new row is made of ordinary cells. */
        expect(describeTable(firstTable(run(stateIn(headed, 0, 0), addRowBefore)))).toEqual([
            ['', ''],
            ['!h1', '!h2'],
            ['a', 'b']
        ]);
        expect(describeTable(firstTable(run(stateIn(doc(tbl(tr(th('h1'), td('x')), tr(th('h2'), td('y')))), 0, 0), addColumnBefore)))).toEqual([
            ['', '!h1', 'x'],
            ['', '!h2', 'y']
        ]);
    });

    it('widens a merged cell instead of splitting it when the new column falls inside it', () => {
        const state = stateIn(doc(merged()), 1, 1);
        const next = run(state, addColumnBefore);

        /* The new column falls between the two columns "A" covers, so A grows; B hangs below it and gets a neighbour. */
        expect(describeTable(firstTable(next))).toEqual([
            ['A{3x1}', 'B{1x2}'],
            ['C', '', 'D']
        ]);
        expect(TableMap.get(firstTable(next)).problems).toBeNull();
    });

    it('grows the colwidth of a widened cell', () => {
        const withWidths = doc(tbl(tr(td('A', { colspan: 2, colwidth: [10, 20] })), tr(td('b'), td('c'))));
        const next = run(stateIn(withWidths, 1, 1), addColumnBefore);

        expect(firstTable(next).child(0).child(0).attrs['colwidth']).toEqual([10, 0, 20]);
    });

    it('extends a row-merged cell when a row is added through it', () => {
        const state = stateIn(doc(merged()), 1, 0);
        const next = run(state, addRowBefore);

        expect(describeTable(firstTable(next))).toEqual([
            ['A{2x1}', 'B{1x3}'],
            ['', ''],
            ['C', 'D']
        ]);
        expect(TableMap.get(firstTable(next)).problems).toBeNull();
    });

    it('does nothing outside a table', () => {
        const outside = doc(grid(['a']), p('x'));
        const state = EditorState.create({ doc: outside, selection: TextSelection.create(outside, outside.content.size - 1) });

        expect(addRowAfter(state)).toBe(false);
        expect(addColumnAfter(state, () => undefined)).toBe(false);
    });

    it('keeps the selection in its cell after inserting', () => {
        const next = run(stateIn(d, 1, 1), addRowBefore);

        expect(next.selection.$head.parent.textContent).toBe('d');
        expect(next.selection.$head.node(2).type).toBe(trType);
    });
});

describe('engine tables: deleting rows, columns and tables', () => {
    const d = doc(grid(['a', 'b', 'c'], ['d', 'e', 'f'], ['g', 'h', 'i']));

    it('deletes the selected row', () => {
        expect(describeTable(firstTable(run(stateIn(d, 1, 1), deleteRow)))).toEqual([
            ['a', 'b', 'c'],
            ['g', 'h', 'i']
        ]);
    });

    it('deletes several selected rows', () => {
        expect(describeTable(firstTable(run(cellSelect(stateIn(d), [0, 1], [1, 1]), deleteRow)))).toEqual([['g', 'h', 'i']]);
    });

    it('deletes the selected column and several columns', () => {
        expect(describeTable(firstTable(run(stateIn(d, 1, 1), deleteColumn)))).toEqual([
            ['a', 'c'],
            ['d', 'f'],
            ['g', 'i']
        ]);
        expect(describeTable(firstTable(run(cellSelect(stateIn(d), [0, 1], [0, 2]), deleteColumn)))).toEqual([['a'], ['d'], ['g']]);
    });

    it('refuses to delete every row or column', () => {
        const all = cellSelect(stateIn(d), [0, 0], [2, 2]);

        expect(deleteRow(all, () => undefined)).toBe(false);
        expect(deleteColumn(all, () => undefined)).toBe(false);
        expect(deleteRow(all)).toBe(true);
    });

    it('shrinks a column-spanning cell instead of deleting it', () => {
        const state = stateIn(doc(merged()), 1, 1);
        /* Column 1 is covered by A{2x1} in the first row and by D in the second. */
        const next = run(state, deleteColumn);

        expect(describeTable(firstTable(next))).toEqual([['A', 'B{1x2}'], ['C']]);
        expect(TableMap.get(firstTable(next)).problems).toBeNull();
    });

    it('shrinks a row-spanning cell when one of its rows goes', () => {
        const state = stateIn(doc(merged()), 1, 0);
        const next = run(state, deleteRow);

        /* Row 1 holds C and D; B hangs down from row 0, so it shrinks to one row. */
        expect(describeTable(firstTable(next))).toEqual([['A{2x1}', 'B']]);
        expect(TableMap.get(firstTable(next)).problems).toBeNull();
    });

    it('moves a row-spanning cell into the next row when its first row goes', () => {
        const state = stateIn(doc(merged()), 0, 0);
        const next = run(state, deleteRow);

        expect(describeTable(firstTable(next))).toEqual([['C', 'D', 'B']]);
        expect(TableMap.get(firstTable(next)).problems).toBeNull();
    });

    it('deletes a column that cuts through a column-merged cell from the right', () => {
        const withCols = doc(tbl(tr(td('a'), td('b'), td('c')), tr(td('d', { colspan: 2 }), td('e'))));
        const next = run(stateIn(withCols, 0, 0), deleteColumn);

        expect(describeTable(firstTable(next))).toEqual([
            ['b', 'c'],
            ['d', 'e']
        ]);
    });

    it('deletes the table around the selection', () => {
        const withParagraphs = doc(p('before'), grid(['a']), p('after'));
        const state = EditorState.create({ doc: withParagraphs, selection: TextSelection.create(withParagraphs, 10) });

        expect(isInTable(state)).toBe(true);
        expect(run(state, deleteTable).doc.childCount).toBe(2);
        expect(deleteTable(EditorState.create({ doc: withParagraphs }))).toBe(false);
    });

    it('deletes a table that is the only block of the document', () => {
        const only = doc(grid(['a', 'b']));
        const next = run(stateIn(only), deleteTable);

        expect(next.doc.childCount).toBe(1);
        expect(next.doc.firstChild!.type).toBe(paragraph);
    });
});

describe('engine tables: merging and splitting', () => {
    const d = doc(grid(['a', 'b', 'c'], ['d', 'e', 'f'], ['g', 'h', 'i']));

    it('merges a selected rectangle and joins the contents', () => {
        const state = cellSelect(stateIn(d), [0, 0], [1, 1]);
        const next = run(state, mergeCells);

        expect(describeTable(firstTable(next))).toEqual([['abde{2x2}', 'c'], ['f'], ['g', 'h', 'i']]);
        expect(firstTable(next).child(0).child(0).childCount).toBe(4);
        expect(TableMap.get(firstTable(next)).problems).toBeNull();
        expect(next.selection).toBeInstanceOf(CellSelection);
        expect((next.selection as CellSelection).$anchorCell.pos).toBe(TABLE_START + 1);
    });

    it('merges across one row and replaces empty content', () => {
        const withEmpty = doc(grid(['', 'b', 'c'], ['d', 'e', 'f']));
        const next = run(cellSelect(stateIn(withEmpty), [0, 0], [0, 1]), mergeCells);

        expect(describeTable(firstTable(next))).toEqual([
            ['b{2x1}', 'c'],
            ['d', 'e', 'f']
        ]);
        expect(firstTable(next).child(0).child(0).childCount).toBe(1);
    });

    it('refuses to merge one cell, a text selection, or a selection that cuts a merged cell', () => {
        expect(mergeCells(stateIn(d))).toBe(false);
        expect(mergeCells(cellSelect(stateIn(d), [0, 0]))).toBe(false);

        const cut = doc(tbl(tr(td('A', { colspan: 2 }), td('b')), tr(td('c'), td('d'), td('e'))));

        /* d to b is a rectangle that cuts through A. */
        expect(mergeCells(cellSelect(stateIn(cut), [1, 1], [0, 2]))).toBe(false);
        expect(mergeCells(cellSelect(stateIn(cut), [1, 1], [1, 2]))).toBe(true);
        expect(mergeCells(cellSelect(stateIn(doc(merged())), [0, 0], [1, 2]))).toBe(true);
    });

    it('splits a merged cell into single cells', () => {
        const state = stateIn(doc(merged()), 0, 0);
        const next = run(state, splitCell);

        expect(describeTable(firstTable(next))).toEqual([
            ['A', '', 'B{1x2}'],
            ['C', 'D']
        ]);
        expect(TableMap.get(firstTable(next)).problems).toBeNull();
    });

    it('splits a cell that spans rows and columns', () => {
        const big = doc(tbl(tr(td('X', { colspan: 2, rowspan: 2 }), td('a')), tr(td('b')), tr(td('c'), td('d'), td('e'))));
        const next = run(stateIn(big), splitCell);

        expect(describeTable(firstTable(next))).toEqual([
            ['X', '', 'a'],
            ['', '', 'b'],
            ['c', 'd', 'e']
        ]);
        expect(TableMap.get(firstTable(next)).problems).toBeNull();
    });

    it('splits a selected single cell, keeping a cell selection, and keeps column widths', () => {
        const wide = doc(tbl(tr(td('A', { colspan: 2, colwidth: [10, 20] })), tr(td('b'), td('c'))));
        const state = cellSelect(stateIn(wide), [0, 0]);
        const next = run(state, splitCell);

        expect(describeTable(firstTable(next))).toEqual([
            ['A', ''],
            ['b', 'c']
        ]);
        expect(firstTable(next).child(0).child(0).attrs['colwidth']).toEqual([10]);
        expect(firstTable(next).child(0).child(1).attrs['colwidth']).toEqual([20]);
        expect(next.selection).toBeInstanceOf(CellSelection);
    });

    it('does not split a plain cell or several selected cells', () => {
        expect(splitCell(stateIn(d))).toBe(false);
        expect(splitCell(cellSelect(stateIn(doc(merged())), [0, 0], [1, 1]))).toBe(false);
    });

    it('splits into a chosen cell type', () => {
        const headed = doc(tbl(tr(th('H', { colspan: 2 })), tr(td('a'), td('b'))));
        const next = run(
            stateIn(headed),
            splitCellWithType(({ row }) => (row === 0 ? thType : tdType))
        );

        expect(describeTable(firstTable(next))).toEqual([
            ['!H', '!'],
            ['a', 'b']
        ]);
    });

    it('merges and splits back to the original shape', () => {
        const merged2 = run(cellSelect(stateIn(d), [1, 0], [1, 2]), mergeCells);
        const split = run(stateIn(merged2.doc, 1, 0), splitCell);

        expect(describeTable(firstTable(split)).map((row) => row.length)).toEqual([3, 3, 3]);
    });
});

describe('engine tables: headers and attributes', () => {
    const d = doc(grid(['a', 'b'], ['c', 'd'], ['e', 'f']));

    it('toggles a header row and back', () => {
        const on = run(stateIn(d, 0, 1), toggleHeaderRow);

        expect(describeTable(firstTable(on))).toEqual([
            ['!a', '!b'],
            ['c', 'd'],
            ['e', 'f']
        ]);
        expect(describeTable(firstTable(run(stateIn(on.doc, 0, 0), toggleHeaderRow)))).toEqual([
            ['a', 'b'],
            ['c', 'd'],
            ['e', 'f']
        ]);
    });

    it('toggles a header column and back', () => {
        const on = run(stateIn(d, 1, 0), toggleHeaderColumn);

        expect(describeTable(firstTable(on))).toEqual([
            ['!a', 'b'],
            ['!c', 'd'],
            ['!e', 'f']
        ]);
        expect(describeTable(firstTable(run(stateIn(on.doc, 1, 0), toggleHeaderColumn)))).toEqual([
            ['a', 'b'],
            ['c', 'd'],
            ['e', 'f']
        ]);
    });

    it('toggles the selected cells', () => {
        const on = run(cellSelect(stateIn(d), [1, 0], [2, 1]), toggleHeaderCell);

        expect(describeTable(firstTable(on))).toEqual([
            ['a', 'b'],
            ['!c', '!d'],
            ['!e', '!f']
        ]);
    });

    it('toggles rows with the non-deprecated logic that leaves the other axis alone', () => {
        const row = run(stateIn(d, 0, 0), toggleHeader('row'));

        expect(describeTable(firstTable(row))).toEqual([
            ['!a', '!b'],
            ['c', 'd'],
            ['e', 'f']
        ]);
        /* With the header row on, a header column starts below it. */
        expect(describeTable(firstTable(run(stateIn(row.doc, 1, 0), toggleHeader('column'))))).toEqual([
            ['!a', '!b'],
            ['!c', 'd'],
            ['!e', 'f']
        ]);
        expect(describeTable(firstTable(run(stateIn(d, 1, 0), toggleHeader('cell'))))).toEqual([
            ['a', 'b'],
            ['c', 'd'],
            ['e', 'f']
        ]);
    });

    it('keeps the attributes of the cells it converts', () => {
        const colored = doc(tbl(tr(td('a', { background: 'red', colwidth: [30] }), td('b'))));
        const next = run(stateIn(colored), toggleHeaderRow);

        expect(firstTable(next).child(0).child(0).attrs).toMatchObject({ background: 'red', colwidth: [30] });
    });

    it('sets an attribute on the current cell', () => {
        const next = run(stateIn(d, 1, 1), setCellAttr('background', 'blue'));

        expect(firstTable(next).child(1).child(1).attrs['background']).toBe('blue');
        expect(firstTable(next).child(1).child(0).attrs['background']).toBeNull();
        /* Already set: not applicable. */
        expect(setCellAttr('background', 'blue')(stateIn(next.doc, 1, 1))).toBe(false);
    });

    it('sets an attribute on every cell of a cell selection', () => {
        const next = run(cellSelect(stateIn(d), [0, 0], [1, 1]), setCellAttr('background', 'green'));
        const colors = describeTable(firstTable(next)).map((row, r) => row.map((_, c) => firstTable(next).child(r).child(c).attrs['background']));

        expect(colors).toEqual([
            ['green', 'green'],
            ['green', 'green'],
            [null, null]
        ]);
        expect(next.selection).toBeInstanceOf(CellSelection);
    });

    it('sets an attribute on a merged cell once, and skips cells that already have the value', () => {
        const state = cellSelect(stateIn(doc(merged())), [0, 0], [1, 2]);
        const next = run(state, setCellAttr('background', 'pink'));

        expect(firstTable(next).child(0).child(1).attrs['background']).toBe('pink');

        const again = state.apply(state.tr.setNodeMarkup(cellPos(state, 1, 0), null, { ...firstTable(state).child(1).child(0).attrs, background: 'pink' }));
        const dispatched: Transaction[] = [];

        setCellAttr('background', 'pink')(cellSelect(again, [1, 0], [1, 1]), (t) => dispatched.push(t));

        /* Only D changed: C already has the value. */
        expect(dispatched[0]?.mapping.maps.length).toBeGreaterThan(0);
    });

    it('does not apply outside a table', () => {
        const outside = doc(grid(['a']), p('x'));

        expect(setCellAttr('background', 'x')(EditorState.create({ doc: outside, selection: TextSelection.create(outside, outside.content.size - 1) }))).toBe(false);
        expect(toggleHeaderRow(EditorState.create({ doc: outside, selection: TextSelection.create(outside, outside.content.size - 1) }))).toBe(false);
    });
});

describe('engine tables: goToNextCell', () => {
    const d = doc(grid(['a', 'b'], ['c', 'd']), p('after'));

    it('moves forward through cells in document order and across rows', () => {
        const toB = run(stateIn(d, 0, 0), goToNextCell(1));
        const toC = run(toB, goToNextCell(1));

        expect(toB.selection.$head.parent.textContent).toBe('b');
        expect(toC.selection.$head.parent.textContent).toBe('c');
        expect(toB.selection).toBeInstanceOf(TextSelection);
        /* The new selection spans the cell's content, like a Tab into a cell. */
        expect(toC.selection.empty).toBe(false);
    });

    it('moves backward', () => {
        const back = run(stateIn(d, 1, 0), goToNextCell(-1));

        expect(back.selection.$head.parent.textContent).toBe('b');
        expect(run(stateIn(d, 1, 1), goToNextCell(-1)).selection.$head.parent.textContent).toBe('c');
    });

    it('fails at the first and last cell, and outside a table', () => {
        expect(goToNextCell(1)(stateIn(d, 1, 1))).toBe(false);
        expect(goToNextCell(-1)(stateIn(d, 0, 0))).toBe(false);
        expect(goToNextCell(1)(EditorState.create({ doc: d, selection: TextSelection.create(d, d.content.size - 2) }))).toBe(false);
    });

    it('steps over rows that have no cells', () => {
        const gap = doc(tbl(tr(td('a')), tr(), tr(td('b'))));

        expect(run(stateIn(gap), goToNextCell(1)).selection.$head.parent.textContent).toBe('b');
    });

    it('goes to the head cell of a cell selection', () => {
        const state = cellSelect(stateIn(d), [0, 0], [0, 1]);

        expect(isInTable(state)).toBe(true);
        expect(run(state, goToNextCell(1)).selection.$head.parent.textContent).toBe('c');
    });
});

describe('engine tables: fixTables', () => {
    it('pads short rows with empty cells', () => {
        const state = EditorState.create({ doc: doc(tbl(tr(td('a'), td('b'), td('c')), tr(td('d')), tr(td('e'), td('f')))) });
        const fix = fixTables(state);

        expect(fix).toBeDefined();
        expect(fix!.getMeta(fixTablesKey)).toEqual({ fixTables: true });

        const next = state.apply(fix!);

        /* A row that follows another short row is topped up at its start: that is where rowspans leave their holes. */
        expect(describeTable(firstTable(next))).toEqual([
            ['a', 'b', 'c'],
            ['d', '', ''],
            ['', 'e', 'f']
        ]);
        expect(TableMap.get(firstTable(next)).problems).toBeNull();
        expect(fixTables(next)).toBeUndefined();
    });

    it('pads with header cells in a header row', () => {
        const state = EditorState.create({ doc: doc(tbl(tr(th('a'), th('b')), tr(th('c')))) });

        expect(describeTable(firstTable(state.apply(fixTables(state)!)))).toEqual([
            ['!a', '!b'],
            ['!c', '!']
        ]);
    });

    it('shortens a rowspan that runs out of the table', () => {
        const state = EditorState.create({ doc: doc(tbl(tr(td('a', { rowspan: 3 }), td('b')), tr(td('c')))) });
        const next = state.apply(fixTables(state)!);

        expect(describeTable(firstTable(next))).toEqual([['a{1x2}', 'b'], ['c']]);
        expect(TableMap.get(firstTable(next)).problems).toBeNull();
    });

    it('resolves overlapping cells', () => {
        const malformed = doc(tbl(tr(td('x'), td('y', { rowspan: 2 })), tr(td('z', { colspan: 2 }))));
        const state = EditorState.create({ doc: malformed, plugins: [tableEditing()] });
        const applied = state.applyTransaction(state.tr.insertText('!', 4));

        expect(applied.transactions.length).toBeGreaterThan(1);
        /* One pass takes the overlap out; the row that came up short is padded in the same pass. */
        expect(TableMap.get(firstTable(applied.state)).problems?.some((problem) => problem.type === 'collision') ?? false).toBe(false);
        expect(firstTable(applied.state).textContent).toContain('y');
        expect(firstTable(applied.state).textContent).toContain('z');
    });

    it('brings column widths of a column in line', () => {
        const state = EditorState.create({ doc: doc(tbl(tr(td('a', { colwidth: [100] })), tr(td('b', { colwidth: [150] })), tr(td('c', { colwidth: [150] })))) });
        const next = state.apply(fixTables(state)!);

        expect(firstTable(next).child(0).child(0).attrs['colwidth']).toEqual([150]);
        expect(TableMap.get(firstTable(next)).problems).toBeNull();
    });

    it('only looks at the tables that changed when given the old state', () => {
        const good = EditorState.create({ doc: doc(grid(['a', 'b']), p('x')) });
        const t = good.tr;

        t.insert(t.doc.content.size, tbl(tr(td('a'), td('b')), tr(td('c'))));

        const bad = good.apply(t);

        expect(fixTables(bad, good)).toBeDefined();
        expect(fixTables(good, good)).toBeUndefined();
    });

    it('runs through the plugin after every transaction', () => {
        const malformed = doc(tbl(tr(td('a'), td('b')), tr(td('c'))));
        const state = EditorState.create({ doc: malformed, plugins: [tableEditing()] });
        /* An edit inside the table: the plugin only inspects the tables that changed. */
        const applied = state.applyTransaction(state.tr.insertText('!', 4));

        expect(applied.transactions).toHaveLength(2);
        expect(applied.transactions[1].getMeta(fixTablesKey)).toEqual({ fixTables: true });
        expect(describeTable(firstTable(applied.state))).toEqual([
            ['!a', 'b'],
            ['c', '']
        ]);
    });
});

describe('engine tables: the plugin', () => {
    const d = doc(grid(['a', 'b'], ['c', 'd']), p('after'));
    const plugin = tableEditing();
    const withPlugin = (state: EditorState) => EditorState.create({ doc: state.doc, selection: state.selection, plugins: [plugin] });

    it('draws the cell selection with the selectedCell class', () => {
        const state = withPlugin(cellSelect(stateIn(d), [0, 0], [1, 0]));
        const decorations = plugin.props.decorations!.call(plugin, state)!.find();

        expect(decorations).toHaveLength(2);
        expect(decorations.every((decoration) => decoration.type === 'node' && decoration.attrs?.class === 'selectedCell')).toBe(true);
        expect(decorations.map((decoration) => [decoration.from, decoration.to])).toEqual([
            [cellPos(state, 0, 0), cellPos(state, 0, 0) + 5],
            [cellPos(state, 1, 0), cellPos(state, 1, 0) + 5]
        ]);
        expect(plugin.props.decorations!.call(plugin, withPlugin(stateIn(d)))).toBeNull();
    });

    it('turns a node selection of a cell, a row or a table into a cell selection', () => {
        const state = withPlugin(stateIn(d));
        const cell = state.apply(state.tr.setSelection(NodeSelection.create(state.doc, cellPos(state, 0, 1))));
        const row = state.apply(state.tr.setSelection(NodeSelection.create(state.doc, TABLE_START)));
        const whole = state.apply(state.tr.setSelection(NodeSelection.create(state.doc, 0)));

        expect(cell.selection).toBeInstanceOf(CellSelection);
        expect((cell.selection as CellSelection).$anchorCell.pos).toBe(cellPos(state, 0, 1));
        expect((row.selection as CellSelection).isRowSelection()).toBe(true);
        expect((whole.selection as CellSelection).$anchorCell.pos).toBe(cellPos(state, 0, 0));
        expect((whole.selection as CellSelection).$headCell.pos).toBe(cellPos(state, 1, 1));
    });

    it('keeps a node selection of the table when asked to', () => {
        const allowing = tableEditing({ allowTableNodeSelection: true });
        const state = EditorState.create({ doc: d, plugins: [allowing] });
        const next = state.apply(state.tr.setSelection(NodeSelection.create(state.doc, 0)));

        expect(next.selection).toBeInstanceOf(NodeSelection);
    });

    it('collapses a text selection that only touches the edge of cells', () => {
        const state = withPlugin(stateIn(d));
        /* From the end of "a" to the start of "b": it crosses a cell border and nothing else. */
        const across = state.apply(state.tr.setSelection(TextSelection.create(state.doc, cellPos(state, 0, 0) + 3, cellPos(state, 0, 1) + 2)));

        expect(across.selection).toBeInstanceOf(TextSelection);
        expect(across.selection.$from.parent.type).toBe(paragraph);
    });

    it('tracks the drag anchor in its state and drops it when the cell goes', () => {
        const state = withPlugin(stateIn(d));
        const anchor = cellPos(state, 0, 0);
        const dragging = state.apply(state.tr.setMeta(tableEditingKey, anchor));

        expect(tableEditingKey.getState(dragging)).toBe(anchor);
        expect(tableEditingKey.getState(state)).toBeNull();

        const shifted = dragging.apply(dragging.tr.insert(0, p('x')));

        expect(tableEditingKey.getState(shifted)).toBe(anchor + 3);
        expect(tableEditingKey.getState(shifted.apply(shifted.tr.setMeta(tableEditingKey, -1)))).toBeNull();
    });

    it('creates a cell selection for a selection that spans cells, and keeps the state selection while dragging', () => {
        const state = withPlugin(stateIn(d));
        const view = { state } as unknown as EditorView;
        const create = plugin.props.createSelectionBetween!;
        const sel = create.call(plugin, view, state.doc.resolve(cellPos(state, 0, 0) + 2), state.doc.resolve(cellPos(state, 1, 1) + 2));

        expect(sel).toBeInstanceOf(CellSelection);
        expect((sel as CellSelection).$headCell.pos).toBe(cellPos(state, 1, 1));
        expect(create.call(plugin, view, state.doc.resolve(cellPos(state, 0, 0) + 2), state.doc.resolve(cellPos(state, 0, 0) + 3))).toBeNull();
        expect(create.call(plugin, view, state.doc.resolve(2), state.doc.resolve(d.content.size - 2))).toBeNull();

        const dragging = state.apply(state.tr.setMeta(tableEditingKey, cellPos(state, 0, 0)));

        expect(create.call(plugin, { state: dragging } as unknown as EditorView, state.doc.resolve(2), state.doc.resolve(3))).toBe(dragging.selection);
    });
});

interface FakeView {
    state: EditorState;
    dispatch: (tr: Transaction) => void;
    endOfTextblock: (dir: string) => boolean;
    dom: HTMLElement;
}

function fakeView(state: EditorState, atEnd = true): FakeView {
    const view: FakeView = {
        state,
        dispatch: (t) => {
            view.state = view.state.apply(t);
        },
        endOfTextblock: () => atEnd,
        dom: document.createElement('div')
    };

    return view;
}

const key = (name: string, init: KeyboardEventInit = {}) => new KeyboardEvent('keydown', { key: name, cancelable: true, ...init });

describe('engine tables: keyboard', () => {
    const d = doc(grid(['a', 'b'], ['c', 'd']), p('after'));
    const endOfCell = (row: number, col: number) => cellPos(EditorState.create({ doc: d }), row, col) + 3;
    const caretAt = (pos: number) => EditorState.create({ doc: d, selection: TextSelection.create(d, pos), plugins: [tableEditing()] });

    it('moves right across a cell border from the end of a cell', () => {
        const view = fakeView(caretAt(endOfCell(0, 0)));
        const event = key('ArrowRight');

        expect(handleKeyDown(view as unknown as EditorView, event)).toBe(true);
        expect(event.defaultPrevented).toBe(true);
        expect(view.state.selection.$head.parent.textContent).toBe('b');
    });

    it('lets the browser handle an arrow that is not at the end of the text', () => {
        const view = fakeView(caretAt(endOfCell(0, 0)), false);

        expect(handleKeyDown(view as unknown as EditorView, key('ArrowRight'))).toBe(false);
    });

    it('moves down into the cell below and out of the table at the bottom', () => {
        const down = fakeView(caretAt(endOfCell(0, 1)));

        expect(handleKeyDown(down as unknown as EditorView, key('ArrowDown'))).toBe(true);
        expect(down.state.selection.$head.parent.textContent).toBe('d');

        const out = fakeView(caretAt(endOfCell(1, 1)));

        expect(handleKeyDown(out as unknown as EditorView, key('ArrowDown'))).toBe(true);
        expect(out.state.selection.$head.parent.textContent).toBe('after');
    });

    it('selects cells with shift and the arrow keys, and extends the selection', () => {
        const view = fakeView(caretAt(endOfCell(0, 0)));

        expect(handleKeyDown(view as unknown as EditorView, key('ArrowRight', { shiftKey: true }))).toBe(true);

        const sel = view.state.selection as CellSelection;

        expect(sel).toBeInstanceOf(CellSelection);
        expect([sel.$anchorCell.pos, sel.$headCell.pos]).toEqual([cellPos(view.state, 0, 0), cellPos(view.state, 0, 1)]);

        expect(handleKeyDown(view as unknown as EditorView, key('ArrowDown', { shiftKey: true }))).toBe(true);
        expect((view.state.selection as CellSelection).$headCell.pos).toBe(cellPos(view.state, 1, 1));
        /* Nothing further to extend to. */
        expect(handleKeyDown(view as unknown as EditorView, key('ArrowRight', { shiftKey: true }))).toBe(false);
    });

    it('collapses a cell selection with a plain arrow', () => {
        const view = fakeView(cellSelect(caretAt(endOfCell(0, 0)), [0, 0], [1, 1]));

        expect(handleKeyDown(view as unknown as EditorView, key('ArrowLeft'))).toBe(true);
        expect(view.state.selection).toBeInstanceOf(TextSelection);
    });

    it('clears the selected cells on Backspace and Delete, and ignores them otherwise', () => {
        const view = fakeView(cellSelect(caretAt(endOfCell(0, 0)), [0, 0], [0, 1]));

        expect(handleKeyDown(view as unknown as EditorView, key('Backspace'))).toBe(true);
        expect(describeTable(firstTable(view.state))).toEqual([
            ['', ''],
            ['c', 'd']
        ]);
        expect(handleKeyDown(fakeView(caretAt(endOfCell(0, 0))) as unknown as EditorView, key('Backspace'))).toBe(false);
        expect(handleKeyDown(view as unknown as EditorView, key('a'))).toBe(false);
        expect(handleKeyDown(view as unknown as EditorView, key('ArrowLeft', { altKey: true }))).toBe(false);
    });
});

describe('engine tables: paste', () => {
    const d = doc(grid(['a', 'b', 'c'], ['d', 'e', 'f'], ['g', 'h', 'i']));
    const base = () => EditorState.create({ doc: d, plugins: [tableEditing()] });
    const copyOf = (state: EditorState, anchor: [number, number], head: [number, number]) => cellSelect(state, anchor, head).selection.content();

    it('reads the cells out of a slice of rows, cells or a table', () => {
        const slice = copyOf(base(), [0, 0], [1, 1]);
        const cells = pastedCells(slice)!;

        expect([cells.width, cells.height]).toEqual([2, 2]);
        expect(cells.rows.map((row) => row.textBetween(0, row.size, '|'))).toEqual(['a|b', 'd|e']);

        const whole = pastedCells(copyOf(base(), [0, 0], [2, 2]))!;

        expect([whole.width, whole.height]).toEqual([3, 3]);

        const single = pastedCells(new Slice(Fragment.from([td('x'), td('y')]), 0, 0))!;

        expect([single.width, single.height]).toEqual([2, 1]);
        expect(pastedCells(new Slice(Fragment.from(p('x')), 0, 0))).toBeNull();
        expect(pastedCells(Slice.empty)).toBeNull();
    });

    it('pads ragged rows', () => {
        const ragged = pastedCells(new Slice(Fragment.from([tr(td('a'), td('b')), tr(td('c'))]), 1, 1))!;

        expect([ragged.width, ragged.height]).toEqual([2, 2]);
        expect(ragged.rows[1].childCount).toBe(2);
    });

    it('clips and repeats cells to a size', () => {
        const cells = pastedCells(copyOf(base(), [0, 0], [1, 1]))!;
        const clipped = clipCells(cells, 1, 1);

        expect(clipped.rows.map((row) => row.textBetween(0, row.size, '|'))).toEqual(['a']);

        const repeated = clipCells(cells, 4, 3);

        expect(repeated.rows.map((row) => row.textBetween(0, row.size, '|'))).toEqual(['a|b|a|b', 'd|e|d|e', 'a|b|a|b']);
    });

    it('pastes cells over a cell selection of the same size', () => {
        const state = base();
        const slice = copyOf(state, [0, 0], [0, 1]);
        const target = cellSelect(state, [2, 1], [2, 2]);
        const view = fakeView(target);

        expect(handlePaste(view as unknown as EditorView, new ClipboardEvent('paste'), slice)).toBe(true);
        expect(describeTable(firstTable(view.state))).toEqual([
            ['a', 'b', 'c'],
            ['d', 'e', 'f'],
            ['g', 'a', 'b']
        ]);
        expect(view.state.selection).toBeInstanceOf(CellSelection);
    });

    it('repeats a single copied cell over a larger selection', () => {
        const state = base();
        const slice = copyOf(state, [0, 0], [0, 0]);
        const view = fakeView(cellSelect(state, [1, 0], [2, 1]));

        handlePaste(view as unknown as EditorView, new ClipboardEvent('paste'), slice);

        expect(describeTable(firstTable(view.state))).toEqual([
            ['a', 'b', 'c'],
            ['a', 'a', 'f'],
            ['a', 'a', 'i']
        ]);
    });

    it('pastes cells at the caret and grows the table when they do not fit', () => {
        const state = base();
        const slice = copyOf(state, [0, 0], [1, 1]);
        const at = EditorState.create({ doc: d, plugins: [tableEditing()], selection: TextSelection.create(d, cellPos(state, 2, 2) + 2) });
        const view = fakeView(at);

        expect(handlePaste(view as unknown as EditorView, new ClipboardEvent('paste'), slice)).toBe(true);
        expect(describeTable(firstTable(view.state))).toEqual([
            ['a', 'b', 'c', ''],
            ['d', 'e', 'f', ''],
            ['g', 'h', 'a', 'b'],
            ['', '', 'd', 'e']
        ]);
        expect(TableMap.get(firstTable(view.state)).problems).toBeNull();
    });

    it('puts non-table content into every selected cell and ignores it elsewhere', () => {
        const state = base();
        const text = new Slice(Fragment.from(p('hello')), 0, 0);
        const view = fakeView(cellSelect(state, [0, 0], [0, 1]));

        expect(handlePaste(view as unknown as EditorView, new ClipboardEvent('paste'), text)).toBe(true);
        expect(describeTable(firstTable(view.state))[0]).toEqual(['hello', 'hello', 'c']);
        expect(handlePaste(fakeView(state) as unknown as EditorView, new ClipboardEvent('paste'), text)).toBe(false);

        const outside = doc(p('x'));

        expect(handlePaste(fakeView(EditorState.create({ doc: outside })) as unknown as EditorView, new ClipboardEvent('paste'), text)).toBe(false);
    });

    it('splits merged cells at the border of the pasted area', () => {
        const state = EditorState.create({ doc: doc(tbl(tr(td('M', { colspan: 2 }), td('c')), tr(td('d'), td('e'), td('f')))) });
        const cells = pastedCells(new Slice(Fragment.from([td('x')]), 0, 0))!;
        let next: EditorState | undefined;

        insertCells(state, (t) => (next = state.apply(t)), TABLE_START, { left: 1, top: 0, right: 2, bottom: 1 }, cells);

        expect(describeTable(firstTable(next!))).toEqual([
            ['M', 'x', 'c'],
            ['d', 'e', 'f']
        ]);
        expect(TableMap.get(firstTable(next!)).problems).toBeNull();
    });
});

describe('engine tables: column resizing', () => {
    const widthsDoc = doc(tbl(tr(td('a', { colwidth: [120] }), td('b', { colspan: 2, colwidth: [60, 0] })), tr(td('c'), td('d'), td('e'))));

    it('installs the table node view under the schema name on init', () => {
        const plugin = columnResizing();
        const state = EditorState.create({ doc: widthsDoc, plugins: [plugin] });

        expect(Object.keys(plugin.props.nodeViews!)).toEqual(['table']);
        expect(columnResizingPluginKey.getState(state)).toMatchObject({ activeHandle: -1, dragging: false });

        const view = plugin.props.nodeViews!['table'](widthsDoc.firstChild!, {} as EditorView, () => 0, []);

        expect(view.dom).toBeInstanceOf(HTMLElement);
        expect(columnResizing({ View: null }).props.nodeViews).toEqual({});
    });

    it('draws a wrapper, a colgroup and a tbody sized from the cells', () => {
        const view = new TableView(widthsDoc.firstChild!, 100);
        const table = view.dom.firstChild as HTMLTableElement;
        const cols = Array.from(view.colgroup.children) as HTMLElement[];

        expect(view.dom.className).toBe('tableWrapper');
        expect(table.nodeName).toBe('TABLE');
        expect(Array.from(table.children).map((child) => child.nodeName)).toEqual(['COLGROUP', 'TBODY']);
        expect(view.contentDOM.nodeName).toBe('TBODY');
        expect(cols.map((col) => col.style.width)).toEqual(['120px', '60px', '']);
        /* A column without a width keeps the table from being fixed-width: it gets a minimum width instead. */
        expect(table.style.width).toBe('');
        expect(table.style.minWidth).toBe('280px');
        expect(table.style.getPropertyValue('--default-cell-min-width')).toBe('100px');
    });

    it('fixes the table width when every column has one', () => {
        const fixed = tbl(tr(td('a', { colwidth: [50] }), td('b', { colwidth: [70] })));
        const view = new TableView(fixed, 100);

        expect((view.dom.firstChild as HTMLTableElement).style.width).toBe('120px');
        expect((view.dom.firstChild as HTMLTableElement).style.minWidth).toBe('');
    });

    it('keeps the cols in step when the node changes', () => {
        const view = new TableView(widthsDoc.firstChild!, 100);
        const next = tbl(tr(td('a', { colwidth: [80] })));

        expect(view.update(next)).toBe(true);
        expect(Array.from(view.colgroup.children).map((col) => (col as HTMLElement).style.width)).toEqual(['80px']);
        expect(view.update(p('x'))).toBe(false);
        expect(view.ignoreMutation({ type: 'attributes', target: view.colgroup.firstChild } as unknown as MutationRecord)).toBe(true);
        expect(view.ignoreMutation({ type: 'childList', target: view.contentDOM } as unknown as MutationRecord)).toBe(false);
    });

    it('overrides a column while it is dragged without touching the document', () => {
        const view = new TableView(widthsDoc.firstChild!, 100);

        updateColumnsOnResize(widthsDoc.firstChild!, view.colgroup, view.dom.firstChild as HTMLElement, 100, 2, 150);

        expect(Array.from(view.colgroup.children).map((col) => (col as HTMLElement).style.width)).toEqual(['120px', '60px', '150px']);
        expect((view.dom.firstChild as HTMLElement).style.width).toBe('330px');
    });

    it('stores a handle and draws a handle widget in every cell of that column', () => {
        const plugin = columnResizing();
        const state = EditorState.create({ doc: widthsDoc, plugins: [plugin] });
        const firstCell = TABLE_START + 1;
        const set = state.apply(state.tr.setMeta(columnResizingPluginKey, { setHandle: firstCell }));
        const decorations = plugin.props.decorations!.call(plugin, set)!.find();

        expect(columnResizingPluginKey.getState(set)?.activeHandle).toBe(firstCell);
        expect(plugin.props.decorations!.call(plugin, state)).toBeUndefined();
        expect(decorations.every((decoration) => decoration.type === 'widget')).toBe(true);
        expect(decorations).toHaveLength(2);
        expect((plugin.props.attributes as (s: EditorState) => Record<string, string>)(set)).toEqual({ class: 'resize-cursor' });
        expect((plugin.props.attributes as (s: EditorState) => Record<string, string>)(state)).toEqual({});

        /* The widgets sit at the end of each cell of the first column. */
        const firstCellEnd = firstCell + widthsDoc.nodeAt(firstCell)!.nodeSize - 1;

        expect(decorations[0].from).toBe(firstCellEnd);

        const widget = decorations[0].widget as HTMLElement;

        expect(widget.className).toBe('column-resize-handle');
    });

    it('follows the handle cell through edits and forgets it when the cell is gone', () => {
        const plugin = columnResizing();
        const state = EditorState.create({ doc: widthsDoc, plugins: [plugin] });
        const firstCell = TABLE_START + 1;
        const set = state.apply(state.tr.setMeta(columnResizingPluginKey, { setHandle: firstCell }));
        const moved = set.apply(set.tr.insert(0, p('x')));

        expect(columnResizingPluginKey.getState(moved)?.activeHandle).toBe(firstCell + 3);

        const dragging = set.apply(set.tr.setMeta(columnResizingPluginKey, { setDragging: { startX: 1, startWidth: 100 } }));

        expect(columnResizingPluginKey.getState(dragging)?.dragging).toEqual({ startX: 1, startWidth: 100 });
        expect(columnResizingPluginKey.getState(dragging.apply(dragging.tr.setMeta(columnResizingPluginKey, { setDragging: null })))?.dragging).toBe(false);

        const wiped = set.apply(set.tr.replaceExact(0, set.doc.content.size, new Slice(Fragment.from(p('x')), 0, 0)));

        expect(columnResizingPluginKey.getState(wiped)?.activeHandle).toBe(-1);
    });
});

/**
 * A view double that renders one table into real DOM, so that the mouse handling - which needs layout
 * and `posAtCoords` - can be driven the way a user would. Cells are 100px wide and 20px tall.
 */
function mouseHarness(d: Node, plugins: Plugin[]) {
    const state = EditorState.create({ doc: d, plugins });
    const table = d.firstChild!;
    const tableView = new TableView(table, 100);
    const host = document.createElement('div');
    const cells = new Map<number, HTMLElement>();
    const map = TableMap.get(table);

    host.style.cssText = 'position: absolute; left: 0; top: 0; width: 600px;';
    host.appendChild(tableView.dom);
    document.body.appendChild(host);

    table.forEach((row, rowOffset) => {
        const rowDOM = tableView.contentDOM.appendChild(document.createElement('tr'));

        row.forEach((cell, cellOffset) => {
            const cellDOM = rowDOM.appendChild(document.createElement(cell.type === tdType ? 'td' : 'th'));

            cellDOM.style.cssText = 'width: 100px; height: 20px; padding: 0; border: 0;';
            cells.set(TABLE_START + rowOffset + 1 + cellOffset, cellDOM);
        });
    });

    const view = {
        state,
        dom: host,
        root: document as Document | ShadowRoot,
        editable: true,
        isDestroyed: false,
        dispatch(t: Transaction) {
            view.state = view.state.apply(t);
        },
        posAtCoords({ left, top }: { left: number; top: number }) {
            for (const [pos, dom] of cells) {
                const rect = dom.getBoundingClientRect();

                if (left >= rect.left && left < rect.right && top >= rect.top && top < rect.bottom) return { pos: pos + 2, inside: pos };
            }

            return null;
        },
        nodeDOM(pos: number) {
            return pos === 0 ? tableView.dom : (cells.get(pos) ?? null);
        },
        domAtPos(pos: number) {
            return { node: cells.get(pos) ?? tableView.contentDOM, offset: 0 };
        }
    };

    return {
        view: view as unknown as EditorView & typeof view,
        cells,
        map,
        tableView,
        cell: (row: number, col: number) => cells.get(TABLE_START + map.map[row * map.width + col])!,
        destroy: () => host.remove()
    };
}

function mouse(type: string, target: EventTarget, init: MouseEventInit = {}): MouseEvent {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, ...init });

    Object.defineProperty(event, 'target', { value: target });

    return event;
}

describe('engine tables: mouse', () => {
    const d = doc(grid(['a', 'b', 'c'], ['d', 'e', 'f']));

    it('selects cells by dragging from one into another and stops on mouse up', () => {
        const h = mouseHarness(d, [tableEditing()]);

        try {
            const from = h.cell(0, 0).getBoundingClientRect();
            const to = h.cell(1, 1).getBoundingClientRect();
            const mousedown = mouse('mousedown', h.cell(0, 0), { clientX: from.left + 10, clientY: from.top + 5 });
            const plugin = h.view.state.plugins[0];

            plugin.props.handleDOMEvents!['mousedown'](h.view, mousedown);

            /* Moving inside the cell where the drag started changes nothing. */
            document.dispatchEvent(mouse('mousemove', h.cell(0, 0), { clientX: from.left + 20, clientY: from.top + 5 }));

            expect(h.view.state.selection).not.toBeInstanceOf(CellSelection);

            document.dispatchEvent(mouse('mousemove', h.cell(1, 1), { clientX: to.left + 10, clientY: to.top + 5 }));

            const sel = h.view.state.selection as CellSelection;

            expect(sel).toBeInstanceOf(CellSelection);
            expect([sel.$anchorCell.pos, sel.$headCell.pos]).toEqual([cellPos(h.view.state, 0, 0), cellPos(h.view.state, 1, 1)]);
            expect(tableEditingKey.getState(h.view.state)).toBe(cellPos(h.view.state, 0, 0));

            /* The drag goes on to a third cell. */
            const third = h.cell(1, 2).getBoundingClientRect();

            document.dispatchEvent(mouse('mousemove', h.cell(1, 2), { clientX: third.left + 10, clientY: third.top + 5 }));

            expect((h.view.state.selection as CellSelection).$headCell.pos).toBe(cellPos(h.view.state, 1, 2));

            document.dispatchEvent(mouse('mouseup', h.cell(1, 2)));

            expect(tableEditingKey.getState(h.view.state)).toBeNull();
            expect(h.view.state.selection).toBeInstanceOf(CellSelection);

            /* The listeners are gone: moving now does nothing. */
            const before = h.view.state;

            document.dispatchEvent(mouse('mousemove', h.cell(0, 0), { clientX: from.left + 10, clientY: from.top + 5 }));

            expect(h.view.state).toBe(before);
        } finally {
            h.destroy();
        }
    });

    it('ignores other buttons and modified clicks, and clicks outside cells', () => {
        const h = mouseHarness(d, [tableEditing()]);

        try {
            const plugin = h.view.state.plugins[0];
            const rect = h.cell(0, 0).getBoundingClientRect();
            const move = () => document.dispatchEvent(mouse('mousemove', h.cell(1, 1), { clientX: rect.left + 110, clientY: rect.top + 25 }));

            plugin.props.handleDOMEvents!['mousedown'](h.view, mouse('mousedown', h.cell(0, 0), { button: 2 }));
            move();
            plugin.props.handleDOMEvents!['mousedown'](h.view, mouse('mousedown', h.cell(0, 0), { metaKey: true }));
            move();
            plugin.props.handleDOMEvents!['mousedown'](h.view, mouse('mousedown', document.body));
            move();

            expect(h.view.state.selection).not.toBeInstanceOf(CellSelection);
        } finally {
            h.destroy();
        }
    });

    it('extends the selection with shift-click', () => {
        const h = mouseHarness(d, [tableEditing()]);

        try {
            const plugin = h.view.state.plugins[0];
            const start = cellPos(h.view.state, 0, 0);

            h.view.dispatch(h.view.state.tr.setSelection(TextSelection.create(h.view.state.doc, start + 2)));

            const rect = h.cell(1, 2).getBoundingClientRect();

            plugin.props.handleDOMEvents!['mousedown'](h.view, mouse('mousedown', h.cell(1, 2), { shiftKey: true, clientX: rect.left + 5, clientY: rect.top + 5 }));
            document.dispatchEvent(mouse('mouseup', h.cell(1, 2)));

            const sel = h.view.state.selection as CellSelection;

            expect(sel).toBeInstanceOf(CellSelection);
            expect([sel.$anchorCell.pos, sel.$headCell.pos]).toEqual([start, cellPos(h.view.state, 1, 2)]);
        } finally {
            h.destroy();
        }
    });
});

describe('engine tables: resize handle', () => {
    const d = doc(grid(['a', 'b', 'c'], ['d', 'e', 'f']));

    it('activates the handle at the right border of a cell and drags a column wider', () => {
        const plugin = columnResizing({ handleWidth: 5, cellMinWidth: 30 });
        const h = mouseHarness(d, [plugin]);

        try {
            const cell = h.cell(0, 1);
            const rect = cell.getBoundingClientRect();
            const pos = cellPos(h.view.state, 0, 1);
            const handlers = plugin.props.handleDOMEvents!;

            /* In the middle of the cell: nothing. */
            handlers['mousemove'](h.view, mouse('mousemove', cell, { clientX: rect.left + 50, clientY: rect.top + 5 }));

            expect(columnResizingPluginKey.getState(h.view.state)?.activeHandle).toBe(-1);

            handlers['mousemove'](h.view, mouse('mousemove', cell, { clientX: rect.right - 2, clientY: rect.top + 5 }));

            expect(columnResizingPluginKey.getState(h.view.state)?.activeHandle).toBe(pos);

            /* The left border of the next cell is the same handle. */
            handlers['mouseleave'](h.view, mouse('mouseleave', cell));

            expect(columnResizingPluginKey.getState(h.view.state)?.activeHandle).toBe(-1);

            handlers['mousemove'](h.view, mouse('mousemove', h.cell(0, 2), { clientX: h.cell(0, 2).getBoundingClientRect().left + 2, clientY: rect.top + 5 }));

            expect(columnResizingPluginKey.getState(h.view.state)?.activeHandle).toBe(pos);

            const startX = rect.right - 2;

            expect(handlers['mousedown'](h.view, mouse('mousedown', cell, { clientX: startX }))).toBe(true);
            expect(columnResizingPluginKey.getState(h.view.state)?.dragging).toEqual({ startX, startWidth: 100 });

            /* While dragging, only the preview <col> changes. */
            window.dispatchEvent(mouse('mousemove', cell, { clientX: startX + 40, buttons: 1 }));

            expect((h.tableView.colgroup.children[1] as HTMLElement).style.width).toBe('140px');
            expect(firstTable(h.view.state).child(0).child(1).attrs['colwidth']).toBeNull();

            window.dispatchEvent(mouse('mouseup', cell, { clientX: startX + 40 }));

            const table = firstTable(h.view.state);

            expect(table.child(0).child(1).attrs['colwidth']).toEqual([140]);
            expect(table.child(1).child(1).attrs['colwidth']).toEqual([140]);
            expect(table.child(0).child(0).attrs['colwidth']).toBeNull();
            expect(columnResizingPluginKey.getState(h.view.state)?.dragging).toBe(false);

            /* Done: further moves are not tracked. */
            const settled = h.view.state;

            window.dispatchEvent(mouse('mousemove', cell, { clientX: startX + 90, buttons: 1 }));

            expect(h.view.state).toBe(settled);
        } finally {
            h.destroy();
        }
    });

    it('never drags a column narrower than the minimum', () => {
        const plugin = columnResizing({ cellMinWidth: 30 });
        const h = mouseHarness(d, [plugin]);

        try {
            const cell = h.cell(0, 0);
            const rect = cell.getBoundingClientRect();
            const handlers = plugin.props.handleDOMEvents!;

            handlers['mousemove'](h.view, mouse('mousemove', cell, { clientX: rect.right - 2, clientY: rect.top + 5 }));
            handlers['mousedown'](h.view, mouse('mousedown', cell, { clientX: 200 }));
            window.dispatchEvent(mouse('mouseup', cell, { clientX: -500 }));

            expect(firstTable(h.view.state).child(0).child(0).attrs['colwidth']).toEqual([30]);
        } finally {
            h.destroy();
        }
    });

    it('can keep the last column fixed', () => {
        const plugin = columnResizing({ lastColumnResizable: false });
        const h = mouseHarness(d, [plugin]);

        try {
            const cell = h.cell(0, 2);
            const rect = cell.getBoundingClientRect();

            plugin.props.handleDOMEvents!['mousemove'](h.view, mouse('mousemove', cell, { clientX: rect.right - 2, clientY: rect.top + 5 }));

            expect(columnResizingPluginKey.getState(h.view.state)?.activeHandle).toBe(-1);
        } finally {
            h.destroy();
        }
    });

    it('does nothing when the editor is not editable, and never throws', () => {
        const plugin = columnResizing();
        const h = mouseHarness(d, [plugin]);

        try {
            const cell = h.cell(0, 0);
            const rect = cell.getBoundingClientRect();

            (h.view as { editable: boolean }).editable = false;
            plugin.props.handleDOMEvents!['mousemove'](h.view, mouse('mousemove', cell, { clientX: rect.right - 2, clientY: rect.top + 5 }));

            expect(columnResizingPluginKey.getState(h.view.state)?.activeHandle).toBe(-1);
            expect(() => plugin.props.handleDOMEvents!['mousemove']({} as EditorView, mouse('mousemove', cell))).not.toThrow();
            expect(() => plugin.props.handleDOMEvents!['mousedown']({} as EditorView, mouse('mousedown', cell))).not.toThrow();
        } finally {
            h.destroy();
        }
    });
});
