/**
 * The plugin system: `defineDataGridPlugin`, the registry that installs a list of plugins into one grid, and the rules around them
 * (requires, conflicts, modes, chains of one name, state slices, commands, key bindings, errors).
 *
 * Sorting, filtering and selection are plugins too: the engine puts them first in every list, and a plugin of the same name later in the list
 * (`filterPlugin({ ... })`) replaces the default.
 */
import type {
    DataGridCommand,
    DataGridCommandContext,
    DataGridCommandDescription,
    DataGridCommandMeta,
    DataGridCoreSlice,
    DataGridDataMode,
    DataGridInstance,
    DataGridKeyContext,
    DataGridKeyBinding,
    DataGridKeyInput,
    DataGridPlugin,
    DataGridPluginApi,
    DataGridPluginContext,
    DataGridPluginDefinition,
    DataGridPluginEntry,
    DataGridPluginErrorEvent,
    DataGridPluginInstall,
    DataGridPluginMap,
    DataGridPluginOptions,
    DataGridPluginStage,
    DataGridPluginStateHandlers,
    DataGridRowIndexExtras,
    DataGridSlice,
    DataGridStage,
    DataGridStageOptions,
    DataGridStateOptions,
    RowIndex
} from '@openng/optimus-ui/types/datagrid';
import { createOnce } from './util';

/** The plugin API version this engine speaks. Zero while the grid is in beta. */
export const DATA_GRID_PLUGIN_API_VERSION = 0 as const;

/** The places of the row pipeline, in the order they run. */
export const DATA_GRID_PLUGIN_STAGES: readonly DataGridPluginStage[] = ['source', 'filter', 'sort', 'group', 'paginate', 'viewport', 'after'];

/** The core slices of the grid. A plugin that writes one of them takes the place of the built in plugin of that slice. */
export const DATA_GRID_CORE_SLICES: ReadonlySet<string> = new Set<DataGridCoreSlice>([
    'columns',
    'order',
    'selection',
    'viewport',
    'editing',
    'focus',
    'sort',
    'filters',
    'data',
    'history',
    'changes',
    'group',
    'detail',
    'loading',
    'pagination',
    'frozen',
    'pivot'
]);

/** Formats the message of a numbered DataGrid error. */
export function dataGridError(code: number, message: string): string {
    return `DataGrid error ${code}: ${message}`;
}

/** An error that stops the grid from being created: a combination of plugins that cannot work. */
export class DataGridSetupError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'DataGridSetupError';
    }
}

/**
 * Makes a plugin. `install` runs once per grid, when the grid is created, and returns the API of the plugin; keep everything the plugin
 * remembers inside it, because one plugin object can be in the list of any number of grids.
 */
export function defineDataGridPlugin<TOptions = unknown, TExpose = unknown, TSelf = unknown>(name: string, install: DataGridPluginInstall<TOptions, TExpose, TSelf>, definition: DataGridPluginDefinition = {}): DataGridPlugin<TOptions, TExpose> {
    if (typeof name !== 'string' || name.length === 0 || /[.\s]/.test(name)) {
        throw new DataGridSetupError(`DataGrid: a plugin name is one word without dots or spaces, "${name}" is not.`);
    }
    return Object.freeze({ datagrid: Object.freeze({ ...definition }), install: install as unknown as DataGridPluginInstall<TOptions, TExpose, TExpose>, name, pluginApiVersion: DATA_GRID_PLUGIN_API_VERSION });
}

/** A copy of a plugin that carries the options of its factory, laid under the options of a `[plugin, options]` pair. */
export function withPluginOptions<TOptions, TExpose>(plugin: DataGridPlugin<TOptions, TExpose>, defaults: TOptions | undefined): DataGridPlugin<TOptions, TExpose> {
    return Object.freeze({ ...plugin, defaults });
}

