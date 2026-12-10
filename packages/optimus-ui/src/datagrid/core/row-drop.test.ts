import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DataGridEngineOptions } from '@openng/optimus-ui/types/datagrid';
import { createDataGridEngine, type DataGridEngine } from './engine';
import { frozenPlugin } from './frozen';
import { groupPlugin } from './group';
import { paginationPlugin } from './pagination';
import { clearActiveRowDrag, DATA_GRID_DRAG_FORMAT, moveSlots, parseDropText, reorderRow, rowDropPlugin } from './row-drop';
import { selectionPlugin } from './selection';
import { makeProducts, type Product } from './testing';

const click = new Event('click');
const drag = new Event('drop') as DragEvent;

function grid(options: DataGridEngineOptions<Product> = {}, count = 5): DataGridEngine {
    const engine = createDataGridEngine<Product>({ data: makeProducts(count), dataKey: 'id', plugins: [rowDropPlugin()], ...options });
    engine.registerColumn({ field: 'id', width: 60 } as never, 0);
    engine.registerColumn({ field: 'name', width: 120 } as never, 1);
    engine.registerColumn({ field: 'price', dataType: 'number', width: 80 } as never, 2);
    engine.ready();
    return engine;
}

const ids = (rows: readonly unknown[]): number[] => rows.map((r) => (r as Product).id);

afterEach(() => clearActiveRowDrag());

describe('moveSlots', () => {
    const data = ['a', 'b', 'c', 'd', 'e'];

    it('moves a row down: the index is where it lands in the data before the move', () => {
        expect(moveSlots(data, [0], 3)).toEqual(['b', 'c', 'a', 'd', 'e']);
        expect(moveSlots(data, [0], 5)).toEqual(['b', 'c', 'd', 'e', 'a']);
    });

    it('moves a row up', () => {
        expect(moveSlots(data, [3], 1)).toEqual(['a', 'd', 'b', 'c', 'e']);
        expect(moveSlots(data, [4], 0)).toEqual(['e', 'a', 'b', 'c', 'd']);
    });

    it('a move onto its own place changes nothing', () => {
        expect(moveSlots(data, [2], 2)).toEqual(data);
        expect(moveSlots(data, [2], 3)).toEqual(data);
    });

    it('moves several rows as a block in the order of the data', () => {
        expect(moveSlots(data, [3, 1], 5)).toEqual(['a', 'c', 'e', 'b', 'd']);
        expect(moveSlots(data, [0, 4], 2)).toEqual(['b', 'a', 'e', 'c', 'd']);
    });

    it('keeps the input as it was', () => {
        const copy = [...data];
        moveSlots(data, [0], 3);
        expect(data).toEqual(copy);
    });
});

describe('parseDropText', () => {
    it('reads tab separated lines into rows of cells', () => {
        expect(parseDropText('a\t1\nb\t2')).toEqual([
            ['a', '1'],
            ['b', '2']
        ]);
    });

    it('reads Windows and old Mac line ends and drops the empty last line', () => {
        expect(parseDropText('a\r\nb\r')).toEqual([['a'], ['b']]);
        expect(parseDropText('a\n')).toEqual([['a']]);
        expect(parseDropText('')).toEqual([]);
    });

    it('keeps an empty cell', () => {
        expect(parseDropText('a\t\tc')).toEqual([['a', '', 'c']]);
    });
});

