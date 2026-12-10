import { describe, expect, it, vi } from 'vitest';
import { createDataGridEngine } from './engine';
import { DataGridRowSource, normalizeKey, sameKey } from './rows';
import { keysOf, makeEngine, makeProducts, type Product } from './testing';

describe('rows and keys', () => {
    it('keys rows by a field', () => {
        const engine = makeEngine({}, 5);
        expect(keysOf(engine)).toEqual([1, 2, 3, 4, 5]);
        expect(engine.getRowData(3)?.valueOf()).toMatchObject({ id: 3 });
        expect(engine.getViewIndex(4)).toBe(3);
        expect(engine.getViewIndex(99)).toBe(-1);
        expect(engine.getRowData(99)).toBeUndefined();
    });

    it('keys rows by a function', () => {
        const engine = createDataGridEngine<Product>({ data: makeProducts(3), dataKey: (row) => `p-${row.id}` });
        expect(keysOf(engine)).toEqual(['p-1', 'p-2', 'p-3']);
        expect(engine.rowOfKey('p-2')).toBe(1);
    });

    it('keys rows by a nested path', () => {
        const engine = createDataGridEngine<Product>({ data: makeProducts(6), dataKey: 'vendor.name' });
        expect(engine.getKey(0)).toBe('Vendor 0');
        expect(engine.isKeyShared('Vendor 0')).toBe(true);
        expect(engine.rowOfKey('Vendor 0')).toBe(0);
    });

    it('falls back to the position without a dataKey', () => {
        const engine = createDataGridEngine({ data: [{ a: 1 }, { a: 2 }] });
        expect(keysOf(engine)).toEqual([0, 1]);
    });

    it('keeps 64 bit ids as bigint keys and treats 5 and 5n as one key', () => {
        const big = 2n ** 60n;
        const engine = createDataGridEngine({ data: [{ id: big }, { id: 5 }], dataKey: 'id' });
        expect(engine.getKey(0)).toBe(big);
        expect(engine.rowOfKey(5n)).toBe(1);
        expect(sameKey(5n, 5)).toBe(true);
        expect(normalizeKey(big)).toBe(big);
    });

    it('answers values by view row, key and source row', () => {
        const engine = makeEngine({}, 4);
        expect(engine.getValue(1, 'name')).toBe('Blue T-Shirt');
        expect(engine.getValueOfKey(2, 'name')).toBe('Blue T-Shirt');
        expect(engine.getValueOfRow(1, 'name')).toBe('Blue T-Shirt');
        expect(engine.getValueOfKey(99, 'name')).toBeUndefined();
        expect(engine.getValue(99, 'name')).toBeUndefined();
    });

    it('reads nested fields such as vendor.name', () => {
        const engine = makeEngine({}, 4);
        expect(engine.getValue(1, 'vendor.name')).toBe('Vendor 1');
    });

    it('computes a column with a valueGetter that has no field in the row', () => {
        const engine = makeEngine({}, 4);
        engine.registerColumn({ field: 'total', valueGetter: (row) => (row as Product).price * 2, dataType: 'number' });
        expect(engine.getValue(0, 'total')).toBe((engine.getValue(0, 'price') as number) * 2);
        engine.setSort([{ field: 'total', order: -1 }]);
        expect(engine.getValue(0, 'total')).toBe(Math.max(...[0, 1, 2, 3].map((i) => engine.getValueOfRow(i, 'total') as number)));
    });

    it('a valueGetter that throws reads as empty and is reported once', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const engine = makeEngine({}, 3);
        engine.registerColumn({
            field: 'bad',
            valueGetter: () => {
                throw new Error('no');
            }
        });
        expect(engine.getValue(0, 'bad')).toBeUndefined();
        expect(engine.getValue(1, 'bad')).toBeUndefined();
        expect(spy).toHaveBeenCalledTimes(1);
        spy.mockRestore();
    });

    it('the source exposes slots, keys and values', () => {
        const source = new DataGridRowSource({ dataKey: 'id', items: [{ id: 9 }, { id: 8 }], read: (slot, field) => (slot === 0 ? field : undefined) });
        expect(source.rowCount).toBe(2);
        expect(source.getKey(1)).toBe(8);
        expect(source.getValue(0, 'x')).toBe('x');
        expect(source.keys()).toEqual([9, 8]);
    });
});

