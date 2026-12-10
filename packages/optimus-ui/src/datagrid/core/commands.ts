/**
 * `commandsPlugin(options)`: every feature as a named command with typed arguments, for a toolbar, a palette, a test or a model.
 * `run(id, args)` checks the arguments against the list before the command runs; `list()` is the catalog.
 *
 * The catalog of the features that need no plugin of their own (sort, filter, selection, pagination, columns, frozen rows) is registered here
 * under the namespaces they use; plugins register their own (`editing.commit`, `history.undo`, `export.csv`).
 */
import type { DataGridColumnFilterMeta, DataGridFilterMatchMode, DataGridCommandArgs, DataGridCommandsApi, DataGridCommandsOptions, DataGridKey, DataGridPlugin, DataGridSortMeta } from '@openng/optimus-ui/types/datagrid';
import type { DataGridEngine } from './engine';
import { defineDataGridPlugin, withPluginOptions } from './plugin';
import { createSelection } from './selection';

/** The argument types a command text may start with, as `string: the column field`. */
export type DataGridCommandArgType = 'string' | 'number' | 'boolean' | 'key' | 'keys' | 'array' | 'object' | 'value';

const ARG_TYPES: ReadonlySet<string> = new Set(['string', 'number', 'boolean', 'key', 'keys', 'array', 'object', 'value']);

interface ParsedArg {
    readonly name: string;
    readonly optional: boolean;
    readonly type: DataGridCommandArgType | null;
}

/** Reads the argument list of a command from its meta: names with `?` when optional, the type in words at the start of the text. */
export function parseCommandArgs(args: Readonly<Record<string, string>> | undefined): ParsedArg[] {
    return Object.entries(args ?? {}).map(([key, text]) => {
        const optional = key.endsWith('?');
        const head = /^([a-z]+)\b/.exec(text)?.[1] ?? '';
        return { name: optional ? key.slice(0, -1) : key, optional, type: ARG_TYPES.has(head) ? (head as DataGridCommandArgType) : null };
    });
}

const isKey = (value: unknown): boolean => typeof value === 'string' || typeof value === 'number' || typeof value === 'bigint';

function matchesType(value: unknown, type: DataGridCommandArgType | null): boolean {
    switch (type) {
        case 'string':
            return typeof value === 'string';
        case 'number':
            return typeof value === 'number' && !Number.isNaN(value);
        case 'boolean':
            return typeof value === 'boolean';
        case 'key':
            return isKey(value);
        case 'keys':
            return Array.isArray(value) && value.every(isKey);
        case 'array':
            return Array.isArray(value);
        case 'object':
            return value !== null && typeof value === 'object' && !Array.isArray(value);
        default:
            return true;
    }
}

/** Checks arguments against the list of a command. Returns the reason they do not fit, or null. */
export function checkCommandArgs(args: Readonly<Record<string, string>> | undefined, given: DataGridCommandArgs): string | null {
    const parsed = parseCommandArgs(args);
    const known = new Set(parsed.map((arg) => arg.name));
    for (const name of Object.keys(given)) if (!known.has(name)) return `it has no argument named "${name}"`;
    for (const arg of parsed) {
        const value = given[arg.name];
        if (value === undefined) {
            if (!arg.optional) return `the argument "${arg.name}" is missing`;
            continue;
        }
        if (!matchesType(value, arg.type)) return `the argument "${arg.name}" must be ${arg.type === 'key' ? 'a row key' : arg.type === 'keys' ? 'a list of row keys' : `a ${arg.type}`}`;
    }
    return null;
}

/** The commands the plugin registers: id, meta and what they do. Available while `when` says so. */
interface Entry {
    readonly args?: Readonly<Record<string, string>>;
    readonly description: string;
    readonly run: (engine: DataGridEngine, args: DataGridCommandArgs) => unknown;
    readonly when?: (engine: DataGridEngine) => boolean;
}

const str = (args: DataGridCommandArgs, name: string): string => args[name] as string;

