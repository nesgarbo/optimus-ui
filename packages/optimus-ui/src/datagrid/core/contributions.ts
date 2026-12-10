/**
 * Contributions: the items a plugin puts into the interface of the grid (the column menu, the context menu and the toolbar), which the parts read.
 *
 * A plugin calls `contributions(grid, name)` in `install` and adds items; a preset part asks `resolveContributions(grid, point, target)` for the items
 * of a point, already localized, with the disabled and pressed state worked out. Nothing framework specific goes into an item.
 *
 * @module contributions
 */

/** Where an item can go. */
export type DataGridContributionPoint = 'columnMenu' | 'contextMenu' | 'toolbar';

/** What a plugin adds. */
export interface DataGridContributionItem {
    /** The id of a command the plugin registered, run when the item is activated. */
    command: string;
    /** Whether the item can be used for the target; a `false` draws it disabled. */
    enabled?: (target?: unknown) => boolean;
    /** The `d` attribute of an SVG path on a 24 by 24 grid. */
    icon?: string;
    /** Unique among the items of the point. */
    id: string;
    /** The key the label is looked up by: the `localeText` of the application, then the texts of the plugin, then English. */
    labelKey: string;
    /** The text shown while no text is found for the key. */
    label?: string;
    /** Sorts the items of a point, lowest first. */
    order?: number;
    /** Whether the item is a toggle, and whether it is on. */
    pressed?: () => boolean;
    /** Whether the item shows for the target. */
    when?: (target?: unknown) => boolean;
}

/** An item as a part draws it. */
export interface DataGridResolvedContribution {
    command: string;
    disabled: boolean;
    icon: string;
    id: string;
    label: string;
    pressed: boolean | undefined;
}

/** The tools of one plugin. */
export interface DataGridContributions {
    /** Adds an item to a point and returns a function that takes it back. */
    add(point: DataGridContributionPoint, item: DataGridContributionItem): () => void;
    /** Adds texts by language tag. A key `copy` of the plugin `csvTools` is stored as `csvTools.copy`. */
    locale(texts: Readonly<Record<string, Readonly<Record<string, string>>>>): void;
    /** Tells the parts the state of an item (pressed, enabled) may have changed. */
    refresh(): void;
}

interface Entry {
    item: DataGridContributionItem;
    plugin: string;
    sequence: number;
}

interface Registry {
    entries: Map<DataGridContributionPoint, Entry[]>;
    listeners: Set<() => void>;
    sequence: number;
    texts: Map<string, Map<string, Map<string, string>>>;
    version: number;
}

/** What a grid needs to give the contributions their words and run a command. */
export interface DataGridContributionHost {
    executeCommand?(id: string, args?: Record<string, unknown>): unknown;
    getLocale?(): string;
    localeText?(): unknown;
}

const registries = new WeakMap<object, Registry>();

function registryOf(grid: object): Registry {
    let registry = registries.get(grid);
    if (!registry) {
        registry = { entries: new Map(), listeners: new Set(), sequence: 0, texts: new Map(), version: 0 };
        registries.set(grid, registry);
    }
    return registry;
}

function changed(registry: Registry): void {
    registry.version++;
    for (const listener of [...registry.listeners]) listener();
}

/** The tools for one plugin. Call it in `install` with `context.grid`. */
export function contributions(grid: object, plugin: string): DataGridContributions {
    const registry = registryOf(grid);
    return {
        add(point, item) {
            const list = registry.entries.get(point) ?? [];
            const entry: Entry = { item, plugin, sequence: registry.sequence++ };
            registry.entries.set(point, [...list, entry]);
            changed(registry);
            return () => {
                const now = registry.entries.get(point) ?? [];
                if (!now.includes(entry)) return;
                registry.entries.set(
                    point,
                    now.filter((candidate) => candidate !== entry)
                );
                changed(registry);
            };
        },
        locale(texts) {
            const own = registry.texts.get(plugin) ?? new Map<string, Map<string, string>>();
            for (const [tag, words] of Object.entries(texts)) {
                const map = own.get(tag) ?? new Map<string, string>();
                for (const [key, value] of Object.entries(words)) map.set(`${plugin}.${key}`, value);
                own.set(tag, map);
            }
            registry.texts.set(plugin, own);
            changed(registry);
        },
        refresh: () => changed(registry)
    };
}

/** A number that changes whenever an item is added or taken back, or a plugin asked for a refresh. */
export function contributionsVersion(grid: object): number {
    return registryOf(grid).version;
}

/** Calls the listener after the items of the grid change. Returns the function that stops it. */
export function onContributionsChange(grid: object, listener: () => void): () => void {
    const registry = registryOf(grid);
    registry.listeners.add(listener);
    return () => registry.listeners.delete(listener);
}

/** Looks a key up in the text of the application, then in the texts of the plugin for the locale (`de-AT` tries `de-AT`, then `de`), then in English. */
function labelOf(registry: Registry, host: DataGridContributionHost, entry: Entry): string {
    const key = entry.item.labelKey;
    const own = (host.localeText?.() as Record<string, unknown> | undefined)?.[key];
    if (typeof own === 'string') return own;
    const texts = registry.texts.get(entry.plugin);
    const locale = host.getLocale?.() ?? 'en';
    const tags = [locale, locale.split('-')[0] as string, 'en'];
    for (const tag of tags) {
        const text = texts?.get(tag)?.get(key);
        if (text !== undefined) return text;
    }
    return entry.item.label ?? key;
}

/** Runs a function of an item that may throw: it is reported once and counts as `fallback`. */
const reported = new WeakSet<object>();
function guarded<T>(run: () => T, fallback: T, owner: object): T {
    try {
        return run();
    } catch (error) {
        if (!reported.has(owner)) {
            reported.add(owner);
            globalThis.reportError?.(error);
        }
        return fallback;
    }
}

/** The items of a point for a target, in the order of the items, localized, with their state. */
export function resolveContributions(grid: DataGridContributionHost & object, point: DataGridContributionPoint, target?: unknown): DataGridResolvedContribution[] {
    const registry = registryOf(grid);
    const entries = [...(registry.entries.get(point) ?? [])].sort((a, b) => (a.item.order ?? 0) - (b.item.order ?? 0) || a.sequence - b.sequence);
    const result: DataGridResolvedContribution[] = [];
    for (const entry of entries) {
        const { item } = entry;
        if (item.when && !guarded(() => item.when?.(target) ?? true, false, item)) continue;
        result.push({
            command: item.command,
            disabled: item.enabled ? !guarded(() => item.enabled?.(target) ?? true, false, item) : false,
            icon: item.icon ?? '',
            id: item.id,
            label: labelOf(registry, grid, entry),
            pressed: item.pressed ? guarded(item.pressed, false, item) : undefined
        });
    }
    return result;
}
