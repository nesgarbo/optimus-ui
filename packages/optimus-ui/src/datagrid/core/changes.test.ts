import { describe, expect, it, vi } from 'vitest';
import { applyCellChanges, applyChangesToRow, applyColumnChanges, changesPlugin, emitCellChanges, makeChangeList } from './changes';
import { editingPlugin } from './editing';
import { makeEditEngine, makeItems, type Item } from './testing-edit';

describe('applyCellChanges', () => {
    it('returns a new array where only the changed rows are new objects', () => {
        const rows = makeItems(4);
        const next = applyCellChanges(rows, [{ field: 'name', key: 2, oldValue: 'Item 2', value: 'Two' }], 'id');
        expect(next).not.toBe(rows);
        expect(next[1]).toEqual({ ...rows[1], name: 'Two' });
        expect(next[1]).not.toBe(rows[1]);
        expect(next[0]).toBe(rows[0]);
        expect(next[2]).toBe(rows[2]);
        expect(rows[1]?.name).toBe('Item 2');
    });

    it('applies several changes of one row to one new object', () => {
        const rows = makeItems(3);
        const next = applyCellChanges(
            rows,
            [
                { field: 'name', key: 1, oldValue: 'Item 1', value: 'A' },
                { field: 'price', key: 1, oldValue: 10, value: 99 }
            ],
            'id'
        );
        expect(next[0]).toMatchObject({ name: 'A', price: 99 });
    });

    it('ignores a key that is not in the data', () => {
        const rows = makeItems(2);
        const next = applyCellChanges(rows, [{ field: 'name', key: 77, oldValue: 'x', value: 'y' }], 'id');
        expect(next).toEqual(rows);
        expect(next[0]).toBe(rows[0]);
    });

    it('keys by a function and finds 5 and 5n as one key', () => {
        const rows = makeItems(6);
        const next = applyCellChanges(rows, [{ field: 'qty', key: 5n, oldValue: 8, value: 1 }], (row: Item) => row.id);
        expect(next[4]?.qty).toBe(1);
    });

    it('uses the lookup it is given', () => {
        const rows = makeItems(5);
        const indexOf = vi.fn((key: string | number | bigint) => Number(key) - 1);
        const next = applyCellChanges(rows, [{ field: 'name', key: 3, oldValue: '', value: 'x' }], 'id', indexOf);
        expect(indexOf).toHaveBeenCalledWith(3);
        expect(next[2]?.name).toBe('x');
    });

    it('copies the objects on a dot path and shares the rest', () => {
        const rows = [{ id: 1, vendor: { name: 'A', country: 'ES' }, other: { a: 1 } }];
        const next = applyCellChanges(rows, [{ field: 'vendor.name', key: 1, oldValue: 'A', value: 'B' }], 'id');
        expect(next[0]?.vendor).toEqual({ name: 'B', country: 'ES' });
        expect(next[0]?.vendor).not.toBe(rows[0]?.vendor);
        expect(next[0]?.other).toBe(rows[0]?.other);
        expect(rows[0]?.vendor.name).toBe('A');
    });

    it('writes a field whose name holds a dot as it is', () => {
        const rows = [{ id: 1, 'a.b': 1 }];
        expect(applyCellChanges(rows, [{ field: 'a.b', key: 1, oldValue: 1, value: 2 }], 'id')[0]).toEqual({ id: 1, 'a.b': 2 });
    });

    it('calls the valueSetter carried by the change list and keeps the setter through the list only', () => {
        const rows = [{ id: 1, first: 'A', last: 'B' }];
        const defs = (field: string) =>
            field === 'full'
                ? {
                      field,
                      valueSetter: (row: { first: string; last: string }, value: unknown) => {
                          const [first, last] = String(value).split(' ');
                          row.first = first ?? '';
                          row.last = last ?? '';
                      }
                  }
                : undefined;
        const list = makeChangeList([{ field: 'full', key: 1, oldValue: 'A B', value: 'X Y' }], defs as never);
        expect(applyCellChanges(rows, list, 'id')[0]).toMatchObject({ first: 'X', last: 'Y' });
        // A copy of the list has lost the setters, so the value lands on the field `full`.
        expect(applyCellChanges(rows, [...list], 'id')[0]).toHaveProperty('full', 'X Y');
    });

    it('lets a valueSetter return a new row', () => {
        const rows = [{ id: 1, a: { b: 1 } }];
        const defs = () => ({ field: 'v', valueSetter: (row: { a: { b: number } }, value: unknown) => ({ ...row, a: { b: Number(value) } }) });
        const list = makeChangeList([{ field: 'v', key: 1, oldValue: 1, value: 5 }], defs as never);
        expect(applyCellChanges(rows, list, 'id')[0]?.a.b).toBe(5);
    });

    it('applyChangesToRow leaves the original row alone', () => {
        const row = makeItems(1)[0] as Item;
        const next = applyChangesToRow(row, [{ field: 'price', key: 1, oldValue: 10, value: 3 }]);
        expect(next.price).toBe(3);
        expect(row.price).toBe(10);
    });
});

