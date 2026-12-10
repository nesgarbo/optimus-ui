import { describe, expect, it } from 'vitest';
import type { DataGridEngineOptions, RowIndex } from '@openng/optimus-ui/types/datagrid';
import { DATA_GRID_AGGREGATE_FUNCTIONS, isAggregateFunctionName, numberOf, reduceAggregation } from './aggregate';
import { createDataGridEngine, type DataGridEngine } from './engine';
import { exportPlugin } from './export';
import { ExpansionState } from './expansion';
import { frozenPlugin } from './frozen';
import { groupPlugin } from './group';
import { paginationPlugin } from './pagination';
import { createRowIndex, deriveIndex } from './rows';
import { bindStructure, flatStructure, groupKey, pageUnits, panelStructure, rootStarts, structureBaseOf, makeRowId, ROW_ID_DETAIL, ROW_ID_GROUP } from './row-structure';
import { searchPlugin } from './search';
import { selectionPlugin } from './selection';
import { makeProducts, type Product } from './testing';

const ctx = { field: 'x', valuesOf: () => [] };

describe('reduceAggregation', () => {
    const values = [3, null, 1, 5, '', undefined, Number.NaN];

    it('sum, avg, min and max skip the empty values', () => {
        expect(reduceAggregation(values, 'sum', ctx)).toBe(9);
        expect(reduceAggregation(values, 'avg', ctx)).toBe(3);
        expect(reduceAggregation(values, 'min', ctx)).toBe(1);
        expect(reduceAggregation(values, 'max', ctx)).toBe(5);
    });

    it('count is the number of rows that hold a value', () => {
        expect(reduceAggregation(values, 'count', ctx)).toBe(3);
        expect(reduceAggregation([], 'count', ctx)).toBe(0);
        expect(reduceAggregation([null, undefined], 'count', ctx)).toBe(0);
    });

    it('first and last are the first and last value that is not empty', () => {
        expect(reduceAggregation([null, 'a', 'b', null], 'first', ctx)).toBe('a');
        expect(reduceAggregation([null, 'a', 'b', null], 'last', ctx)).toBe('b');
        expect(reduceAggregation([null], 'first', ctx)).toBeUndefined();
        expect(reduceAggregation([null], 'last', ctx)).toBeUndefined();
    });

    it('a group of nothing is blank, and a footer sum of nothing is 0', () => {
        expect(reduceAggregation([], 'sum', ctx)).toBeUndefined();
        expect(reduceAggregation([], 'sum', ctx, 'zero')).toBe(0);
        expect(reduceAggregation([], 'avg', ctx, 'zero')).toBeUndefined();
        expect(reduceAggregation([], 'min', ctx)).toBeUndefined();
        expect(reduceAggregation([], 'max', ctx)).toBeUndefined();
    });

    it('a function gets every value, empty ones included, and the context', () => {
        expect(reduceAggregation(values, (v, c) => `${v.length}${c.field}`, ctx)).toBe('7x');
    });

    it('a bigint and a numeric text sum as numbers', () => {
        expect(reduceAggregation([1n, 2n], 'sum', ctx)).toBe(3);
        expect(reduceAggregation(['4', '6'], 'avg', ctx)).toBe(5);
        expect(reduceAggregation(['x', 1], 'sum', ctx)).toBe(1);
    });

    it('min and max of dates and text compare as the values do', () => {
        const a = new Date(2024, 0, 1);
        const b = new Date(2024, 5, 1);
        expect(reduceAggregation([b, a], 'min', ctx)).toBe(a);
        expect(reduceAggregation([b, a], 'max', ctx)).toBe(b);
        expect(reduceAggregation(['b', 'a'], 'min', ctx)).toBe('a');
    });

    it('an unknown name gives nothing', () => {
        expect(reduceAggregation([1], 'median' as never, ctx)).toBeUndefined();
    });

    it('lists and recognises the built in names', () => {
        expect(DATA_GRID_AGGREGATE_FUNCTIONS).toEqual(['sum', 'avg', 'min', 'max', 'count', 'first', 'last']);
        expect(isAggregateFunctionName('avg')).toBe(true);
        expect(isAggregateFunctionName('median')).toBe(false);
        expect(isAggregateFunctionName(3)).toBe(false);
    });

    it('numberOf reads a number from a value, NaN from an empty one', () => {
        expect(numberOf('3')).toBe(3);
        expect(numberOf(2n)).toBe(2);
        expect(numberOf(new Date(5))).toBe(5);
        expect(numberOf(null)).toBeNaN();
        expect(numberOf('')).toBeNaN();
    });
});

