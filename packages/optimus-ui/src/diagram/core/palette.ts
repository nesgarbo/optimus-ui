/**
 * Palettes: a validated collection of reusable symbol and graph items, search and paging over it, capture of a selection into an item,
 * insertion planning against a store, and a framework-free controller for the presentation state a palette UI needs.
 *
 * @module diagram/core/palette
 */
import type {
    DiagramClipboardFragment,
    DiagramModel,
    DiagramNotationModule,
    DiagramNodeRecord,
    DiagramPaletteCapture,
    DiagramPaletteCategoryChoice,
    DiagramPaletteCategoryOption,
    DiagramPaletteCollection,
    DiagramPaletteController,
    DiagramPaletteControllerOptions,
    DiagramPaletteFeedback,
    DiagramPaletteInsertOptions,
    DiagramPaletteInsertPlan,
    DiagramPaletteItem,
    DiagramPaletteLimits,
    DiagramPaletteModel,
    DiagramPalettePagination,
    DiagramPalettePlacementState,
    DiagramPalettePreparedItem,
    DiagramPaletteQueryResult,
    DiagramPaletteRow,
    DiagramPaletteSnapshot,
    DiagramPaletteTarget,
    DiagramPoint,
    DiagramReadonly,
    DiagramStore,
    DiagramStoreDiagnostic,
    DiagramSymbolDefinition,
    DiagramSymbolRegistry
} from '@openng/optimus-ui/types/diagram';
import { captureDiagramClipboard, parseDiagramClipboard, planDiagramPaste } from './clipboard';
import { isValidDiagramId } from './ids';
import { normalizeDiagramModel } from './model';
import { createDiagramScene } from './scene';
import { snapToGrid } from './snap';
import { createDiagramSymbolNode, diagnoseDiagramSymbol, diagramSymbolReference, diagramSymbolsEqual, DIAGRAM_SYMBOL_LIMITS, validateDiagramSymbol, validateDiagramSymbolConfig } from './symbols';
import { diagramSymbolSceneOptions } from './symbols-scene';
import { cloneJson, deepFreeze, isPlainObject } from './utils';

/** The ceilings of one palette and of one search. */
export const DIAGRAM_PALETTE_LIMITS: DiagramPaletteLimits = Object.freeze({ textLength: 8000000, items: 512, definitions: 256, graphNodes: 64, graphConnectors: 128, pageSize: 64, queryLength: 256 });

const FORMAT = 'primeui.diagram.palette';
const CONTROL = /[\u0000-\u001F\u007F]/;

type Registry = Pick<DiagramSymbolRegistry, 'get' | 'snapshot'>;
type ModelSource = Pick<DiagramStore, 'getSnapshot'> | DiagramReadonly<DiagramModel>;

// ---- validation ------------------------------------------------------------------------------------------------------

function fail(path: string, message: string): never {
    throw new Error(`Invalid palette at ${path || '/'}: ${message}`);
}

function text(value: unknown, path: string, max: number, allowEmpty = false): string {
    if (typeof value !== 'string' || (!allowEmpty && !value.trim()) || value.length > max || CONTROL.test(value)) fail(path, `must be a string of at most ${max} characters${allowEmpty ? '' : ', not empty'}, without control characters.`);

    return value as string;
}

function onlyKeys(value: Record<string, unknown>, allowed: readonly string[], path: string): void {
    for (const key of Object.keys(value)) if (!allowed.includes(key)) fail(`${path}/${key.replace(/[~/]/g, '_')}`, 'unknown property.');
}

function dimension(value: unknown, path: string): number {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 1 || value > DIAGRAM_SYMBOL_LIMITS.dimension) fail(path, `must be a number from 1 to ${DIAGRAM_SYMBOL_LIMITS.dimension}.`);

    return value as number;
}

const ITEM_BASE = ['kind', 'id', 'name', 'description', 'category', 'keywords'];

