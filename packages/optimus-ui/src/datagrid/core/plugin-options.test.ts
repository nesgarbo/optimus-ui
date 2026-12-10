import { describe, expect, it, vi } from 'vitest';
import { applyCellChanges, changesPlugin } from './changes';
import { columnReorderPlugin, columnResizePlugin } from './column-plugins';
import { commandsPlugin } from './commands';
import { editingPlugin } from './editing';
import { createDataGridEngine } from './engine';
import { exportPlugin } from './export';
import { fillHandlePlugin } from './fill';
import { DataGridHistory, historyPlugin } from './history';
import { searchPlugin } from './search';
import { ITEM_COLUMNS, makeItems, type Item } from './testing-edit';

const BOM = String.fromCodePoint(0xfeff);
const make = (plugins: Parameters<typeof createDataGridEngine>[0] extends infer O ? (O extends { plugins?: infer P } ? P : never) : never, options: Record<string, unknown> = {}) => {
    const engine = createDataGridEngine<Item>({ data: makeItems(6), dataKey: 'id', plugins, ...options } as never);
    for (const [index, def] of ITEM_COLUMNS.entries()) engine.registerColumn(def, index);
    engine.ready();
    return engine;
};

describe('options of the root that belong to plugins', () => {
    it('editMode and the editing inputs reach editingPlugin when the grid is made', () => {
        const validate = vi.fn(() => null);
        const engine = make([editingPlugin()], { editMode: 'cell', editOnDataChange: 'commit', editTrigger: 'dblclick', resortOnEdit: false, validate });
        const options = engine.use('editing')!.getOptions();
        expect(options).toMatchObject({ editOnDataChange: 'commit', mode: 'cell', resortOnEdit: false, trigger: 'dblclick' });
        expect(options.validate).toBe(validate);
        expect(engine.use('editing')!.isEditable('name')).toBe(true);
    });

    it('setOptions changes them later', () => {
        const engine = make([editingPlugin()]);
        expect(engine.use('editing')!.isEditable('name')).toBe(true);
        engine.setOptions({ editMode: 'row' });
        expect(engine.use('editing')!.getOptions().mode).toBe('row');
        engine.setOptions({ cellEditable: (row) => (row as Item).id !== 1 });
        expect(engine.use('editing')!.isEditable('name', 1)).toBe(false);
        expect(engine.use('editing')!.isEditable('name', 2)).toBe(true);
        engine.setOptions({ cellEditable: undefined });
        expect(engine.use('editing')!.isEditable('name', 1)).toBe(true);
    });

    it('options that are not passed are left as they are', () => {
        const engine = make([editingPlugin({ mode: 'cell', validate: () => 'no' })]);
        engine.setOptions({ density: 'compact' });
        expect(engine.use('editing')!.getOptions().mode).toBe('cell');
        expect(engine.use('editing')!.getOptions().validate).toBeDefined();
    });

    it('editMode without the plugin logs the line to add, once', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const engine = make([], { editMode: 'cell' });
        engine.setOptions({ editMode: 'row' });
        expect(spy).toHaveBeenCalledTimes(1);
        expect(spy.mock.calls[0]?.[0]).toContain('editingPlugin()');
    });

    it('editingKeys open rows without row events', () => {
        const engine = make([editingPlugin()], { editMode: 'row' });
        const init = vi.fn();
        engine.events.on('rowEditInit', init);
        engine.setOptions({ editingKeys: { 2: true } });
        expect(engine.use('editing')!.isEditing(2)).toBe(true);
        expect(init).not.toHaveBeenCalled();
    });

    it('a shared history reaches historyPlugin', () => {
        const shared = new DataGridHistory();
        const engine = make([editingPlugin(), historyPlugin()], { editMode: 'cell', history: shared });
        engine.use('editing')!.setValue(1, 'name', 'x');
        expect(shared.state.undo).toBe(1);
    });

    it('exportLimit and printLimit reach exportPlugin; a bad value keeps the default', () => {
        const engine = make([exportPlugin()], { exportLimit: 4, printLimit: 2 });
        expect(engine.use('export')!.getLimits()).toEqual({ exportLimit: 4, printLimit: 2 });
        engine.setOptions({ exportLimit: '' as never });
        expect(engine.use('export')!.getLimits()).toEqual({ exportLimit: 1_000_000, printLimit: 2 });
    });

    it('autosizeOnData arms the fit on the first frame and dragToPin reaches the reorder plugin', () => {
        const engine = make([columnResizePlugin(), columnReorderPlugin()], { autosizeOnData: true, dragToPin: false });
        expect(engine.use('columnResize')!.runAutosizeOnData(() => 200)).toBe(true);
        expect(engine.use('columnReorder')!.getDragToPin()).toBe(false);
        engine.setOptions({ dragToPin: true });
        expect(engine.use('columnReorder')!.getDragToPin()).toBe(true);
    });

    it('autosizeOnData without the plugin logs the line to add', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        make([], { autosizeOnData: true });
        expect(spy.mock.calls[0]?.[0]).toContain('columnResizePlugin()');
    });
});

