import { describe, expect, it, vi } from 'vitest';
import { editingPlugin } from './editing';
import { makeEditEngine, type Item } from './testing-edit';
import { createSelection } from './selection';
import type { DataGridEditEvent } from '@openng/optimus-ui/types/datagrid';

const cellMode = (options = {}, apply = true) => {
    const h = makeEditEngine([editingPlugin({ mode: 'cell', ...options })], {}, 10, apply);
    const editing = h.engine.use('editing');
    if (!editing) throw new Error('no editing');
    return Object.assign(h, { editing });
};
const rowMode = (options = {}) => cellMode({ mode: 'row', ...options });

describe('editing: what is editable', () => {
    it('no editor opens without a mode, but an editable column can still be written (fill, paste)', () => {
        const h = makeEditEngine([editingPlugin()]);
        const editing = h.engine.use('editing');
        expect(editing?.isEditable('name')).toBe(true);
        expect(editing?.isEditable('id')).toBe(false);
        expect(editing?.startEdit(1, 'name')).toBe(false);
        expect(editing?.opensOn('click')).toBe(false);
        expect(editing?.setValues([{ field: 'name', key: 1, value: 'Z' }], 'fill')).toMatchObject({ applied: 1, skipped: 0 });
    });

    it('a column is editable when it says so', () => {
        const { editing } = cellMode();
        expect(editing.isEditable('name')).toBe(true);
        expect(editing.isEditable('id')).toBe(false);
        expect(editing.isEditable('nope')).toBe(false);
    });

    it('cellEditable locks single cells by row', () => {
        const { editing } = cellMode({ cellEditable: (row: Item) => row.id !== 2 });
        expect(editing.isEditable('name', 1)).toBe(true);
        expect(editing.isEditable('name', 2)).toBe(false);
        expect(editing.isEditable('name')).toBe(true);
        expect(editing.startEdit(2, 'name')).toBe(false);
    });

    it('a key with no row behind it is read only', () => {
        const { editing } = cellMode();
        expect(editing.isEditable('name', 999)).toBe(false);
        expect(editing.startEdit(999, 'name')).toBe(false);
    });

    it('a cellEditable that throws makes the cell read only and reports once', () => {
        const reportError = vi.fn();
        const h = makeEditEngine(
            [
                editingPlugin({
                    cellEditable: () => {
                        throw new Error('x');
                    },
                    mode: 'cell'
                })
            ],
            { reportError }
        );
        expect(h.engine.use('editing')?.isEditable('name', 1)).toBe(false);
        expect(h.engine.use('editing')?.isEditable('name', 2)).toBe(false);
        expect(reportError).toHaveBeenCalledTimes(1);
    });

    it('configure changes the mode and the rules later', () => {
        const { editing } = cellMode();
        editing.configure({ mode: undefined });
        expect(editing.startEdit(1, 'name')).toBe(false);
        editing.configure({ mode: 'row', cellEditable: () => false });
        expect(editing.isEditable('name', 1)).toBe(false);
    });

    it('a factory option is overridden by the pair options', () => {
        const h = makeEditEngine([[editingPlugin({ mode: 'cell' }), { mode: 'row' }] as never]);
        expect(h.engine.use('editing')?.getOptions().mode).toBe('row');
    });

    it('opensOn follows editTrigger', () => {
        const { editing } = cellMode();
        expect(editing.opensOn('click')).toBe(true);
        expect(editing.opensOn('dblclick')).toBe(false);
        expect(editing.opensOn('key')).toBe(true);
        editing.configure({ trigger: 'dblclick' });
        expect(editing.opensOn('click')).toBe(false);
        expect(editing.opensOn('dblclick')).toBe(true);
        editing.configure({ trigger: 'key' });
        expect(editing.opensOn('click')).toBe(false);
        expect(editing.opensOn('key')).toBe(true);
    });

    it('the editor of a column follows its data type', () => {
        const { editing } = cellMode();
        expect(editing.getEditorKind('name')).toBe('text');
        expect(editing.getEditorKind('price')).toBe('number');
        expect(editing.getEditorKind('active')).toBe('checkbox');
        expect(editing.getEditorKind('due')).toBe('date');
    });
});