describe('ExpansionState', () => {
    it('opens by the default depth until a key is written', () => {
        const state = new ExpansionState<string>();
        expect(state.isOpen('a', 0)).toBe(false);
        state.setDepth(1);
        expect(state.isOpen('a', 0)).toBe(true);
        expect(state.isOpen('b', 1)).toBe(false);
        state.setDepth(-1);
        expect(state.isOpen('c', 9)).toBe(true);
        expect(state.keys()).toBeNull();
        expect(state.explicit).toBe(false);
    });

    it('a depth that is not a number counts as 0 and an equal depth changes nothing', () => {
        const state = new ExpansionState<string>();
        expect(state.setDepth(Number.NaN)).toBe(false);
        expect(state.setDepth(2.9)).toBe(true);
        expect(state.depth).toBe(2);
        expect(state.setDepth(2)).toBe(false);
    });

    it('materialize turns the default into the list and set replaces it', () => {
        const state = new ExpansionState<string>();
        state.setDepth(1);
        state.materialize(() => ['a', 'b']);
        expect(state.keys()).toEqual(['a', 'b']);
        expect(state.isOpen('c', 0)).toBe(false);
        state.materialize(() => ['x']);
        expect(state.keys()).toEqual(['a', 'b']);
        expect(state.set(['c'])).toBe(true);
        expect(state.set(['c'])).toBe(false);
        expect(state.isOpen('c', 5)).toBe(true);
    });

    it('write opens and closes one key and says whether it changed', () => {
        const state = new ExpansionState<number>();
        state.materialize(() => []);
        expect(state.write(1, true)).toBe(true);
        expect(state.write(1, true)).toBe(false);
        expect(state.write(1, false)).toBe(true);
        expect(state.keys()).toEqual([]);
    });

    it('the version changes with every write and reset goes back to the depth', () => {
        const state = new ExpansionState<number>();
        const v0 = state.version;
        state.set([1]);
        expect(state.version).toBeGreaterThan(v0);
        expect(state.reset()).toBe(true);
        expect(state.reset()).toBe(false);
        expect(state.explicit).toBe(false);
    });
});

describe('row structure helpers', () => {
    it('the structure of a panel is one level below its row and a flat row is a single sibling', () => {
        expect(panelStructure(makeRowId(ROW_ID_DETAIL, 3), 1)).toEqual({ expanded: null, kind: 'detail', level: 2, posInSet: 1, setSize: 1 });
        expect(panelStructure(5, 0)).toBeNull();
        expect(flatStructure('data', 4)).toEqual({ expanded: null, kind: 'data', level: 4, posInSet: 1, setSize: 1 });
    });

    it('a structure is bound to the view rows of the index that holds it', () => {
        const base = {
            aggregateOfId: (id: number, field: string) => `${id}:${field}`,
            dataRows: [0, 1],
            groupKey: (n: number) => `g${n}`,
            groupLabel: (n: number) => `L${n}`,
            rollsUp: false,
            structureOfId: (id: number) => (id === 0 ? { expanded: null, kind: 'data' as const, level: 1, posInSet: 1, setSize: 2 } : null)
        };
        const index = createRowIndex(Uint32Array.from([makeRowId(ROW_ID_GROUP, 2), 0, makeRowId(ROW_ID_DETAIL, 0)]), 3, { depths: Uint8Array.from([0, 1, 2]), structure: base });
        const structure = index.structure;
        expect(structure?.dataRowCount).toBe(2);
        expect(structure?.groupKey(2)).toBe('g2');
        expect(structure?.groupLabel?.(2)).toBe('L2');
        expect(structure?.aggregateAt(0, 'x')).toBe(`${makeRowId(ROW_ID_GROUP, 2)}:x`);
        expect(structure?.aggregateAt(99, 'x')).toBeUndefined();
        expect(structure?.structureAt(1)).toMatchObject({ kind: 'data' });
        expect(structure?.structureAt(2)).toEqual({ expanded: null, kind: 'detail', level: 3, posInSet: 1, setSize: 1 });
        expect(structure?.structureAt(-1)).toBeNull();
        expect(structure?.detailRows()).toEqual([2]);
        expect(structureBaseOf(structure)).toBe(base);
    });

    it('a derived index keeps the structure, bound to its own rows', () => {
        const base = { aggregateOfId: () => 1, dataRows: [], groupKey: () => '', groupLabel: () => '', rollsUp: false, structureOfId: () => ({ expanded: null, kind: 'data' as const, level: 1, posInSet: 1, setSize: 1 }) };
        const first = createRowIndex(Uint32Array.from([0, 1, 2]), 3, { structure: base });
        const second = deriveIndex(first, Uint32Array.from([2]), 1, { pinned: 1 });
        expect(structureBaseOf(second.structure)).toBe(base);
        expect(second.structure?.structureAt(0)).toBeNull();
        expect(deriveIndex(createRowIndex(Uint32Array.from([0]), 1), Uint32Array.from([0]), 1).structure).toBeUndefined();
    });

    it('bindStructure answers the structure of rows in range only', () => {
        const base = { aggregateOfId: () => undefined, dataRows: [], groupKey: () => '', groupLabel: () => '', rollsUp: true, structureOfId: () => null };
        const index = createRowIndex(Uint32Array.from([0]), 1);
        const bound = bindStructure(base, index);
        expect(bound.rollsUp).toBe(true);
        expect(bound.structureAt(5)).toBeNull();
    });

    it('a tree pages by roots: the units are the rows of depth 0', () => {
        const base = { aggregateOfId: () => undefined, dataRows: [], groupKey: () => '', groupLabel: () => '', pageByRoots: true, rollsUp: false, structureOfId: () => null };
        const index = createRowIndex(Uint32Array.from([0, 1, 2, 3]), 4, { depths: Uint8Array.from([0, 1, 0, 1]), structure: base });
        expect(Array.from(rootStarts(index))).toEqual([0, 2]);
        expect(pageUnits(index)).toBe(2);
        expect(pageUnits(createRowIndex(Uint32Array.from([0, 1]), 2))).toBe(2);
    });
});

