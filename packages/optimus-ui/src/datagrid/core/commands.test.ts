import type { DataGridPluginEntry } from '@openng/optimus-ui/types/datagrid';
import { describe, expect, it, vi } from 'vitest';
import { changesPlugin } from './changes';
import { checkCommandArgs, commandsPlugin, parseCommandArgs } from './commands';
import { editingPlugin } from './editing';
import { frozenPlugin } from './frozen';
import { historyPlugin } from './history';
import { paginationPlugin } from './pagination';
import { rowCommandsPlugin } from './row-commands';
import { makeEditEngine } from './testing-edit';
import { defineDataGridPlugin } from './plugin';
import { makeEngine } from './testing';

const grid = (options = {}, extra: readonly DataGridPluginEntry[] = []) => {
    const engine = makeEngine({ plugins: [commandsPlugin(options), paginationPlugin({ paginator: true, rows: 5 }), ...extra] }, 30);
    return { commands: engine.use('commands')!, engine };
};

describe('commandsPlugin: the catalog', () => {
    it('lists the commands with id, plugin, description and args', () => {
        const { commands } = grid();
        const list = commands.list();
        const toggle = list.find((c) => c.id === 'sort.toggle');
        expect(toggle).toMatchObject({ id: 'sort.toggle', plugin: 'commands' });
        expect(toggle?.description).toBeTruthy();
        expect(toggle?.args).toHaveProperty('field');
        expect(toggle?.args).toHaveProperty('multiple?');
    });

    it('covers sort, filter, selection, pagination and columns', () => {
        const ids = grid()
            .commands.list()
            .map((c) => c.id);
        for (const id of [
            'sort.toggle',
            'sort.set',
            'sort.clear',
            'filter.set',
            'filter.clearField',
            'filter.global',
            'filter.clear',
            'selection.selectAll',
            'selection.clear',
            'selection.select',
            'selection.only',
            'pagination.page',
            'pagination.rows',
            'pagination.first',
            'pagination.previous',
            'pagination.next',
            'pagination.last',
            'columns.hide',
            'columns.show',
            'columns.move',
            'columns.width',
            'columns.freeze'
        ]) {
            expect(ids).toContain(id);
        }
    });

    it('lists the commands of other plugins too', () => {
        const h = makeEditEngine([commandsPlugin(), editingPlugin({ mode: 'cell' }), historyPlugin(), changesPlugin(), rowCommandsPlugin()]);
        const ids = h.engine
            .use('commands')!
            .list()
            .map((c) => c.id);
        for (const id of ['editing.commit', 'editing.cancel', 'history.undo', 'history.redo', 'changes.accept', 'changes.revert', 'rowCommands.insert']) expect(ids).toContain(id);
    });

    it('pagination commands are listed only with the pagination plugin', () => {
        const engine = makeEngine({ plugins: [commandsPlugin()] });
        const commands = engine.use('commands')!;
        expect(commands.can('pagination.page')).toBe(false);
        expect(commands.list().some((c) => c.id.startsWith('pagination.'))).toBe(false);
        expect(commands.run('pagination.page', { page: 1 })).toBeUndefined();
    });

    it('can says whether a command exists', () => {
        const { commands } = grid();
        expect(commands.can('sort.toggle')).toBe(true);
        expect(commands.can('nope.nothing')).toBe(false);
    });

    it('the frozen rows command needs the frozen plugin', () => {
        expect(grid().commands.can('frozen.rows')).toBe(false);
        expect(grid({}, [frozenPlugin()]).commands.can('frozen.rows')).toBe(true);
    });
});