describe('editing: a cell edit', () => {
    it('opens a cell, emits cellEditInit and sets the editing state', () => {
        const { editing, engine } = cellMode();
        const init = vi.fn();
        engine.events.on('cellEditInit', init);
        expect(editing.startEdit(3, 'name')).toBe(true);
        expect(init).toHaveBeenCalledWith({ field: 'name', key: 3, rowIndex: 2 });
        expect(editing.getEditing()).toMatchObject({ field: 'name', key: 3, mode: 'cell', typed: false });
        expect(editing.isEditing(3)).toBe(true);
        expect(editing.isEditing(4)).toBe(false);
    });

    it('passes the original event to cellEditInit', () => {
        const { editing, engine } = cellMode();
        const init = vi.fn();
        engine.events.on('cellEditInit', init);
        const originalEvent = {} as Event;
        editing.startEdit(1, 'name', { originalEvent });
        expect(init.mock.calls[0]?.[0].originalEvent).toBe(originalEvent);
    });

    it('typing opens with the typed text as the draft', () => {
        const { editing } = cellMode();
        editing.startEdit(1, 'name', { text: 'x' });
        expect(editing.getEditing()).toMatchObject({ text: 'x', typed: true });
        expect(editing.getDraft('name')).toBe('x');
    });

    it('commits a draft as one cellEdit with the origin edit', () => {
        const { editing, events } = cellMode();
        editing.startEdit(2, 'name');
        editing.setDraft('name', 'Renamed');
        expect(editing.commitEdit()).toBe(true);
        expect(events).toHaveLength(1);
        expect(events[0]).toEqual({ changes: [{ field: 'name', key: 2, oldValue: 'Item 2', value: 'Renamed' }], origin: 'edit' });
        expect(editing.getEditing()).toBeNull();
        expect(editing.isEditing(2)).toBe(false);
    });

    it('commitEdit(value) commits that value instead of the draft', () => {
        const { editing, events } = cellMode();
        editing.startEdit(2, 'name');
        editing.setDraft('name', 'draft');
        expect(editing.commitEdit('given')).toBe(true);
        expect(events[0]?.changes[0]?.value).toBe('given');
    });

    it('commit with no draft closes without a change but still completes', () => {
        const { editing, events, engine } = cellMode();
        const complete = vi.fn();
        engine.events.on('cellEditComplete', complete);
        editing.startEdit(2, 'name');
        expect(editing.commitEdit()).toBe(true);
        expect(events).toHaveLength(0);
        expect(complete).toHaveBeenCalledTimes(1);
        expect(complete.mock.calls[0]?.[0].changes).toEqual([]);
    });

    it('a draft equal to the value makes no change', () => {
        const { editing, events } = cellMode();
        editing.startEdit(2, 'name');
        editing.setDraft('name', 'Item 2');
        editing.commitEdit();
        expect(events).toHaveLength(0);
    });

    it('cellEditComplete carries the row, the new row and the values', () => {
        const h = cellMode();
        const { editing, engine } = h;
        const complete = vi.fn();
        engine.events.on('cellEditComplete', complete);
        editing.startEdit(2, 'price');
        editing.setDraftText('price', '55');
        editing.commitEdit();
        const event = complete.mock.calls[0]?.[0];
        expect(event).toMatchObject({ field: 'price', key: 2, newValue: 55, rowIndex: 1, type: 'outside', value: 11 });
        expect(event.rowData).toMatchObject({ id: 2, price: 11 });
        expect(event.newRowData).toMatchObject({ id: 2, price: 55 });
        expect(event.changes).toHaveLength(1);
        expect(h.rows.find((r) => r.id === 2)?.price).toBe(55);
    });

    it('preventDefault in cellEditComplete keeps the cell open with what was typed', () => {
        const { editing, engine, events } = cellMode();
        engine.events.on('cellEditComplete', (event) => event.preventDefault());
        editing.startEdit(2, 'price');
        editing.setDraftText('price', '0');
        expect(editing.commitEdit()).toBe(false);
        expect(events).toHaveLength(0);
        expect(editing.getEditing()).not.toBeNull();
        expect(editing.getDraft('price')).toBe(0);
    });

    it('cancel closes without writing and emits cellEditCancel with type escape', () => {
        const { editing, engine, events } = cellMode();
        const cancel = vi.fn();
        engine.events.on('cellEditCancel', cancel);
        editing.startEdit(2, 'name');
        editing.setDraft('name', 'nope');
        editing.cancelEdit();
        expect(events).toHaveLength(0);
        expect(cancel).toHaveBeenCalledTimes(1);
        expect(cancel.mock.calls[0]?.[0]).toMatchObject({ field: 'name', key: 2, type: 'escape' });
        expect(editing.getEditing()).toBeNull();
    });

    it('cancel and commit with nothing open do nothing', () => {
        const { editing, engine } = cellMode();
        const cancel = vi.fn();
        engine.events.on('cellEditCancel', cancel);
        editing.cancelEdit();
        expect(editing.commitEdit()).toBe(false);
        expect(cancel).not.toHaveBeenCalled();
    });

    it('commitEdit and cancelEdit for another key leave the open edit alone', () => {
        const { editing } = cellMode();
        editing.startEdit(2, 'name');
        expect(editing.commitEdit(undefined, 5)).toBe(false);
        editing.cancelEdit(5);
        expect(editing.getEditing()).not.toBeNull();
    });

    it('opening another cell commits the open one', () => {
        const { editing, events } = cellMode();
        editing.startEdit(2, 'name');
        editing.setDraft('name', 'A');
        expect(editing.startEdit(3, 'name')).toBe(true);
        expect(events).toHaveLength(1);
        expect(events[0]?.changes[0]).toMatchObject({ key: 2, value: 'A' });
        expect(editing.getEditing()).toMatchObject({ key: 3 });
    });

    it('opening another cell while the open one is invalid keeps the first open', () => {
        const { editing } = cellMode();
        editing.startEdit(2, 'price');
        editing.setDraftText('price', 'abc');
        expect(editing.startEdit(3, 'price')).toBe(false);
        expect(editing.getEditing()).toMatchObject({ key: 2 });
    });

    it('opening the same cell again is a no-op that keeps the draft', () => {
        const { editing, engine } = cellMode();
        const init = vi.fn();
        engine.events.on('cellEditInit', init);
        editing.startEdit(2, 'name');
        editing.setDraft('name', 'A');
        expect(editing.startEdit(2, 'name')).toBe(true);
        expect(init).toHaveBeenCalledTimes(1);
        expect(editing.getDraft('name')).toBe('A');
    });

    it('announces the edit', () => {
        const { editing, engine } = cellMode();
        const spoken: string[] = [];
        engine.events.on('announcement', (a) => spoken.push(a.text));
        editing.startEdit(2, 'name');
        editing.setDraft('name', 'A');
        editing.commitEdit();
        // The row number is the one of `aria-rowindex`: the header row counts, as in the original (key 2 is the second data row).
        expect(spoken).toContain('Edited name, row 3');
    });

    it('notifies subscribers of start, commit and cancel', () => {
        const { editing } = cellMode();
        const seen: string[] = [];
        const stop = editing.subscribe((event: DataGridEditEvent) => seen.push(event.type));
        editing.startEdit(1, 'name');
        editing.setDraft('name', 'x');
        editing.commitEdit();
        editing.startEdit(1, 'name');
        editing.cancelEdit();
        stop();
        editing.startEdit(1, 'name');
        expect(seen).toEqual(['start', 'commit', 'start', 'cancel']);
    });

    it('the editing slice notifies the parts', () => {
        const { editing, engine } = cellMode();
        const listener = vi.fn();
        engine.subscribe('editing', listener);
        editing.startEdit(1, 'name');
        expect(listener).toHaveBeenCalled();
    });
});

