import { describe, expect, it, vi } from 'vitest';
import { editingPlugin } from './editing';
import { rowCommandsPlugin } from './row-commands';
import { createSelection } from './selection';
import { makeEditEngine, type Item } from './testing-edit';

const setup = (extra: Parameters<typeof makeEditEngine>[0] = [], options: Parameters<typeof makeEditEngine>[1] = {}) => {
    const h = makeEditEngine([rowCommandsPlugin(), ...extra], options, 6, false);
    const added = vi.fn();
    const removed = vi.fn();
    h.engine.events.on('rowsAdd', added);
    h.engine.events.on('rowsRemove', removed);
    return Object.assign(h, { added, api: h.engine.use('rowCommands')!, removed });
};
const key = (altKey = false) => ({ altKey, ctrlKey: false, metaKey: false, shiftKey: false });

describe('rowCommandsPlugin: insert', () => {
    it('adds an empty row after the row of the key and emits rowsAdd with the new array', () => {
        const h = setup();
        expect(h.api.insertRow('after', 2)).toBe(true);
        const event = h.added.mock.calls[0]?.[0];
        expect(event).toMatchObject({ index: 2, origin: 'insert', rows: [{}] });
        expect(event.value).toHaveLength(7);
        expect(event.value[2]).toEqual({});
        expect(h.rows).toHaveLength(6);
    });

    it('adds before a row and at the ends when no row is given', () => {
        const h = setup();
        h.api.insertRow('before', 3);
        expect(h.added.mock.calls[0]?.[0].index).toBe(2);
        h.api.insertRow('after');
        expect(h.added.mock.calls[1]?.[0].index).toBe(6);
        h.api.insertRow('before');
        expect(h.added.mock.calls[2]?.[0].index).toBe(0);
    });

    it('uses the active cell row when no key is given', () => {
        const h = setup();
        h.engine.focusCell(4, 'name');
        h.api.insertRow();
        expect(h.added.mock.calls[0]?.[0].index).toBe(4);
    });

    it('makes the row with newRow from the root options', () => {
        const newRow = vi.fn((source: Item | null) => ({ ...(source as Item), id: 100, name: 'new' }));
        const h = setup([], { newRow });
        h.api.insertRow('after', 2);
        expect(newRow).toHaveBeenCalledWith(expect.objectContaining({ id: 2 }));
        expect(h.added.mock.calls[0]?.[0].rows[0]).toMatchObject({ id: 100, name: 'new' });
    });

    it('setNewRow wins over the root option', () => {
        const h = setup([], { newRow: () => ({ id: 1 }) as Item });
        h.api.setNewRow(() => ({ id: 55 }));
        h.api.insertRow('after', 1);
        expect(h.added.mock.calls[0]?.[0].rows[0]).toEqual({ id: 55 });
        h.api.setNewRow(undefined);
        h.api.insertRow('after', 1);
        expect(h.added.mock.calls[1]?.[0].rows[0]).toEqual({ id: 1 });
    });

    it('announces the inserted row', () => {
        const h = setup();
        const spoken: string[] = [];
        h.engine.events.on('announcement', (a) => spoken.push(a.text));
        h.api.insertRow('after', 2);
        expect(spoken).toContain('Inserted row 3');
    });

    it('with edit opens the first editable cell of the new row once the data holds it', () => {
        const h = setup([editingPlugin({ mode: 'cell' })], { newRow: () => ({ id: 100, name: '' }) as Item });
        h.engine.events.on('rowsAdd', (event) => h.engine.setData(event.value as Item[]));
        h.api.insertRow('after', 2, undefined, { edit: true });
        expect(h.engine.use('editing')?.getEditing()).toMatchObject({ field: 'name', key: 100 });
    });

    it('without edit the new row is not opened', () => {
        const h = setup([editingPlugin({ mode: 'cell' })], { newRow: () => ({ id: 100, name: '' }) as Item });
        h.engine.events.on('rowsAdd', (event) => h.engine.setData(event.value as Item[]));
        h.api.insertRow('after', 2);
        expect(h.engine.use('editing')?.getEditing()).toBeNull();
    });

    it('passes the original event', () => {
        const h = setup();
        const originalEvent = {} as Event;
        h.api.insertRow('after', 1, originalEvent);
        expect(h.added.mock.calls[0]?.[0].originalEvent).toBe(originalEvent);
    });
});