function analyzeItem(input: unknown, path: string): DiagramPaletteItem {
    if (!isPlainObject(input)) return fail(path, 'must be an item object.');

    const kind = input['kind'];

    if (kind !== 'symbol' && kind !== 'fragment') fail(`${path}/kind`, 'must be symbol or fragment.');

    onlyKeys(input, kind === 'symbol' ? [...ITEM_BASE, 'symbolId', 'config', 'width', 'height'] : [...ITEM_BASE, 'fragment'], path);

    if (!isValidDiagramId(input['id'])) fail(`${path}/id`, 'must be a valid ID.');

    const keywords = input['keywords'];

    if (!Array.isArray(keywords) || keywords.length > 32) fail(`${path}/keywords`, 'must be a list of at most 32 keywords.');

    const base = {
        id: input['id'] as string,
        name: text(input['name'], `${path}/name`, 128),
        description: text(input['description'], `${path}/description`, 512, true),
        category: text(input['category'], `${path}/category`, 64),
        keywords: (keywords as unknown[]).map((k, i) => text(k, `${path}/keywords/${i}`, 64))
    };

    if (kind === 'symbol') {
        if (!isValidDiagramId(input['symbolId']) || (input['symbolId'] as string).length > 64) fail(`${path}/symbolId`, 'must be a valid symbol ID.');

        let config;

        if (input['config'] !== undefined) {
            try {
                config = validateDiagramSymbolConfig(input['config']);
            } catch (error) {
                fail(`${path}/config`, (error as Error).message);
            }
        }

        return {
            kind: 'symbol',
            ...base,
            symbolId: input['symbolId'] as string,
            ...(config ? { config } : {}),
            ...(input['width'] !== undefined ? { width: dimension(input['width'], `${path}/width`) } : {}),
            ...(input['height'] !== undefined ? { height: dimension(input['height'], `${path}/height`) } : {})
        };
    }

    let serialized: string;

    try {
        serialized = JSON.stringify(input['fragment']);
    } catch {
        return fail(`${path}/fragment`, 'is not JSON.');
    }

    const parsed = serialized === undefined ? null : parseDiagramClipboard(serialized);

    if (!parsed || parsed.ok === false) return fail(`${path}/fragment${parsed && parsed.ok === false ? parsed.diagnostics[0].path : ''}`, parsed && parsed.ok === false ? parsed.diagnostics[0].message : 'is missing.');

    const { nodes, connectors } = parsed.value.document;

    if (nodes.length > DIAGRAM_PALETTE_LIMITS.graphNodes || connectors.length > DIAGRAM_PALETTE_LIMITS.graphConnectors)
        fail(`${path}/fragment`, `may hold at most ${DIAGRAM_PALETTE_LIMITS.graphNodes} nodes and ${DIAGRAM_PALETTE_LIMITS.graphConnectors} connectors.`);

    return { kind: 'fragment', ...base, fragment: parsed.value };
}

/**
 * Validates a candidate palette in full and returns a detached, frozen copy. Unknown properties, duplicate IDs, malformed graphs and
 * definitions, unknown versions and oversize palettes are rejected. A symbol reference with no definition is allowed: the item stays explicit
 * and unavailable until the host supplies it.
 *
 * @throws Error naming the first problem and its JSON Pointer.
 */
export function validateDiagramPalette(input: unknown): DiagramReadonly<DiagramPaletteModel> {
    if (!isPlainObject(input)) return fail('', 'a palette must be an object.');

    if (input['format'] !== FORMAT) fail('/format', `must be ${FORMAT}.`);
    if (input['version'] !== 1) fail('/version', 'only version 1 is supported.');

    onlyKeys(input, ['format', 'version', 'id', 'name', 'items', 'symbols'], '');

    if (!isValidDiagramId(input['id'])) fail('/id', 'must be a valid ID.');

    const name = text(input['name'], '/name', 128);
    const rawItems = input['items'];
    const rawSymbols = input['symbols'];

    if (!Array.isArray(rawItems) || rawItems.length > DIAGRAM_PALETTE_LIMITS.items) fail('/items', `must be a list of at most ${DIAGRAM_PALETTE_LIMITS.items} items.`);
    if (!Array.isArray(rawSymbols) || rawSymbols.length > DIAGRAM_PALETTE_LIMITS.definitions) fail('/symbols', `must be a list of at most ${DIAGRAM_PALETTE_LIMITS.definitions} definitions.`);

    const ids = new Set<string>();
    const items = (rawItems as unknown[]).map((raw, i) => {
        const item = analyzeItem(raw, `/items/${i}`);

        if (ids.has(item.id)) fail(`/items/${i}/id`, 'item IDs must be unique.');

        ids.add(item.id);

        return item;
    });
    const symbolIds = new Set<string>();
    const symbols = (rawSymbols as unknown[]).map((raw, i) => {
        const checked = diagnoseDiagramSymbol(raw);

        if (checked.ok === false) return fail(`/symbols/${i}${checked.diagnostics[0].path}`, checked.diagnostics[0].message);
        if (symbolIds.has(checked.value.id)) fail(`/symbols/${i}/id`, 'definition IDs must be unique.');

        symbolIds.add(checked.value.id);

        return cloneJson(checked.value) as DiagramSymbolDefinition;
    });

    return deepFreeze({ format: FORMAT, version: 1, id: input['id'] as string, name, items, symbols } as DiagramPaletteModel);
}