describe('editing: commitEditWith', () => {
    it('says what ended the edit in cellEditComplete', () => {
        const { editing, engine } = cellMode();
        const complete = vi.fn();
        engine.events.on('cellEditComplete', complete);
        editing.startEdit(1, 'name');
        editing.setDraft('name', 'a');
        expect(editing.commitEditWith({ type: 'enter' })).toBe(true);
        editing.startEdit(2, 'name');
        editing.setDraft('name', 'b');
        editing.commitEditWith({ originalEvent: {} as Event, type: 'tab' });
        editing.startEdit(3, 'name');
        editing.setDraft('name', 'c');
        editing.commitEditWith({});
        expect(complete.mock.calls.map((c) => c[0].type)).toEqual(['enter', 'tab', 'outside']);
        expect(complete.mock.calls[1]?.[0].originalEvent).toBeDefined();
    });

    it('takes the value and the range of a Ctrl+Enter', () => {
        const { editing, events } = cellMode();
        editing.startEdit(2, 'name');
        editing.commitEditWith({
            fill: [
                { field: 'name', key: 2 },
                { field: 'name', key: 3 }
            ],
            key: 2,
            type: 'enter',
            value: 'S'
        });
        expect(events[0]?.changes.map((c) => c.key)).toEqual([2, 3]);
    });

    it('returns a promise while an asynchronous validator answers', async () => {
        const { editing, events } = cellMode({ validate: () => Promise.resolve(null) });
        editing.startEdit(1, 'name');
        editing.setDraft('name', 'x');
        const result = editing.commitEditWith({ type: 'enter' });
        expect(result).toBeInstanceOf(Promise);
        await expect(result).resolves.toBe(true);
        expect(events).toHaveLength(1);
    });
});

describe('editing: typed text by data type', () => {
    it('a text column keeps the text and reads empty as null', () => {
        const { editing, events } = cellMode();
        editing.startEdit(1, 'name');
        expect(editing.setDraftText('name', '  spaced  ')).toBeNull();
        editing.commitEdit();
        expect(events[0]?.changes[0]?.value).toBe('  spaced  ');
        editing.startEdit(1, 'name');
        editing.setDraftText('name', '');
        editing.commitEdit();
        expect(events[1]?.changes[0]?.value).toBeNull();
    });

    it('a number column reads numbers and refuses text with a message', () => {
        const { editing } = cellMode();
        editing.startEdit(1, 'price');
        expect(editing.setDraftText('price', '12.5')).toBeNull();
        expect(editing.getDraft('price')).toBe(12.5);
        expect(editing.setDraftText('price', 'abc')).toBe('Enter a number');
        expect(editing.getError('price')).toBe('Enter a number');
        expect(editing.commitEdit()).toBe(false);
        expect(editing.getEditing()).not.toBeNull();
    });

    it('reads the separators of the locale', () => {
        const h = makeEditEngine([editingPlugin({ mode: 'cell' })], { locale: 'es-ES' });
        const editing = h.engine.use('editing')!;
        editing.startEdit(1, 'price');
        editing.setDraftText('price', '1.234,5');
        expect(editing.getDraft('price')).toBe(1234.5);
        editing.setDraftText('price', '2,5');
        expect(editing.getDraft('price')).toBe(2.5);
    });

    it('a date column reads ISO dates and refuses other text', () => {
        const { editing } = cellMode();
        editing.startEdit(1, 'due');
        expect(editing.setDraftText('due', '2025-03-04')).toBeNull();
        expect(editing.getDraft('due')).toEqual(new Date(2025, 2, 4));
        expect(editing.setDraftText('due', 'someday')).toBe('Enter a date');
    });

    it('a boolean column reads yes, no, true and false', () => {
        const { editing } = cellMode();
        editing.startEdit(1, 'active');
        for (const [text, value] of [
            ['yes', true],
            ['No', false],
            ['TRUE', true],
            ['0', false],
            ['1', true]
        ] as const) {
            expect(editing.setDraftText('active', text)).toBeNull();
            expect(editing.getDraft('active')).toBe(value);
        }
        expect(editing.setDraftText('active', 'maybe')).toBe('Enter true or false');
    });

    it('valueParser reads the text, and undefined refuses it', () => {
        const h = makeEditEngine([editingPlugin({ mode: 'cell' })]);
        h.engine.registerColumn({ editable: true, field: 'name', valueParser: (text: string) => (text.startsWith('!') ? undefined : text.toUpperCase()) }, 1);
        const editing = h.engine.use('editing')!;
        editing.startEdit(1, 'name');
        editing.setDraftText('name', 'abc');
        expect(editing.getDraft('name')).toBe('ABC');
        expect(editing.setDraftText('name', '!x')).toBe('Enter a valid value');
    });

    it('setDraft with a typed value of the wrong kind is refused', () => {
        const { editing } = cellMode();
        editing.startEdit(1, 'price');
        expect(editing.setDraft('price', new Date())).toBe('Enter a number');
        expect(editing.setDraft('price', 5)).toBeNull();
        expect(editing.setDraft('price', null)).toBeNull();
    });

    it('the messages can be changed with the option', () => {
        const { editing } = cellMode({ messages: { invalidNumber: 'Number please' } });
        editing.startEdit(1, 'price');
        expect(editing.setDraftText('price', 'x')).toBe('Number please');
    });

    it('a draft of a field with no open edit is ignored', () => {
        const { editing } = cellMode();
        expect(editing.setDraft('name', 'x')).toBeNull();
        expect(editing.getDraft('name')).toBeUndefined();
    });
});

