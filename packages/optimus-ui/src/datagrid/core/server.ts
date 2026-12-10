/**
 * `serverPlugin()`: rows from a data source in `server` and `infinite` mode. The grid asks `getRows` for blocks as they scroll into view,
 * keeps the recent ones (least recently used go first), cancels the ones nobody waits for, shows loading rows for the rows that have not
 * arrived, and lets the server sort and filter (the sort and filter steps leave the rows as they came).
 */
import type {
    DataGridBlockPivotColumn,
    DataGridBlockRequest,
    DataGridBlockResponse,
    DataGridBlockSource,
    DataGridCellChange,
    DataGridDataKey,
    DataGridFilterMeta,
    DataGridKey,
    DataGridPlugin,
    DataGridRequestError,
    DataGridServerApi,
    DataGridServerConnection,
    DataGridServerOptions,
    DataGridServerSettings,
    DataGridServerState,
    DataGridServerStats,
    DataGridTransaction,
    DataGridTransactionResult,
    ServerTree
} from '@openng/optimus-ui/types/datagrid';
import type { DataGridEngine } from './engine';
import { defineDataGridPlugin } from './plugin';
import { normalizeKey, type DataGridRowStore } from './rows';
import { isDataRowId } from './row-structure';
import { DataGridServerList, LOADING_ITEM, placeholderKey, type ServerChunk } from './server-list';
import { DataGridHierModel, type HierMode, type HierNode } from './server-hier';
import { diffCells, keyReader, removeKey } from './transactions';

const DEFAULT_BLOCK_SIZE = 100;
const DEFAULT_MAX_BLOCKS = 50;
const DEFAULT_REQUEST_DELAY = 100;

/** The row store of a server grid over one list: slot `n` is the row `n` of the server's order. */
export class DataGridServerStore implements DataGridRowStore {
    constructor(readonly list: DataGridServerList) {}

    get rowCount(): number {
        return this.list.count;
    }

    getItem(row: number): unknown {
        const item = this.list.get(row);
        return item === undefined ? LOADING_ITEM : item;
    }

    getKey(row: number): DataGridKey {
        return this.list.key(row) ?? placeholderKey(row);
    }

    getValue(row: number, field: string): unknown {
        const item = this.list.get(row) as Record<string, unknown> | undefined;
        return item === undefined ? undefined : item[field];
    }

    isLoaded(row: number): boolean {
        return this.list.has(row);
    }

    rowOfKey(key: DataGridKey): number {
        return this.list.slotOfKey(key);
    }

    isKeyShared(key: DataGridKey): boolean {
        return this.list.isKeyShared(key);
    }
}

interface InFlight {
    abort: () => void;
    generation: number;
}

function defaultAbort(): { signal: unknown; abort: () => void } {
    if (typeof AbortController === 'function') {
        const controller = new AbortController();
        return { abort: () => controller.abort(), signal: controller.signal };
    }
    const signal = { aborted: false, addEventListener: () => undefined, removeEventListener: () => undefined };
    return { abort: () => void (signal.aborted = true), signal };
}

function defaultSchedule(callback: () => void, delay: number): () => void {
    const handle = setTimeout(callback, delay);
    return () => clearTimeout(handle);
}

function isAborted(signal: unknown): boolean {
    return (signal as { aborted?: boolean } | undefined)?.aborted === true;
}

