import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDataGridEngine } from './engine';
import { filterPlugin } from './filter';
import { bindingsClash, DATA_GRID_PLUGIN_API_VERSION, DataGridSetupError, defineDataGridPlugin, matchKeyBinding, parseKeyBinding, pluginEntry, pluginNames } from './plugin';
import { paginationPlugin } from './pagination';
import { sortPlugin } from './sort';
import { makeProducts } from './testing';

const data = makeProducts(6);

describe('defineDataGridPlugin', () => {
    it('makes a plugin with name, declaration and API version', () => {
        const plugin = defineDataGridPlugin('demo', () => ({ ok: true }), { requires: ['sort'] });
        expect(plugin.name).toBe('demo');
        expect(plugin.pluginApiVersion).toBe(DATA_GRID_PLUGIN_API_VERSION);
        expect(plugin.datagrid.requires).toEqual(['sort']);
    });

    it('refuses a name with a dot or a space', () => {
        expect(() => defineDataGridPlugin('a.b', () => ({}))).toThrow(/one word/);
        expect(() => defineDataGridPlugin('a b', () => ({}))).toThrow(/one word/);
        expect(() => defineDataGridPlugin('', () => ({}))).toThrow(DataGridSetupError);
    });

    it('pluginEntry builds the pair and pluginNames reads a list', () => {
        const history = defineDataGridPlugin<{ limit: number }, object>('history', () => ({}));
        const pair = pluginEntry(history, { limit: 20 });
        expect(pair[1]).toEqual({ limit: 20 });
        expect(pluginNames([sortPlugin(), pair])).toEqual(['sort', 'history']);
    });
});

