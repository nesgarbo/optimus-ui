import { describe, expect, it, vi } from 'vitest';
import { changesPlugin, emitCellChanges } from './changes';
import { editingPlugin } from './editing';
import { DataGridHistory, describeUndoConflict, historyPlugin, mergeChanges } from './history';
import { makeEditEngine } from './testing-edit';

/** Somebody else changes a row: the application's data and the grid's data both move. */
const external = (h: ReturnType<typeof setup>, id: number, patch: Record<string, unknown>) => {
    h.rows = h.rows.map((r) => (r.id === id ? { ...r, ...patch } : r));
    h.engine.setData(h.rows);
};

const setup = (history = {}, count = 10) => {
    const h = makeEditEngine([editingPlugin({ mode: 'cell' }), historyPlugin(history), changesPlugin()], {}, count);
    const editing = h.engine.use('editing')!;
    const hist = h.engine.use('history')!;
    return Object.assign(h, { editing, hist });
};

describe('history: undo and redo', () => {
    it('starts empty', () => {
        const { hist } = setup();
        expect(hist.canUndo()).toBe(false);
        expect(hist.canRedo()).toBe(false);
        expect(hist.getState()).toEqual({ redo: 0, undo: 0 });
        expect(hist.undo()).toBe(false);
        expect(hist.redo()).toBe(false);
    });

    it('records an edit and undoes it with the origin undo', () => {
        const h = setup();
        h.editing.setValue(2, 'name', 'New');
        expect(h.hist.getState()).toEqual({ redo: 0, undo: 1 });
        h.events.length = 0;
        expect(h.hist.undo()).toBe(true);
        expect(h.events).toHaveLength(1);
        expect(h.events[0]).toEqual({ changes: [{ field: 'name', key: 2, oldValue: 'New', value: 'Item 2' }], origin: 'undo' });
        expect(h.rows.find((r) => r.id === 2)?.name).toBe('Item 2');
        expect(h.hist.getState()).toEqual({ redo: 1, undo: 0 });
    });

    it('redo puts the change back with the origin redo', () => {
        const h = setup();
        h.editing.setValue(2, 'name', 'New');
        h.hist.undo();
        h.events.length = 0;
        expect(h.hist.redo()).toBe(true);
        expect(h.events[0]?.origin).toBe('redo');
        expect(h.events[0]?.changes[0]).toMatchObject({ oldValue: 'Item 2', value: 'New' });
        expect(h.rows.find((r) => r.id === 2)?.name).toBe('New');
        expect(h.hist.getState()).toEqual({ redo: 0, undo: 1 });
    });

    it('a new edit clears the redo stack', () => {
        const h = setup();
        h.editing.setValue(2, 'name', 'A');
        h.hist.undo();
        expect(h.hist.canRedo()).toBe(true);
        h.editing.setValue(3, 'name', 'B');
        expect(h.hist.canRedo()).toBe(false);
    });

    it('does not record its own undo and redo', () => {
        const h = setup();
        h.editing.setValue(2, 'name', 'A');
        h.hist.undo();
        h.hist.redo();
        expect(h.hist.getState()).toEqual({ redo: 0, undo: 1 });
    });

    it('undoes steps in reverse order', () => {
        const h = setup();
        h.editing.setValue(2, 'name', 'A');
        h.editing.setValue(2, 'name', 'B');
        h.hist.undo();
        expect(h.rows.find((r) => r.id === 2)?.name).toBe('A');
        h.hist.undo();
        expect(h.rows.find((r) => r.id === 2)?.name).toBe('Item 2');
    });

    it('a paste is one step', () => {
        const h = setup();
        h.editing.paste({ field: 'name', key: 1 }, [
            ['a', '1'],
            ['b', '2'],
            ['c', '3']
        ]);
        expect(h.hist.getState().undo).toBe(1);
        h.hist.undo();
        expect(h.rows.slice(0, 3).map((r) => r.name)).toEqual(['Item 1', 'Item 2', 'Item 3']);
        expect(h.rows.slice(0, 3).map((r) => r.price)).toEqual([10, 11, 12]);
    });

    it('a row save is one step', () => {
        const h = setup();
        h.editing.configure({ mode: 'row' });
        h.editing.startEdit(2, 'name');
        h.editing.setDraft('name', 'A', 2);
        h.editing.setDraftText('price', '77', 2);
        h.editing.commitEdit(undefined, 2);
        expect(h.hist.getState().undo).toBe(1);
        h.hist.undo();
        expect(h.rows.find((r) => r.id === 2)).toMatchObject({ name: 'Item 2', price: 11 });
    });

    it('records fill, replace, api and revert changes too', () => {
        const h = setup();
        h.editing.fill({ field: 'name', key: 1 }, [{ field: 'name', key: 2 }]);
        emitCellChanges(h.engine, [{ field: 'name', key: 3, oldValue: 'Item 3', value: 'R' }], 'replace');
        h.editing.setValue(4, 'name', 'api');
        expect(h.hist.getState().undo).toBe(3);
        h.engine.use('changes')?.revert([{ key: 4 }]);
        expect(h.hist.getState().undo).toBe(4);
    });

    it('does not record a change list that changes nothing', () => {
        const h = setup();
        emitCellChanges(h.engine, [{ field: 'name', key: 3, oldValue: 'x', value: 'x' }], 'api');
        expect(h.hist.getState().undo).toBe(0);
    });

    it('announces undone and redone', () => {
        const h = setup();
        const spoken: string[] = [];
        h.engine.events.on('announcement', (a) => spoken.push(a.text));
        h.editing.setValue(2, 'name', 'A');
        h.hist.undo();
        h.hist.redo();
        expect(spoken).toContain('Undid the last change');
        expect(spoken).toContain('Redid the last change');
    });

    it('clear forgets every step', () => {
        const h = setup();
        h.editing.setValue(2, 'name', 'A');
        h.hist.undo();
        h.hist.clear();
        expect(h.hist.getState()).toEqual({ redo: 0, undo: 0 });
    });

    it('the keys Mod+Z and Mod+Shift+Z run the history commands', () => {
        const h = setup();
        h.editing.setValue(2, 'name', 'A');
        h.engine.focusCell(1, 'name');
        const key = { altKey: false, ctrlKey: true, key: 'z', metaKey: false, shiftKey: false };
        expect(h.engine.handleKey({ ...key, ctrlKey: !h.engine.options.mac, metaKey: h.engine.options.mac })).toMatchObject({ command: 'history.undo', handled: true });
        expect(h.engine.handleKey({ ...key, ctrlKey: !h.engine.options.mac, metaKey: h.engine.options.mac, shiftKey: true })).toMatchObject({ command: 'history.redo', handled: true });
        expect(h.engine.handleKey({ ...key, ctrlKey: !h.engine.options.mac, metaKey: h.engine.options.mac, key: 'y' })).toMatchObject({ command: 'history.redo' });
    });

    it('registers the commands history.undo and history.redo', () => {
        const h = setup();
        h.editing.setValue(2, 'name', 'A');
        expect(h.engine.executeCommand('history.undo')).toBe(true);
        expect(h.engine.executeCommand('history.redo')).toBe(true);
        expect(h.engine.executeCommand('history.redo')).toBe(false);
    });

    it('notifies the history slice', () => {
        const h = setup();
        const listener = vi.fn();
        h.engine.subscribe('history', listener);
        h.editing.setValue(2, 'name', 'A');
        expect(listener).toHaveBeenCalled();
    });
});