/** Makes the `[plugin, options]` pair of the `plugins` list, with the options checked against the options type of the plugin. */
export function pluginEntry<P extends DataGridPlugin<any, any>>(plugin: P, options: DataGridPluginOptions<P>): readonly [P, DataGridPluginOptions<P>] {
    return [plugin, options] as const;
}

/** The plugin of an entry of the `plugins` list. */
export function pluginOfEntry(entry: DataGridPluginEntry): DataGridPlugin<unknown, unknown> {
    return (Array.isArray(entry) ? entry[0] : entry) as DataGridPlugin<unknown, unknown>;
}

/** The names of the plugins of a list, in order. */
export function pluginNames(entries: readonly DataGridPluginEntry[]): string[] {
    return entries.map((entry) => pluginOfEntry(entry).name);
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Key bindings                                                                                                                         */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** Reads a key binding written as `Mod+Shift+K`: modifiers `Mod`, `Ctrl`, `Meta`, `Alt` and `Shift`, then a `KeyboardEvent.key` name. */
export function parseKeyBinding(text: string): DataGridKeyBinding | null {
    if (typeof text !== 'string' || text.length === 0) return null;
    let rest = text;
    let key: string;
    if (rest.endsWith('++')) {
        key = '+';
        rest = rest.slice(0, -2);
    } else if (rest === '+') return null;
    else {
        const cut = rest.lastIndexOf('+');
        key = cut < 0 ? rest : rest.slice(cut + 1);
        rest = cut < 0 ? '' : rest.slice(0, cut);
    }
    if (!key) return null;
    let alt = false;
    let ctrl = false;
    let meta = false;
    let mod = false;
    let shift = false;
    for (const part of rest === '' ? [] : rest.split('+')) {
        switch (part.toLowerCase()) {
            case 'mod':
                mod = true;
                break;
            case 'ctrl':
                ctrl = true;
                break;
            case 'meta':
                meta = true;
                break;
            case 'alt':
                alt = true;
                break;
            case 'shift':
                shift = true;
                break;
            default:
                return null;
        }
    }
    return { alt, ctrl, key: key.length === 1 ? key.toLowerCase() : key, meta, mod, shift };
}

const LATIN = /^[a-z0-9]$/i;

/** Whether a key press matches a binding. `Mod` is Cmd on a Mac and Ctrl elsewhere. */
export function matchKeyBinding(binding: DataGridKeyBinding, input: DataGridKeyInput, _mac: boolean): boolean {
    // `Mod` is Cmd on a Mac and Ctrl elsewhere on the page, but the original reacts to either key on every platform (Ctrl+Z and Meta+Shift+Z both undo and
    // redo in Chrome on a Mac), so a `Mod` binding takes exactly one of the two. A plain `Ctrl` or `Meta` binding stays strict.
    if (binding.alt !== input.altKey) return false;
    if (binding.mod) {
        if (input.ctrlKey === input.metaKey) return false;
    } else if (binding.ctrl !== input.ctrlKey || binding.meta !== input.metaKey) return false;
    const single = binding.key.length === 1;
    const shiftInherent = single && !LATIN.test(binding.key);
    if (!shiftInherent && binding.shift !== input.shiftKey) return false;
    if (!single) return input.key.toLowerCase() === binding.key.toLowerCase();
    const typed = input.key.length === 1 ? input.key.toLowerCase() : input.key;
    if (typed.length === 1 && (LATIN.test(typed) || !LATIN.test(binding.key))) return typed === binding.key;
    // The typed character is no Latin letter or digit (a Cyrillic layout): the physical key decides.
    const code = input.code ?? '';
    return /^[a-z]$/i.test(binding.key) ? code === `Key${binding.key.toUpperCase()}` : /^[0-9]$/.test(binding.key) ? code === `Digit${binding.key}` : false;
}

/** Whether two bindings press the same key: `Mod+K` clashes with `Ctrl+K` and with `Meta+K`. */
export function bindingsClash(a: DataGridKeyBinding, b: DataGridKeyBinding): boolean {
    if (a.key.toLowerCase() !== b.key.toLowerCase() || a.alt !== b.alt || a.shift !== b.shift) return false;
    if (a.mod && b.mod) return a.ctrl === b.ctrl && a.meta === b.meta;
    if (a.mod) return b.ctrl || b.meta || b.mod;
    if (b.mod) return a.ctrl || a.meta;
    return a.ctrl === b.ctrl && a.meta === b.meta;
}

function contextsOverlap(a: DataGridKeyContext, b: DataGridKeyContext): boolean {
    return a === b || a === 'grid' || b === 'grid';
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* The registry                                                                                                                         */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

/** What the registry needs from the grid that owns it. */
export interface DataGridPluginHost {
    readonly dataMode: () => DataGridDataMode;
    readonly engine: () => DataGridInstance;
    readonly isMac: () => boolean;
    /** Marks a slice as claimed with its starting value. No notice goes out. */
    initSlice(slice: DataGridSlice, value: unknown): void;
    invalidateField(fields: readonly string[]): void;
    patchOrder(index: RowIndex): void;
    readSlice(slice: DataGridSlice): unknown;
    /** Reports a failure of a plugin: to the console, to `getPluginErrors()` and to `pluginError`. */
    report(event: DataGridPluginErrorEvent, message: string): void;
    stateChanged(): void;
    touch(slice: DataGridSlice): void;
    writeSlice(slice: DataGridSlice, value: unknown, affectsRows: boolean): void;
}

interface StageEntry {
    readonly order: number;
    readonly place: DataGridPluginStage;
    readonly record: PluginRecord;
    readonly run: DataGridStage;
    readonly seq: number;
}

interface PluginRecord {
    active: boolean;
    api: unknown;
    readonly cache: Record<string, unknown>;
    readonly columnar: Array<(source: unknown) => void>;
    readonly commands: Set<string>;
    readonly coreSlices: Set<string>;
    readonly derives: Array<(field: string) => boolean>;
    readonly index: number;
    readonly name: string;
    readonly options: unknown;
    readonly plugin: DataGridPlugin<unknown, unknown>;
    persist: DataGridPluginStateHandlers | null;
    readonly prepare: Array<(rows: readonly unknown[]) => readonly unknown[]>;
    readPrevious: boolean;
    readonly slices: Set<string>;
    readonly unmounted: Array<() => void>;
}

/** Hooks around every command run, for `commandsPlugin({ before, after })`. */
export interface DataGridCommandHook {
    after?(id: string, args: Readonly<Record<string, unknown>>, result: unknown): void;
    before?(id: string, args: Readonly<Record<string, unknown>>): boolean | void;
}

interface CommandEntry {
    readonly fn: DataGridCommand;
    readonly meta: DataGridCommandMeta | undefined;
    readonly record: PluginRecord;
}

interface KeyEntry {
    readonly binding: DataGridKeyBinding;
    readonly command: string;
    readonly context: DataGridKeyContext;
    readonly record: PluginRecord;
    /** A fallback binding: it may share its key with another plugin and runs after it when that one did not handle the key. */
    readonly shared: boolean;
}

/** The names of the plugins whose slice is a core slice: when one of these fails with nothing of its name left, the grid is not made. */
export const DATA_GRID_CORE_PLUGINS: Readonly<Record<string, DataGridCoreSlice>> = {
    filter: 'filters',
    frozen: 'frozen',
    pagination: 'pagination',
    selection: 'selection',
    sort: 'sort'
};

/** Installs a list of plugins into one grid and answers what the grid needs to know about them afterwards. */
export class DataGridPluginRegistry {
    readonly #host: DataGridPluginHost;
    readonly #chains = new Map<string, PluginRecord[]>();
    readonly #commands = new Map<string, CommandEntry>();
    readonly #hooks = new Set<DataGridCommandHook>();
    readonly #keys: KeyEntry[] = [];
    readonly #owners = new Map<string, PluginRecord>();
    readonly #records: PluginRecord[] = [];
    readonly #stages: StageEntry[] = [];
    readonly #once = createOnce();
    #stageSeq = 0;
    #destroyed = false;

    constructor(host: DataGridPluginHost) {
        this.#host = host;
    }

    /** The names of the installed plugins in install order, replaced ones left out. */
    names(): string[] {
        return [...new Set(this.#records.filter((r) => r.active).map((r) => r.name))];
    }

    has(name: string): boolean {
        return this.#top(name) !== undefined;
    }

    /** The API of a plugin by name or plugin object, or undefined while it is not installed. */
    use(target: string | { readonly name: string }): unknown {
        return this.#top(typeof target === 'string' ? target : target.name)?.api;
    }

    /**
     * Installs a list of plugins. A combination that cannot work throws a {@link DataGridSetupError} that names the plugins; a plugin
     * whose own install fails is left out and reported.
     */
    install(entries: readonly DataGridPluginEntry[]): void {
        const items = entries.map((entry) => ({ plugin: pluginOfEntry(entry), pair: Array.isArray(entry) ? (entry[1] as unknown) : undefined, hasPair: Array.isArray(entry) }));
        this.#validate(items.map((item) => item.plugin));
        for (const index of this.#order(items.map((item) => item.plugin))) {
            const item = items[index] as (typeof items)[number];
            this.#installOne(item.plugin, item.hasPair ? item.pair : undefined, item.hasPair);
        }
    }

    /** The stages of a place of the pipeline, in the order they run. */
    stages(place: DataGridPluginStage): ReadonlyArray<{ readonly plugin: string; readonly run: DataGridStage; readonly cache: Record<string, unknown> }> {
        return this.#stages
            .filter((stage) => stage.place === place && stage.record.active)
            .sort((a, b) => a.order - b.order || a.seq - b.seq)
            .map((stage) => ({ cache: stage.record.cache, plugin: stage.record.name, run: stage.run }));
    }

    /** Whether any plugin makes the values of a field in its own stage. */
    derives(field: string): boolean {
        return this.#records.some((record) => record.active && record.derives.some((test) => test(field)));
    }

    /** Runs the `prepareData` hooks of the plugins over the rows being set. */
    prepareData(rows: readonly unknown[]): readonly unknown[] {
        let result = rows;
        for (const record of this.#records) {
            if (!record.active) continue;
            for (const run of record.prepare) result = run(result);
        }
        return result;
    }

    /** Hands a columnar source to the `columnar` hooks. */
    notifyColumnar(source: unknown): void {
        for (const record of this.#records) if (record.active) for (const run of record.columnar) run(source);
    }

    /** Empties the cache of every plugin, after the data was replaced. */
    clearCaches(): void {
        for (const record of this.#records) for (const key of Object.keys(record.cache)) delete record.cache[key];
    }

    /** Logs a missing plugin once: an input or a method was used without the plugin it needs. */
    warnMissing(plugin: string, factory: string, feature: string): void {
        if (!this.#once(`missing:${plugin}`)) return;
        console.error(`DataGrid: ${feature} needs ${factory}(). Add [plugins]="plugins" with plugins = [${factory}()].`);
    }

    /** The commands that can run, with their arguments, for a palette or a model. */
    listCommands(): DataGridCommandDescription[] {
        return [...this.#commands.entries()].map(([id, entry]) => ({
            args: entry.meta?.args ?? {},
            description: entry.meta?.description ?? '',
            id,
            plugin: entry.record.name
        }));
    }

    hasCommand(id: string): boolean {
        return this.#commands.has(id);
    }

    /** Runs a command. Returns false when the command does not exist, returned false or threw (the error is reported). */
    runCommand(id: string, context: DataGridCommandContext = {}): boolean {
        return this.invokeCommand(id, context).ran;
    }

    /**
     * Runs a command and hands back what it returned. The hooks added with `addCommandHook` see every run, whoever started it (a key, a menu,
     * `executeCommand`, `commands.run`). `before` returning false stops the command. With `rethrow` an error of the command reaches the caller.
     */
    invokeCommand(id: string, context: DataGridCommandContext = {}, rethrow = false): { ran: boolean; result?: unknown } {
        const entry = this.#commands.get(id);
        if (!entry) return { ran: false };
        const args = context.args ?? {};
        for (const hook of [...this.#hooks]) if (hook.before?.(id, args) === false) return { ran: false };
        let result: unknown;
        try {
            result = entry.fn(context);
        } catch (error) {
            if (rethrow) throw error;
            this.#host.report({ error, plugin: entry.record.name }, `the command ${id} of the plugin ${entry.record.name} threw`);
            return { ran: false };
        }
        if (result === false) return { ran: false, result };
        for (const hook of [...this.#hooks]) hook.after?.(id, args, result);
        return { ran: true, result };
    }

    /** Adds hooks around every command run. Returns the function that removes them. */
    addCommandHook(hook: DataGridCommandHook): () => void {
        this.#hooks.add(hook);
        return () => this.#hooks.delete(hook);
    }

    /** The command a key press runs in a context (`body` or `header`), or null. A key the grid used must not reach this. */
    matchKey(context: 'body' | 'header', input: DataGridKeyInput): string | null {
        return this.matchKeys(context, input)[0] ?? null;
    }

    /** Every command bound to a key press, the plugins' own bindings first and the shared (fallback) ones after. */
    matchKeys(context: 'body' | 'header', input: DataGridKeyInput): string[] {
        const mac = this.#host.isMac();
        const own: string[] = [];
        const shared: string[] = [];
        for (const key of this.#keys) {
            if (!key.record.active || !(key.context === 'grid' || key.context === context)) continue;
            if (matchKeyBinding(key.binding, input, mac)) (key.shared ? shared : own).push(key.command);
        }
        return [...own, ...shared];
    }

    /** What the plugins keep in the `plugins` section of the grid state. */
    savePluginState(): Record<string, unknown> {
        const out: Record<string, unknown> = {};
        for (const record of this.#records) {
            if (!record.active || !record.persist) continue;
            try {
                out[record.name] = record.persist.save();
            } catch (error) {
                this.#host.report({ error, plugin: record.name }, `the state of the plugin ${record.name} could not be saved`);
            }
        }
        return out;
    }

    /** Gives the `plugins` section of a grid state back to the plugins. */
    restorePluginState(state: Readonly<Record<string, unknown>>): void {
        for (const record of this.#records) {
            if (!record.active || !record.persist || !(record.name in state)) continue;
            try {
                record.persist.restore(state[record.name]);
            } catch (error) {
                this.#host.report({ error, plugin: record.name }, `the state of the plugin ${record.name} could not be restored`);
            }
        }
    }

    /** Runs the `onUnmounted` callbacks and drops everything. */
    destroy(): void {
        if (this.#destroyed) return;
        this.#destroyed = true;
        for (const record of [...this.#records].reverse()) this.#release(record);
        this.#stages.length = 0;
        this.#commands.clear();
        this.#hooks.clear();
        this.#keys.length = 0;
    }

    /* -------------------------------------------------------------------------------------------------------------------------------- */

    #top(name: string): PluginRecord | undefined {
        const chain = this.#chains.get(name);
        for (let i = (chain?.length ?? 0) - 1; i >= 0; i--) if ((chain as PluginRecord[])[i]?.active) return chain?.[i];
        return undefined;
    }

    #validate(plugins: readonly DataGridPlugin<unknown, unknown>[]): void {
        const names = new Set(plugins.map((plugin) => plugin.name));
        const mode = this.#host.dataMode();
        for (const plugin of plugins) {
            const def = plugin.datagrid;
            const range = def.pluginApi ?? ([plugin.pluginApiVersion, plugin.pluginApiVersion] as const);
            if (DATA_GRID_PLUGIN_API_VERSION < range[0] || DATA_GRID_PLUGIN_API_VERSION > range[1]) {
                throw new DataGridSetupError(`DataGrid: the plugin "${plugin.name}" works with plugin API versions ${range[0]} to ${range[1]}, and this grid is on version ${DATA_GRID_PLUGIN_API_VERSION}.`);
            }
            for (const required of def.requires ?? []) {
                if (!names.has(required)) throw new DataGridSetupError(`DataGrid: the plugin "${plugin.name}" requires the plugin "${required}", which is not in the list.`);
            }
            for (const conflict of def.conflicts ?? []) {
                if (conflict !== plugin.name && names.has(conflict)) throw new DataGridSetupError(`DataGrid: the plugins "${plugin.name}" and "${conflict}" cannot be used together.`);
            }
            for (const conflict of def.modeConflicts?.[mode] ?? []) {
                if (conflict !== plugin.name && names.has(conflict)) throw new DataGridSetupError(`DataGrid: the plugins "${plugin.name}" and "${conflict}" cannot be used together in the "${mode}" data mode.`);
            }
            if (def.modes && !def.modes.includes(mode)) {
                throw new DataGridSetupError(`DataGrid: the plugin "${plugin.name}" works in the ${def.modes.map((m) => `"${m}"`).join(' and ')} data mode, and this grid is in "${mode}".`);
            }
        }
    }

    /** Install order: list order, with every plugin after the plugins it requires. A cycle throws and lists itself, `a -> b -> a`. */
    #order(plugins: readonly DataGridPlugin<unknown, unknown>[]): number[] {
        const result: number[] = [];
        const state = new Map<number, 1 | 2>();
        const byName = new Map<string, number[]>();
        plugins.forEach((plugin, index) => byName.set(plugin.name, [...(byName.get(plugin.name) ?? []), index]));
        const visit = (index: number, path: string[]): void => {
            const mark = state.get(index);
            if (mark === 2) return;
            const plugin = plugins[index] as DataGridPlugin<unknown, unknown>;
            if (mark === 1) {
                const from = path.indexOf(plugin.name);
                throw new DataGridSetupError(`DataGrid: the plugins require each other in a circle: ${[...path.slice(from), plugin.name].join(' -> ')}.`);
            }
            state.set(index, 1);
            for (const required of plugin.datagrid.requires ?? []) {
                for (const other of byName.get(required) ?? []) if (other !== index) visit(other, [...path, plugin.name]);
            }
            state.set(index, 2);
            result.push(index);
        };
        plugins.forEach((_, index) => visit(index, []));
        return result;
    }

    #installOne(plugin: DataGridPlugin<unknown, unknown>, pair: unknown, hasPair: boolean): void {
        const name = plugin.name;
        const previous = this.#top(name);
        const options = hasPair && pair !== undefined ? mergeOptions(plugin.defaults, pair) : plugin.defaults;
        const record: PluginRecord = {
            active: true,
            api: undefined,
            cache: {},
            columnar: [],
            commands: new Set(),
            coreSlices: new Set(),
            derives: [],
            index: this.#records.length,
            name,
            options,
            persist: null,
            plugin,
            prepare: [],
            readPrevious: false,
            slices: new Set(),
            unmounted: []
        };
        this.#records.push(record);
        let api: unknown;
        try {
            api = plugin.install(this.#context(record, previous));
        } catch (error) {
            this.#fail(record, error, `the plugin ${name} failed to install: ${messageOf(error)}`, previous);
            return;
        }
        if (api !== null && typeof api === 'object' && typeof (api as { then?: unknown }).then === 'function') {
            this.#fail(record, new Error('install returned a promise'), `the plugin ${name} was left out: install returned a promise, and it runs synchronously, so register everything before it returns`, previous);
            return;
        }
        record.api = api;
        const declared = plugin.datagrid.contributes?.commands ?? [];
        const missing = declared.filter((id) => !record.commands.has(id));
        if (missing.length) {
            this.#fail(record, new Error('undeclared command'), `the plugin ${name} was left out: it declares the command ${missing.join(', ')} and install did not register it`, previous);
            return;
        }
        const derivedClientOnly = !plugin.datagrid.modes && this.#stages.some((stage) => stage.record === record);
        if (derivedClientOnly && this.#host.dataMode() !== 'client') {
            this.#release(record);
            throw new DataGridSetupError(`DataGrid: the plugin "${name}" defines a row step, so it works in the "client" data mode only, and this grid is in "${this.#host.dataMode()}".`);
        }
        this.#registerKeys(record);
        const chain = this.#chains.get(name) ?? [];
        chain.push(record);
        this.#chains.set(name, chain);
        if (previous && !record.readPrevious) {
            // A plugin that does not read `previous` replaces the one below it, state and stages included.
            this.#release(previous);
        }
    }

    #fail(record: PluginRecord, error: unknown, message: string, previous: PluginRecord | undefined): void {
        const claimedCore = [...record.coreSlices];
        this.#release(record);
        this.#host.report({ error, plugin: record.name }, message);
        if (claimedCore.length && !previous && !this.#top(record.name)) {
            throw new DataGridSetupError(`DataGrid: the plugin "${record.name}" took the core slice "${claimedCore[0]}" and failed to install, and no working plugin of that name is left, so the grid was not created. ${messageOf(error)}`);
        }
    }

    /** Deactivates a record and takes back what it registered. */
    #release(record: PluginRecord): void {
        if (!record.active && record.unmounted.length === 0) return;
        record.active = false;
        for (const id of record.commands) if (this.#commands.get(id)?.record === record) this.#commands.delete(id);
        record.commands.clear();
        for (const slice of record.slices) if (this.#owners.get(slice) === record) this.#owners.delete(slice);
        record.slices.clear();
        for (let i = this.#keys.length - 1; i >= 0; i--) if ((this.#keys[i] as KeyEntry).record === record) this.#keys.splice(i, 1);
        const callbacks = record.unmounted.splice(0);
        for (const fn of callbacks.reverse()) {
            try {
                fn();
            } catch (error) {
                this.#host.report({ error, plugin: record.name }, `an onUnmounted callback of the plugin ${record.name} threw`);
            }
        }
    }

    #registerKeys(record: PluginRecord): void {
        const keymap = record.plugin.datagrid.contributes?.keymap;
        if (!keymap) return;
        const known: ReadonlySet<string> = new Set(['grid', 'header', 'body']);
        for (const [context, bindings] of Object.entries(keymap)) {
            for (const [text, command] of Object.entries(bindings ?? {})) {
                const binding = known.has(context) ? parseKeyBinding(text) : null;
                if (!binding) {
                    this.#keyError(record, `the key "${text}" of the plugin ${record.name} was refused: ${known.has(context) ? 'it does not parse' : `"${context}" is no key context`}`);
                    continue;
                }
                const isShared = (record.plugin.datagrid.contributes?.sharedKeys ?? []).includes(text);
                const clash = isShared ? undefined : this.#keys.find((key) => key.record.active && !key.shared && contextsOverlap(key.context, context as DataGridKeyContext) && bindingsClash(key.binding, binding));
                if (clash) {
                    this.#keyError(record, `the key "${text}" of the plugin ${record.name} was refused: the plugin ${clash.record.name} already binds it in ${clash.context}`);
                    continue;
                }
                this.#keys.push({ binding, command, context: context as DataGridKeyContext, record, shared: isShared });
            }
        }
    }

    #keyError(record: PluginRecord, message: string): void {
        this.#host.report({ error: new Error(message), plugin: record.name }, dataGridError(65, message));
    }

    #context(record: PluginRecord, previous: PluginRecord | undefined): DataGridPluginContext {
        const host = this.#host;
        const top = (name: string): PluginRecord | undefined => this.#top(name);
        const claim = (slice: string, core: boolean): void => {
            const owner = this.#owners.get(slice);
            if (owner && owner !== record && owner.active && owner.name !== record.name) {
                throw new Error(`the slice "${slice}" is written by the plugin ${owner.name} already, and two writers would fight over it`);
            }
            this.#owners.set(slice, record);
            record.slices.add(slice);
            if (core && DATA_GRID_CORE_SLICES.has(slice)) record.coreSlices.add(slice);
        };
        const context: DataGridPluginContext = {
            cache: record.cache,
            get engine() {
                return host.engine();
            },
            get grid() {
                return host.engine();
            },
            options: record.options,
            get previous() {
                record.readPrevious = true;
                return previous?.api;
            },
            get self() {
                if (record.api === undefined) throw new Error(`the plugin ${record.name} read "self" while it was installing; read it inside a method`);
                return top(record.name)?.api;
            },
            columnar: (run) => {
                record.columnar.push(run);
            },
            defineStage: (place: DataGridPluginStage, run: DataGridStage, options?: DataGridStageOptions) => {
                if (!DATA_GRID_PLUGIN_STAGES.includes(place)) throw new Error(`"${String(place)}" is no place of the row pipeline`);
                this.#stages.push({ order: options?.order ?? 0, place, record, run, seq: this.#stageSeq++ });
            },
            defineState: <S extends object>(initial: S, options: DataGridStateOptions = {}): S => {
                const result = {} as S;
                const affectsRows = options.affectsRows !== false;
                for (const key of Object.keys(initial)) {
                    const slice = (options.core && DATA_GRID_CORE_SLICES.has(key) ? key : `${record.name}.${key}`) as DataGridSlice;
                    claim(slice, options.core === true);
                    host.initSlice(slice, (initial as Record<string, unknown>)[key]);
                    Object.defineProperty(result, key, {
                        configurable: false,
                        enumerable: true,
                        get: () => host.readSlice(slice),
                        set: (value: unknown) => {
                            if (!record.active) return;
                            host.writeSlice(slice, value, affectsRows);
                        }
                    });
                }
                return result;
            },
            derives: (test) => {
                record.derives.push(test);
            },
            invalidateField: (...fields: string[]) => host.invalidateField(fields),
            onUnmounted: (fn) => {
                record.unmounted.push(fn);
            },
            patchOrder: (index) => host.patchOrder(index),
            persistState: (handlers) => {
                record.persist = handlers;
            },
            prepareData: (run) => {
                record.prepare.push(run);
            },
            registerCommand: (id, command, meta) => {
                const namespaces = [record.name, ...(record.plugin.datagrid.contributes?.commandNamespaces ?? [])];
                if (!namespaces.some((space) => id.startsWith(`${space}.`) && id.length > space.length + 1)) {
                    throw new Error(`the command id "${id}" must be named <plugin>.<name>, so "${record.name}.<name>"`);
                }
                const entry: CommandEntry = { fn: command, meta, record };
                this.#commands.set(id, entry);
                record.commands.add(id);
                return () => {
                    if (this.#commands.get(id) === entry) this.#commands.delete(id);
                    record.commands.delete(id);
                };
            },
            stateChanged: () => host.stateChanged(),
            touch: (slice) => host.touch(slice)
        };
        return context;
    }
}

/** The pair options win over the options of the factory, key by key, when both are plain objects. */
function mergeOptions(defaults: unknown, pair: unknown): unknown {
    if (defaults && pair && typeof defaults === 'object' && typeof pair === 'object' && !Array.isArray(defaults) && !Array.isArray(pair)) {
        return { ...(defaults as object), ...(pair as object) };
    }
    return pair;
}

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

/** Describes `DataGridPluginApi` for a plugin value, so callers can name the type of an API without importing the plugin type helper. */
export type DataGridApiOf<P> = DataGridPluginApi<P>;

/** The API types of the plugins this engine ships, by name. */
export type DataGridBuiltInPlugins = DataGridPluginMap;

/** Extras a stage may use to build its result index. */
export type DataGridStageExtras = DataGridRowIndexExtras;