describe('rowDropPlugin: the payload', () => {
    it('carries the rows as JSON and as tab separated text, the key and the visible columns', () => {
        const engine = grid();
        const payload = engine.use('rowDrop')?.createPayload(2);
        expect(payload?.text).toBe(`2\t${makeProducts(5)[1]?.name}\t${makeProducts(5)[1]?.price}`);
        const parsed = JSON.parse(payload?.json ?? '{}') as { format: string; rows: Array<{ key: number; fields: Record<string, unknown> }> };
        expect(parsed.format).toBe(DATA_GRID_DRAG_FORMAT);
        expect(parsed.rows).toEqual([{ fields: { id: 2, name: makeProducts(5)[1]?.name, price: makeProducts(5)[1]?.price }, key: 2 }]);
    });

    it('a drag that starts on a selected row carries every selected row', () => {
        const engine = grid({ plugins: [selectionPlugin(), rowDropPlugin()], selectionMode: 'multiple' });
        engine.setSelection({ all: false, keys: new Set([4, 2]), ranges: [] });
        const api = engine.use('rowDrop');
        expect(api?.dragKeys(4)).toEqual([2, 4]);
        expect(api?.dragKeys(1)).toEqual([1]);
        expect(JSON.parse(api?.createPayload(2).json ?? '{}').rows.length).toBe(2);
    });

    it('a text of a cell has no tabs or line ends in it', () => {
        const data = [{ id: 1, name: 'a\tb\nc' }];
        const engine = createDataGridEngine({ data, dataKey: 'id', plugins: [rowDropPlugin()] });
        engine.registerColumn({ field: 'name' } as never, 0);
        expect(engine.use('rowDrop')?.createPayload(1).text).toBe('a b c');
    });

    it('a select all gives the key alone', () => {
        const engine = grid({ plugins: [selectionPlugin(), rowDropPlugin()], selectionMode: 'multiple' });
        engine.setSelection({ all: true, keys: new Set(), ranges: [] });
        expect(engine.use('rowDrop')?.dragKeys(3)).toEqual([3]);
    });
});