describe('plugin installation', () => {
    let error: ReturnType<typeof vi.spyOn>;
    beforeEach(() => {
        error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });
    afterEach(() => error.mockRestore());

    it('installs sort, filter and selection by default', () => {
        const engine = createDataGridEngine({ data });
        expect(engine.getPluginNames()).toEqual(['sort', 'filter', 'selection']);
        expect(engine.use('sort')).toBeDefined();
        expect(engine.use('pagination')).toBeUndefined();
    });

    it('gives the API of a plugin by name and by plugin object', () => {
        const demo = defineDataGridPlugin('demo', () => ({ answer: 42 }));
        const engine = createDataGridEngine({ data, plugins: [demo] });
        expect((engine.use('demo' as never) as unknown as { answer: number }).answer).toBe(42);
        expect(engine.use(demo)?.answer).toBe(42);
    });

    it('passes factory options and lets the pair win', () => {
        const seen: unknown[] = [];
        const base = defineDataGridPlugin<{ a?: number; b?: number }, object>('opt', (ctx) => {
            seen.push(ctx.options);
            return {};
        });
        const withDefaults = { ...base, defaults: { a: 1, b: 2 } };
        createDataGridEngine({ plugins: [[withDefaults, { b: 9 }]] });
        createDataGridEngine({ plugins: [withDefaults] });
        createDataGridEngine({ plugins: [base] });
        expect(seen).toEqual([{ a: 1, b: 9 }, { a: 1, b: 2 }, undefined]);
    });

    it('installs a plugin after the plugins it requires, wherever they stand in the list', () => {
        const order: string[] = [];
        const make = (name: string, requires: string[] = []) => defineDataGridPlugin(name, () => (order.push(name), {}), { requires });
        createDataGridEngine({ plugins: [make('a', ['b']), make('b', ['c']), make('c')] });
        expect(order).toEqual(['c', 'b', 'a']);
    });

    it('throws when a required plugin is missing', () => {
        const a = defineDataGridPlugin('needy', () => ({}), { requires: ['absent'] });
        expect(() => createDataGridEngine({ plugins: [a] })).toThrow(/"needy" requires the plugin "absent"/);
    });

    it('throws on a circle of requires and lists it', () => {
        const a = defineDataGridPlugin('a', () => ({}), { requires: ['b'] });
        const b = defineDataGridPlugin('b', () => ({}), { requires: ['a'] });
        expect(() => createDataGridEngine({ plugins: [a, b] })).toThrow(/a -> b -> a/);
    });

    it('throws on a conflict and names both plugins', () => {
        const a = defineDataGridPlugin('tree', () => ({}), { conflicts: ['group'] });
        const b = defineDataGridPlugin('group', () => ({}));
        expect(() => createDataGridEngine({ plugins: [a, b] })).toThrow(/"tree" and "group" cannot be used together/);
    });

    it('checks conflicts by data mode', () => {
        const a = defineDataGridPlugin('detail', () => ({}), { modeConflicts: { server: ['group'] }, modes: ['client', 'server'] });
        const b = defineDataGridPlugin('group', () => ({}), { modes: ['client', 'server'] });
        expect(() => createDataGridEngine({ plugins: [a, b] })).not.toThrow();
        expect(() => createDataGridEngine({ dataMode: 'server', plugins: [a, b] })).toThrow(/in the "server" data mode/);
    });

    it('refuses a plugin that does not work in the data mode', () => {
        const a = defineDataGridPlugin('clientonly', () => ({}), { modes: ['client'] });
        expect(() => createDataGridEngine({ dataMode: 'infinite', plugins: [a] })).toThrow(/works in the "client" data mode/);
    });

    it('treats a plugin with a stage and no modes as client only', () => {
        const a = defineDataGridPlugin('staged', (ctx) => (ctx.defineStage('after', (c) => c.input), {}));
        expect(() => createDataGridEngine({ plugins: [a] })).not.toThrow();
        expect(() => createDataGridEngine({ dataMode: 'server', plugins: [a] })).toThrow(/client/);
    });

    it('lets a plugin with no stage and no modes run in every mode', () => {
        const a = defineDataGridPlugin('ui', () => ({}));
        expect(() => createDataGridEngine({ dataMode: 'server', plugins: [a] })).not.toThrow();
    });

    it('refuses a plugin built for another plugin API version', () => {
        const a = { ...defineDataGridPlugin('old', () => ({})), pluginApiVersion: 3 as never };
        expect(() => createDataGridEngine({ plugins: [a] })).toThrow(/plugin API versions 3 to 3/);
        const ok = defineDataGridPlugin('range', () => ({}), { pluginApi: [0, 2] });
        expect(() => createDataGridEngine({ plugins: [ok] })).not.toThrow();
        const high = defineDataGridPlugin('high', () => ({}), { pluginApi: [1, 2] });
        expect(() => createDataGridEngine({ plugins: [high] })).toThrow(/versions 1 to 2/);
    });

    it('leaves out a plugin whose install throws and reports it', () => {
        const bad = defineDataGridPlugin<unknown, object>('bad', () => {
            throw new Error('boom');
        });
        const onError = vi.fn();
        const engine = createDataGridEngine({ data, plugins: [bad] });
        engine.events.on('pluginError', onError);
        expect(engine.use('bad' as never)).toBeUndefined();
        expect(engine.getPluginErrors()).toHaveLength(1);
        expect(engine.getPluginErrors()[0]?.message).toContain('boom');
        expect(error).toHaveBeenCalled();
    });

    it('sends the failure of an install to reportError', () => {
        const bad = defineDataGridPlugin<unknown, object>('bad', () => {
            throw new Error('boom');
        });
        const reports: string[] = [];
        createDataGridEngine({ plugins: [bad], reportError: (_e, m) => reports.push(m) });
        expect(reports[0]).toContain('failed to install');
    });

    it('leaves out a plugin whose install returns a promise', () => {
        const async = defineDataGridPlugin('later', () => Promise.resolve({}));
        const engine = createDataGridEngine({ plugins: [async] });
        expect(engine.use('later' as never)).toBeUndefined();
        expect(engine.getPluginErrors()[0]?.message).toContain('promise');
    });

    it('leaves out a plugin that declares a command install does not register', () => {
        const a = defineDataGridPlugin('cmd', () => ({}), { contributes: { commands: ['cmd.run'] } });
        const engine = createDataGridEngine({ plugins: [a] });
        expect(engine.use('cmd' as never)).toBeUndefined();
        expect(engine.getPluginErrors()[0]?.message).toContain('cmd.run');
    });

    it('refuses a command id that is not named plugin.name', () => {
        const a = defineDataGridPlugin('cmd', (ctx) => (ctx.registerCommand('other.run', () => true), {}));
        const engine = createDataGridEngine({ plugins: [a] });
        expect(engine.use('cmd' as never)).toBeUndefined();
    });

    it('runs commands: false when the command did nothing or does not exist', () => {
        const a = defineDataGridPlugin('cmd', (ctx) => {
            ctx.registerCommand('cmd.yes', () => true, { description: 'Does it.', args: { 'n?': 'number' } });
            ctx.registerCommand('cmd.no', () => false);
            ctx.registerCommand('cmd.boom', () => {
                throw new Error('x');
            });
            ctx.registerCommand('cmd.args', ({ args }) => args?.['n'] === 2);
            return {};
        });
        const engine = createDataGridEngine({ plugins: [a] });
        expect(engine.executeCommand('cmd.yes')).toBe(true);
        expect(engine.executeCommand('cmd.no')).toBe(false);
        expect(engine.executeCommand('cmd.missing')).toBe(false);
        expect(engine.executeCommand('cmd.boom')).toBe(false);
        expect(engine.executeCommand('cmd.args', { n: 2 })).toBe(true);
        expect(engine.hasCommand('cmd.yes')).toBe(true);
        expect(engine.listCommands().find((c) => c.id === 'cmd.yes')).toEqual({ args: { 'n?': 'number' }, description: 'Does it.', id: 'cmd.yes', plugin: 'cmd' });
    });

    it('lets a later plugin replace a command of the same id', () => {
        const calls: string[] = [];
        const a = defineDataGridPlugin('cmd', (ctx) => (ctx.registerCommand('cmd.go', () => calls.push('a')), {}));
        const b = defineDataGridPlugin('other', (ctx) => (ctx.registerCommand('other.go', () => calls.push('b')), {}));
        const engine = createDataGridEngine({ plugins: [a, b] });
        engine.executeCommand('cmd.go');
        engine.executeCommand('other.go');
        expect(calls).toEqual(['a', 'b']);
    });
});