/** Version 1 palette JSON. The palette is validated first, so only a valid palette can be written. */
export function serializeDiagramPalette(palette: DiagramReadonly<DiagramPaletteModel>): string {
    const valid = validateDiagramPalette(palette);
    const out = JSON.stringify(valid);

    if (out.length > DIAGRAM_PALETTE_LIMITS.textLength) throw new Error('The palette is too large to serialize.');

    return out;
}

/**
 * Parses palette JSON. Nothing in it is executed: it is inert data.
 *
 * @throws Error for text that is too long, not JSON or not a valid palette.
 */
export function parseDiagramPalette(source: string): DiagramReadonly<DiagramPaletteModel> {
    if (typeof source !== 'string') throw new Error('The palette text must be a string.');
    if (source.length > DIAGRAM_PALETTE_LIMITS.textLength) throw new Error('The palette text is too large.');

    let parsed: unknown;

    try {
        parsed = JSON.parse(source);
    } catch {
        throw new Error('The palette text is not valid JSON.');
    }

    return validateDiagramPalette(parsed);
}

// ---- collection ------------------------------------------------------------------------------------------------------

class PaletteCollection implements DiagramPaletteCollection {
    private model: DiagramReadonly<DiagramPaletteModel>;
    private readonly listeners = new Set<() => void>();
    private disposed = false;

    constructor(initial: unknown) {
        this.model = validateDiagramPalette(initial);
    }

    get snapshot(): DiagramReadonly<DiagramPaletteModel> {
        return this.model;
    }

    get isDisposed(): boolean {
        return this.disposed;
    }

    replace(model: unknown): void {
        if (this.disposed) throw new Error('The palette collection is disposed.');

        this.model = validateDiagramPalette(model);
        this.notify();
    }

    remove(itemId: string): boolean {
        if (this.disposed || !this.model.items.some((i) => i.id === itemId)) return false;

        this.model = deepFreeze({ ...cloneJson(this.model), items: this.model.items.filter((i) => i.id !== itemId).map((i) => cloneJson(i)) } as DiagramPaletteModel);
        this.notify();

        return true;
    }

    subscribe(listener: () => void): () => void {
        this.listeners.add(listener);

        return () => {
            this.listeners.delete(listener);
        };
    }

    dispose(): void {
        this.disposed = true;
        this.listeners.clear();
    }

    private notify(): void {
        for (const listener of [...this.listeners]) {
            try {
                listener();
            } catch {
                // An observer failing must not undo the replacement or stop the others.
            }
        }
    }
}

/** Creates a collection from a palette model (empty by default). Every replacement validates the whole model before it is published. */
export function createDiagramPaletteCollection(initial?: unknown): DiagramPaletteCollection {
    return new PaletteCollection(initial ?? { format: FORMAT, version: 1, id: 'palette', name: 'Palette', items: [], symbols: [] });
}

// ---- search ----------------------------------------------------------------------------------------------------------

/** Lowercase, accent-folded, whitespace-collapsed text, cut to the query limit. */
export function normalizeDiagramPaletteText(value: string): string {
    return String(value ?? '')
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, DIAGRAM_PALETTE_LIMITS.queryLength);
}

/**
 * Search, category filter and paging over a palette. Every query word must appear in an item's name, category or keywords, ignoring case and
 * accents. Results keep input order and are paged at most 64 items at a time.
 *
 * @param offset Index of the first item to show; it is aligned down to a page and clamped.
 */
export function queryDiagramPalette(palette: DiagramReadonly<DiagramPaletteModel>, query = '', category?: string | null, offset = 0, pageSize: number = DIAGRAM_PALETTE_LIMITS.pageSize): DiagramPaletteQueryResult {
    const q = normalizeDiagramPaletteText(query);
    const words = q.split(' ').filter(Boolean);
    const matches = palette.items.filter((item) => {
        const haystack = normalizeDiagramPaletteText(`${item.name} ${item.category} ${item.keywords.join(' ')}`.slice(0, 2000));

        return words.every((w) => haystack.includes(w));
    });
    const counts = new Map<string, number>();

    for (const item of matches) counts.set(item.category, (counts.get(item.category) ?? 0) + 1);

    const selected = category ? category : null;
    const filtered = selected ? matches.filter((i) => i.category === selected) : matches;
    const size = Math.max(1, Math.min(DIAGRAM_PALETTE_LIMITS.pageSize, Math.floor(Number.isFinite(pageSize) ? pageSize : DIAGRAM_PALETTE_LIMITS.pageSize)));
    const total = filtered.length;
    const pageCount = Math.max(1, Math.ceil(total / size));
    const start = Math.max(0, Math.min(Math.floor((Number.isFinite(offset) ? offset : 0) / size) * size, (pageCount - 1) * size));
    const items = filtered.slice(start, start + size);
    const groups = new Map<string, DiagramReadonly<DiagramPaletteItem>[]>();

    for (const item of items) groups.set(item.category, [...(groups.get(item.category) ?? []), item]);

    const pagination: DiagramPalettePagination = {
        page: start / size + 1,
        pageCount,
        start: total ? start + 1 : 0,
        end: Math.min(total, start + size),
        total,
        canPrevious: start > 0,
        canNext: start + size < total
    };

    return {
        query: q,
        category: selected,
        offset: start,
        items,
        groups: [...groups].map(([name, list]) => ({ name, items: list })),
        categories: [...counts].map(([name, count]) => ({ name, count })),
        total,
        pagination
    };
}