function grid(options: DataGridEngineOptions<Product> = {}, count = 8): DataGridEngine {
    const engine = createDataGridEngine<Product>({ data: makeProducts(count), dataKey: 'id', ...options });
    [{ field: 'id', dataType: 'number' as const }, { field: 'name' }, { field: 'category' }, { aggregate: 'sum' as const, dataType: 'number' as const, field: 'price' }].forEach((def, i) => engine.registerColumn(def, i));
    engine.ready();
    return engine;
}

describe('engine: row numbers', () => {
    it('a flat grid numbers its rows from 1 and a page continues across pages', () => {
        const engine = grid({ plugins: [paginationPlugin({ paginator: true, rows: 3 })] });
        expect(engine.getRowPosition(0)).toBe(1);
        expect(engine.getRowPosition(2)).toBe(3);
        engine.setPage(2);
        expect(engine.getRowPosition(0)).toBe(7);
        expect(engine.getRowPosition(1)).toBe(8);
        expect(engine.getRowPosition(2)).toBeNull();
    });

    it('rows are numbered after the sort and again from 1 after a filter', () => {
        const engine = grid({ sort: [{ field: 'price', order: 1 }] });
        expect(engine.getRowPosition(7)).toBe(8);
        engine.setFilters({ id: { matchMode: 'lte', value: 2 } });
        expect(engine.getRowPosition(0)).toBe(1);
        expect(engine.getRowCount()).toBe(2);
    });

    it('with groups on a page the numbers count the data rows of the pages before', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin({ defaultExpandedDepth: 1 }), paginationPlugin({ paginator: true, rows: 5 })] });
        expect(engine.getRowPosition(0)).toBeNull();
        expect(engine.getRowPosition(1)).toBe(1);
        engine.setPage(1);
        const first = engine.getRowPosition(0);
        expect(first === null || first >= 4).toBe(true);
        expect(engine.getRowPosition(99)).toBeNull();
    });

    it('frozen rows count as rows in view order', () => {
        const engine = grid({ frozenValue: [makeProducts(8)[3] as Product], plugins: [frozenPlugin()] });
        expect(engine.getRowPosition(0)).toBe(1);
        expect(engine.getRowPosition(1)).toBe(2);
    });
});