describe('a plugin of the same name', () => {
    let error: ReturnType<typeof vi.spyOn>;
    beforeEach(() => {
        error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });
    afterEach(() => error.mockRestore());

    it('replaces the default: filterPlugin with options takes the place of the built in one', () => {
        const engine = createDataGridEngine({ data, dataKey: 'id', plugins: [filterPlugin({ functions: { vowel: (v) => /^[aeiou]/i.test(String(v)) } })] });
        expect(engine.getPluginNames().filter((n) => n === 'filter')).toHaveLength(1);
        expect(engine.use('filter')?.registeredModes()).toEqual(['vowel']);
    });

    it('replaces the stage too: a replaced sort does not sort twice', () => {
        const engine = createDataGridEngine({ data, dataKey: 'id', plugins: [sortPlugin()] });
        engine.setSort([{ field: 'price', order: 1 }]);
        expect(engine.use('sort')?.getStats().sorts).toBe(0);
        engine.getRowIndex();
        expect(engine.use('sort')?.getStats().sorts).toBe(1);
    });

    it('a plugin that reads previous keeps the one below and wraps it', () => {
        const calls: string[] = [];
        const guard = defineDataGridPlugin<undefined, any, any>('sort', (ctx) => {
            const previous = ctx.previous;
            return {
                ...previous,
                toggle(field: string, options?: object) {
                    calls.push(`toggle ${field}`);
                    previous.toggle(field, options);
                }
            };
        });
        const engine = createDataGridEngine({ data, dataKey: 'id', plugins: [guard] });
        engine.use('sort')?.toggle('price');
        expect(calls).toEqual(['toggle price']);
        expect(engine.getSort()).toEqual([{ field: 'price', order: 1 }]);
    });

    it('a wrapper of setSort sees the calls of the engine', () => {
        const seen: unknown[] = [];
        const wrap = defineDataGridPlugin<undefined, any, any>('sort', (ctx) => {
            const previous = ctx.previous;
            return { ...previous, setSort: (meta: unknown) => (seen.push(meta), previous.setSort(meta)) };
        });
        const engine = createDataGridEngine({ data, dataKey: 'id', plugins: [wrap] });
        engine.setSort([{ field: 'id', order: -1 }]);
        expect(seen).toHaveLength(1);
        expect(engine.getSort()).toEqual([{ field: 'id', order: -1 }]);
    });

    it('self gives the top of the chain after install and throws before', () => {
        let early: unknown;
        const plugin = defineDataGridPlugin('selfish', (ctx) => {
            try {
                void ctx.self;
            } catch (e) {
                early = e;
            }
            return { hello: () => (ctx.self as { hello: unknown }).hello !== undefined };
        });
        const engine = createDataGridEngine({ plugins: [plugin] });
        expect(early).toBeInstanceOf(Error);
        expect((engine.use(plugin) as { hello(): boolean }).hello()).toBe(true);
    });

    it('a plugin of the failed top keeps the one below', () => {
        const bad = defineDataGridPlugin<unknown, object>('sort', () => {
            throw new Error('nope');
        });
        const engine = createDataGridEngine({ data, dataKey: 'id', plugins: [bad] });
        expect(engine.use('sort')).toBeDefined();
        engine.setSort([{ field: 'id', order: -1 }]);
        expect(engine.getKey(0)).toBe(6);
    });
});