describe('rowCommandsPlugin: duplicate and remove', () => {
    it('duplicates the given rows after the last one with a copy', () => {
        const h = setup();
        expect(h.api.duplicateRows([2, 4])).toBe(true);
        const event = h.added.mock.calls[0]?.[0];
        expect(event.origin).toBe('duplicate');
        expect(event.index).toBe(4);
        expect(event.rows).toHaveLength(2);
        expect(event.rows[0]).toEqual(h.rows[1]);
        expect(event.rows[0]).not.toBe(h.rows[1]);
        expect(event.value).toHaveLength(8);
    });

    it('duplicates the selected rows when none are given', () => {
        const h = setup();
        h.engine.setSelection(createSelection({ keys: [1, 3] }));
        h.api.duplicateRows();
        expect(h.added.mock.calls[0]?.[0].rows).toHaveLength(2);
    });

    it('duplicate with newRow gets the source row', () => {
        const newRow = vi.fn((source: Item | null) => ({ ...(source as Item), id: (source as Item).id + 100 }));
        const h = setup([], { newRow });
        h.api.duplicateRows([2]);
        expect(h.added.mock.calls[0]?.[0].rows[0]).toMatchObject({ id: 102 });
    });

    it('nothing to duplicate gives false', () => {
        const h = setup();
        expect(h.api.duplicateRows([99])).toBe(false);
        expect(h.added).not.toHaveBeenCalled();
    });

    it('removes rows and emits rowsRemove with the new array', () => {
        const h = setup();
        expect(h.api.removeRows([2, 3])).toBe(true);
        const event = h.removed.mock.calls[0]?.[0];
        expect(event.keys).toEqual([2, 3]);
        expect(event.rows).toHaveLength(2);
        expect(event.value.map((r: Item) => r.id)).toEqual([1, 4, 5, 6]);
    });

    it('removes the selected rows, or the active row, when no keys are given', () => {
        const h = setup();
        h.engine.setSelection(createSelection({ keys: [5] }));
        h.api.removeRows();
        expect(h.removed.mock.calls[0]?.[0].keys).toEqual([5]);
        h.engine.setSelection(createSelection());
        h.engine.focusCell(2, 'name');
        h.api.removeRows();
        expect(h.removed.mock.calls[1]?.[0].keys).toEqual([2]);
    });

    it('keys that are not in the data remove nothing', () => {
        const h = setup();
        expect(h.api.removeRows([99])).toBe(false);
    });

    it('never changes the data it was given', () => {
        const h = setup();
        const before = [...h.rows];
        h.api.removeRows([1]);
        h.api.insertRow('after', 1);
        h.api.duplicateRows([1]);
        expect(h.rows).toEqual(before);
    });
});

describe('rowCommandsPlugin: keys and commands', () => {
    it('Insert adds a row below the active cell', () => {
        const h = setup();
        h.engine.focusCell(2, 'name');
        expect(h.engine.handleKey({ ...key(), key: 'Insert' })).toMatchObject({ command: 'rowCommands.insert', handled: true });
        expect(h.added.mock.calls[0]?.[0].index).toBe(2);
    });

    it('Delete removes the selected rows when no editing plugin is there', () => {
        const h = setup();
        h.engine.setSelection(createSelection({ keys: [2] }));
        h.engine.focusCell(2, 'name');
        expect(h.engine.handleKey({ ...key(), key: 'Delete' }).handled).toBe(true);
        expect(h.removed).toHaveBeenCalledTimes(1);
    });

    it('with an editing plugin Delete clears the cells first and removes rows when nothing cleared', () => {
        const h = setup([editingPlugin({ mode: 'cell' })]);
        h.engine.setSelection({ ...createSelection(), ranges: [{ end: { field: 'name', rowKey: 2 }, start: { field: 'name', rowKey: 2 } }] });
        h.engine.focusCell(2, 'name');
        h.engine.handleKey({ ...key(), key: 'Delete' });
        expect(h.events).toHaveLength(1);
        expect(h.removed).not.toHaveBeenCalled();
        // The id column is read only: nothing is cleared, so the key falls through to the row removal.
        h.engine.setSelection({ ...createSelection({ keys: [3] }), ranges: [{ end: { field: 'id', rowKey: 3 }, start: { field: 'id', rowKey: 3 } }] });
        h.engine.focusCell(3, 'id');
        h.engine.handleKey({ ...key(), key: 'Delete' });
        expect(h.removed).toHaveBeenCalledTimes(1);
    });

    it('the plugins list does not report a key clash', () => {
        const reportError = vi.fn();
        makeEditEngine([rowCommandsPlugin(), editingPlugin({ mode: 'cell' })], { reportError });
        expect(reportError).not.toHaveBeenCalled();
    });

    it('executeCommand runs the commands with arguments', () => {
        const h = setup();
        expect(h.engine.executeCommand('rowCommands.insert', { args: { key: 2, position: 'before', edit: false } })).toBe(true);
        expect(h.added.mock.calls[0]?.[0].index).toBe(1);
        expect(h.engine.executeCommand('rowCommands.remove', { args: { keys: [1] } })).toBe(true);
        expect(h.engine.executeCommand('rowCommands.duplicate', { args: { keys: [1] } })).toBe(true);
    });

    it('lists the commands with typed argument texts', () => {
        const h = setup();
        const insert = h.engine.listCommands().find((c) => c.id === 'rowCommands.insert');
        expect(insert?.args).toHaveProperty('position?');
        expect(insert?.args).toHaveProperty('edit?');
    });
});