describe('the row pipeline', () => {
    it('runs filter, sort, paginate and after in that order', async () => {
        const { paginationPlugin } = await import('./pagination');
        const { frozenPlugin } = await import('./frozen');
        const engine = makeEngine({ plugins: [paginationPlugin({ paginator: true, rows: 3 }), frozenPlugin()], frozenValue: [makeProducts(20)[19]!] }, 20);
        engine.setFilters({ category: { value: 'Clothing', matchMode: 'equals' } });
        engine.setSort([{ field: 'price', order: -1 }]);
        // 5 clothing rows, 3 of them on page 0, plus the frozen row at the start
        expect(engine.getRowCount()).toBe(4);
        expect(engine.getKey(0)).toBe(20);
        const prices = [1, 2, 3].map((i) => engine.getValue(i, 'price') as number);
        expect(prices).toEqual([...prices].sort((a, b) => b - a));
    });

    it('returns the same index while nothing changes', () => {
        const engine = makeEngine({}, 5);
        expect(engine.getRowIndex()).toBe(engine.getRowIndex());
        engine.setSort([{ field: 'price', order: 1 }]);
        const index = engine.getRowIndex();
        expect(engine.getRowIndex()).toBe(index);
    });

    it('does not sort again when only an unrelated slice changes', () => {
        const engine = makeEngine({}, 10);
        engine.setSort([{ field: 'price', order: 1 }]);
        engine.getRowIndex();
        const sorts = engine.use('sort')!.getStats().sorts;
        engine.setViewport({ height: 300, width: 800, scrollTop: 10 });
        engine.getRowIndex();
        engine.setSelection({ all: true, keys: new Set(), ranges: [] });
        engine.getRowIndex();
        expect(engine.use('sort')!.getStats().sorts).toBe(sorts);
    });

    it('maps view index to data index and back', () => {
        const engine = makeEngine({}, 6);
        engine.setSort([{ field: 'price', order: 1 }]);
        for (let view = 0; view < engine.getRowCount(); view++) {
            const slot = engine.getSourceRow(view);
            expect(engine.getViewIndexOfRow(slot)).toBe(view);
            expect(engine.getViewIndexOfKey(engine.getKey(view))).toBe(view);
            expect(engine.getRowId(view)).toBe(slot);
        }
        expect(engine.getSourceRow(99)).toBe(-1);
        expect(engine.getViewIndexOfRow(-1)).toBe(-1);
    });

    it('a filtered out row has no view index', () => {
        const engine = makeEngine({}, 6);
        engine.setFilters({ id: { value: 3, matchMode: 'gt' } });
        expect(engine.getViewIndex(1)).toBe(-1);
        expect(engine.getViewIndex(4)).toBe(0);
        expect(engine.getDataRowCount()).toBe(3);
    });

    it('viewRows yields the rows the grid shows, in display order', () => {
        const engine = makeEngine({}, 4);
        engine.setSort([{ field: 'id', order: -1 }]);
        expect(Array.from(engine.viewRows(), (r) => r.key)).toEqual([4, 3, 2, 1]);
        expect(Array.from(engine.viewRows<Product>(), (r) => r.item?.id)).toEqual([4, 3, 2, 1]);
    });

    it('total aggregates a field over the view: sum for numbers, count for text, the column aggregate when set', () => {
        const engine = makeEngine({}, 4);
        const prices = [0, 1, 2, 3].map((i) => engine.getValue(i, 'price') as number);
        expect(engine.total('price')).toBe(prices.reduce((a, b) => a + b, 0));
        expect(engine.total('name')).toBe(4);
        engine.registerColumn({ field: 'price', aggregate: 'max', dataType: 'number' });
        expect(engine.total('price')).toBe(Math.max(...prices));
        engine.setFilters({ id: { value: 2, matchMode: 'lte' } });
        expect(engine.total('id')).toBe(3);
    });

    it('formats the text of a cell: numbers and dates through Intl, booleans from the texts, valueFormatter first', () => {
        const engine = makeEngine({ locale: 'en-US' }, 4);
        engine.registerColumn({ field: 'price', dataType: 'number', format: { style: 'currency', currency: 'USD' } });
        expect(engine.getFormatted(0, 'price')).toMatch(/^\$\d/);
        expect(engine.getFormatted(0, 'stock')).toBe('No');
        expect(engine.getFormatted(1, 'stock')).toBe('Yes');
        expect(engine.getFormatted(0, 'date')).toBe('1/1/2024');
        engine.registerColumn({ field: 'name', valueFormatter: (v, row, ctx) => `${String(v).toUpperCase()}:${ctx.kind}:${row ? 'row' : 'none'}` });
        expect(engine.getFormatted(0, 'name')).toBe('BRACELET:cell:row');
        expect(engine.formatValue('name', 'x', 'label')).toBe('X:label:none');
    });

    it('a valueFormatter that throws falls back to the plain text and is reported once', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const engine = makeEngine({}, 3);
        engine.registerColumn({
            field: 'name',
            valueFormatter: () => {
                throw new Error('x');
            }
        });
        expect(engine.getFormatted(0, 'name')).toBe('Bracelet');
        expect(engine.getFormatted(1, 'name')).toBe('Blue T-Shirt');
        expect(spy).toHaveBeenCalledTimes(1);
        spy.mockRestore();
    });

    it('configure changes the locale and runs the pipeline again', () => {
        const engine = makeEngine({ locale: 'en-US' }, 4);
        engine.registerColumn({ field: 'price', dataType: 'number', format: { minimumFractionDigits: 2 } });
        engine.setData([{ id: 1, price: 1234.5 }] as never);
        expect(engine.getFormatted(0, 'price')).toBe('1,234.50');
        engine.configure({ locale: 'de-DE' });
        expect(engine.getFormatted(0, 'price')).toBe('1.234,50');
        expect(engine.getLocale()).toBe('de-DE');
    });

    it('infers the data type of a column without one from its first value', () => {
        const engine = createDataGridEngine({
            data: [
                { id: 1, a: null, b: 2 },
                { id: 2, a: new Date(), b: 3 }
            ],
            dataKey: 'id'
        });
        expect(engine.getDataType('a')).toBe('date');
        expect(engine.getDataType('b')).toBe('number');
        expect(engine.getDataType('missing')).toBe('string');
    });
});