describe('state slices', () => {
    it('defineState reads and writes a slice and runs the stages again', () => {
        const stageRuns: number[] = [];
        const plugin = defineDataGridPlugin('top', (ctx) => {
            const state = ctx.defineState({ count: 2 });
            ctx.defineStage('after', ({ input, rowIndex }) => {
                stageRuns.push(state.count);
                return rowIndex(input.order.slice(0, state.count), state.count);
            });
            return { set: (n: number) => (state.count = n) };
        });
        const engine = createDataGridEngine({ data, dataKey: 'id', plugins: [plugin] });
        expect(engine.getRowCount()).toBe(2);
        const changes: string[] = [];
        engine.onChange((dirty) => changes.push([...dirty].join(',')));
        engine.use(plugin)?.set(4);
        expect(engine.getRowCount()).toBe(4);
        expect(changes).toEqual(['top.count']);
        expect(engine.getSlice('top.count')).toBe(4);
        expect(stageRuns).toEqual([2, 4]);
    });

    it('a write of the same value changes nothing', () => {
        const plugin = defineDataGridPlugin('same', (ctx) => {
            const state = ctx.defineState({ v: 1 });
            return { set: (n: number) => (state.v = n) };
        });
        const engine = createDataGridEngine({ plugins: [plugin] });
        const version = engine.getVersion();
        engine.use(plugin)?.set(1);
        expect(engine.getVersion()).toBe(version);
    });

    it('affectsRows false does not run the pipeline', () => {
        let runs = 0;
        const plugin = defineDataGridPlugin('quiet', (ctx) => {
            const state = ctx.defineState({ shown: false }, { affectsRows: false });
            ctx.defineStage('after', (c) => (runs++, c.input));
            return { show: () => (state.shown = true) };
        });
        const engine = createDataGridEngine({ data, plugins: [plugin] });
        engine.getRowIndex();
        const before = runs;
        engine.use(plugin)?.show();
        engine.getRowIndex();
        expect(runs).toBe(before);
    });

    it('two plugins of different names cannot write one core slice', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const intruder = defineDataGridPlugin<unknown, object>('intruder', (ctx) => ({ state: ctx.defineState({ sort: [] }, { core: true }) }));
        const engine = createDataGridEngine({ plugins: [intruder] });
        expect(engine.use('intruder' as never)).toBeUndefined();
        expect(engine.getPluginErrors()[0]?.message).toContain('slice "sort"');
        spy.mockRestore();
    });

    it('does not create the grid when a core plugin fails and nothing of its name is left', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const broken = defineDataGridPlugin<unknown, object>('pagination', (ctx) => {
            ctx.defineState({ pagination: {} }, { core: true });
            throw new Error('bad');
        });
        expect(() => createDataGridEngine({ plugins: [broken] })).toThrow(/core slice "pagination"/);
        spy.mockRestore();
    });

    it('persistState saves and restores the plugin state with the grid state', () => {
        const plugin = defineDataGridPlugin('mem', (ctx) => {
            const state = ctx.defineState({ n: 1 });
            ctx.persistState({ restore: (v) => (state.n = (v as { n: number }).n), save: () => ({ n: state.n }) });
            return { get: () => state.n, set: (n: number) => (state.n = n) };
        });
        const engine = createDataGridEngine({ plugins: [plugin] });
        engine.use(plugin)?.set(7);
        const snapshot = engine.getState(['plugins']);
        expect(snapshot.plugins).toEqual({ mem: { n: 7 } });
        engine.use(plugin)?.set(1);
        engine.applyState(snapshot);
        expect(engine.use(plugin)?.get()).toBe(7);
    });

    it('prepareData reshapes the rows and derives marks fields a plugin makes', () => {
        const plugin = defineDataGridPlugin('flat', (ctx) => {
            ctx.prepareData((rows) => rows.map((r) => ({ ...(r as object), flag: true })));
            ctx.derives((f) => f === 'virtual');
            return {};
        });
        const engine = createDataGridEngine({ data: [{ id: 1 }], dataKey: 'id', plugins: [plugin] });
        expect(engine.getItem(0)).toEqual({ id: 1, flag: true });
    });

    it('onUnmounted callbacks run when the grid is destroyed', () => {
        const done = vi.fn();
        const plugin = defineDataGridPlugin('bye', (ctx) => (ctx.onUnmounted(done), {}));
        const engine = createDataGridEngine({ plugins: [plugin] });
        engine.destroy();
        expect(done).toHaveBeenCalledTimes(1);
        engine.destroy();
        expect(done).toHaveBeenCalledTimes(1);
    });
});