describe('editing: validation', () => {
    it('validate refuses a value with a message that keeps the editor open', () => {
        const validate = vi.fn((value: unknown) => (value === '' || value === null ? 'Required' : null));
        const { editing, events } = cellMode({ validate });
        editing.startEdit(1, 'name');
        editing.setDraftText('name', '');
        expect(editing.commitEdit()).toBe(false);
        expect(editing.getError('name')).toBe('Required');
        expect(events).toHaveLength(0);
        expect(validate).toHaveBeenCalledWith(null, expect.objectContaining({ id: 1 }), 'name');
        editing.setDraftText('name', 'ok');
        expect(editing.commitEdit()).toBe(true);
        expect(events).toHaveLength(1);
    });

    it('reports an invalid event and announces assertively', () => {
        const { editing, engine } = cellMode({ validate: () => 'No' });
        const seen: DataGridEditEvent[] = [];
        editing.subscribe((e) => seen.push(e));
        const announced: Array<{ message: string; politeness: string }> = [];
        engine.events.on('announcement', (a) => announced.push({ message: a.text, politeness: a.politeness }));
        editing.startEdit(1, 'name');
        editing.setDraft('name', 'x');
        editing.commitEdit();
        expect(seen.map((e) => e.type)).toContain('invalid');
        expect(seen.find((e) => e.type === 'invalid')).toMatchObject({ message: 'No' });
        expect(announced).toEqual([{ message: 'No', politeness: 'assertive' }]);
    });

    it('a validate that throws refuses the value', () => {
        const reportError = vi.fn();
        const h = makeEditEngine(
            [
                editingPlugin({
                    mode: 'cell',
                    validate: () => {
                        throw new Error('boom');
                    }
                })
            ],
            { reportError }
        );
        const editing = h.engine.use('editing')!;
        editing.startEdit(1, 'name');
        editing.setDraft('name', 'x');
        expect(editing.commitEdit()).toBe(false);
        expect(editing.getError('name')).toBe('Enter a valid value');
        expect(reportError).toHaveBeenCalled();
    });

    it('an async validate shows checking and commits when the server agrees', async () => {
        let resolve: (value: string | null) => void = () => undefined;
        const { editing, engine, events } = cellMode({ validate: () => new Promise<string | null>((r) => (resolve = r)) });
        const spoken: string[] = [];
        engine.events.on('announcement', (a) => spoken.push(a.text));
        editing.startEdit(1, 'name');
        editing.setDraft('name', 'x');
        expect(editing.commitEdit()).toBe(false);
        expect(editing.isChecking()).toBe(true);
        expect(spoken).toContain('Checking...');
        expect(events).toHaveLength(0);
        resolve(null);
        await Promise.resolve();
        await Promise.resolve();
        expect(editing.isChecking()).toBe(false);
        expect(events).toHaveLength(1);
        expect(editing.getEditing()).toBeNull();
    });

    it('an async validate that refuses keeps the edit open with the message', async () => {
        const { editing, events } = cellMode({ validate: () => Promise.resolve('Taken') });
        editing.startEdit(1, 'name');
        editing.setDraft('name', 'x');
        await expect(editing.commitEditAsync()).resolves.toBe(false);
        expect(editing.getError('name')).toBe('Taken');
        expect(events).toHaveLength(0);
        expect(editing.isChecking()).toBe(false);
    });

    it('an async validate that rejects refuses the value', async () => {
        const { editing } = cellMode({ validate: () => Promise.reject(new Error('net')) });
        editing.startEdit(1, 'name');
        editing.setDraft('name', 'x');
        await expect(editing.commitEditAsync()).resolves.toBe(false);
        expect(editing.getError('name')).toBe('Enter a valid value');
    });

    it('an answer that arrives after the draft changed is dropped', async () => {
        const resolvers: Array<(v: string | null) => void> = [];
        const { editing, events } = cellMode({ validate: () => new Promise<string | null>((r) => resolvers.push(r)) });
        editing.startEdit(1, 'name');
        editing.setDraft('name', 'a');
        const first = editing.commitEditAsync();
        editing.setDraft('name', 'b');
        resolvers[0]?.(null);
        await expect(first).resolves.toBe(false);
        expect(events).toHaveLength(0);
        expect(editing.getEditing()).not.toBeNull();
    });

    it('setValue validates synchronously and refuses with a message', () => {
        const { editing, events } = cellMode({ validate: (v: unknown) => (v === 'bad' ? 'Bad' : null) });
        expect(editing.setValue(1, 'name', 'bad')).toEqual({ changes: [], error: 'Bad' });
        expect(events).toHaveLength(0);
    });
});