describe('history: limits', () => {
    it('historyLimit keeps the newest transactions', () => {
        const h = setup({ historyLimit: 3 });
        for (let i = 1; i <= 5; i++) h.editing.setValue(i, 'name', `N${i}`);
        expect(h.hist.getState().undo).toBe(3);
        h.hist.undo();
        h.hist.undo();
        h.hist.undo();
        expect(h.hist.undo()).toBe(false);
        expect(h.rows.map((r) => r.name).slice(0, 5)).toEqual(['N1', 'N2', 'Item 3', 'Item 4', 'Item 5']);
    });

    it('the default limit is 100', () => {
        const h = setup({}, 120);
        for (let i = 1; i <= 105; i++) h.editing.setValue(i, 'name', `N${i}`);
        expect(h.hist.getState().undo).toBe(100);
    });

    it('cellLimit drops the oldest steps but keeps the newest one', () => {
        const h = setup({ cellLimit: 5 });
        h.editing.setValue(1, 'name', 'a');
        h.editing.paste({ field: 'name', key: 2 }, [['b'], ['c'], ['d']]);
        h.editing.paste({ field: 'name', key: 5 }, [['e'], ['f'], ['g'], ['h'], ['i'], ['j']]);
        expect(h.hist.getState().undo).toBe(1);
    });

    it('configure changes the limits later', () => {
        const h = setup();
        for (let i = 1; i <= 5; i++) h.editing.setValue(i, 'name', `N${i}`);
        h.hist.configure({ historyLimit: 2 });
        expect(h.hist.getState().undo).toBe(2);
    });
});