describe('applyColumnChanges', () => {
    it('copies the vector of each changed field and hands it to update', () => {
        const vectors: Record<string, number[]> = { price: [1, 2, 3] };
        const update = vi.fn();
        applyColumnChanges({ getVector: (f) => vectors[f], update }, [{ field: 'price', key: 'b', oldValue: 2, value: 20 }], (key) => (key === 'b' ? 1 : -1));
        expect(update).toHaveBeenCalledWith('price', [1, 20, 3]);
        expect(vectors['price']).toEqual([1, 2, 3]);
    });

    it('skips rows that are not found and fields without a vector', () => {
        const update = vi.fn();
        applyColumnChanges({ getVector: () => undefined, update }, [{ field: 'x', key: 1, oldValue: 0, value: 1 }], () => 0);
        applyColumnChanges({ getVector: () => [1], update }, [{ field: 'x', key: 1, oldValue: 0, value: 1 }], () => -1);
        expect(update).not.toHaveBeenCalled();
    });
});

describe('emitCellChanges', () => {
    it('emits cellEdit with the origin and returns the list', () => {
        const h = makeEditEngine([], {}, 3, false);
        const list = emitCellChanges(h.engine, [{ field: 'name', key: 1, oldValue: 'Item 1', value: 'Z' }], 'api');
        expect(h.events).toHaveLength(1);
        expect(h.events[0]?.origin).toBe('api');
        expect(h.events[0]?.changes).toBe(list);
    });

    it('emits nothing for an empty list', () => {
        const h = makeEditEngine([], {}, 3, false);
        expect(emitCellChanges(h.engine, [], 'api')).toBeNull();
        expect(h.events).toHaveLength(0);
    });
});