describe('editing: setValue from code', () => {
    it('writes a value with the origin api', () => {
        const { editing, events } = cellMode();
        const result = editing.setValue(3, 'name', 'Code');
        expect(result.changes).toEqual([{ field: 'name', key: 3, oldValue: 'Item 3', value: 'Code' }]);
        expect(events[0]?.origin).toBe('api');
    });

    it('takes another origin', () => {
        const { editing, events } = cellMode();
        editing.setValue(3, 'name', 'R', 'replace');
        expect(events[0]?.origin).toBe('replace');
    });

    it('reads typed text for a typed column', () => {
        const { editing } = cellMode();
        expect(editing.setValue(3, 'price', '7.5').changes[0]?.value).toBe(7.5);
        expect(editing.setValue(3, 'price', 'zz').error).toBe('Enter a number');
    });

    it('does nothing for a read only cell or a value the cell holds', () => {
        const { editing, events } = cellMode();
        expect(editing.setValue(3, 'id', 5)).toEqual({ changes: [], error: null });
        expect(editing.setValue(3, 'name', 'Item 3')).toEqual({ changes: [], error: null });
        expect(events).toHaveLength(0);
    });

    it('an async validator makes the change when it agrees', async () => {
        const { editing, events } = cellMode({ validate: () => Promise.resolve(null) });
        expect(editing.setValue(3, 'name', 'later')).toMatchObject({ changes: [], pending: true });
        await Promise.resolve();
        await Promise.resolve();
        expect(events).toHaveLength(1);
    });
});

describe('editing: row mode', () => {
    it('opens a row, emits rowEditInit and editingKeysChange', () => {
        const { editing, engine } = rowMode();
        const init = vi.fn();
        const keys = vi.fn();
        engine.events.on('rowEditInit', init);
        engine.events.on('editingKeysChange', keys);
        expect(editing.startEdit(2, 'name')).toBe(true);
        expect(init.mock.calls[0]?.[0]).toMatchObject({ data: { id: 2 }, index: 1, key: 2 });
        expect(keys).toHaveBeenCalledWith({ 2: true });
        expect(editing.isEditing(2)).toBe(true);
        expect(editing.getEditingKeys()).toEqual([2]);
    });

    it('several rows can be open at once', () => {
        const { editing } = rowMode();
        editing.startEdit(1, 'name');
        editing.startEdit(2, 'name');
        expect(editing.getEditingKeys()).toEqual([1, 2]);
    });

    it('saves every changed field as one change list, with newData', () => {
        const { editing, engine, events } = rowMode();
        const save = vi.fn();
        engine.events.on('rowEditSave', save);
        editing.startEdit(2, 'name');
        editing.setDraft('name', 'A', 2);
        editing.setDraftText('price', '99', 2);
        expect(editing.commitEdit(undefined, 2)).toBe(true);
        expect(events).toHaveLength(1);
        expect(events[0]?.origin).toBe('edit');
        expect(events[0]?.changes.map((c) => c.field).sort()).toEqual(['name', 'price']);
        const event = save.mock.calls[0]?.[0];
        expect(event.newData).toMatchObject({ id: 2, name: 'A', price: 99 });
        expect(event.data).toMatchObject({ id: 2, name: 'Item 2' });
        expect(event.changes).toHaveLength(2);
        expect(editing.isEditing(2)).toBe(false);
    });

    it('a save that is prevented keeps the row open', () => {
        const { editing, engine, events } = rowMode();
        engine.events.on('rowEditSave', (e) => e.preventDefault());
        editing.startEdit(2, 'name');
        editing.setDraft('name', 'A', 2);
        expect(editing.commitEdit(undefined, 2)).toBe(false);
        expect(events).toHaveLength(0);
        expect(editing.isEditing(2)).toBe(true);
    });

    it('cancel drops the drafts and emits rowEditCancel', () => {
        const { editing, engine, events } = rowMode();
        const cancel = vi.fn();
        const keys = vi.fn();
        engine.events.on('rowEditCancel', cancel);
        engine.events.on('editingKeysChange', keys);
        editing.startEdit(2, 'name');
        editing.setDraft('name', 'A', 2);
        editing.cancelEdit(2);
        expect(cancel).toHaveBeenCalledTimes(1);
        expect(keys).toHaveBeenLastCalledWith({});
        expect(events).toHaveLength(0);
        expect(editing.isEditing(2)).toBe(false);
        editing.startEdit(2, 'name');
        expect(editing.getDraft('name', 2)).toBeUndefined();
    });

    it('validate checks each field and keeps the row open with the errors', () => {
        const { editing, events } = rowMode({ validate: (v: unknown, _r: unknown, f: string) => (f === 'name' && v === null ? 'Name!' : null) });
        editing.startEdit(2, 'name');
        editing.setDraftText('name', '', 2);
        editing.setDraftText('price', '8', 2);
        expect(editing.commitEdit(undefined, 2)).toBe(false);
        expect(editing.getErrors(2)).toEqual({ name: 'Name!' });
        expect(events).toHaveLength(0);
        editing.setDraftText('name', 'fine', 2);
        expect(editing.commitEdit(undefined, 2)).toBe(true);
    });

    it('a text that does not parse blocks the save', () => {
        const { editing } = rowMode();
        editing.startEdit(2, 'name');
        editing.setDraftText('price', 'x', 2);
        expect(editing.commitEdit(undefined, 2)).toBe(false);
        expect(editing.getErrors(2)).toEqual({ price: 'Enter a number' });
    });

    it('validateRow checks the row as a whole with the drafts applied', () => {
        const validateRow = vi.fn((draft: Record<string, unknown>) => ((draft['price'] as number) > (draft['qty'] as number) + 1000 ? { price: 'Too high' } : null));
        const { editing, events } = rowMode({ validateRow });
        editing.startEdit(2, 'name');
        editing.setDraftText('price', '5000', 2);
        expect(editing.commitEdit(undefined, 2)).toBe(false);
        expect(editing.getErrors(2)).toEqual({ price: 'Too high' });
        expect(validateRow).toHaveBeenCalledWith(expect.objectContaining({ id: 2, price: 5000 }), expect.objectContaining({ id: 2, price: 11 }));
        expect(events).toHaveLength(0);
        editing.setDraftText('price', '12', 2);
        expect(editing.commitEdit(undefined, 2)).toBe(true);
    });

    it('a validateRow that returns a promise refuses the save and reports it', () => {
        const reportError = vi.fn();
        const h = makeEditEngine([editingPlugin({ mode: 'row', validateRow: (() => Promise.resolve(null)) as never })], { reportError });
        const editing = h.engine.use('editing')!;
        editing.startEdit(2, 'name');
        editing.setDraft('name', 'A', 2);
        expect(editing.commitEdit(undefined, 2)).toBe(false);
        expect(reportError).toHaveBeenCalled();
    });

    it('an async cell validator is awaited before the row saves', async () => {
        const { editing, events } = rowMode({ validate: () => Promise.resolve(null) });
        editing.startEdit(2, 'name');
        editing.setDraft('name', 'A', 2);
        const result = editing.commitEditAsync(undefined, 2);
        expect(editing.isChecking(2)).toBe(true);
        await expect(result).resolves.toBe(true);
        expect(events).toHaveLength(1);
    });

    it('a row save with no change still closes the row and reports no cellEdit', () => {
        const { editing, events, engine } = rowMode();
        const save = vi.fn();
        engine.events.on('rowEditSave', save);
        editing.startEdit(2, 'name');
        expect(editing.commitEdit(undefined, 2)).toBe(true);
        expect(save).toHaveBeenCalledTimes(1);
        expect(events).toHaveLength(0);
    });

    it('writing editingKeys from code opens and closes rows without row events', () => {
        const { editing, engine } = rowMode();
        const init = vi.fn();
        const keys = vi.fn();
        engine.events.on('rowEditInit', init);
        engine.events.on('editingKeysChange', keys);
        editing.setEditingKeys({ 2: true, 3: true });
        expect(editing.getEditingKeys()).toEqual([2, 3]);
        editing.setEditingKeys([3]);
        expect(editing.getEditingKeys()).toEqual([3]);
        editing.setEditingKeys({});
        expect(editing.getEditingKeys()).toEqual([]);
        expect(init).not.toHaveBeenCalled();
        expect(keys).not.toHaveBeenCalled();
    });

    it('editingKeys through configure opens the rows', () => {
        const { editing } = rowMode();
        editing.configure({ editingKeys: { 4: true } });
        expect(editing.isEditing(4)).toBe(true);
    });

    it('startEdit with mode row opens a row in a cell mode grid', () => {
        const { editing } = cellMode();
        expect(editing.startEdit(2, 'name', { mode: 'row' })).toBe(true);
        expect(editing.getEditingKeys()).toEqual([2]);
    });

    it('drafts of two rows do not mix', () => {
        const { editing } = rowMode();
        editing.startEdit(1, 'name');
        editing.startEdit(2, 'name');
        editing.setDraft('name', 'A', 1);
        editing.setDraft('name', 'B', 2);
        expect(editing.getDraft('name', 1)).toBe('A');
        expect(editing.getDraft('name', 2)).toBe('B');
    });
});