// ---- symbols ---------------------------------------------------------------------------------------------------------

interface Lease {
    count: number;
    registered: DiagramReadonly<DiagramSymbolDefinition>;
    remove: () => void;
}

const leases = new WeakMap<object, Map<string, Lease>>();

/**
 * Installs the palette's definitions that the registry lacks and returns a release. Leases are shared: a definition installed by two leases leaves
 * with the last release. An identical host definition is left alone, a conflicting one fails before anything changes, and a release never
 * removes a replacement the host registered later.
 *
 * @throws Error when a definition conflicts with a different one already registered.
 */
export function registerDiagramPaletteSymbols(registry: DiagramSymbolRegistry, input: DiagramReadonly<DiagramPaletteModel>): () => void {
    const table = leases.get(registry) ?? new Map<string, Lease>();

    leases.set(registry, table);

    const definitions = input.symbols.map((s) => validateDiagramSymbol(s));
    const plan: { definition: DiagramReadonly<DiagramSymbolDefinition>; action: 'install' | 'share' | 'skip' }[] = [];

    for (const definition of definitions) {
        const existing = registry.get(definition.id);
        let lease = table.get(definition.id);

        // A lease whose definition was replaced by the host no longer describes the registry.
        if (lease && existing !== lease.registered) {
            table.delete(definition.id);
            lease = undefined;
        }

        if (!existing) plan.push({ definition, action: 'install' });
        else if (!diagramSymbolsEqual(existing, definition)) throw new Error('A palette symbol conflicts with a different definition that is already registered.');
        else plan.push({ definition, action: lease ? 'share' : 'skip' });
    }

    const held: string[] = [];

    for (const { definition, action } of plan) {
        if (action === 'install') {
            const remove = registry.register(definition);

            table.set(definition.id, { count: 1, registered: registry.get(definition.id)!, remove });
            held.push(definition.id);
        } else if (action === 'share') {
            table.get(definition.id)!.count++;
            held.push(definition.id);
        }
    }

    let released = false;

    return () => {
        if (released) return;

        released = true;

        for (const id of held) {
            const lease = table.get(id);

            if (!lease || --lease.count > 0) continue;

            table.delete(id);
            lease.remove();
        }
    };
}

function modelOf(source: ModelSource): DiagramReadonly<DiagramModel> {
    return 'getSnapshot' in source && typeof source.getSnapshot === 'function' ? source.getSnapshot() : (source as DiagramReadonly<DiagramModel>);
}

/** Symbol IDs a fragment's nodes reference that neither the registry nor an embedded definition can draw. */
function unresolvedSymbols(nodes: readonly DiagramReadonly<DiagramNodeRecord>[], registry: Registry): string[] {
    const missing = new Set<string>();

    for (const node of nodes) {
        const reference = diagramSymbolReference(node);

        if (!reference || registry.get(reference.id)) continue;

        const embedded = (node.extensions as Record<string, unknown> | undefined)?.['primeuiEmbeddedSymbol'];
        const checked = isPlainObject(embedded) ? diagnoseDiagramSymbol(embedded) : null;

        if (!(checked?.ok && checked.value.id === reference.id)) missing.add(reference.id);
    }

    return [...missing];
}

// ---- preparation, capture, planning ----------------------------------------------------------------------------------

const PREVIEW_PAGE = 'palette-page';
const PREVIEW_LAYER = 'palette-layer';

/**
 * Turns an item into the fragment that gets inserted and an inert scene for thumbnails and drag previews. A symbol item becomes a one-node
 * fragment at its display size; a graph item is its stored fragment. Nothing here instantiates application templates.
 *
 * @throws Error when a referenced symbol cannot be drawn: the item is unavailable.
 */