describe('history: conflicts', () => {
    it('skip leaves a cell that changed after the step and undoes the rest', () => {
        const h = setup();
        h.editing.paste({ field: 'name', key: 1 }, [['a'], ['b']]);
        // Somebody else changes row 2 after the paste.
        external(h, 2, { name: 'Other' });
        h.hist.undo();
        expect(h.rows[0]?.name).toBe('Item 1');
        expect(h.rows[1]?.name).toBe('Other');
    });

    it('skip tells the listeners and announces undoConflict', () => {
        const onConflict = vi.fn();
        const h = setup({ onConflict });
        const spoken: string[] = [];
        h.engine.events.on('announcement', (a) => spoken.push(a.text));
        h.editing.setValue(2, 'name', 'a');
        external(h, 2, { name: 'Other' });
        expect(h.hist.undo()).toBe(false);
        expect(onConflict).toHaveBeenCalledWith([{ field: 'name', key: 2, oldValue: 'Item 2', value: 'a' }], 'undo');
        expect(spoken).toContain('1 cell was left as it is, it changed since');
    });

    it('overwrite writes the old value over the newer one', () => {
        const h = setup({ conflicts: 'overwrite' });
        h.editing.setValue(2, 'name', 'a');
        external(h, 2, { name: 'Other' });
        expect(h.hist.undo()).toBe(true);
        expect(h.rows[1]?.name).toBe('Item 2');
        expect(h.events.at(-1)?.changes[0]).toMatchObject({ oldValue: 'Other', value: 'Item 2' });
    });

    it('onConflict can be added after creation and removed', () => {
        const h = setup();
        const listener = vi.fn();
        const stop = h.hist.onConflict(listener);
        h.editing.setValue(2, 'name', 'a');
        external(h, 2, { name: 'Other' });
        h.hist.undo();
        expect(listener).toHaveBeenCalledTimes(1);
        stop();
        h.editing.setValue(3, 'name', 'a');
        external(h, 3, { name: 'Other' });
        h.hist.undo();
        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('a row that left the data is a conflict', () => {
        const h = setup();
        h.editing.setValue(2, 'name', 'a');
        h.rows = h.rows.filter((r) => r.id !== 2);
        h.engine.setData(h.rows);
        expect(h.hist.undo()).toBe(false);
    });

    it('null and an empty text count as the same value', () => {
        const h = setup();
        h.editing.setValue(2, 'note', null);
        external(h, 2, { note: '' });
        expect(h.hist.undo()).toBe(true);
    });
});

describe('history: group and shared history', () => {
    it('group records the changes of several edits as one step', () => {
        const h = setup();
        h.hist.group(() => {
            h.editing.setValue(1, 'name', 'a');
            h.editing.setValue(2, 'name', 'b');
            h.editing.setValue(1, 'name', 'c');
        });
        expect(h.hist.getState().undo).toBe(1);
        h.hist.undo();
        expect(h.rows.slice(0, 2).map((r) => r.name)).toEqual(['Item 1', 'Item 2']);
    });

    it('group returns what the function returns and nests', () => {
        const h = setup();
        const value = h.hist.group(() => h.hist.group(() => 42));
        expect(value).toBe(42);
    });

    it('a group that changes nothing records nothing', () => {
        const h = setup();
        h.hist.group(() => h.editing.setValue(1, 'name', 'Item 1'));
        expect(h.hist.getState().undo).toBe(0);
    });

    it('two grids share a history and undo each other in order', () => {
        const shared = new DataGridHistory();
        const a = makeEditEngine([editingPlugin({ mode: 'cell' }), historyPlugin({ history: shared })]);
        const b = makeEditEngine([editingPlugin({ mode: 'cell' }), historyPlugin({ history: shared })]);
        a.engine.use('editing')?.setValue(1, 'name', 'A');
        b.engine.use('editing')?.setValue(1, 'name', 'B');
        expect(shared.state).toEqual({ redo: 0, undo: 2 });
        a.engine.use('history')?.undo();
        expect(b.rows[0]?.name).toBe('Item 1');
        expect(a.rows[0]?.name).toBe('A');
        shared.undo();
        expect(a.rows[0]?.name).toBe('Item 1');
    });

    it('destroying a grid forgets its steps in a shared history', () => {
        const shared = new DataGridHistory();
        const a = makeEditEngine([editingPlugin({ mode: 'cell' }), historyPlugin({ history: shared })]);
        a.engine.use('editing')?.setValue(1, 'name', 'A');
        a.engine.destroy();
        expect(shared.state.undo).toBe(0);
    });

    it('configure can hand the plugin a shared history', () => {
        const shared = new DataGridHistory();
        const h = setup();
        h.editing.setValue(1, 'name', 'x');
        h.hist.configure({ history: shared } as never);
        expect(h.hist.getState().undo).toBe(0);
        h.editing.setValue(2, 'name', 'y');
        expect(shared.state.undo).toBe(1);
    });

    it('a shared history notifies its subscribers', () => {
        const shared = new DataGridHistory();
        const listener = vi.fn();
        const stop = shared.subscribe(listener);
        shared.push({ redo: () => undefined, undo: () => undefined });
        shared.undo();
        expect(listener).toHaveBeenCalledTimes(2);
        stop();
        shared.redo();
        expect(listener).toHaveBeenCalledTimes(2);
    });

    it('DataGridHistory ignores a push while an undo runs', () => {
        const shared = new DataGridHistory();
        shared.push({ redo: () => undefined, undo: () => shared.push({ redo: () => undefined, undo: () => undefined }) });
        shared.undo();
        expect(shared.state).toEqual({ redo: 1, undo: 0 });
    });

    it('an entry that returns false does not move to the redo stack', () => {
        const shared = new DataGridHistory();
        shared.push({ redo: () => undefined, undo: () => false });
        expect(shared.undo()).toBe(false);
        expect(shared.state).toEqual({ redo: 0, undo: 0 });
    });
});

describe('mergeChanges', () => {
    it('keeps the first old value and the last value of a cell', () => {
        expect(mergeChanges([[{ field: 'a', key: 1, oldValue: 1, value: 2 }], [{ field: 'a', key: 1, oldValue: 2, value: 3 }]])).toEqual([{ field: 'a', key: 1, oldValue: 1, value: 3 }]);
    });

    it('drops a cell that ends where it began', () => {
        expect(mergeChanges([[{ field: 'a', key: 1, oldValue: 1, value: 2 }], [{ field: 'a', key: 1, oldValue: 2, value: 1 }]])).toEqual([]);
    });

    it('tells a number key from a string key', () => {
        expect(
            mergeChanges([
                [
                    { field: 'a', key: 1, oldValue: 1, value: 2 },
                    { field: 'a', key: '1', oldValue: 1, value: 3 }
                ]
            ])
        ).toHaveLength(2);
    });
});

describe('describeUndoConflict', () => {
    it('says how many cells were left as they are', () => {
        const labels = { undoConflict: { one: '{count} cell was left as it is', other: '{count} cells were left as they are' } } as never;
        expect(describeUndoConflict(labels, 1)).toBe('1 cell was left as it is');
        expect(describeUndoConflict(labels, 3)).toBe('3 cells were left as they are');
    });
});