describe('editing: data that changes during an edit', () => {
    const newObject = (h: ReturnType<typeof cellMode>) => {
        h.engine.setData(h.rows.map((r) => (r.id === 2 ? { ...r, name: 'Server' } : r)));
    };

    it('keep leaves the editor open with its text', () => {
        const h = cellMode();
        h.editing.startEdit(2, 'name');
        h.editing.setDraft('name', 'typed');
        newObject(h);
        expect(h.editing.getEditing()).not.toBeNull();
        expect(h.editing.getDraft('name')).toBe('typed');
    });

    it('commit emits the text as a change against the new data', () => {
        const h = cellMode({ editOnDataChange: 'commit' });
        h.editing.startEdit(2, 'name');
        h.editing.setDraft('name', 'typed');
        newObject(h);
        expect(h.events).toHaveLength(1);
        expect(h.events[0]?.changes[0]).toMatchObject({ key: 2, oldValue: 'Server', value: 'typed' });
        expect(h.editing.getEditing()).toBeNull();
    });

    it('cancel closes the edit', () => {
        const h = cellMode({ editOnDataChange: 'cancel' });
        h.editing.startEdit(2, 'name');
        newObject(h);
        expect(h.editing.getEditing()).toBeNull();
        expect(h.events).toHaveLength(0);
    });

    it('new data that replaces only other rows leaves the edit alone', () => {
        const h = cellMode({ editOnDataChange: 'cancel' });
        h.editing.startEdit(2, 'name');
        h.engine.setData(h.rows.map((r) => (r.id === 5 ? { ...r, name: 'Other' } : r)));
        expect(h.editing.getEditing()).not.toBeNull();
    });

    it('a row that is gone from the new data ends the edit whatever the setting', () => {
        const h = cellMode();
        const cancel = vi.fn();
        h.engine.events.on('cellEditCancel', cancel);
        h.editing.startEdit(2, 'name');
        h.engine.setData(h.rows.filter((r) => r.id !== 2));
        expect(h.editing.getEditing()).toBeNull();
        expect(cancel).toHaveBeenCalled();
    });

    it('a row edit follows the same rules', () => {
        const h = rowMode({ editOnDataChange: 'cancel' });
        h.editing.startEdit(2, 'name');
        h.engine.setData(h.rows.map((r) => (r.id === 2 ? { ...r } : r)));
        expect(h.editing.isEditing(2)).toBe(false);
        h.editing.startEdit(3, 'name');
        h.engine.setData(h.rows.filter((r) => r.id !== 3));
        expect(h.editing.isEditing(3)).toBe(false);
    });
});