describe('data replacement', () => {
    it('setData with the same array does nothing, refresh reads it again', () => {
        const data = makeProducts(4);
        const engine = createDataGridEngine<Product>({ data, dataKey: 'id' });
        const version = engine.getDataVersion();
        engine.setData(data);
        expect(engine.getDataVersion()).toBe(version);
        engine.refresh();
        expect(engine.getDataVersion()).toBe(version + 1);
    });

    it('a new array rebuilds the rows and emits dataReplaced as followed or reset', () => {
        const engine = makeEngine({}, 4);
        const kinds: string[] = [];
        engine.onDataReplaced((k) => kinds.push(k));
        engine.setData(makeProducts(6));
        engine.setData([{ id: 100 }] as never);
        expect(kinds).toEqual(['followed', 'reset']);
        expect(engine.getRowCount()).toBe(1);
    });

    it('reports the keys that joined and left the data', () => {
        const engine = makeEngine({}, 4);
        const changes: Array<{ added: number[]; removed: number[] }> = [];
        engine.onRowsChanged((c) => changes.push({ added: [...c.added] as number[], removed: [...c.removed] as number[] }));
        engine.setData(makeProducts(6).slice(2));
        expect(changes).toEqual([{ added: [5, 6], removed: [1, 2] }]);
    });

    it('batch notifies the listeners once with every slice that changed', () => {
        const engine = makeEngine({}, 6);
        const notices: string[][] = [];
        engine.onChange((dirty) => notices.push([...dirty].sort()));
        engine.batch(() => {
            engine.setSort([{ field: 'price', order: 1 }]);
            engine.setFilters({ id: { value: 2, matchMode: 'gt' } });
        });
        expect(notices).toEqual([['filters', 'sort']]);
    });

    it('subscribe hears one slice and stops after unsubscribe', () => {
        const engine = makeEngine({}, 6);
        const fn = vi.fn();
        const off = engine.subscribe('sort', fn);
        engine.setSort([{ field: 'price', order: 1 }]);
        engine.setFilters({ id: { value: 2, matchMode: 'gt' } });
        expect(fn).toHaveBeenCalledTimes(1);
        off();
        engine.setSort([]);
        expect(fn).toHaveBeenCalledTimes(1);
        expect(engine.getVersion('sort')).toBeGreaterThan(0);
    });

    it('a listener that throws does not stop the others', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const engine = makeEngine({}, 4);
        const fn = vi.fn();
        engine.onChange(() => {
            throw new Error('x');
        });
        engine.onChange(fn);
        engine.setSort([{ field: 'id', order: -1 }]);
        expect(fn).toHaveBeenCalledTimes(1);
        spy.mockRestore();
    });

    it('destroy stops events and listeners', () => {
        const engine = makeEngine({}, 4);
        const fn = vi.fn();
        engine.onChange(fn);
        engine.destroy();
        engine.setSort([{ field: 'id', order: -1 }]);
        expect(fn).not.toHaveBeenCalled();
        expect(engine.destroyed).toBe(true);
    });
});