describe('rowDropPlugin: drops', () => {
    it('a grid that does not accept refuses', () => {
        const engine = grid();
        const api = engine.use('rowDrop');
        expect(api?.getAcceptDrop()).toBe(false);
        expect(api?.drop({ originalEvent: drag, text: 'x' })).toBeNull();
    });

    it('acceptDrop is an input of the root', () => {
        const engine = grid({ acceptDrop: true });
        expect(engine.use('rowDrop')?.getAcceptDrop()).toBe(true);
        engine.setOptions({ acceptDrop: false });
        expect(engine.use('rowDrop')?.getAcceptDrop()).toBe(false);
    });

    it('acceptDrop without the plugin logs once', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        createDataGridEngine({ acceptDrop: true });
        expect(spy).toHaveBeenCalledTimes(1);
        expect(String(spy.mock.calls[0]?.[0])).toContain('rowDropPlugin()');
    });

    it('rows from another grid land by a row: source grid, the rows, the index and the data with them in', () => {
        const source = grid();
        const target = grid({ acceptDrop: true }, 3);
        const payload = source.use('rowDrop')?.createPayload(4);
        const heard = vi.fn();
        target.events.on('rowDrop', heard);
        const event = target.use('rowDrop')?.drop({ json: payload?.json ?? '', originalEvent: drag, position: 'before', targetKey: 2, text: payload?.text ?? '' });
        expect(event?.source).toBe('grid');
        expect(event?.external).toBe(false);
        expect(event?.index).toBe(1);
        expect(event?.position).toBe('before');
        expect(event?.targetKey).toBe(2);
        expect(event?.keys).toEqual([4]);
        expect(event?.dropEffect).toBe('move');
        expect(ids(event?.rows ?? [])).toEqual([4]);
        expect(ids(event?.value ?? [])).toEqual([1, 4, 2, 3]);
        expect(heard).toHaveBeenCalledTimes(1);
        expect(heard.mock.calls[0]?.[0]).toBe(event);
    });

    it('after a row it goes one place on, and below the last row it goes to the end', () => {
        const source = grid();
        const target = grid({ acceptDrop: true }, 3);
        const payload = source.use('rowDrop')?.createPayload(5);
        const json = payload?.json ?? '';
        expect(target.use('rowDrop')?.drop({ json, originalEvent: drag, position: 'after', targetKey: 2 })?.index).toBe(2);
        expect(target.use('rowDrop')?.drop({ json, originalEvent: drag, targetKey: null })?.index).toBe(3);
        expect(target.use('rowDrop')?.drop({ json, originalEvent: drag })?.index).toBe(3);
        expect(target.use('rowDrop')?.drop({ json, originalEvent: drag, targetKey: 999 })?.index).toBe(3);
    });

    it('an empty grid takes the rows at 0', () => {
        const source = grid();
        const target = createDataGridEngine<Product>({ acceptDrop: true, data: [], dataKey: 'id', plugins: [rowDropPlugin()] });
        const event = target.use('rowDrop')?.drop({ json: source.use('rowDrop')?.createPayload(1).json ?? '', originalEvent: drag });
        expect(event?.index).toBe(0);
        expect(event?.targetKey).toBeNull();
        expect(ids(event?.value ?? [])).toEqual([1]);
    });

    it('several rows land in the order of the payload', () => {
        const source = grid({ plugins: [selectionPlugin(), rowDropPlugin()], selectionMode: 'multiple' });
        source.setSelection({ all: false, keys: new Set([3, 1]), ranges: [] });
        const target = grid({ acceptDrop: true }, 2);
        const event = target.use('rowDrop')?.drop({ json: source.use('rowDrop')?.createPayload(1).json ?? '', originalEvent: drag, targetKey: 1 });
        expect(ids(event?.rows ?? [])).toEqual([1, 3]);
        expect(event?.keys).toEqual([1, 3]);
    });

    it('the drop effect copy is reported as it comes', () => {
        const source = grid();
        const target = grid({ acceptDrop: true });
        const event = target.use('rowDrop')?.drop({ dropEffect: 'copy', json: source.use('rowDrop')?.createPayload(1).json ?? '', originalEvent: drag });
        expect(event?.dropEffect).toBe('copy');
    });

    it('a drop of the own rows is source self and the value is the data with the rows moved', () => {
        const engine = grid({ acceptDrop: true });
        const api = engine.use('rowDrop');
        const payload = api?.createPayload(1);
        const event = api?.drop({ json: payload?.json ?? '', originalEvent: drag, position: 'after', targetKey: 3 });
        expect(event?.source).toBe('self');
        expect(event?.external).toBe(false);
        expect(ids(event?.value ?? [])).toEqual([2, 3, 1, 4, 5]);
        expect(event?.index).toBe(3);
    });

    it('moving own rows up', () => {
        const engine = grid({ acceptDrop: true });
        const api = engine.use('rowDrop');
        const event = api?.drop({ json: api.createPayload(5).json, originalEvent: drag, position: 'before', targetKey: 2 });
        expect(ids(event?.value ?? [])).toEqual([1, 5, 2, 3, 4]);
    });

    it('own rows selected together move as a block', () => {
        const engine = grid({ acceptDrop: true, plugins: [selectionPlugin(), rowDropPlugin()], selectionMode: 'multiple' });
        engine.setSelection({ all: false, keys: new Set([1, 2]), ranges: [] });
        const api = engine.use('rowDrop');
        const event = api?.drop({ json: api.createPayload(1).json, originalEvent: drag, position: 'after', targetKey: 4 });
        expect(ids(event?.value ?? [])).toEqual([3, 4, 1, 2, 5]);
    });

    it('a self drop is announced as a move', () => {
        const engine = grid({ acceptDrop: true });
        engine.drainAnnouncements();
        const api = engine.use('rowDrop');
        api?.drop({ json: api.createPayload(1).json, originalEvent: drag, position: 'after', targetKey: 3 });
        expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['Row moved from position 1 to 4']);
    });

    it('text from outside is source text with its rows as lines of cells', () => {
        const engine = grid({ acceptDrop: true });
        const event = engine.use('rowDrop')?.drop({ originalEvent: drag, position: 'before', targetKey: 2, text: 'Login\t3\nAudit\t5' });
        expect(event?.source).toBe('text');
        expect(event?.rows).toEqual([
            ['Login', '3'],
            ['Audit', '5']
        ]);
        expect(event?.text).toBe('Login\t3\nAudit\t5');
        expect(event?.index).toBe(1);
        expect(event?.external).toBe(true);
        expect(event?.keys).toEqual([]);
        expect(ids(event?.value ?? [])).toEqual([1, 2, 3, 4, 5]);
    });

    it('a payload that is not from the grid is read as text', () => {
        const engine = grid({ acceptDrop: true });
        const event = engine.use('rowDrop')?.drop({ json: '{"hello":1}', originalEvent: drag, text: 'x' });
        expect(event?.source).toBe('text');
        const broken = engine.use('rowDrop')?.drop({ json: '{', originalEvent: drag, text: 'y' });
        expect(broken?.source).toBe('text');
    });

    it('rows read from a drag that started elsewhere are external and hold the key and the visible columns only', () => {
        const engine = grid({ acceptDrop: true });
        const json = JSON.stringify({ format: DATA_GRID_DRAG_FORMAT, id: 99999, rows: [{ fields: { id: 77, name: 'far' }, key: 77 }] });
        const event = engine.use('rowDrop')?.drop({ json, originalEvent: drag, targetKey: 1 });
        expect(event?.external).toBe(true);
        expect(event?.source).toBe('grid');
        expect(event?.rows).toEqual([{ id: 77, name: 'far' }]);
        expect(event?.keys).toEqual([77]);
    });

    it('a drop that is not self is not self even when asked to move rows by their keys', () => {
        const a = grid({ acceptDrop: true });
        const b = grid({ acceptDrop: true });
        const event = b.use('rowDrop')?.drop({ json: a.use('rowDrop')?.createPayload(2).json ?? '', originalEvent: drag, targetKey: 1 });
        expect(event?.source).toBe('grid');
    });
});