describe('the whole family together', () => {
    const grid = () => {
        const engine = make([editingPlugin(), historyPlugin(), changesPlugin(), commandsPlugin(), searchPlugin(), fillHandlePlugin(), exportPlugin()], { editMode: 'cell' });
        let rows = makeItems(6);
        engine.events.on('cellEdit', (event) => {
            rows = applyCellChanges(rows, event.changes, 'id');
            engine.setData(rows);
        });
        return {
            engine,
            get rows() {
                return rows;
            }
        };
    };

    it('type, validate, apply, track, undo, redo and revert', () => {
        const g = grid();
        const editing = g.engine.use('editing')!;
        editing.startEdit(2, 'price');
        editing.setDraftText('price', '99');
        expect(editing.commitEdit()).toBe(true);
        expect(g.rows[1]?.price).toBe(99);
        expect(g.engine.use('changes')!.getChanges()).toEqual([{ field: 'price', key: 2, originalValue: 11, value: 99 }]);
        expect(g.engine.use('history')!.undo()).toBe(true);
        expect(g.rows[1]?.price).toBe(11);
        expect(g.engine.use('changes')!.getChanges()).toEqual([]);
        expect(g.engine.use('history')!.redo()).toBe(true);
        expect(g.rows[1]?.price).toBe(99);
        g.engine.use('changes')!.revert();
        expect(g.rows[1]?.price).toBe(11);
    });

    it('find and replace, then export what the grid holds', async () => {
        const g = grid();
        g.engine.use('search')!.find('item');
        g.engine.use('search')!.replace('Part', true);
        expect(g.rows.map((r) => r.name)).toEqual(['Part 1', 'Part 2', 'Part 3', 'Part 4', 'Part 5', 'Part 6']);
        const result = await g.engine.use('export')!.run('csv', { fields: ['name'] });
        expect((await result?.blob.text())?.replace(BOM, '').split('\n')[1]).toBe('"Part 1"');
    });

    it('the commands list covers every plugin and run checks the arguments', () => {
        const g = grid();
        const ids = g.engine
            .use('commands')!
            .list()
            .map((c) => c.id);
        for (const id of ['editing.commit', 'history.undo', 'changes.revert', 'search.find', 'fillHandle.down', 'export.csv', 'sort.toggle']) expect(ids).toContain(id);
        expect(g.engine.use('commands')!.run('search.find', { query: 'item 3' })).toBe(1);
        expect(g.engine.use('commands')!.run('search.find', {})).toBeUndefined();
    });

    it('paste with Mod+V data, then undo restores every cell in one step', () => {
        const g = grid();
        g.engine.use('editing')!.paste({ field: 'name', key: 1 }, [
            ['a', '1'],
            ['b', '2'],
            ['c', '3']
        ]);
        expect(g.rows.slice(0, 3).map((r) => r.name)).toEqual(['a', 'b', 'c']);
        g.engine.use('history')!.undo();
        expect(g.rows.slice(0, 3).map((r) => r.name)).toEqual(['Item 1', 'Item 2', 'Item 3']);
    });
});