export function prepareDiagramPaletteItem(item: DiagramReadonly<DiagramPaletteItem>, registry: Registry): DiagramPalettePreparedItem {
    let fragment: DiagramClipboardFragment;

    if (item.kind === 'symbol') {
        const definition = registry.get(item.symbolId);

        if (!definition) throw new Error('The symbol of this item is not registered.');

        const node = createDiagramSymbolNode(definition, {
            id: item.symbolId,
            pageId: PREVIEW_PAGE,
            layerId: PREVIEW_LAYER,
            bounds: { x: 0, y: 0, width: item.width ?? definition.width, height: item.height ?? definition.height },
            ...(item.config ? { config: cloneJson(item.config) as never } : {})
        });
        const document = normalizeDiagramModel({
            schemaVersion: 1,
            id: 'palette-item',
            pages: [{ id: PREVIEW_PAGE, name: 'Palette' }],
            layers: [{ id: PREVIEW_LAYER, pageId: PREVIEW_PAGE, name: 'Palette' }],
            nodes: [node],
            connectors: []
        });

        if (document.ok === false) throw new Error('The item could not be built.');

        fragment = { format: 'primeui.diagram.fragment', version: 1, document: document.value, selectedIds: [node.id] };
    } else {
        fragment = cloneJson(item.fragment) as DiagramClipboardFragment;

        if (unresolvedSymbols(fragment.document.nodes, registry).length) throw new Error('This item uses a symbol that is not registered.');
    }

    const pageId = fragment.document.pages[0]?.id;
    const scene = createDiagramScene(fragment.document, pageId ?? PREVIEW_PAGE, diagramSymbolSceneOptions(fragment.document, registry.snapshot));

    if (scene.ok === false) throw new Error('The item could not be drawn.');

    return { fragment: deepFreeze(fragment), scene: scene.value };
}

/**
 * Captures selected records (and their descendants and internal connectors) as a reusable graph item, with the definitions its symbol nodes
 * need from the registry or from their embedded copy. Uses the same detach and provenance rules as the native clipboard. A symbol whose definition
 * is not available is left out: the item shows as unavailable until a host registers it.
 *
 * @throws Error for an empty or unknown selection, a graph over 64 nodes or 128 connectors, or invalid metadata.
 */
export function captureDiagramPaletteItem(source: ModelSource, registry: Registry, metadata: Pick<DiagramPaletteItem, 'id' | 'name' | 'description' | 'category' | 'keywords'>, selectedIds: readonly string[]): DiagramPaletteCapture {
    const captured = captureDiagramClipboard(modelOf(source), selectedIds, { notationModules: (source as { notationModules?: readonly DiagramNotationModule[] }).notationModules });

    if (captured.ok === false) throw new Error(captured.diagnostics[0].message);

    const item = analyzeItem({ kind: 'fragment', ...metadata, fragment: captured.fragment }, '/item');
    const symbols = new Map<string, DiagramReadonly<DiagramSymbolDefinition>>();

    for (const node of captured.fragment.document.nodes) {
        const reference = diagramSymbolReference(node);

        if (!reference || symbols.has(reference.id)) continue;

        const registered = registry.get(reference.id);
        const embedded = (node.extensions as Record<string, unknown> | undefined)?.['primeuiEmbeddedSymbol'];
        const checked = isPlainObject(embedded) ? diagnoseDiagramSymbol(embedded) : null;
        const definition = registered ?? (checked?.ok && checked.value.id === reference.id ? checked.value : undefined);

        if (definition) symbols.set(reference.id, definition);
    }

    return deepFreeze({ item, symbols: [...symbols.values()].map((s) => cloneJson(s) as DiagramSymbolDefinition) }) as DiagramPaletteCapture;
}

let transactionCounter = 0;

function diag(message: string, path = '/item', code: DiagramStoreDiagnostic['code'] = 'invalid-reference'): DiagramStoreDiagnostic {
    return { code, path, message };
}

function rootOrigin(fragment: DiagramReadonly<DiagramClipboardFragment>): DiagramPoint {
    const roots = fragment.document.nodes.filter((n) => n.parentId === undefined);

    if (!roots.length) return { x: 0, y: 0 };

    return { x: Math.min(...roots.map((n) => n.bounds.x)), y: Math.min(...roots.map((n) => n.bounds.y)) };
}

/**
 * Plans one insertion as a single atomic store transaction: fresh IDs for every node, connector, port and label, references remapped together,
 * the top-left of the graph at `point` (snapped to `options.gridSize` when given) inside `target`. Nothing is written; hand the transaction to
 * `store.transact` so a rejected insertion leaves no partial graph and an accepted one is one Undo step. Rotation of a destination parent is
 * not compensated: `point` is page-world and parents are translated only.
 */