describe('editing: range commit and clear', () => {
    it('Ctrl+Enter writes the value into every editable cell of the range as one change', () => {
        const { editing, events } = cellMode();
        editing.startEdit(2, 'name');
        const cells = [2, 3, 4].map((key) => ({ field: 'name', key }));
        expect(editing.commitEdit('Same', 2, cells)).toBe(true);
        expect(events).toHaveLength(1);
        expect(events[0]?.changes.map((c) => c.key)).toEqual([2, 3, 4]);
        expect(events[0]?.changes.every((c) => c.value === 'Same')).toBe(true);
    });

    it('skips cells that are not editable or refused in a range commit', () => {
        const { editing, events } = cellMode({ cellEditable: (row: Item) => row.id !== 3 });
        editing.startEdit(2, 'name');
        editing.commitEdit('S', 2, [
            { field: 'name', key: 2 },
            { field: 'name', key: 3 },
            { field: 'id', key: 4 }
        ]);
        expect(events[0]?.changes.map((c) => c.key)).toEqual([2]);
    });

    it('clear writes null into the editable cells as one change with the origin fill', () => {
        const { editing, events } = cellMode();
        const result = editing.clear([
            { field: 'name', key: 1 },
            { field: 'note', key: 2 },
            { field: 'id', key: 3 }
        ]);
        expect(result).toMatchObject({ applied: 2, skipped: 1 });
        expect(events).toHaveLength(1);
        expect(events[0]?.origin).toBe('fill');
        expect(events[0]?.changes.every((c) => c.value === null)).toBe(true);
    });

    it('clear with no cells uses the range selected last', () => {
        const { editing, engine, events } = cellMode();
        engine.setSelection({ ...createSelection(), ranges: [{ end: { field: 'qty', rowKey: 2 }, start: { field: 'price', rowKey: 1 } }] });
        editing.clear();
        expect(events[0]?.changes).toHaveLength(4);
    });

    it('the Delete key runs editing.clear on the active cell range', () => {
        const { engine, events } = cellMode();
        engine.setSelection({ ...createSelection(), ranges: [{ end: { field: 'name', rowKey: 2 }, start: { field: 'name', rowKey: 1 } }] });
        engine.focusCell(1, 'name');
        const result = engine.handleKey({ altKey: false, ctrlKey: false, key: 'Delete', metaKey: false, shiftKey: false });
        expect(result.handled).toBe(true);
        expect(events[0]?.changes).toHaveLength(2);
    });

    it('F2 and Enter open the active cell', () => {
        const { editing, engine } = cellMode();
        engine.focusCell(2, 'name');
        expect(engine.handleKey({ altKey: false, ctrlKey: false, key: 'F2', metaKey: false, shiftKey: false })).toMatchObject({ handled: true });
        expect(editing.getEditing()).toMatchObject({ key: 2, field: 'name' });
    });

    it('Enter on a read only cell is not handled', () => {
        const { engine } = cellMode();
        engine.focusCell(2, 'id');
        expect(engine.handleKey({ altKey: false, ctrlKey: false, key: 'Enter', metaKey: false, shiftKey: false }).handled).toBe(false);
    });
});