describe('stages', () => {
    let error: ReturnType<typeof vi.spyOn>;
    beforeEach(() => {
        error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });
    afterEach(() => error.mockRestore());

    it('runs stages in the order of their places and by order inside a place', () => {
        const order: string[] = [];
        const plugin = defineDataGridPlugin('ord', (ctx) => {
            ctx.defineStage('after', (c) => (order.push('after'), c.input));
            ctx.defineStage('paginate', (c) => (order.push('paginate'), c.input));
            ctx.defineStage('group', (c) => (order.push('group:b'), c.input), { order: 5 });
            ctx.defineStage('group', (c) => (order.push('group:a'), c.input), { order: -5 });
            ctx.defineStage('viewport', (c) => (order.push('viewport'), c.input));
            ctx.defineStage('source', (c) => (order.push('source'), c.input));
            return {};
        });
        createDataGridEngine({ data, plugins: [plugin] }).getRowIndex();
        expect(order).toEqual(['source', 'group:a', 'group:b', 'paginate', 'viewport', 'after']);
    });

    it('a stage that throws is skipped, reported once and listed', () => {
        const stageErrors: unknown[] = [];
        const plugin = defineDataGridPlugin('flaky', (ctx) => {
            ctx.defineStage('sort', () => {
                throw new Error('stage boom');
            });
            return {};
        });
        const engine = createDataGridEngine({ data, dataKey: 'id', plugins: [plugin] });
        engine.events.on('stageErrorChange', (e) => stageErrors.push(e));
        engine.getRowIndex();
        engine.invalidateStages();
        engine.getRowIndex();
        expect(engine.getRowCount()).toBe(6);
        expect(engine.getStageErrors()).toEqual([{ message: 'stage boom', plugin: 'flaky', stage: 'sort' }]);
        expect(error).toHaveBeenCalledTimes(1);
    });

    it('a filter stage that fails leaves no rows', () => {
        const plugin = defineDataGridPlugin('badfilter', (ctx) => {
            ctx.defineStage('filter', () => {
                throw new Error('no');
            });
            return {};
        });
        const engine = createDataGridEngine({ data, plugins: [plugin] });
        expect(engine.getRowCount()).toBe(0);
    });

    it('a stage that returns something else than a row index is skipped', () => {
        const plugin = defineDataGridPlugin('junk', (ctx) => {
            ctx.defineStage('after', () => ({}) as never);
            return {};
        });
        const engine = createDataGridEngine({ data, plugins: [plugin] });
        expect(engine.getRowCount()).toBe(6);
        expect(engine.getStageErrors()[0]?.message).toContain('not a row index');
    });

    it('a stage that returns its input keeps the row index version', () => {
        const plugin = defineDataGridPlugin('idle', (ctx) => (ctx.defineStage('after', (c) => c.input), {}));
        const engine = createDataGridEngine({ data, plugins: [plugin] });
        expect(engine.getRowIndex()).toBe(engine.getSourceRows());
    });

    it('the cache of a plugin is shared with its stages and emptied when the data is replaced', () => {
        let seen: unknown;
        const plugin = defineDataGridPlugin('cached', (ctx) => {
            ctx.defineStage('after', (c) => ((c.cache['hits'] = ((c.cache['hits'] as number) ?? 0) + 1), (seen = c.cache['hits']), c.input));
            return { cache: ctx.cache };
        });
        const engine = createDataGridEngine({ data, plugins: [plugin] });
        engine.getRowIndex();
        expect(seen).toBe(1);
        engine.setData(makeProducts(3));
        engine.getRowIndex();
        expect(seen).toBe(1);
    });
});