/** The server plugin. */
export function serverPlugin(): DataGridPlugin<DataGridServerOptions, DataGridServerApi> {
    return defineDataGridPlugin<DataGridServerOptions, DataGridServerApi>(
        'server',
        (context) => {
            const engine = context.engine as DataGridEngine;
            let settings: DataGridServerSettings = { ...(context.options ?? {}) };
            let source: DataGridBlockSource<unknown, AbortSignal> | null = null;
            let list: DataGridServerList | null = null;
            let store: DataGridServerStore | null = null;
            let dataKey: DataGridDataKey | undefined;
            const inflight = new Map<number | string, InFlight>();
            const failedBlocks = new Set<number | string>();
            let hier: DataGridHierModel | null = null;
            let hierSignature = '';
            /** The columns and the total row a server pivot named, kept across new sorts and filters until the first answer of the top level replaces them. */
            let pivotColumns: DataGridBlockPivotColumn[] = [];
            let pivotTotal: Record<string, unknown> | null = null;
            let pivotVersion = 0;
            let failure: DataGridRequestError | null = null;
            let busyFlag = false;
            let computingFlag = false;
            let generation = 0;
            let lastKey = '';
            let cancelTimer: (() => void) | null = null;
            let immediateNext = true;
            let lastWindowFirst = 0;
            /** Scroll direction of the window, null until the window has moved (the original asks for no extra block at rest). */
            let scrollDown: boolean | null = null;
            /** The total before the last answer: a sort or a transaction keeps it, so only a new total is announced. */
            let knownTotal: number | null = null;
            /** The count of data rows of a grouped or tree grid when its last answer came. */
            let knownDataRows: number | null = null;
            let announcedFailure = false;
            let destroyed = false;
            const stats = { answered: 0, cancelled: 0, failed: 0, last: 'nothing yet', received: 0 };

            const active = (): boolean => source !== null && engine.getDataMode() !== 'client' && (list !== null || hier !== null);
            const blockSize = (): number => {
                const rows = engine.use('pagination')?.getState();
                const explicit = settings.blockSize;
                if (explicit !== undefined && explicit > 0) return Math.floor(explicit);
                return rows?.paginator ? Math.max(1, rows.rows) : DEFAULT_BLOCK_SIZE;
            };
            const maxBlocks = (): number => Math.max(1, Math.floor(settings.maxBlocks ?? DEFAULT_MAX_BLOCKS));
            const delay = (): number => Math.max(0, settings.requestDelay ?? DEFAULT_REQUEST_DELAY);
            const schedule = (callback: () => void, ms: number): (() => void) => (settings.schedule ?? defaultSchedule)(callback, ms);
            const touchState = (): void => context.touch('server.state' as never);

            const emitState = (): void => {
                touchState();
            };

            const requestKey = (): string => {
                const filter = engine.use('filter');
                const global = filter?.getGlobalFilter();
                return JSON.stringify({
                    bs: blockSize(),
                    f: engine.getFilters(),
                    h: hierarchyOf().signature,
                    g: global && global.value !== '' && global.value !== undefined && global.value !== null ? global : null,
                    l: engine.getLocale() ?? null,
                    q: engine.getFilterQuery(),
                    s: engine.getSort()
                });
            };

            const buildRequest = (start: number, end: number, signal: unknown, keys?: readonly DataGridKey[], extra?: Partial<DataGridBlockRequest>): DataGridBlockRequest => {
                const global = engine.use('filter')?.getGlobalFilter();
                const hasGlobal = global && global.value !== '' && global.value !== undefined && global.value !== null;
                const query = engine.getFilterQuery();
                const locale = engine.getLocale();
                const pivot = engine.use('pivot');
                const pivotRequest = engine.getDataMode() !== 'client' ? pivot?.request() : null;
                return {
                    end,
                    filters: engine.getFilters() as DataGridFilterMeta,
                    ...(hasGlobal ? { globalFilter: global } : {}),
                    ...(query ? { filterQuery: query } : {}),
                    ...(keys ? { keys } : {}),
                    ...(locale ? { locale } : {}),
                    selection: engine.getSelection(),
                    signal,
                    sort: pivotRequest && pivot ? pivot.serverSort(engine.getSort()) : engine.getSort(),
                    start,
                    ...(pivotRequest ? { pivot: pivotRequest } : {}),
                    ...(extra ?? {})
                } as DataGridBlockRequest;
            };

            /** The blocks the rows in view need, and the block past them in the scroll direction. */
            const neededBlocks = (): { blocks: number[]; first: number; last: number; dir: boolean | null; drawnFirst: number } => {
                if (!list) return { blocks: [], first: 0, last: -1, dir: scrollDown, drawnFirst: lastWindowFirst };
                const bs = blockSize();
                const index = engine.getRowIndex();
                const win = engine.getRowWindow();
                let first = Number.POSITIVE_INFINITY;
                let last = -1;
                if (win && index.length > 0) {
                    // The original asks for the rows it draws, which stay until the view leaves them (four before the first row in view and about five
                    // after the last when it draws a new set).
                    const drawn = engine.getWindow();
                    for (let v = Math.max(0, drawn.rowStart); v <= Math.min(drawn.rowEnd - 1, index.length - 1); v++) {
                        const id = index.order[v] as number;
                        if (!isDataRowId(id)) continue;
                        if (id < first) first = id;
                        if (id > last) last = id;
                    }
                }
                if (last < 0) {
                    // Nothing is in view yet (no viewport): the first rows of the page, or of the list.
                    const page = engine.use('pagination')?.getState();
                    first = page?.paginator ? page.first : 0;
                    last = first;
                }
                const blocks = new Set<number>();
                for (let b = Math.floor(first / bs); b <= Math.floor(last / bs); b++) blocks.add(b);
                const drawnFirst = win ? Math.max(0, engine.getWindow().rowStart) : 0;
                const dir = drawnFirst > lastWindowFirst ? true : drawnFirst < lastWindowFirst ? false : scrollDown;
                if (settings.prefetch !== false && win && dir !== null) {
                    const down = dir;
                    const next = down ? Math.floor(last / bs) + 1 : Math.floor(first / bs) - 1;
                    const total = list.total;
                    const allowed = total !== null ? next * bs < total : list.more && next * bs <= list.end();
                    if (next >= 0 && allowed) blocks.add(next);
                }
                return { blocks: [...blocks].sort((a, b) => a - b), first, last, dir, drawnFirst };
            };

            const setBusy = (): void => {
                const next = inflight.size > 0;
                if (next === busyFlag) return;
                busyFlag = next;
                if (next) engine.events.emit('loadStart');
                else engine.events.emit('loadEnd');
                emitState();
            };

            const abortBlock = (block: number | string, count = true): void => {
                const entry = inflight.get(block);
                if (!entry) return;
                inflight.delete(block);
                if (count) stats.cancelled++;
                try {
                    entry.abort();
                } catch {
                    /* a source that throws on abort is not our concern */
                }
            };

            const abortAll = (): void => {
                for (const block of [...inflight.keys()]) abortBlock(block);
                setBusy();
            };

            /** Keeps what a pivot answer names: the columns of the top level replace the ones held, the other lists add the names that are new. */
            const takePivot = (response: DataGridBlockResponse, top: boolean): void => {
                if (engine.use('pivot')?.isActive() !== true) return;
                let changed = false;
                const named = Array.isArray(response?.pivotColumns) ? response.pivotColumns : null;
                if (named) {
                    if (top) {
                        pivotColumns = [...named];
                        changed = true;
                    } else {
                        const known = new Set(pivotColumns.map((column) => column.field));
                        const added = named.filter((column) => !known.has(column.field));
                        if (added.length > 0) {
                            pivotColumns = [...pivotColumns, ...added];
                            changed = true;
                        }
                    }
                }
                if (top) {
                    const total = response?.pivotTotal && typeof response.pivotTotal === 'object' ? { ...(response.pivotTotal as Record<string, unknown>) } : null;
                    if (total || pivotTotal) changed = true;
                    pivotTotal = total;
                }
                if (changed) pivotVersion++;
            };

            const applyAnswer = (block: number, start: number, response: DataGridBlockResponse): void => {
                if (!list || !store) return;
                takePivot(response, true);
                const bs = blockSize();
                const before = list.count;
                // What the grid held before this answer: a reset by a sort has no total, so the last known one stands in.
                if (list.total !== null) knownTotal = list.total;
                const rows = Array.isArray(response?.rows) ? [...response.rows] : [];
                list.put(start, rows);
                if (typeof response?.rowCount === 'number' && Number.isFinite(response.rowCount)) {
                    list.total = Math.max(0, Math.floor(response.rowCount));
                    list.more = false;
                } else if (response?.hasMore === false || rows.length < bs) {
                    list.total = start + rows.length;
                    list.more = false;
                } else if (list.total === null) {
                    list.more = true;
                }
                list.provisional = 0;
                // The original announces "<n> rows" when an answer brings a total that differs from the last one.
                if (list.total !== null && list.total !== knownTotal) engine.announceRowCount();
                if (list.total !== null) knownTotal = list.total;
                const keep = (chunk: ServerChunk): boolean => {
                    const wanted = neededBlocks();
                    return chunk.start < wanted.last + 1 && chunk.start + chunk.rows.length > wanted.first;
                };
                list.evict(maxBlocks(), keep);
                void block;
                engine.rowStoreChanged(list.count !== before);
            };

            const startBlock = (block: number): void => {
                if (!list || !source || inflight.has(block) || failedBlocks.has(block)) return;
                const bs = blockSize();
                const start = block * bs;
                if (list.total !== null && start >= list.total) return;
                const abort = (settings.createAbort ?? defaultAbort)();
                const mine = generation;
                inflight.set(block, { abort: abort.abort, generation: mine });
                stats.received++;
                stats.last = `rows ${start} to ${start + bs}`;
                setBusy();
                let promise: Promise<DataGridBlockResponse>;
                try {
                    promise = Promise.resolve(source.getRows(buildRequest(start, start + bs, abort.signal) as DataGridBlockRequest<AbortSignal>));
                } catch (error) {
                    promise = Promise.reject(error);
                }
                promise.then(
                    (response) => {
                        const entry = inflight.get(block);
                        if (!entry || entry.generation !== mine || destroyed || isAborted(abort.signal)) return;
                        inflight.delete(block);
                        stats.answered++;
                        failure = null;
                        announcedFailure = false;
                        applyAnswer(block, start, response);
                        setBusy();
                        emitState();
                        // The window may have moved while the block was on its way.
                        ensureWindow(true);
                    },
                    (error: unknown) => {
                        const entry = inflight.get(block);
                        if (!entry || entry.generation !== mine || destroyed || isAborted(abort.signal)) return;
                        inflight.delete(block);
                        stats.failed++;
                        failedBlocks.add(block);
                        failure = { block, error };
                        engine.events.emit('requestError', failure);
                        try {
                            settings.onError?.(error, block);
                        } catch {
                            /* a failing callback does not break the grid */
                        }
                        if (!announcedFailure) {
                            announcedFailure = true;
                            engine.announce(engine.localeText().loadFailed ?? 'The rows could not be loaded', 'assertive');
                        }
                        setBusy();
                        emitState();
                    }
                );
            };

            const ensureWindow = (immediate: boolean): void => {
                if (hier) return ensureHier(immediate);
                if (!active() || !list) return;
                cancelTimer?.();
                cancelTimer = null;
                const { blocks, drawnFirst, dir } = neededBlocks();
                const bs = blockSize();
                const wanted = new Set(blocks);
                for (const block of [...inflight.keys()]) if (typeof block !== 'number' || !wanted.has(block)) abortBlock(block);
                for (const block of blocks) list.touch(block * bs, (block + 1) * bs);
                const missing = blocks.filter((block) => {
                    if (inflight.has(block) || failedBlocks.has(block)) return false;
                    const start = block * bs;
                    const end = (block + 1) * bs;
                    const known = list!.total;
                    if (known !== null) return start < known && !list!.covers(start, Math.min(end, known));
                    const loadedEnd = list!.end();
                    if (start > loadedEnd) return false;
                    if (list!.more && loadedEnd >= start && loadedEnd < end) return true;
                    return !list!.covers(start, Math.min(end, loadedEnd));
                });
                lastWindowFirst = drawnFirst;
                scrollDown = dir;
                setBusy();
                if (missing.length === 0) return;
                const run = (): void => {
                    cancelTimer = null;
                    for (const block of missing) startBlock(block);
                };
                if (immediate || immediateNext) {
                    immediateNext = false;
                    run();
                } else cancelTimer = schedule(run, delay());
            };

            /* ----- groups and trees on the server: one list per open group or open row ----- */

            /** What the grid asks the server for: flat rows, or the lists of groups or of a tree. */
            function hierarchyOf(): { by: readonly string[]; mode: HierMode | null; signature: string } {
                const group = engine.use('group');
                const pivot = engine.use('pivot');
                if (pivot?.isActive() === true) {
                    // A pivot on the server: the groups are the row fields, the generated columns come with the answers.
                    const model = pivot.getModel();
                    const rows = model.rows;
                    const signature = `p:${JSON.stringify([model.columns, model.values.map((v) => [v.field, typeof v.aggregation === 'function' ? 'custom' : v.aggregation, v.id ?? null]), pivot.request()?.totalColumns, pivot.request()?.subtotalColumns, pivot.request()?.grandTotalRow])}:${rows.join('\u0001')}`;
                    return rows.length > 0 ? { by: rows, mode: 'group', signature } : { by: [], mode: null, signature };
                }
                const by = group ? group.getGroupBy() : [];
                if (by.length > 0) return { by, mode: 'group', signature: `g:${by.join('\u0001')}` };
                const served = engine.use('tree')?.serverTree();
                if (served) return { by: [], mode: 'tree', signature: `t:${served.hasChildrenKey}:${served.childCountKey ?? ''}` };
                return { by: [], mode: null, signature: '' };
            }

            let keyRead: (row: unknown, slot: number) => DataGridKey = () => '';

            /** Makes the row store for what the grid asks for now: one list, or the lists of a hierarchy. */
            const makeStore = (): void => {
                const info = hierarchyOf();
                if (info.signature !== hierSignature) {
                    pivotColumns = [];
                    pivotTotal = null;
                    pivotVersion++;
                }
                hierSignature = info.signature;
                if (!info.mode) {
                    hier = null;
                    list = new DataGridServerList((row, slot) => keyRead(row, slot));
                    store = new DataGridServerStore(list);
                    list.reset(blockSize());
                    engine.useRowStore(store);
                    return;
                }
                list = null;
                store = null;
                hier = new DataGridHierModel({
                    by: info.by,
                    childCountKey: engine.use('tree')?.serverTree()?.childCountKey,
                    countField: settings.groupCountField ?? 'count',
                    keyOf: (row, slot) => keyRead(row, slot),
                    mode: info.mode,
                    provisional: 1
                });
                hier.root.list.reset(blockSize());
                hier.recompute();
                engine.useRowStore(hier);
            };

            /** Asks the lists of the groups and rows that are open for their rows; returns whether a list was added. */
            const syncOpen = (model: DataGridHierModel): boolean => {
                let changed = false;
                if (model.mode === 'group') {
                    const pivot = engine.use('pivot');
                    const open = new Set((pivot?.isActive() === true ? pivot : engine.use('group'))?.getExpandedKeys() ?? []);
                    for (const node of model.nodes) {
                        node.open = open.has(node.key);
                        if (node.open && !node.requested) {
                            node.requested = true;
                            changed = true;
                        }
                    }
                    return changed;
                }
                const tree = engine.use('tree');
                const served = tree?.serverTree();
                if (!tree || !served) return false;
                for (const key of tree.getExpandedKeys()) {
                    const slot = model.rowOfKey(key);
                    const at = slot < 0 ? undefined : model.locate(slot);
                    const row = at ? (at.node.list.get(at.index) as Record<string, unknown> | undefined) : undefined;
                    if (!at || !row || !row[served.hasChildrenKey]) continue;
                    const child = model.childOfRow(at.node, at.index);
                    if (child && !child.requested) {
                        child.requested = true;
                        changed = true;
                    }
                }
                return changed;
            };

            const startHierBlock = (model: DataGridHierModel, node: HierNode, block: number): void => {
                const id = `${node.ordinal}:${block}`;
                if (!source || inflight.has(id) || failedBlocks.has(id)) return;
                const bs = blockSize();
                const start = block * bs;
                if (node.list.total !== null && start >= node.list.total) return;
                const abort = (settings.createAbort ?? defaultAbort)();
                const mine = generation;
                inflight.set(id, { abort: abort.abort, generation: mine });
                stats.received++;
                stats.last = `rows ${start} to ${start + bs}`;
                setBusy();
                const extra: Partial<DataGridBlockRequest> = model.mode === 'group' ? { groupBy: [...model.options.by], groupKeys: [...node.path] } : { parentKeys: [...node.path] };
                let promise: Promise<DataGridBlockResponse>;
                try {
                    promise = Promise.resolve(source.getRows(buildRequest(start, start + bs, abort.signal, undefined, extra) as DataGridBlockRequest<AbortSignal>));
                } catch (error) {
                    promise = Promise.reject(error);
                }
                promise.then(
                    (response) => {
                        const entry = inflight.get(id);
                        if (!entry || entry.generation !== mine || destroyed || isAborted(abort.signal) || hier !== model) return;
                        inflight.delete(id);
                        stats.answered++;
                        failure = null;
                        announcedFailure = false;
                        const rows = Array.isArray(response?.rows) ? [...response.rows] : [];
                        takePivot(response, node.path.length === 0);
                        node.list.put(start, rows);
                        if (typeof response?.rowCount === 'number' && Number.isFinite(response.rowCount)) {
                            node.list.total = Math.max(0, Math.floor(response.rowCount));
                            node.list.more = false;
                        } else if (response?.hasMore === false || rows.length < bs) {
                            node.list.total = start + rows.length;
                            node.list.more = false;
                        } else if (node.list.total === null) node.list.more = true;
                        node.list.provisional = 0;
                        model.recompute();
                        engine.rowStoreChanged(true);
                        // The original announces the count of data rows when an answer changes it: "No rows" for a grouped grid at first, "5113 rows"
                        // after a tree node opens.
                        const dataRows = engine.getDataRowCount();
                        if (dataRows !== knownDataRows) {
                            knownDataRows = dataRows;
                            engine.announceRowCount();
                        }
                        setBusy();
                        emitState();
                        ensureHier(true);
                    },
                    (error: unknown) => {
                        const entry = inflight.get(id);
                        if (!entry || entry.generation !== mine || destroyed || isAborted(abort.signal)) return;
                        inflight.delete(id);
                        stats.failed++;
                        failedBlocks.add(id);
                        failure = { block, error };
                        engine.events.emit('requestError', failure);
                        try {
                            settings.onError?.(error, block);
                        } catch {
                            /* a failing callback does not break the grid */
                        }
                        if (!announcedFailure) {
                            announcedFailure = true;
                            engine.announce(engine.localeText().loadFailed ?? 'The rows could not be loaded', 'assertive');
                        }
                        setBusy();
                        emitState();
                    }
                );
            };

            /** The blocks of the lists the view needs: the headers of every list that holds them, the rows of the lists in view. */
            function ensureHier(immediate: boolean): void {
                const model = hier;
                if (!model || !source) return;
                cancelTimer?.();
                cancelTimer = null;
                if (syncOpen(model)) {
                    model.recompute();
                    engine.rowStoreChanged(true);
                }
                const bs = blockSize();
                const wanted = new Map<string, { block: number; node: HierNode }>();
                const want = (node: HierNode, block: number): void => {
                    const id = `${node.ordinal}:${block}`;
                    if (wanted.has(id) || inflight.has(id) || failedBlocks.has(id)) return;
                    const start = block * bs;
                    const known = node.list.total;
                    if (known !== null) {
                        if (start >= known || node.list.covers(start, Math.min(start + bs, known))) return;
                    } else {
                        const loaded = node.list.end();
                        if (start > loaded || (loaded >= start + bs && node.list.covers(start, start + bs))) return;
                        if (!node.list.more && loaded > 0 && loaded <= start) return;
                    }
                    wanted.set(id, { block, node });
                };
                // The headers of a group: asked for in order, one block after the other, as there are few.
                const headerLists = [model.root, ...model.nodes].filter((node) => !node.rows && node.requested);
                for (const node of headerLists) {
                    const known = node.list.total;
                    const last = known !== null ? Math.max(0, Math.ceil(known / bs) - 1) : Math.floor(node.list.end() / bs);
                    for (let block = 0; block <= last; block++) {
                        const before = wanted.size;
                        want(node, block);
                        if (wanted.size > before || inflight.has(`${node.ordinal}:${block}`)) break;
                    }
                }
                // The rows: the lists of the rows in the window; a list with no row loaded yet asks for its first block.
                const win = engine.getRowWindow();
                const index = engine.getRowIndex();
                if (win && index.length > 0) {
                    for (let v = Math.max(0, win.first); v <= Math.min(win.last, index.length - 1); v++) {
                        const id = index.order[v] as number;
                        if (!isDataRowId(id) || model.isLoaded(id)) continue;
                        const at = model.locate(id);
                        if (at) want(at.node, Math.floor(at.index / bs));
                    }
                } else if (model.root.rows) want(model.root, 0);
                setBusy();
                if (wanted.size === 0) return;
                const run = (): void => {
                    cancelTimer = null;
                    for (const { block, node } of wanted.values()) startHierBlock(model, node, block);
                };
                if (immediate || immediateNext) {
                    immediateNext = false;
                    run();
                } else cancelTimer = schedule(run, delay());
            }

            /** A new sort, filter or search: everything in flight is cancelled and the loaded rows are dropped. */
            const reset = (): void => {
                if (hier || (hierarchyOf().mode !== null && source)) {
                    generation++;
                    abortAll();
                    failedBlocks.clear();
                    failure = null;
                    announcedFailure = false;
                    if (!hier || hierarchyOf().signature !== hierSignature) makeStore();
                    else {
                        hier.clear();
                        hier.root.list.reset(blockSize());
                        hier.recompute();
                        engine.rowStoreChanged(true);
                    }
                    immediateNext = true;
                    emitState();
                    queueMicrotask(() => {
                        if (!destroyed) ensureWindow(true);
                    });
                    return;
                }
                if (!list) {
                    if (source && engine.getDataMode() !== 'client') makeStore();
                    if (!list) return;
                }
                generation++;
                abortAll();
                failedBlocks.clear();
                failure = null;
                announcedFailure = false;
                list.reset(blockSize());
                immediateNext = true;
                engine.rowStoreChanged(true);
                emitState();
                // After the same flush: the pager may still be going back to the first page.
                queueMicrotask(() => {
                    if (!destroyed) ensureWindow(true);
                });
            };

            const reload = (): void => {
                reset();
            };

            const refresh = (): void => {
                if (hier) return reset();
                if (!active() || !list) return;
                generation++;
                for (const block of [...inflight.keys()]) abortBlock(block);
                failedBlocks.clear();
                failure = null;
                const { blocks } = neededBlocks();
                // The rows stay on screen until each answer arrives: ask for every block in view even though it is loaded.
                for (const block of blocks) startBlock(block);
                emitState();
            };

            const retry = (): void => {
                if (!active()) return;
                failedBlocks.clear();
                failure = null;
                if (announcedFailure) engine.clearAnnouncement('assertive');
                announcedFailure = false;
                emitState();
                ensureWindow(true);
            };

            const install = (): void => {
                if (!source || engine.getDataMode() === 'client') return;
                dataKey = engine.getDataKey() || undefined;
                keyRead = keyReader(dataKey as DataGridDataKey | undefined);
                makeStore();
                lastKey = requestKey();
                immediateNext = true;
                queueMicrotask(() => {
                    if (!destroyed) ensureWindow(true);
                });
            };

            const uninstall = (): void => {
                generation++;
                abortAll();
                cancelTimer?.();
                cancelTimer = null;
                list = null;
                store = null;
                hier = null;
                hierSignature = '';
                failedBlocks.clear();
                failure = null;
                if (engine.getExternalStore()) engine.useRowStore(null);
            };

            const stop = engine.onChange((dirty) => {
                if (!active()) return;
                const interesting = [...dirty].some((slice) => slice !== 'viewport' && slice !== 'focus' && slice !== 'selection');
                if (interesting) {
                    const key = requestKey();
                    if (key !== lastKey) {
                        lastKey = key;
                        reset();
                        return;
                    }
                }
                if (hier) {
                    if ([...dirty].some((slice) => slice !== 'focus' && slice !== 'selection')) ensureHier(false);
                    return;
                }
                if (dirty.has('viewport') || dirty.has('order') || dirty.has('pagination')) ensureWindow(dirty.has('pagination'));
            });
            context.onUnmounted(() => {
                destroyed = true;
                stop();
                generation++;
                for (const block of [...inflight.keys()]) abortBlock(block, false);
                cancelTimer?.();
            });

            /* ----- transactions ----- */

            const replace = (_source: unknown, key: DataGridDataKey, transactions: readonly DataGridTransaction[]): DataGridTransactionResult => {
                const added: DataGridKey[] = [];
                const removed: DataGridKey[] = [];
                const cells: DataGridCellChange[] = [];
                let skipped = 0;
                let reloadWanted = false;
                if (hier) {
                    // The rows of a group or a tree move between lists: ask the server again.
                    refresh();
                    return { added, cells, removed, skipped: transactions.reduce((n, t) => n + (t.add?.length ?? 0) + (t.remove?.length ?? 0) + (t.update?.length ?? 0), 0) };
                }
                if (!list) return { added, cells, removed, skipped: transactions.reduce((n, t) => n + (t.add?.length ?? 0) + (t.remove?.length ?? 0) + (t.update?.length ?? 0), 0) };
                const reader = keyReader(key);
                const before = list.count;
                const gone = new Set<DataGridKey>();
                for (const tx of transactions) {
                    for (const entry of tx.remove ?? []) {
                        const k = removeKey(entry, reader);
                        const slot = k === undefined ? -1 : list.slotOfKey(k);
                        if (k === undefined || slot < 0) {
                            skipped++;
                            reloadWanted = true;
                            continue;
                        }
                        list.removeAt(slot);
                        removed.push(k);
                        gone.add(k);
                    }
                    for (const row of tx.update ?? []) {
                        const k = normalizeKey(reader(row, -1));
                        const slot = list.slotOfKey(k);
                        if (slot < 0) {
                            skipped++;
                            continue;
                        }
                        const old = list.get(slot);
                        cells.push(...diffCells(k, old, row));
                        list.replaceAt(slot, row);
                    }
                    const adds = tx.add ?? [];
                    if (adds.length > 0) {
                        if (typeof tx.addIndex === 'number' && Number.isFinite(tx.addIndex)) {
                            const at = Math.min(Math.max(0, Math.floor(tx.addIndex)), list.count);
                            list.insert(at, adds);
                            for (let i = 0; i < adds.length; i++) added.push(normalizeKey(reader(adds[i], at + i)));
                        } else {
                            skipped += adds.length;
                            reloadWanted = true;
                        }
                    }
                }
                if (gone.size > 0) {
                    const selection = engine.getSelection();
                    const keys = new Set([...selection.keys].filter((k) => !gone.has(normalizeKey(k))));
                    if (keys.size !== selection.keys.size) {
                        engine.setSelection({ all: selection.all, keys, ranges: selection.ranges });
                        // Rows the server removed leave the selection, and the original says so ("Selection cleared").
                        engine.announceSelection();
                    }
                }
                engine.rowStoreChanged(list.count !== before || removed.length > 0 || added.length > 0, undefined);
                if (reloadWanted) refresh();
                else ensureWindow(true);
                return { added, cells, removed, skipped };
            };

            const api: DataGridServerApi = {
                blockSize,
                cachedBlocks: () => list?.chunks.length ?? 0,
                configure(options) {
                    const hadSource = source !== null;
                    const before = settings;
                    settings = { ...settings, ...options };
                    if ('dataSource' in options) {
                        const next = (options.dataSource ?? null) as DataGridBlockSource<unknown, AbortSignal> | null;
                        if (next !== source) {
                            source = next;
                            if (hadSource) uninstall();
                            if (next) install();
                            return;
                        }
                    }
                    if (list && (before.blockSize !== settings.blockSize || before.maxBlocks !== settings.maxBlocks) && active()) {
                        const key = requestKey();
                        if (key !== lastKey) {
                            lastKey = key;
                            reset();
                        }
                    }
                },
                create(connection: DataGridServerConnection): ServerTree {
                    const reader = keyReader(connection.options.dataKey);
                    const own = new DataGridServerList((row, slot) => reader(row, slot));
                    own.reset(connection.options.blockSize ?? DEFAULT_BLOCK_SIZE);
                    return {
                        dispose: () => own.clear(),
                        get hasMore() {
                            return own.total === null && own.more;
                        },
                        get rowCount() {
                            return own.count;
                        }
                    };
                },
                failure: () => failure,
                async fetchRows(options) {
                    if (!source) return [];
                    const chunk = Math.max(1, options.chunk ?? 5000);
                    const out: unknown[] = [];
                    if (options.keys) {
                        const abort = (settings.createAbort ?? defaultAbort)();
                        const request = buildRequest(0, options.keys.length, options.signal ?? abort.signal, options.keys);
                        const response = await source.getRows(request as DataGridBlockRequest<AbortSignal>);
                        return [...response.rows];
                    }
                    const limit = options.limit ?? Number.POSITIVE_INFINITY;
                    for (let start = options.start ?? 0; out.length < limit; start += chunk) {
                        const abort = (settings.createAbort ?? defaultAbort)();
                        const signal = options.signal ?? abort.signal;
                        if (isAborted(signal)) break;
                        const response = await source.getRows(buildRequest(start, start + chunk, signal) as DataGridBlockRequest<AbortSignal>);
                        out.push(...response.rows);
                        if (response.rows.length < chunk || response.hasMore === false) break;
                        if (typeof response.rowCount === 'number' && start + chunk >= response.rowCount) break;
                    }
                    return out.slice(0, limit === Number.POSITIVE_INFINITY ? undefined : limit);
                },
                hasMoreRows: () => list !== null && list.total === null && list.more,
                hierarchy: () => hier,
                isRowLoaded: (viewIndex) => !engine.isRowLoading(viewIndex),
                openKeys: () => [],
                pivotResult: () => ({ columns: pivotColumns, total: pivotTotal, version: pivotVersion }),
                refresh,
                reloadRows: reload,
                replace,
                retryRequests: retry,
                setBusy(busy, computing) {
                    let changed = false;
                    if (computing !== undefined && computing !== computingFlag) {
                        computingFlag = computing;
                        changed = true;
                    }
                    void busy;
                    if (changed) emitState();
                },
                setDataSource(next) {
                    api.configure({ dataSource: next });
                },
                setViewWindow(first, last) {
                    void first;
                    void last;
                    ensureWindow(false);
                },
                state(): DataGridServerState {
                    return { busy: busyFlag, computing: computingFlag, failure };
                },
                stats: (): DataGridServerStats => ({ ...stats })
            };
            return api;
        },
        { contributes: { commands: [] }, modes: ['client', 'server', 'infinite'] }
    );
}