describe('rowDropPlugin: the end of a drag', () => {
    it('emits rowDragEnd with the effect, the keys, the rows and the data without them', () => {
        const engine = grid();
        engine.use('rowDrop')?.createPayload(2);
        const heard = vi.fn();
        engine.events.on('rowDragEnd', heard);
        const event = engine.use('rowDrop')?.dragEnd([2], 'move', drag);
        expect(heard).toHaveBeenCalledWith(event);
        expect(event?.dropEffect).toBe('move');
        expect(event?.keys).toEqual([2]);
        expect(ids(event?.rows ?? [])).toEqual([2]);
        expect(ids(event?.value ?? [])).toEqual([1, 3, 4, 5]);
    });

    it('a drag that landed nowhere reports none', () => {
        const engine = grid();
        const event = engine.use('rowDrop')?.dragEnd([2], 'none', drag);
        expect(event?.dropEffect).toBe('none');
    });

    it('ends the drag it started: the slot is free', () => {
        const engine = grid({ acceptDrop: true });
        const api = engine.use('rowDrop');
        const json = api?.createPayload(1).json ?? '';
        api?.dragEnd([1], 'move', drag);
        const event = api?.drop({ json, originalEvent: drag, targetKey: 3 });
        expect(event?.external).toBe(true);
    });

    it('reports the rows of several keys', () => {
        const engine = grid();
        const event = engine.use('rowDrop')?.dragEnd([1, 4], 'move', drag);
        expect(ids(event?.rows ?? [])).toEqual([1, 4]);
        expect(ids(event?.value ?? [])).toEqual([2, 3, 5]);
    });

    it('ignores keys the data does not hold', () => {
        const engine = grid();
        const event = engine.use('rowDrop')?.dragEnd([1, 999], 'move', drag);
        expect(event?.keys).toEqual([1, 999]);
        expect(ids(event?.value ?? [])).toEqual([2, 3, 4, 5]);
    });
});