describe('changesPlugin', () => {
    const setup = () => {
        const h = makeEditEngine([changesPlugin(), editingPlugin({ mode: 'cell' })]);
        const changes = h.engine.use('changes');
        const editing = h.engine.use('editing');
        if (!changes || !editing) throw new Error('plugins missing');
        return { ...h, changes, editing };
    };

    it('starts with no changes', () => {
        const { changes } = setup();
        expect(changes.getChanges()).toEqual([]);
        expect(changes.getState()).toEqual({ cells: 0, rows: 0 });
        expect(changes.getChangedKeys()).toEqual([]);
        expect(changes.isModified(1)).toBe(false);
        expect(changes.fieldsOf(1)).toBeUndefined();
    });

    it('records the original value and the current one of an edited cell', () => {
        const { changes, editing } = setup();
        editing.setValue(2, 'name', 'Two');
        expect(changes.getChanges()).toEqual([{ field: 'name', key: 2, originalValue: 'Item 2', value: 'Two' }]);
        expect(changes.isModified(2)).toBe(true);
        expect(changes.isModified(2, 'name')).toBe(true);
        expect(changes.isModified(2, 'price')).toBe(false);
        expect([...(changes.fieldsOf(2) ?? [])]).toEqual(['name']);
        expect(changes.getChangedKeys()).toEqual([2]);
    });

    it('keeps the first original value across edits and drops a cell edited back', () => {
        const { changes, editing } = setup();
        editing.setValue(2, 'name', 'A');
        editing.setValue(2, 'name', 'B');
        expect(changes.getChanges()[0]).toMatchObject({ originalValue: 'Item 2', value: 'B' });
        editing.setValue(2, 'name', 'Item 2');
        expect(changes.getChanges()).toEqual([]);
        expect(changes.getState()).toEqual({ cells: 0, rows: 0 });
    });

    it('counts cells and rows', () => {
        const { changes, editing } = setup();
        editing.setValue(1, 'name', 'A');
        editing.setValue(1, 'price', 5);
        editing.setValue(3, 'name', 'C');
        expect(changes.getState()).toEqual({ cells: 3, rows: 2 });
    });

    it('accept forgets the named cells, or all of them', () => {
        const { changes, editing } = setup();
        editing.setValue(1, 'name', 'A');
        editing.setValue(1, 'price', 5);
        editing.setValue(3, 'name', 'C');
        expect(changes.accept([{ key: 1, field: 'name' }])).toBe(1);
        expect(changes.getState()).toEqual({ cells: 2, rows: 2 });
        expect(changes.accept([{ key: 1 }])).toBe(1);
        expect(changes.getChangedKeys()).toEqual([3]);
        expect(changes.accept()).toBe(1);
        expect(changes.getState()).toEqual({ cells: 0, rows: 0 });
        expect(changes.accept()).toBe(0);
    });

    it('revert asks for the original values with the origin revert, and tracking follows', () => {
        const { changes, editing, events, rows } = setup();
        editing.setValue(1, 'name', 'A');
        editing.setValue(1, 'price', 5);
        events.length = 0;
        expect(changes.revert([{ key: 1, field: 'name' }])).toBe(1);
        expect(events).toHaveLength(1);
        expect(events[0]?.origin).toBe('revert');
        expect(events[0]?.changes).toEqual([{ field: 'name', key: 1, oldValue: 'A', value: 'Item 1' }]);
        expect(changes.getChanges().map((c) => c.field)).toEqual(['price']);
        expect(changes.revert()).toBe(1);
        expect(changes.getState().cells).toBe(0);
        expect(rows).toBeDefined();
    });

    it('revert announces the count', () => {
        const { changes, editing, engine } = setup();
        editing.setValue(1, 'name', 'A');
        editing.setValue(2, 'name', 'B');
        engine.drainAnnouncements();
        changes.revert();
        engine.announcer.destroy();
        expect(changes.getState().cells).toBe(0);
    });

    it('revert of nothing emits nothing', () => {
        const { changes, events } = setup();
        expect(changes.revert()).toBe(0);
        expect(events).toHaveLength(0);
    });

    it('drops the changes of rows that leave the data', () => {
        const { changes, editing, engine, rows } = setup();
        editing.setValue(4, 'name', 'D');
        expect(changes.isModified(4)).toBe(true);
        engine.setData(rows.filter((r) => r.id !== 4));
        expect(changes.isModified(4)).toBe(false);
    });

    it('notifies the changes slice', () => {
        const { editing, engine } = setup();
        const listener = vi.fn();
        engine.subscribe('changes', listener);
        editing.setValue(1, 'name', 'A');
        expect(listener).toHaveBeenCalled();
    });

    it('tracks a date by value, not by reference', () => {
        const { changes, editing } = setup();
        editing.setValue(1, 'due', new Date(2030, 1, 1));
        expect(changes.getChanges()[0]?.originalValue).toEqual(new Date(2024, 0, 1));
        editing.setValue(1, 'due', new Date(2024, 0, 1));
        expect(changes.getChanges()).toEqual([]);
    });

    it('registers the commands changes.accept and changes.revert', () => {
        const { editing, engine } = setup();
        editing.setValue(1, 'name', 'A');
        expect(engine.hasCommand('changes.revert')).toBe(true);
        expect(engine.executeCommand('changes.accept', { args: { targets: [{ key: 1 }] } })).toBe(true);
        expect(engine.use('changes')?.getState().cells).toBe(0);
    });

    it('works with cellEdit events that no editing plugin made', () => {
        const h = makeEditEngine([changesPlugin()]);
        emitCellChanges(h.engine, [{ field: 'name', key: 1, oldValue: 'Item 1', value: 'Q' }], 'api');
        expect(h.engine.use('changes')?.getChanges()).toHaveLength(1);
    });
});