describe('density, settings and options', () => {
    it('setDensity emits densityChange once and changes the row height', () => {
        const engine = makeEngine({ rowHeight: 40 }, 4);
        const seen: string[] = [];
        engine.events.on('densityChange', (d) => seen.push(d));
        expect(engine.getBaseRowHeight()).toBe(40);
        engine.setDensity('compact');
        engine.setDensity('compact');
        expect(engine.getBaseRowHeight()).toBe(32);
        engine.setDensity('comfortable');
        expect(engine.getBaseRowHeight()).toBe(48);
        engine.setDensity('standard');
        expect(engine.getBaseRowHeight()).toBe(40);
        expect(seen).toEqual(['compact', 'comfortable', 'standard']);
    });

    it('setOptions applies sort, filters, selection and the global filter through the plugins', () => {
        const engine = makeEngine({ selectionMode: 'multiple' }, 6);
        engine.setOptions({ sort: [{ field: 'id', order: -1 }], filters: { id: { value: 2, matchMode: 'gt' } }, globalFilter: 'vendor', selection: { all: false, keys: new Set([3]), ranges: [] } });
        expect(engine.getSort()).toEqual([{ field: 'id', order: -1 }]);
        expect(engine.getFilters()).toEqual({ id: { value: 2, matchMode: 'gt' } });
        expect(engine.use('filter')!.getGlobalFilter()?.value).toBe('vendor');
        expect(engine.isSelected(3)).toBe(true);
    });

    it('creation options set the starting state without emitting events', () => {
        const events: string[] = [];
        const engine = createDataGridEngine({ data: makeProducts(5), dataKey: 'id', sort: [{ field: 'id', order: -1 }], filters: { id: { value: 1, matchMode: 'gt' } } });
        engine.events.on('sortChange', () => events.push('sort'));
        expect(engine.getKey(0)).toBe(5);
        expect(engine.getRowCount()).toBe(4);
        expect(events).toEqual([]);
    });

    it('sortMode single trims a multi sort', () => {
        const engine = makeEngine({}, 6);
        engine.setSort([
            { field: 'price', order: 1 },
            { field: 'id', order: -1 }
        ]);
        engine.setOptions({ sortMode: 'single' });
        expect(engine.getSort()).toEqual([{ field: 'price', order: 1 }]);
    });

    it('titleOf gives the header or the field', () => {
        const engine = makeEngine({}, 2);
        expect(engine.titleOf('vendor.name')).toBe('Vendor');
        expect(engine.titleOf('price')).toBe('price');
    });
});