describe('plugins list after creation', () => {
    it('logs DataGrid error 129 when the names change and keeps the grid', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const engine = createDataGridEngine({ data, plugins: [paginationPlugin()] });
        expect(engine.setPlugins([paginationPlugin()])).toBe(true);
        expect(spy).not.toHaveBeenCalled();
        expect(engine.setPlugins([])).toBe(false);
        expect(spy.mock.calls[0]?.[0]).toMatch(/DataGrid error 129/);
        expect(engine.use('pagination')).toBeDefined();
        spy.mockRestore();
    });

    it('setOptions with another plugin list logs error 129 once', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const engine = createDataGridEngine({ data });
        engine.setOptions({ plugins: [paginationPlugin()] });
        engine.setOptions({ plugins: [paginationPlugin()] });
        expect(spy).toHaveBeenCalledTimes(1);
        spy.mockRestore();
    });
});

describe('missing plugins', () => {
    it('logs one console.error per missing plugin and returns the empty result', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const engine = createDataGridEngine({ data, dataKey: 'id' });
        expect(engine.setPage(2)).toBe(false);
        expect(engine.setRows(5)).toBe(false);
        expect(spy).toHaveBeenCalledTimes(1);
        expect(spy.mock.calls[0]?.[0]).toContain('paginationPlugin()');
        expect(spy.mock.calls[0]?.[0]).toContain('[plugins]="plugins"');
        expect(engine.frozenRowCount()).toBe(0);
        engine.moveColumns(['a'], 0);
        expect(spy).toHaveBeenCalledTimes(2);
        spy.mockRestore();
    });

    it('the paginator input without the plugin logs once', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        createDataGridEngine({ data, paginator: true });
        expect(spy).toHaveBeenCalledTimes(1);
        spy.mockRestore();
    });

    it('frozen rows without the plugin log once', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        createDataGridEngine({ data, dataKey: 'id', frozenValue: [data[0]!] });
        expect(spy.mock.calls[0]?.[0]).toContain('frozenPlugin()');
        spy.mockRestore();
    });
});