describe('editing: paste', () => {
    it('writes a block from the target cell down and to the right with one cellEdit', () => {
        const { editing, events } = cellMode();
        const result = editing.paste({ field: 'name', key: 2 }, [
            ['A', '5'],
            ['B', '6']
        ]);
        expect(result).toEqual({ applied: 4, rejected: 0, skipped: 0 });
        expect(events).toHaveLength(1);
        expect(events[0]?.origin).toBe('paste');
        expect(events[0]?.changes.map((c) => [c.key, c.field, c.value])).toEqual([
            [2, 'name', 'A'],
            [2, 'price', 5],
            [3, 'name', 'B'],
            [3, 'price', 6]
        ]);
    });

    it('emits cellsPaste first and preventDefault stops the write', () => {
        const { editing, engine, events } = cellMode();
        const seen = vi.fn((e) => e.preventDefault());
        engine.events.on('cellsPaste', seen);
        const result = editing.paste({ field: 'name', key: 2 }, [['A']]);
        expect(result).toEqual({ applied: 0, rejected: 0, skipped: 0 });
        expect(events).toHaveLength(0);
        expect(seen.mock.calls[0]?.[0]).toMatchObject({ rows: [['A']], rowsBeyond: [], target: { field: 'name', rowKey: 2 } });
    });

    it('rows past the last row go to rowsBeyond and count as clipped', () => {
        const { editing, engine } = cellMode();
        const seen = vi.fn();
        engine.events.on('cellsPaste', seen);
        const result = editing.paste({ field: 'name', key: 9 }, [
            ['a', '1'],
            ['b', '2'],
            ['c', '3']
        ]);
        expect(result.applied).toBe(4);
        expect(result.clipped).toBe(2);
        expect(seen.mock.calls[0]?.[0].rowsBeyond).toEqual([['c', '3']]);
    });

    it('cells past the last column are clipped', () => {
        const { editing } = cellMode();
        const result = editing.paste({ field: 'note', key: 1 }, [['a', 'b', 'c']]);
        expect(result.applied).toBe(1);
        expect(result.clipped).toBe(2);
    });

    it('skips read only cells and rejects text a column cannot read', () => {
        const { editing, events } = cellMode({ cellEditable: (row: Item) => row.id !== 3 });
        const result = editing.paste({ field: 'name', key: 2 }, [
            ['A', 'xx'],
            ['B', '4'],
            ['C', '5']
        ]);
        expect(result).toEqual({ applied: 3, rejected: 1, skipped: 2 });
        expect(events[0]?.changes.map((c) => c.key)).toEqual([2, 4, 4]);
    });

    it('a column that is not editable is skipped', () => {
        const { editing } = cellMode();
        const result = editing.paste({ field: 'id', key: 2 }, [['9', 'N']]);
        expect(result).toMatchObject({ applied: 1, skipped: 1 });
    });

    it('validates each pasted value', () => {
        const { editing, events } = cellMode({ validate: (v: unknown, _r: unknown, f: string) => (f === 'price' && (v as number) > 100 ? 'High' : null) });
        const result = editing.paste({ field: 'price', key: 1 }, [['5'], ['500']]);
        expect(result).toMatchObject({ applied: 1, rejected: 1 });
        expect(events[0]?.changes).toHaveLength(1);
    });

    it('uses pre-parsed values when given', () => {
        const { editing, events } = cellMode();
        editing.paste({ field: 'due', key: 1 }, [['x']], [[new Date(2030, 0, 1)]]);
        expect(events[0]?.changes[0]?.value).toEqual(new Date(2030, 0, 1));
    });

    it('repeats a short block over the range selected last', () => {
        const { editing, engine, events } = cellMode();
        engine.setSelection({ ...createSelection(), ranges: [{ end: { field: 'name', rowKey: 5 }, start: { field: 'name', rowKey: 2 } }] });
        const seen = vi.fn();
        engine.events.on('cellsPaste', seen);
        editing.paste({ field: 'name', key: 2 }, [['X'], ['Y']]);
        expect(events[0]?.changes.map((c) => c.value)).toEqual(['X', 'Y', 'X', 'Y']);
        expect(seen.mock.calls[0]?.[0].rows).toEqual([['X'], ['Y'], ['X'], ['Y']]);
    });

    it('a range that does not start at the target does not repeat the block', () => {
        const { editing, engine, events } = cellMode();
        engine.setSelection({ ...createSelection(), ranges: [{ end: { field: 'name', rowKey: 5 }, start: { field: 'name', rowKey: 4 } }] });
        editing.paste({ field: 'name', key: 2 }, [['X']]);
        expect(events[0]?.changes).toHaveLength(1);
    });

    it('a pinned target pastes into the pinned rows only', () => {
        const h = makeEditEngine([editingPlugin({ mode: 'cell' }), await_frozen()], {}, 10);
        h.engine.use('frozen')?.setFrozen([2, 3]);
        const result = h.engine.use('editing')!.paste({ field: 'name', key: 2, pinned: 'start' }, [['a'], ['b'], ['c']]);
        expect(result.applied).toBe(2);
        expect(h.events[0]?.changes.map((c) => c.key)).toEqual([2, 3]);
    });

    it('a paste that starts at an unknown column writes nothing', () => {
        const { editing } = cellMode();
        expect(editing.paste({ field: 'nope', key: 1 }, [['a']])).toEqual({ applied: 0, rejected: 0, skipped: 0 });
    });

    it('a late validator that refuses emits cellsRefused', async () => {
        const { editing, engine } = cellMode({ validate: (v: unknown) => (v === 'bad' ? Promise.resolve('Nope') : Promise.resolve(null)) });
        const refused = vi.fn();
        engine.events.on('cellsRefused', refused);
        const result = editing.paste({ field: 'name', key: 1 }, [['ok'], ['bad']]);
        expect(result.applied).toBe(2);
        await new Promise((r) => setTimeout(r, 0));
        expect(refused).toHaveBeenCalledTimes(1);
        expect(refused.mock.calls[0]?.[0].cells).toEqual([{ field: 'name', key: 2, message: 'Nope', rowIndex: 1, value: 'bad' }]);
    });

    it('an unchanged block makes no cellEdit', () => {
        const { editing, events } = cellMode();
        editing.paste({ field: 'name', key: 1 }, [['Item 1']]);
        expect(events).toHaveLength(0);
    });
});

describe('editing: fill', () => {
    it('copies the source value into the targets with the origin fill', () => {
        const { editing, events } = cellMode();
        const result = editing.fill({ field: 'name', key: 1 }, [
            { field: 'name', key: 2 },
            { field: 'name', key: 3 }
        ]);
        expect(result.applied).toBe(2);
        expect(events[0]?.origin).toBe('fill');
        expect(events[0]?.changes.map((c) => c.value)).toEqual(['Item 1', 'Item 1']);
    });

    it('takes a value per target when given', () => {
        const { editing, events } = cellMode();
        editing.fill({ field: 'price', key: 1 }, [
            { field: 'price', key: 2, value: 100 },
            { field: 'price', key: 3, value: 200 }
        ]);
        expect(events[0]?.changes.map((c) => c.value)).toEqual([100, 200]);
    });

    it('skips read only targets', () => {
        const { editing } = cellMode({ cellEditable: (row: Item) => row.id !== 2 });
        const result = editing.fill({ field: 'name', key: 1 }, [
            { field: 'name', key: 2 },
            { field: 'name', key: 3 }
        ]);
        expect(result).toMatchObject({ applied: 1, skipped: 1 });
    });
});

function await_frozen() {
    return frozenFactory();
}
import { frozenPlugin as frozenFactory } from './frozen';