export function planDiagramPaletteInsert(item: DiagramReadonly<DiagramPaletteItem>, registry: Registry, source: ModelSource, target: DiagramPaletteTarget, point: DiagramPoint, options: DiagramPaletteInsertOptions = {}): DiagramPaletteInsertPlan {
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return { ok: false, diagnostics: [diag('The placement point must be finite.', '/point', 'invalid-geometry')] };

    let prepared: DiagramPalettePreparedItem;

    try {
        prepared = prepareDiagramPaletteItem(item, registry);
    } catch (error) {
        return { ok: false, diagnostics: [diag((error as Error).message)] };
    }

    const grid = options.gridSize;
    const snapped = grid !== undefined && Number.isFinite(grid) && grid > 0 ? { x: snapToGrid(point.x, grid), y: snapToGrid(point.y, grid) } : { x: point.x, y: point.y };
    const origin = rootOrigin(prepared.fragment);
    const plan = planDiagramPaste(
        modelOf(source),
        prepared.fragment,
        { pageId: target.pageId, layerId: target.layerId, ...(target.parentId !== undefined ? { parentId: target.parentId } : {}), offset: { x: snapped.x - origin.x, y: snapped.y - origin.y } },
        { dangling: 'allow', notationModules: (source as { notationModules?: readonly DiagramNotationModule[] }).notationModules }
    );

    if (plan.ok === false) return { ok: false, diagnostics: plan.diagnostics };

    return {
        ok: true,
        transaction: { id: options.transactionId ?? `palette-${++transactionCounter}`, origin: options.origin ?? { kind: 'user' }, ...(options.baseRevision !== undefined ? { baseRevision: options.baseRevision } : {}), commands: plan.commands },
        createdIds: plan.createdIds,
        selectedIds: plan.selectedIds,
        position: snapped,
        diagnostics: plan.diagnostics
    };
}

// ---- controller ------------------------------------------------------------------------------------------------------

const IDLE: DiagramPalettePlacementState = Object.freeze({ status: 'idle', reason: '' });

function shallowFreeze<T extends object>(value: T): T {
    return Object.freeze(value);
}

/**
 * Framework-free palette state: search, category, paging, group expansion, selection, placement preview and feedback with reasons. It has no
 * signals: subscribe for changes and read `getSnapshot()`, which is the same object until something changes. Item availability reads the
 * registry, the collection and the store's destination; call `refresh()` after the store changes layers.
 */