describe('key bindings', () => {
    const input = (key: string, extra: Partial<{ ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean; code: string }> = {}) => ({
        altKey: false,
        ctrlKey: false,
        key,
        metaKey: false,
        shiftKey: false,
        ...extra
    });

    it('parses modifiers and keys', () => {
        expect(parseKeyBinding('Mod+Shift+K')).toEqual({ alt: false, ctrl: false, key: 'k', meta: false, mod: true, shift: true });
        expect(parseKeyBinding('Alt+ArrowLeft')?.key).toBe('ArrowLeft');
        expect(parseKeyBinding('Ctrl++')?.key).toBe('+');
        expect(parseKeyBinding('Hyper+K')).toBeNull();
        expect(parseKeyBinding('')).toBeNull();
    });

    it('matches Mod as Cmd or Ctrl on every platform, as the original does', () => {
        const binding = parseKeyBinding('Mod+K')!;
        expect(matchKeyBinding(binding, input('k', { metaKey: true }), true)).toBe(true);
        expect(matchKeyBinding(binding, input('k', { ctrlKey: true }), true)).toBe(true);
        expect(matchKeyBinding(binding, input('k', { ctrlKey: true, metaKey: true }), true)).toBe(false);
        expect(matchKeyBinding(binding, input('k', {}), true)).toBe(false);
        expect(matchKeyBinding(parseKeyBinding('Ctrl+K')!, input('k', { metaKey: true }), true)).toBe(false);
        expect(matchKeyBinding(binding, input('k', { ctrlKey: true }), false)).toBe(true);
        expect(matchKeyBinding(binding, input('K', { ctrlKey: true }), false)).toBe(true);
    });

    it('matches a letter by the typed character and falls back to the physical key off a Latin layout', () => {
        const binding = parseKeyBinding('Mod+Z')!;
        expect(matchKeyBinding(binding, input('я', { ctrlKey: true, code: 'KeyZ' }), false)).toBe(true);
        expect(matchKeyBinding(binding, input('я', { ctrlKey: true, code: 'KeyY' }), false)).toBe(false);
    });

    it('does not match when an extra modifier is held', () => {
        expect(matchKeyBinding(parseKeyBinding('Alt+T')!, input('t', { altKey: true, shiftKey: true }), false)).toBe(false);
        expect(matchKeyBinding(parseKeyBinding('Insert')!, input('Insert', { ctrlKey: true }), false)).toBe(false);
    });

    it('Mod+K clashes with Ctrl+K and Meta+K', () => {
        const mod = parseKeyBinding('Mod+K')!;
        expect(bindingsClash(mod, parseKeyBinding('Ctrl+K')!)).toBe(true);
        expect(bindingsClash(mod, parseKeyBinding('Meta+K')!)).toBe(true);
        expect(bindingsClash(mod, parseKeyBinding('Mod+J')!)).toBe(false);
        expect(bindingsClash(parseKeyBinding('Ctrl+K')!, parseKeyBinding('Meta+K')!)).toBe(false);
    });

    const keyed = (name: string, keys: Record<string, string>, context: 'body' | 'header' | 'grid' = 'body') =>
        defineDataGridPlugin(
            name,
            (ctx) => {
                for (const id of Object.values(keys)) ctx.registerCommand(id, () => true);
                return {};
            },
            { contributes: { commands: Object.values(keys), keymap: { [context]: keys } } }
        );

    it('runs the command of a key through handleKey', () => {
        const ran: unknown[] = [];
        const plugin = defineDataGridPlugin(
            'top',
            (ctx) => {
                ctx.registerCommand('top.toggle', (c) => (ran.push(c.cell), true));
                return {};
            },
            { contributes: { commands: ['top.toggle'], keymap: { body: { 'Alt+T': 'top.toggle' } } } }
        );
        const engine = createDataGridEngine({ data, dataKey: 'id', plugins: [plugin] });
        engine.registerColumn({ field: 'id' });
        engine.ready();
        engine.focusCell(2, 'id');
        const result = engine.handleKey({ altKey: true, ctrlKey: false, key: 't', metaKey: false, shiftKey: false });
        expect(result).toEqual({ command: 'top.toggle', handled: true });
        expect(ran).toEqual([{ field: 'id', key: 2 }]);
    });

    it('a clashing key is refused with error 65 and the plugin stays', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const a = keyed('a', { 'Mod+K': 'a.run' });
        const b = keyed('b', { 'Ctrl+K': 'b.run' });
        const engine = createDataGridEngine({ plugins: [a, b] });
        expect(engine.use('b' as never)).toBeDefined();
        expect(engine.getPluginErrors().some((e) => e.message.includes('error 65'))).toBe(true);
        expect(engine.hasCommand('b.run')).toBe(true);
        spy.mockRestore();
    });

    it('a key in grid clashes with the same key in body or header', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const a = keyed('a', { F9: 'a.run' }, 'grid');
        const b = keyed('b', { F9: 'b.run' }, 'header');
        const engine = createDataGridEngine({ plugins: [a, b] });
        expect(engine.getPluginErrors()).toHaveLength(1);
        spy.mockRestore();
    });

    it('refuses a key that does not parse and an unknown context', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const a = keyed('a', { 'Hyper+K': 'a.run' });
        const b = keyed('b', { F9: 'b.run' }, 'nowhere' as never);
        const engine = createDataGridEngine({ plugins: [a, b] });
        expect(engine.getPluginErrors()).toHaveLength(2);
        spy.mockRestore();
    });
});