describe('commandsPlugin: running commands', () => {
    it('sort.toggle does what a press on the header does', () => {
        const { commands, engine } = grid();
        expect(commands.run('sort.toggle', { field: 'price' })).toBe(true);
        expect(engine.getSort()).toEqual([{ field: 'price', order: 1 }]);
        commands.run('sort.toggle', { field: 'price' });
        expect(engine.getSort()).toEqual([{ field: 'price', order: -1 }]);
    });

    it('sort.toggle with multiple keeps the other columns', () => {
        const { commands, engine } = grid();
        commands.run('sort.toggle', { field: 'price' });
        commands.run('sort.toggle', { field: 'name', multiple: true });
        expect(engine.getSort().map((s) => s.field)).toEqual(['price', 'name']);
    });

    it('sort.set and sort.clear', () => {
        const { commands, engine } = grid();
        commands.run('sort.set', { sort: [{ field: 'name', order: -1 }] });
        expect(engine.getSort()).toEqual([{ field: 'name', order: -1 }]);
        commands.run('sort.clear');
        expect(engine.getSort()).toEqual([]);
    });

    it('filter.set, filter.clearField, filter.global and filter.clear', () => {
        const { commands, engine } = grid();
        commands.run('filter.set', { field: 'category', matchMode: 'equals', value: 'Clothing' });
        expect(engine.getFilters()['category']).toMatchObject({ matchMode: 'equals', value: 'Clothing' });
        expect(engine.getRowCount()).toBeGreaterThan(0);
        commands.run('filter.clearField', { field: 'category' });
        expect(engine.use('filter')?.hasFilterValue('category')).toBe(false);
        commands.run('filter.global', { value: 'blue' });
        expect(engine.use('filter')?.getGlobalFilter()?.value).toBe('blue');
        commands.run('filter.clear');
        expect(engine.use('filter')?.isFiltered()).toBe(false);
    });

    it('filter.set defaults the match mode to contains', () => {
        const { commands, engine } = grid();
        commands.run('filter.set', { field: 'name', value: 'Blue' });
        expect(engine.getFilters()['name']).toMatchObject({ matchMode: 'contains', value: 'Blue' });
    });

    it('selection commands', () => {
        const { commands, engine } = grid({}, []);
        engine.setOptions({ selectionMode: 'multiple' });
        commands.run('selection.select', { keys: [1, 2, 3] });
        expect([...engine.getSelection().keys]).toEqual([1, 2, 3]);
        commands.run('selection.only', { key: 5 });
        expect([...engine.getSelection().keys]).toEqual([5]);
        commands.run('selection.selectAll');
        expect(engine.getSelection().all).toBe(true);
        commands.run('selection.clear');
        expect(engine.getSelection().keys.size).toBe(0);
        expect(engine.getSelection().all).toBe(false);
    });

    it('pagination commands', () => {
        const { commands, engine } = grid();
        commands.run('pagination.page', { page: 2 });
        expect(engine.use('pagination')?.getState().page).toBe(2);
        commands.run('pagination.next');
        expect(engine.use('pagination')?.getState().page).toBe(3);
        commands.run('pagination.previous');
        commands.run('pagination.first');
        expect(engine.use('pagination')?.getState().page).toBe(0);
        commands.run('pagination.last');
        expect(engine.use('pagination')?.getState().page).toBe(5);
        commands.run('pagination.rows', { rows: 10 });
        expect(engine.use('pagination')?.getState().rows).toBe(10);
    });

    it('column commands', () => {
        const { commands, engine } = grid();
        commands.run('columns.hide', { field: 'category' });
        expect(engine.columns.visible()).not.toContain('category');
        commands.run('columns.show', { field: 'category' });
        expect(engine.columns.visible()).toContain('category');
        commands.run('columns.width', { field: 'name', width: 321 });
        expect(engine.columns.get('name')?.width).toBe(321);
        commands.run('columns.move', { field: 'price', position: 0 });
        expect(engine.columns.fields()[0]).toBe('price');
        commands.run('columns.freeze', { field: 'name', frozen: 'start' });
        expect(engine.columns.frozenStart()).toEqual(['name']);
        commands.run('columns.freeze', { field: 'name', frozen: false });
        expect(engine.columns.frozenStart()).toEqual([]);
    });

    it('a command for an unknown column does not run', () => {
        const { commands } = grid();
        expect(commands.run('columns.hide', { field: 'ghost' })).toBeUndefined();
    });

    it('frozen.rows freezes rows by key', () => {
        const { commands, engine } = grid({}, [frozenPlugin()]);
        commands.run('frozen.rows', { top: [1, 2], bottom: [30] });
        expect(engine.use('frozen')?.getFrozen()).toEqual([1, 2]);
        expect(engine.use('frozen')?.getFrozenBottom()).toEqual([30]);
    });

    it('executeCommand reaches the same commands', () => {
        const { engine } = grid();
        expect(engine.executeCommand('sort.toggle', { field: 'price' })).toBe(true);
        expect(engine.getSort()).toHaveLength(1);
    });

    it('returns the value of a command', () => {
        const h = makeEditEngine([commandsPlugin(), editingPlugin({ mode: 'cell' }), changesPlugin()]);
        h.engine.use('editing')?.setValue(1, 'name', 'x');
        expect(h.engine.use('commands')?.run('changes.accept')).toBe(1);
    });

    it('a command that did not run gives undefined', () => {
        const h = makeEditEngine([commandsPlugin(), editingPlugin({ mode: 'cell' })]);
        expect(h.engine.use('commands')?.run('editing.commit')).toBeUndefined();
    });
});