describe('row reorder', () => {
    const reorderable = (extra: DataGridEngineOptions<Product> = {}) => grid({ reorderableRows: true, ...extra });

    it('moveRow moves a row one place down and emits rowReorder with the data moved', () => {
        const engine = reorderable();
        const heard = vi.fn();
        engine.events.on('rowReorder', heard);
        expect(engine.moveRow(1, 1, click)).toBe(true);
        const event = heard.mock.calls[0]?.[0];
        expect(event).toMatchObject({ dragIndex: 1, dropIndex: 2, key: 2, originalEvent: click });
        expect(ids(event.value)).toEqual([1, 3, 2, 4, 5]);
    });

    it('moveRow up', () => {
        const engine = reorderable();
        const heard = vi.fn();
        engine.events.on('rowReorder', heard);
        expect(engine.moveRow(3, -1, click)).toBe(true);
        expect(ids(heard.mock.calls[0]?.[0].value)).toEqual([1, 2, 4, 3, 5]);
    });

    it('moveRow says false at the first and last row', () => {
        const engine = reorderable();
        expect(engine.moveRow(0, -1, click)).toBe(false);
        expect(engine.moveRow(4, 1, click)).toBe(false);
    });

    it('does not move rows without reorderableRows', () => {
        const engine = grid();
        expect(engine.moveRow(1, 1, click)).toBe(false);
        expect(engine.getRowReorderBlock()).toBeNull();
    });

    it('does not change the data itself', () => {
        const engine = reorderable();
        engine.moveRow(1, 1, click);
        expect(ids(Array.from({ length: 5 }, (_, i) => engine.getItem(i)))).toEqual([1, 2, 3, 4, 5]);
    });

    it('announces the move', () => {
        const engine = reorderable();
        engine.drainAnnouncements();
        engine.moveRow(1, 1, click);
        expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['Row moved from position 2 to 3']);
    });

    it('is blocked while the view is not the data in its order and says why', () => {
        const cases: Array<[DataGridEngineOptions<Product>, string]> = [
            [{ sort: [{ field: 'name', order: 1 }] }, 'sorted'],
            [{ filters: { id: { matchMode: 'gt', value: 1 } } }, 'filtered'],
            [{ plugins: [rowDropPlugin(), groupPlugin({ by: ['category'] })] }, 'grouped'],
            [{ plugins: [rowDropPlugin(), paginationPlugin({ paginator: true, rows: 2 })] }, 'paged'],
            [{ frozenValue: [makeProducts(5)[0] as Product], plugins: [rowDropPlugin(), frozenPlugin()] }, 'frozen']
        ];
        for (const [options, reason] of cases) {
            const engine = reorderable(options);
            expect(engine.getRowReorderBlock()).toBe(reason);
            expect(engine.moveRow(1, 1, click)).toBe(false);
        }
    });

    it('a server grid is blocked', () => {
        const engine = createDataGridEngine({ dataMode: 'server', reorderableRows: true });
        expect(engine.getRowReorderBlock()).toBe('server');
    });

    it('announces why it cannot move', () => {
        const engine = reorderable({ sort: [{ field: 'name', order: 1 }] });
        engine.drainAnnouncements();
        engine.moveRow(1, 1, click);
        expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['Rows cannot be reordered while the grid is sorted']);
    });

    it('reorderRow puts a row before or after another, as a drag of the handle does', () => {
        const engine = reorderable();
        const heard = vi.fn();
        engine.events.on('rowReorder', heard);
        expect(engine.reorderRow(5, 2, 'before', click)).toBe(true);
        expect(heard.mock.calls[0]?.[0]).toMatchObject({ dragIndex: 4, dropIndex: 1, key: 5 });
        expect(ids(heard.mock.calls[0]?.[0].value)).toEqual([1, 5, 2, 3, 4]);
        expect(engine.reorderRow(1, 3, 'after', click)).toBe(true);
        expect(heard.mock.calls[1]?.[0]).toMatchObject({ dragIndex: 0, dropIndex: 2 });
        expect(ids(heard.mock.calls[1]?.[0].value)).toEqual([2, 3, 1, 4, 5]);
    });

    it('reorderRow onto its own place says false and emits nothing', () => {
        const engine = reorderable();
        const heard = vi.fn();
        engine.events.on('rowReorder', heard);
        expect(engine.reorderRow(2, 3, 'before', click)).toBe(false);
        expect(engine.reorderRow(2, 1, 'after', click)).toBe(false);
        expect(engine.reorderRow(2, 2, 'after', click)).toBe(false);
        expect(heard).not.toHaveBeenCalled();
    });

    it('reorderRow needs rows that exist and the option', () => {
        const engine = reorderable();
        expect(engine.reorderRow(99, 1, 'before', click)).toBe(false);
        expect(engine.reorderRow(1, 99, 'before', click)).toBe(false);
        expect(reorderRow(grid() as never, 1, 2, 'after', click)).toBe(false);
    });

    it('reorderRow is blocked like moveRow', () => {
        const engine = reorderable({ sort: [{ field: 'name', order: 1 }] });
        expect(engine.reorderRow(1, 3, 'after', click)).toBe(false);
    });
});