export function createDiagramPaletteModel(options: DiagramPaletteControllerOptions): DiagramPaletteController {
    const { collection, registry, store } = options;
    const pageSize = Math.max(1, Math.min(DIAGRAM_PALETTE_LIMITS.pageSize, Math.floor(options.pageSize ?? DIAGRAM_PALETTE_LIMITS.pageSize)));
    const listeners = new Set<() => void>();
    const scenes = new Map<string, { item: unknown; registry: unknown; value: DiagramPalettePreparedItem | string }>();
    let query = '';
    let category: string | null = null;
    let offset = 0;
    let selectedItemId: string | null = null;
    let expanded: Set<string> | null = null;
    let placement: DiagramPalettePlacementState = IDLE;
    let resultReason = '';
    let cached: DiagramReadonly<DiagramPaletteSnapshot> | null = null;
    let disposed = false;

    const emit = () => {
        cached = null;

        for (const listener of [...listeners]) {
            try {
                listener();
            } catch {
                // One failing observer must not block the rest.
            }
        }
    };

    /** Prepared scene of an item, or the reason it cannot be drawn. Cached per item and registry snapshot. */
    const prepared = (item: DiagramReadonly<DiagramPaletteItem>): DiagramPalettePreparedItem | string => {
        const hit = scenes.get(item.id);

        if (hit && hit.item === item && hit.registry === registry.snapshot) return hit.value;

        let value: DiagramPalettePreparedItem | string;

        try {
            value = prepareDiagramPaletteItem(item, registry);
        } catch (error) {
            value = item.kind === 'symbol' || /not registered/.test((error as Error).message) ? `"${item.name}" needs a symbol that is not registered.` : `"${item.name}" could not be drawn.`;
        }

        scenes.set(item.id, { item, registry: registry.snapshot, value });

        return value;
    };

    /** Why nothing can be inserted at the destination right now; empty when it can. */
    const targetReason = (): string => {
        if (!store) return 'No diagram is connected to this palette.';

        const t = options.target?.();

        if (!t) return 'No insertion target is set.';

        const model = store.getSnapshot();
        const layer = model.layers.find((l) => l.id === t.layerId);

        if (!model.pages.some((p) => p.id === t.pageId)) return 'The destination page does not exist.';
        if (!layer) return 'The destination layer does not exist.';
        if (layer.pageId !== t.pageId) return 'The destination layer belongs to another page.';
        if (layer.locked) return 'The destination layer is locked.';

        if (t.parentId !== undefined) {
            const parent = model.nodes.find((n) => n.id === t.parentId);

            if (!parent) return 'The destination container does not exist.';
            if (parent.frame) return 'A frame cannot contain nodes.';
        }

        return '';
    };

    const itemReason = (item: DiagramReadonly<DiagramPaletteItem>, shared: string): string => {
        const value = prepared(item);

        return typeof value === 'string' ? value : shared;
    };

    const isExpanded = (name: string): boolean => (expanded ? expanded.has(name) : !options.collapsedByDefault);

    const build = (): DiagramReadonly<DiagramPaletteSnapshot> => {
        const result = queryDiagramPalette(collection.snapshot, query, category, offset, pageSize);

        offset = result.offset;

        const shared = targetReason();
        const rows: DiagramPaletteRow[] = result.items.map((item) => {
            const value = prepared(item);
            const reason = typeof value === 'string' ? value : shared;

            return shallowFreeze({ item, disabled: reason !== '', reason, scene: typeof value === 'string' ? null : value.scene });
        });
        const byItem = new Map(rows.map((r) => [r.item.id, r]));
        const reasons = [...new Set(rows.filter((r) => r.disabled).map((r) => r.reason))];
        const state = placement;
        let message: string;

        if (state.status === 'rejected' || state.status === 'cancelled') message = state.reason;
        else if (reasons.length) message = reasons.join(' ');
        else if (state.status === 'committed') message = 'Inserted.';
        else if (state.status === 'pending') message = state.reason;
        else if (state.status === 'preview') message = 'Place the item on the canvas.';
        else if (result.total === 0) message = query ? 'No palette items match your search. Clear it to see everything.' : 'The palette is empty.';
        else message = 'Ready.';

        const feedback: DiagramPaletteFeedback = { reasons, resultReason, state, total: result.total, message };
        const categories: readonly DiagramPaletteCategoryOption[] = result.categories;
        const choices: DiagramPaletteCategoryChoice[] = [{ label: 'All categories', value: '' }, ...categories.map((c) => ({ label: `${c.name} (${c.count})`, value: c.name }))];

        return shallowFreeze({
            query,
            category,
            offset,
            selectedItemId,
            expanded: expanded ? [...expanded] : null,
            categories,
            categoryChoices: choices,
            pagination: result.pagination,
            rows,
            groups: result.groups.map((g) => ({ name: g.name, expanded: isExpanded(g.name), rows: g.items.map((i) => byItem.get(i.id)!) })),
            placement,
            feedback
        });
    };

    const find = (id: string) => collection.snapshot.items.find((i) => i.id === id);

    const setPlacement = (next: DiagramPalettePlacementState, reason = resultReason) => {
        placement = shallowFreeze(next);
        resultReason = reason;
        emit();

        return placement;
    };

    // A preview whose item or drawing vanished cannot be finished, so it is cancelled with the reason.
    const revalidate = () => {
        if (placement.status !== 'preview' || !placement.itemId) return;

        const item = find(placement.itemId);

        if (!item) placement = shallowFreeze({ status: 'cancelled', reason: 'The palette item no longer exists.', itemId: placement.itemId });
        else if (typeof prepared(item) === 'string') placement = shallowFreeze({ status: 'cancelled', reason: 'The item became unavailable.', itemId: placement.itemId });
    };

    const unsubscribe = [
        collection.subscribe(() => {
            if (disposed) return;

            scenes.clear();
            revalidate();
            emit();
        }),
        registry.subscribe(() => {
            if (disposed) return;

            revalidate();
            emit();
        })
    ];

    const begin = (itemId: string, point?: DiagramPoint): DiagramPalettePlacementState => {
        if (disposed) return placement;

        const item = find(itemId);

        if (!item) return setPlacement({ status: 'rejected', reason: 'The palette item no longer exists.', itemId }, 'The palette item no longer exists.');

        const value = prepared(item);
        const reason = typeof value === 'string' ? value : targetReason();

        if (reason) return setPlacement({ status: 'rejected', reason, itemId }, reason);

        const start = point ?? options.center?.() ?? { x: 0, y: 0 };

        return setPlacement({ status: 'preview', reason: '', point: { x: start.x, y: start.y }, itemId, scene: (value as DiagramPalettePreparedItem).scene }, '');
    };

    const finish = (point?: DiagramPoint): DiagramPalettePlacementState => {
        if (disposed || placement.status !== 'preview' || !placement.itemId) return placement;

        const item = find(placement.itemId);
        const at = point ?? placement.point ?? { x: 0, y: 0 };
        const target = options.target?.();

        if (!item || !store || !target) return setPlacement({ status: 'rejected', reason: !item ? 'The palette item no longer exists.' : 'The insertion target is not available.', itemId: placement.itemId }, 'The insertion target is not available.');

        const plan = planDiagramPaletteInsert(item, registry, store, target, at, { gridSize: options.gridSize, baseRevision: store.revision });

        if (plan.ok === false) return setPlacement({ status: 'rejected', reason: plan.diagnostics[0]?.message ?? 'The item could not be inserted.', point: at, itemId: item.id }, plan.diagnostics[0]?.message ?? '');

        const result = (options.transact ?? ((tx) => store.transact(tx)))(plan.transaction);
        const why = result.diagnostics[0]?.message;

        switch (result.status) {
            case 'committed':
                selectedItemId = item.id;
                options.onInserted?.(plan, result);

                return setPlacement({ status: 'committed', reason: '', point: plan.position, itemId: item.id }, '');
            case 'pending':
                return setPlacement({ status: 'pending', reason: 'Waiting for the diagram to accept the insertion.', point: plan.position, itemId: item.id }, '');
            case 'cancelled':
                return setPlacement({ status: 'cancelled', reason: why ?? 'The insertion was cancelled.', point: at, itemId: item.id }, why ?? 'The insertion was cancelled.');
            case 'stale':
                return setPlacement({ status: 'rejected', reason: 'The diagram changed meanwhile. Try again.', point: at, itemId: item.id }, 'The diagram changed meanwhile.');
            case 'duplicate':
                return setPlacement({ status: 'rejected', reason: 'This insertion was already applied.', point: at, itemId: item.id }, 'This insertion was already applied.');
            case 'noop':
                return setPlacement({ status: 'rejected', reason: 'Nothing was inserted.', point: at, itemId: item.id }, 'Nothing was inserted.');
            default:
                return setPlacement({ status: 'rejected', reason: why ?? 'The insertion was rejected.', point: at, itemId: item.id }, why ?? 'The insertion was rejected.');
        }
    };

    return {
        getSnapshot() {
            return (cached ??= build());
        },
        subscribe(listener) {
            listeners.add(listener);

            return () => {
                listeners.delete(listener);
            };
        },
        setQuery(value) {
            const next = normalizeInput(value);

            if (disposed || next === query) return;

            query = next;
            offset = 0;
            emit();
        },
        setCategory(value) {
            const next = value ? value : null;

            if (disposed || next === category) return;

            category = next;
            offset = 0;
            emit();
        },
        page(delta) {
            if (disposed || !Number.isFinite(delta)) return;

            const { page, pageCount } = this.getSnapshot().pagination;
            const target = Math.max(1, Math.min(pageCount, page + Math.trunc(delta)));

            if (target === page) return;

            offset = (target - 1) * pageSize;
            emit();
        },
        isExpanded,
        toggle(name) {
            if (disposed) return;

            // The first toggle materializes the default so one group can differ from the rest.
            expanded ??= new Set(options.collapsedByDefault ? [] : collection.snapshot.items.map((i) => i.category));

            if (expanded.has(name)) expanded.delete(name);
            else expanded.add(name);

            emit();
        },
        select(itemId) {
            if (disposed || itemId === selectedItemId) return;

            selectedItemId = itemId;
            emit();
        },
        beginPlacement: begin,
        updatePlacement(point) {
            if (disposed || placement.status !== 'preview' || !point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return;

            placement = shallowFreeze({ ...placement, point: { x: point.x, y: point.y } });
            emit();
        },
        finishPlacement: finish,
        insert(itemId, point) {
            return begin(itemId, point).status === 'preview' ? finish() : placement;
        },
        cancel(reason = 'Placement cancelled.') {
            if (disposed || placement.status !== 'preview') return;

            setPlacement({ status: 'cancelled', reason, ...(placement.itemId ? { itemId: placement.itemId } : {}) }, '');
        },
        refresh() {
            if (!disposed) emit();
        },
        dispose() {
            if (disposed) return;

            disposed = true;
            unsubscribe.forEach((u) => u());
            listeners.clear();
            scenes.clear();
        }
    };
}

function normalizeInput(value: string): string {
    return String(value ?? '').slice(0, DIAGRAM_PALETTE_LIMITS.queryLength);
}