describe('commandsPlugin: arguments', () => {
    it('a missing argument stops the command and leaves the grid as it was', () => {
        const refused = vi.fn();
        const { commands, engine } = grid({ refused });
        expect(commands.run('sort.toggle', {})).toBeUndefined();
        expect(refused).toHaveBeenCalledWith('sort.toggle', {}, 'the argument "field" is missing');
        expect(engine.getSort()).toEqual([]);
    });

    it('a name the command does not have stops it', () => {
        const refused = vi.fn();
        const { commands } = grid({ refused });
        expect(commands.run('sort.toggle', { field: 'price', extra: 1 })).toBeUndefined();
        expect(refused.mock.calls[0]?.[2]).toBe('it has no argument named "extra"');
    });

    it('a value of another type stops it', () => {
        const refused = vi.fn();
        const { commands, engine } = grid({ refused });
        expect(commands.run('pagination.page', { page: '3' })).toBeUndefined();
        expect(refused.mock.calls[0]?.[2]).toBe('the argument "page" must be a number');
        expect(commands.run('selection.select', { keys: 'x' })).toBeUndefined();
        expect(refused.mock.calls[1]?.[2]).toBe('the argument "keys" must be a list of row keys');
        expect(engine.use('pagination')?.getState().page).toBe(0);
    });

    it('without refused the reason is reported once for a command', () => {
        const reportError = vi.fn();
        const engine = makeEngine({ plugins: [commandsPlugin()], reportError });
        const commands = engine.use('commands')!;
        commands.run('sort.toggle', {});
        commands.run('sort.toggle', {});
        commands.run('sort.set', {});
        expect(reportError).toHaveBeenCalledTimes(2);
    });

    it('arguments are not checked for a key or executeCommand', () => {
        const { engine } = grid();
        expect(() => engine.executeCommand('sort.toggle', {})).not.toThrow();
    });

    it('parses the argument lists', () => {
        expect(parseCommandArgs({ 'a?': 'string: x', b: 'number: y', c: 'row key' })).toEqual([
            { name: 'a', optional: true, type: 'string' },
            { name: 'b', optional: false, type: 'number' },
            { name: 'c', optional: false, type: null }
        ]);
        expect(checkCommandArgs({ a: 'boolean: x' }, { a: true })).toBeNull();
        expect(checkCommandArgs({ a: 'object: x' }, { a: [] })).toBe('the argument "a" must be a object');
        expect(checkCommandArgs({ a: 'key: x' }, { a: 5n })).toBeNull();
        expect(checkCommandArgs({ a: 'value: x' }, { a: null })).toBeNull();
        expect(checkCommandArgs(undefined, {})).toBeNull();
    });
});

describe('commandsPlugin: before, after and refused', () => {
    it('before sees every command, including keys, and false stops it', () => {
        const before = vi.fn((id: string) => !id.startsWith('sort.'));
        const { commands, engine } = grid({ before });
        expect(commands.run('sort.toggle', { field: 'price' })).toBeUndefined();
        expect(engine.getSort()).toEqual([]);
        expect(engine.executeCommand('sort.toggle', { field: 'price' })).toBe(false);
        expect(before).toHaveBeenCalledWith('sort.toggle', { field: 'price' });
        commands.run('filter.global', { value: 'a' });
        expect(engine.use('filter')?.getGlobalFilter()?.value).toBe('a');
    });

    it('after gets the id, the arguments and the result', () => {
        const after = vi.fn();
        const { commands } = grid({ after });
        commands.run('pagination.page', { page: 1 });
        expect(after).toHaveBeenCalledWith('pagination.page', { page: 1 }, true);
    });

    it('after sees a command of another plugin run by a key', () => {
        const after = vi.fn();
        const h = makeEditEngine([commandsPlugin({ after }), editingPlugin({ mode: 'cell' }), historyPlugin()]);
        h.engine.use('editing')?.setValue(2, 'name', 'x');
        h.engine.focusCell(1, 'name');
        h.engine.handleKey({ altKey: false, ctrlKey: !h.engine.options.mac, key: 'z', metaKey: h.engine.options.mac, shiftKey: false });
        expect(after).toHaveBeenCalledWith('history.undo', {}, expect.anything());
    });

    it('an error of a command reaches the caller of run and after is not called', () => {
        const after = vi.fn();
        const boom = defineDataGridPlugin(
            'boom',
            (context) => {
                context.registerCommand(
                    'boom.go',
                    () => {
                        throw new Error('bang');
                    },
                    { description: 'Throws.' }
                );
                return {};
            },
            { contributes: { commands: ['boom.go'] } }
        );
        const reportError = vi.fn();
        const engine = makeEngine({ plugins: [commandsPlugin({ after }), boom], reportError });
        expect(() => engine.use('commands')?.run('boom.go')).toThrow('bang');
        expect(after).not.toHaveBeenCalled();
        // A key or a menu does not throw: the plugin error is reported and the command counts as not run.
        expect(engine.executeCommand('boom.go')).toBe(false);
        expect(reportError).toHaveBeenCalledTimes(1);
    });

    it('a plugin without the namespace cannot register another plugin id', () => {
        const rogue = defineDataGridPlugin('rogue', (context) => {
            context.registerCommand('sort.hack', () => true, { description: 'x' });
            return {};
        });
        const reportError = vi.fn();
        makeEngine({ plugins: [rogue], reportError });
        expect(reportError).toHaveBeenCalled();
    });
});