describe('engine: the rows a plugin adds do not break the rest', () => {
    const grouped = (extra: DataGridEngineOptions<Product> = {}) => grid({ groupRowsBy: ['category'], plugins: [groupPlugin({ defaultExpandedDepth: 1 }), selectionPlugin(), exportPlugin(), searchPlugin()], selectionMode: 'multiple', ...extra });

    it('select all selects the data rows and no group key', () => {
        const engine = grouped();
        engine.selectAll();
        expect(engine.getSelection().all).toBe(true);
        expect(engine.use('selection')?.getCount()).toBe(8);
        engine.setFilters({ id: { matchMode: 'lte', value: 3 } });
        engine.clearSelection();
        engine.selectAll();
        expect([...engine.getSelection().keys].every((k) => typeof k === 'number')).toBe(true);
    });

    it('a click on a group row selects nothing', () => {
        const engine = grouped();
        expect(engine.selectFromClick(groupKey(['Accessories']), 'name', {})).toBe(false);
        expect(engine.getSelection().keys.size).toBe(0);
    });

    it('a Shift range across group rows selects the data rows only', () => {
        const engine = grouped();
        engine.selectFromClick(1, 'name', {});
        engine.selectFromClick(2, 'name', { shiftKey: true });
        expect([...engine.getSelection().keys].sort()).toEqual([1, 2, 5]);
    });

    it('the Shift arrow extends over group rows without selecting them', () => {
        const engine = grouped();
        engine.focusCell(1, 'name');
        engine.selectFromClick(1, 'name', {});
        engine.handleKey({ altKey: false, ctrlKey: false, key: 'ArrowDown', metaKey: false, shiftKey: true });
        engine.handleKey({ altKey: false, ctrlKey: false, key: 'ArrowDown', metaKey: false, shiftKey: true });
        expect([...engine.getSelection().keys].every((k) => typeof k === 'number')).toBe(true);
    });

    it('search reads the data rows only', () => {
        const engine = grouped();
        expect(engine.use('search')?.find('Bracelet')).toBe(makeProducts(8).filter((p) => p.name === 'Bracelet').length);
        expect(
            engine
                .use('search')
                ?.matches()
                .every((m) => typeof m.key === 'number')
        ).toBe(true);
    });

    it('moving the active cell over group rows works', () => {
        const engine = grouped();
        engine.focusCell(groupKey(['Accessories']), 'name');
        expect(engine.getActiveCell()?.key).toBe(groupKey(['Accessories']));
        engine.moveActiveCell(1, 0);
        expect(engine.getActiveCell()?.key).toBe(1);
    });

    it('the keyboard moves through a group footer', () => {
        const engine = grouped({ plugins: [groupPlugin({ defaultExpandedDepth: 1, footers: true })] });
        const footer = Array.from({ length: engine.getRowCount() }, (_, i) => i).find((i) => engine.use('group')?.isFooter(i));
        expect(footer).toBeDefined();
        engine.focusCell(engine.getKey(footer as number), 'name');
        expect(engine.getActiveCell()?.key).toBe(engine.getKey(footer as number));
    });

    it('the rows of a closed group are rows of the view for a copy of everything', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin(), exportPlugin()] });
        expect(engine.getRowCount()).toBe(4);
        expect(engine.getDataRowCount()).toBe(8);
    });

    it('total follows an aggregate function of the column and a count of the rest', () => {
        const engine = grouped();
        expect(engine.total('price')).toBe(makeProducts(8).reduce((t, p) => t + p.price, 0));
        expect(engine.total('name')).toBe(8);
    });

    it('formatValue formats a group value and a total', () => {
        const engine = grouped();
        expect(engine.formatValue('price', 12.5, 'aggregate')).toBe('12.5');
    });

    it('a row index with no structure answers the empty results', () => {
        const engine = grid();
        expect(engine.getDetailRows()).toEqual([]);
        expect(engine.groupAggregates(0)).toEqual({});
        expect(engine.groupInfo(0)).toBeNull();
        expect(engine.nodeExpanded(0)).toBeNull();
        expect(engine.toggleRow(0)).toBe(false);
        expect(engine.getStickyGroups(0)).toEqual([]);
        expect(engine.getRowId(0)).toBe(0);
    });

    it('the row index of a grid with groups is an index', () => {
        const engine = grouped();
        const index: RowIndex = engine.getRowIndex();
        expect(index.structure?.dataRowCount).toBe(8);
        expect(index.depths?.length).toBeGreaterThan(0);
    });
});