const CATALOG: Readonly<Record<string, Entry>> = {
    'columns.freeze': {
        args: { field: 'string: the column field', frozen: "value: 'start', 'end' or false" },
        description: 'Freeze a column at the start or the end, or release it with false.',
        run: (engine, args) => {
            const frozen = args['frozen'];
            if (frozen !== false && frozen !== 'start' && frozen !== 'end') return false;
            engine.setColumnFrozen(str(args, 'field'), frozen);
            return true;
        }
    },
    'columns.hide': { args: { field: 'string: the column field' }, description: 'Hide a column.', run: (engine, args) => (engine.columns.has(str(args, 'field')) ? (engine.setColumnsHidden([str(args, 'field')], true), true) : false) },
    'columns.move': {
        args: { field: 'string: the column field', position: 'number: the new place, from 0' },
        description: 'Move a column to a position.',
        run: (engine, args) => (engine.columns.has(str(args, 'field')) ? (engine.columns.move(str(args, 'field'), args['position'] as number), true) : false)
    },
    'columns.show': { args: { field: 'string: the column field' }, description: 'Show a hidden column.', run: (engine, args) => (engine.columns.has(str(args, 'field')) ? (engine.setColumnsHidden([str(args, 'field')], false), true) : false) },
    'columns.width': {
        args: { field: 'string: the column field', width: 'number: the width in pixels' },
        description: 'Set the width of a column, held to its minWidth and maxWidth.',
        run: (engine, args) => (engine.columns.has(str(args, 'field')) ? (engine.setColumnWidth(str(args, 'field'), args['width'] as number), true) : false)
    },
    'filter.clear': { description: 'Remove every filter, the global one included.', run: (engine) => (engine.clearFilters(), true) },
    'filter.clearField': {
        args: { field: 'string: the column field' },
        description: 'Clear the filter of a column.',
        run: (engine, args) => (engine.use('filter')?.clearFieldFilter(str(args, 'field')), true)
    },
    'filter.global': { args: { value: 'string: the text to match' }, description: 'Set the global filter text.', run: (engine, args) => (engine.setGlobalFilter(str(args, 'value')), true) },
    'filter.set': {
        args: { field: 'string: the column field', 'matchMode?': "string: the match mode, such as 'contains' or 'equals'", value: 'value: the value to match' },
        description: 'Filter a column by a value.',
        run: (engine, args) => {
            const meta: DataGridColumnFilterMeta = { matchMode: (args['matchMode'] as DataGridFilterMatchMode | undefined) ?? 'contains', value: args['value'] };
            engine.use('filter')?.setFieldFilter(str(args, 'field'), meta);
            return true;
        }
    },
    'frozen.rows': {
        args: { 'bottom?': 'keys: the rows frozen at the bottom', 'top?': 'keys: the rows frozen under the header' },
        description: 'Freeze rows by key at the top and at the bottom.',
        run: (engine, args) => {
            const frozen = engine.use('frozen');
            if (!frozen) return false;
            if (args['top']) frozen.setFrozen(args['top'] as DataGridKey[]);
            if (args['bottom']) frozen.setFrozenBottom(args['bottom'] as DataGridKey[]);
            return true;
        },
        when: (engine) => engine.hasPlugin('frozen')
    },
    'pagination.first': { description: 'Go to the first page.', run: (engine) => engine.setPage(0), when: (engine) => engine.hasPlugin('pagination') },
    'pagination.last': {
        description: 'Go to the last page.',
        run: (engine) => engine.setPage(Math.max(0, (engine.use('pagination')?.getState().pageCount ?? 1) - 1)),
        when: (engine) => engine.hasPlugin('pagination')
    },
    'pagination.next': { description: 'Go to the next page.', run: (engine) => engine.setPage((engine.use('pagination')?.getState().page ?? 0) + 1), when: (engine) => engine.hasPlugin('pagination') },
    'pagination.page': { args: { page: 'number: the page, from 0' }, description: 'Go to a page.', run: (engine, args) => engine.setPage(args['page'] as number), when: (engine) => engine.hasPlugin('pagination') },
    'pagination.previous': { description: 'Go to the previous page.', run: (engine) => engine.setPage((engine.use('pagination')?.getState().page ?? 0) - 1), when: (engine) => engine.hasPlugin('pagination') },
    'pagination.rows': { args: { rows: 'number: rows per page' }, description: 'Change the rows per page.', run: (engine, args) => engine.setRows(args['rows'] as number), when: (engine) => engine.hasPlugin('pagination') },
    'selection.clear': { description: 'Clear the selection.', run: (engine) => (engine.clearSelection(), true) },
    'selection.only': { args: { key: 'key: the row key' }, description: 'Select one row and nothing else.', run: (engine, args) => (engine.use('selection')?.selectOnly(args['key'] as DataGridKey), true) },
    'selection.select': {
        args: { keys: 'keys: the row keys' },
        description: 'Add rows to the selection.',
        run: (engine, args) => {
            const current = engine.getSelection();
            engine.setSelection(createSelection({ all: current.all, keys: [...current.keys, ...(args['keys'] as DataGridKey[])], ranges: current.ranges }));
            return true;
        }
    },
    'selection.selectAll': { description: 'Select every row.', run: (engine) => (engine.selectAll(), true) },
    'sort.clear': { description: 'Remove the sort.', run: (engine) => (engine.setSort([]), true) },
    'sort.set': {
        args: { sort: 'array: the sort as { field, order } items, order 1 or -1' },
        description: 'Replace the sort.',
        run: (engine, args) => (engine.setSort(args['sort'] as DataGridSortMeta[]), true)
    },
    'sort.toggle': {
        args: { field: 'string: the column field', 'multiple?': 'boolean: keep the other sorted columns' },
        description: 'Sort a column, as a press on its header does.',
        run: (engine, args) => (engine.toggleSort(str(args, 'field'), { shiftKey: args['multiple'] === true }), true)
    }
};

type Options = DataGridCommandsOptions;

/** The commands plugin. */
export function commandsPlugin(options?: Options): DataGridPlugin<Options, DataGridCommandsApi> {
    const plugin = defineDataGridPlugin<Options, DataGridCommandsApi>(
        'commands',
        (context) => {
            const engine = context.engine as DataGridEngine;
            const opts = (context.options ?? {}) as Options;
            const available = new Map<string, Entry>();
            const refusedOnce = new Set<string>();

            for (const [id, entry] of Object.entries(CATALOG)) {
                available.set(id, entry);
                context.registerCommand(id, ({ args }) => entry.run(engine, args ?? {}), { ...(entry.args ? { args: entry.args } : {}), description: entry.description });
            }
            const stop = engine.addCommandHook({
                after: (id, args, result) => opts.after?.(id, args, result),
                before: (id, args) => (opts.before?.(id, args) === false ? false : undefined)
            });
            context.onUnmounted(stop);

            const isAvailable = (id: string): boolean => {
                if (!engine.hasCommand(id)) return false;
                const entry = available.get(id);
                return entry?.when ? entry.when(engine) : true;
            };

            const api: DataGridCommandsApi = {
                can: isAvailable,
                list: () => engine.listCommands().filter((command) => isAvailable(command.id)),
                run(id, args = {}) {
                    if (!isAvailable(id)) return undefined;
                    const meta = engine.listCommands().find((command) => command.id === id);
                    const reason = checkCommandArgs(meta?.args, args);
                    if (reason) {
                        if (opts.refused) opts.refused(id, args, reason);
                        else if (!refusedOnce.has(id)) {
                            refusedOnce.add(id);
                            engine.reportProblem('commands', `the command ${id} was not run: ${reason}`);
                        }
                        return undefined;
                    }
                    const outcome = engine.invokeCommand(id, { args }, true);
                    return outcome.ran ? (outcome.result === undefined ? true : outcome.result) : undefined;
                }
            };
            return api;
        },
        {
            contributes: {
                commandNamespaces: ['sort', 'filter', 'selection', 'pagination', 'columns', 'frozen'],
                commands: Object.keys(CATALOG)
            },
            modes: ['client', 'server', 'infinite']
        }
    );
    return options ? withPluginOptions(plugin, options) : plugin;
}
