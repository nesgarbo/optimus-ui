/**
 * `liveDataPlugin()`: rows that change while someone reads them. `applyTransaction` adds, replaces and removes rows by key; the sort and the
 * filters patch what they kept instead of starting over. `applyTransactionAsync` queues a frame's worth of transactions. `liveSort` decides
 * when a sorted row moves, and the scroll anchoring keeps the reader on the same row when rows arrive above. Client data only.
 */
import type {
    DataGridAnchorRow,
    DataGridAnchorView,
    DataGridCellChange,
    DataGridKey,
    DataGridLiveApi,
    DataGridLiveOptions,
    DataGridLiveSortMode,
    DataGridPlugin,
    DataGridScrollAnchor,
    DataGridTransaction,
    DataGridTransactionResult
} from '@openng/optimus-ui/types/datagrid';
import type { DataGridEngine } from './engine';
import { contributions } from './contributions';
import { defineDataGridPlugin } from './plugin';
import { normalizeKey } from './rows';
import { diffCells, keyReader, mergeTransactionResults, removeKey } from './transactions';

const DEFAULT_LIVE_SORT_INTERVAL = 1000;
const PAUSED_REST_MS = 800;
const PRESS_REST_MS = 500;
/** Rows past which the scroll range is scaled, so the scroll position cannot follow a row (about 222,500 at the default row height). */
const MAX_ANCHORED_HEIGHT = 8_900_000;

function defaultSchedule(callback: () => void, delay: number): () => void {
    const handle = setTimeout(callback, delay);
    return () => clearTimeout(handle);
}

function defaultFrame(callback: () => void): () => void {
    const raf = (globalThis as { requestAnimationFrame?: (cb: () => void) => number; cancelAnimationFrame?: (id: number) => void }).requestAnimationFrame;
    if (typeof raf === 'function') {
        const id = raf(callback);
        return () => (globalThis as { cancelAnimationFrame?: (id: number) => void }).cancelAnimationFrame?.(id);
    }
    const handle = setTimeout(callback, 16);
    return () => clearTimeout(handle);
}

/** Reads where the view stands: the focused row when focus is in the grid, and the first row in view. Null at the top (nothing is anchored there). */
export function readScrollAnchor(view: DataGridAnchorView): DataGridScrollAnchor | null {
    const { rows, scrollTop } = view;
    if (rows.length === 0 || rows.depths !== undefined || rows.structure !== undefined) return null;
    const first = view.layout ? view.layout.rowAtOffset(scrollTop) : Math.floor(scrollTop / Math.max(1, view.rowHeight));
    const row = (index: number): DataGridAnchorRow | null => (index >= 0 && index < rows.length ? { id: rows.order[index] as number, index, ...(view.layout ? { offset: view.layout.offsetOf(index) } : {}) } : null);
    const scroll = scrollTop > 0 ? row(first) : null;
    const focus = view.focusRow >= 0 ? row(view.focusRow) : null;
    if (!scroll && !focus) return null;
    return { focus, scroll, version: rows.version };
}

/** The scroll position that keeps the anchored row where it was on screen, or null when nothing has to move. The focused row wins over the first row in view. */
export function scrollTopForAnchor(anchor: DataGridScrollAnchor, view: DataGridAnchorView): number | null {
    if (anchor.version === view.rows.version) return null;
    const { rows } = view;
    if (rows.depths !== undefined || rows.structure !== undefined) return null;
    const target = anchor.focus ?? anchor.scroll;
    if (!target) return null;
    const index = rows.order.subarray(0, rows.length).indexOf(target.id);
    if (index < 0 || index === target.index) return null;
    const move = view.layout && target.offset !== undefined ? view.layout.offsetOf(index) - target.offset : (index - target.index) * view.rowHeight;
    return Math.max(0, view.scrollTop + move);
}

interface Queued {
    readonly reject: (error: unknown) => void;
    readonly resolve: (result: DataGridTransactionResult) => void;
    readonly transaction: DataGridTransaction<any>;
}

/** The live data plugin. */
export function liveDataPlugin(options?: DataGridLiveOptions): DataGridPlugin<DataGridLiveOptions, DataGridLiveApi> {
    return defineDataGridPlugin<DataGridLiveOptions, DataGridLiveApi>(
        'live',
        (context) => {
            const engine = context.engine as DataGridEngine;
            const opts: DataGridLiveOptions = { ...(options ?? {}), ...(context.options ?? {}) };
            const now = opts.now ?? Date.now;
            const schedule = opts.schedule ?? defaultSchedule;
            const nextFrame = opts.nextFrame ?? defaultFrame;
            let mode: DataGridLiveSortMode = opts.liveSort ?? 'immediate';
            let interval = opts.liveSortInterval ?? DEFAULT_LIVE_SORT_INTERVAL;
            let anchoring: 'auto' | 'off' = opts.scrollAnchoring ?? 'auto';
            let paused = false;
            const pauseTools = opts.pauseButton ? contributions(engine, 'live') : null;
            let queue: Queued[] = [];
            let cancelFrame: (() => void) | null = null;
            const held = { adds: [] as unknown[], removes: [] as Array<DataGridKey | Partial<unknown>>, updates: new Map<DataGridKey, unknown>() };
            const interaction = { focus: false, pointer: false, press: false, range: false };
            let lastInteractionEnd = -Infinity;
            let pressEnd = -Infinity;
            let lastRelease = -Infinity;
            let cancelRelease: (() => void) | null = null;
            let releaseWhenDone = false;
            const pending = new Set<number>();
            let newRows = 0;
            let scrollAdjust: number | null = null;
            const listeners = new Set<(event: { flash: boolean; result: DataGridTransactionResult }) => void>();
            const counters = { cells: 0, transactions: 0 };

            /* ----- the live sort hold ----- */

            const editing = (): boolean => {
                const api = engine.use('editing');
                return api ? api.getEditing() !== null || api.getEditingKeys().length > 0 : false;
            };

            const interacting = (): boolean => interaction.range || interaction.press || now() < pressEnd || editing();

            const holdActive = (): boolean => {
                if (interacting()) return true;
                if (mode === 'immediate') return false;
                if (mode === 'deferred') return now() - lastRelease < interval;
                return interaction.pointer || interaction.focus || now() - lastInteractionEnd < PAUSED_REST_MS;
            };

            const sortFields = (): Set<string> => new Set(engine.getSort().map((item) => item.field));

            const release = (): void => {
                cancelRelease?.();
                cancelRelease = null;
                lastRelease = now();
                if (pending.size === 0) return;
                const slots = [...pending];
                pending.clear();
                engine.redoSlots(slots, sortFields());
            };

            const scheduleRelease = (): void => {
                if (pending.size === 0 || cancelRelease) return;
                let wait: number;
                if (interaction.range || editing()) return; // released when the range ends or the editor closes
                if (interaction.press || now() < pressEnd) wait = Math.max(0, pressEnd - now()) + 1;
                else if (mode === 'deferred') wait = Math.max(0, lastRelease + interval - now());
                else if (mode === 'paused') {
                    if (interaction.pointer || interaction.focus) return;
                    wait = Math.max(0, lastInteractionEnd + PAUSED_REST_MS - now());
                } else wait = 0;
                cancelRelease = schedule(() => {
                    cancelRelease = null;
                    if (holdActive()) scheduleRelease();
                    else release();
                }, wait);
            };

            engine.setLiveHold({
                active: holdActive,
                pend: (slots) => {
                    for (const slot of slots) pending.add(slot);
                    scheduleRelease();
                },
                pending: () => pending.size
            });
            context.onUnmounted(() => {
                engine.setLiveHold(null);
                cancelFrame?.();
                cancelRelease?.();
            });

            /* ----- scroll anchoring ----- */

            const anchorView = (): DataGridAnchorView => {
                const viewport = engine.getViewport();
                const rowHeight = engine.getBaseRowHeight();
                const variable = typeof engine.options.rowHeight === 'function' || engine.options.rowHeight === 'auto';
                const rows = engine.getRowIndex();
                const focus = engine.getFocusPosition();
                const offsetOf = (index: number): number => engine.scrollToRow(index, { align: 'start' })?.scrollTop ?? index * rowHeight;
                const layout = variable
                    ? {
                          offsetOf,
                          rowAtOffset: (offset: number): number => {
                              let low = 0;
                              let high = Math.max(0, rows.length - 1);
                              while (low < high) {
                                  const middle = (low + high + 1) >>> 1;
                                  if (offsetOf(middle) <= offset) low = middle;
                                  else high = middle - 1;
                              }
                              return low;
                          }
                      }
                    : null;
                return {
                    focusRow: interaction.focus && focus && focus.row >= 0 ? focus.row : -1,
                    layout,
                    rowHeight,
                    rows,
                    scrollTop: viewport.scrollTop,
                    viewportHeight: viewport.height,
                    window: { offsetY: 0, rowStart: Math.floor(viewport.scrollTop / Math.max(1, rowHeight)) }
                };
            };

            const canAnchor = (): boolean => {
                if (anchoring === 'off') return false;
                const viewport = engine.getViewport();
                if (!(viewport.height > 0) || !(viewport.scrollTop > 0)) return false;
                return engine.getRowCount() * engine.getBaseRowHeight() <= MAX_ANCHORED_HEIGHT;
            };

            /* ----- transactions ----- */

            const reader = (): ((row: unknown, position: number) => DataGridKey) => keyReader(engine.getDataKey() || undefined);

            const applyOne = (transaction: DataGridTransaction<any>): DataGridTransactionResult => {
                const read = reader();
                const hasKey = engine.getDataKey() !== '';
                const added: DataGridKey[] = [];
                const removed: DataGridKey[] = [];
                const cells: DataGridCellChange[] = [];
                let skipped = 0;
                const removeSlots = new Set<number>();
                const removedKeys = new Set<DataGridKey>();
                for (const entry of transaction.remove ?? []) {
                    const key = removeKey(entry, read);
                    const slot = key === undefined ? -1 : engine.rowOfKey(key);
                    if (key === undefined || slot < 0 || removeSlots.has(slot)) {
                        skipped++;
                        continue;
                    }
                    removeSlots.add(slot);
                    removedKeys.add(key);
                    removed.push(key);
                }
                const updates = new Map<number, unknown>();
                const fields = new Set<string>();
                for (const row of transaction.update ?? []) {
                    const key = hasKey ? normalizeKey(read(row, -1)) : -1;
                    const slot = key === -1 ? -1 : engine.rowOfKey(key);
                    if (slot < 0 || removeSlots.has(slot)) {
                        skipped++;
                        continue;
                    }
                    updates.set(slot, row);
                }
                for (const [slot, row] of updates) {
                    const key = engine.getSource().getKey(slot);
                    const old = engine.getItemOfRow(slot);
                    if (old === row) {
                        // The same object was changed by hand: every field may differ, so every field is read again.
                        for (const field of Object.keys(row as object)) fields.add(field);
                        for (const field of engine.columns.visible()) fields.add(field);
                        continue;
                    }
                    const diff = diffCells(key, old, row);
                    for (const cell of diff) fields.add(cell.field);
                    cells.push(...diff);
                }
                const append: unknown[] = [];
                const taken = new Set<DataGridKey>();
                let position = engine.getSource().rowCount - removeSlots.size;
                for (const row of transaction.add ?? []) {
                    const key = hasKey ? normalizeKey(read(row, -1)) : position;
                    const exists = hasKey && engine.rowOfKey(key) >= 0 && !removedKeys.has(key);
                    if (exists || taken.has(key)) {
                        skipped++;
                        continue;
                    }
                    taken.add(key);
                    append.push(row);
                    added.push(key);
                    position++;
                }
                if (updates.size > 0 || removeSlots.size > 0 || append.length > 0) {
                    engine.patchRows({ append, fields, remove: removeSlots, update: [...updates] });
                }
                return { added, cells, removed, skipped };
            };

            const notify = (result: DataGridTransactionResult, flash: boolean): void => {
                counters.transactions++;
                counters.cells += result.cells.length;
                for (const listener of [...listeners]) listener({ flash, result });
            };

            /** Applies transactions in order as one change, with the scroll anchor read before and applied after. */
            const applyMany = (transactions: readonly DataGridTransaction<any>[], flash: boolean): DataGridTransactionResult => {
                const anchored = canAnchor();
                const view = anchored ? anchorView() : null;
                const anchor = view ? readScrollAnchor(view) : null;
                const anchorTarget = anchor ? (anchor.focus ?? anchor.scroll) : null;
                // Rows are found again by key: a removal moves the slots.
                const anchorKey = anchorTarget ? engine.getKey(anchorTarget.index) : undefined;
                let total: DataGridTransactionResult = { added: [], cells: [], removed: [], skipped: 0 };
                engine.batch(() => {
                    for (const transaction of transactions) total = mergeTransactionResults(total, applyOne(transaction));
                });
                if (anchor && view) {
                    const target = anchor.focus ?? anchor.scroll;
                    const index = target ? engine.getViewIndexOfKey(anchorKey as DataGridKey) : -1;
                    if (target && index >= 0 && index !== target.index) {
                        const after = anchorView();
                        const move = after.layout && target.offset !== undefined ? after.layout.offsetOf(index) - target.offset : (index - target.index) * after.rowHeight;
                        const top = Math.max(0, after.scrollTop + move);
                        if (index > target.index) newRows += index - target.index;
                        scrollAdjust = top;
                        engine.setViewport({ scrollTop: top });
                    }
                }
                notify(total, flash);
                return total;
            };

            const dropHeld = (transaction: DataGridTransaction<any>): void => {
                const read = reader();
                const keys = new Set<DataGridKey>();
                for (const row of transaction.update ?? []) keys.add(normalizeKey(read(row, -1)));
                for (const row of transaction.add ?? []) keys.add(normalizeKey(read(row, -1)));
                for (const entry of transaction.remove ?? []) {
                    const key = removeKey(entry, read);
                    if (key !== undefined) keys.add(key);
                }
                for (const key of keys) held.updates.delete(key);
            };

            const flush = (): DataGridTransactionResult | null => {
                cancelFrame?.();
                cancelFrame = null;
                if (paused || queue.length === 0) return null;
                const batch = queue;
                queue = [];
                let result: DataGridTransactionResult;
                try {
                    result = applyMany(
                        batch.map((item) => item.transaction),
                        true
                    );
                } catch (error) {
                    for (const item of batch) item.reject(error);
                    return null;
                }
                for (const item of batch) item.resolve(result);
                return result;
            };

            const api: DataGridLiveApi = {
                anchorScrollTop: scrollTopForAnchor,
                applyTransaction(transaction) {
                    if (paused) dropHeld(transaction);
                    return applyMany([transaction], true);
                },
                applyTransactionAsync(transaction) {
                    return new Promise<DataGridTransactionResult>((resolve, reject) => {
                        if (paused) {
                            // The held updates fold to one per key; the last write wins.
                            const read = reader();
                            for (const row of transaction.update ?? []) held.updates.set(normalizeKey(read(row, -1)), row);
                            held.removes.push(...(transaction.remove ?? []));
                            held.adds.push(...(transaction.add ?? []));
                            resolve({ added: [], cells: [], removed: [], skipped: 0 });
                            return;
                        }
                        queue.push({ reject, resolve, transaction });
                        if (!cancelFrame) {
                            cancelFrame = nextFrame(() => {
                                cancelFrame = null;
                                flush();
                            });
                        }
                    });
                },
                clearNewRows: () => {
                    newRows = 0;
                },
                flushTransactions: flush,
                getLiveSort: () => mode,
                isPaused: () => paused,
                newRows: () => newRows,
                onTransaction(listener) {
                    listeners.add(listener);
                    return () => listeners.delete(listener);
                },
                pause() {
                    if (paused) return;
                    paused = true;
                    engine.announce(engine.localeText().livePaused ?? 'Live updates are paused');
                    pauseTools?.refresh();
                },
                pendingRows: () => pending.size,
                readAnchor: (view) => readScrollAnchor(view),
                releaseLiveSort() {
                    if (interaction.range || editing()) {
                        releaseWhenDone = true;
                        return;
                    }
                    release();
                },
                resume() {
                    if (!paused) return;
                    paused = false;
                    pauseTools?.refresh();
                    engine.announce(engine.localeText().liveResumed ?? 'Live updates resumed');
                    const transaction: DataGridTransaction<any> = { add: held.adds, remove: held.removes, update: [...held.updates.values()] };
                    held.adds = [];
                    held.removes = [];
                    held.updates = new Map();
                    if ((transaction.add?.length ?? 0) + (transaction.remove?.length ?? 0) + (transaction.update?.length ?? 0) > 0) {
                        // Updates released by resume do not flash.
                        applyMany([transaction], false);
                    }
                    flush();
                },
                setInteraction(kind, active) {
                    const before = interaction[kind];
                    interaction[kind] = active;
                    if (before && !active) {
                        lastInteractionEnd = now();
                        if (kind === 'press') pressEnd = now() + PRESS_REST_MS;
                        if (kind === 'range' && releaseWhenDone) {
                            releaseWhenDone = false;
                            release();
                            return;
                        }
                        scheduleRelease();
                    }
                },
                setLiveSort(next, nextInterval) {
                    mode = next;
                    if (nextInterval !== undefined) interval = nextInterval;
                    if (mode === 'immediate' && !interacting()) release();
                    else scheduleRelease();
                },
                setScrollAnchoring(next) {
                    anchoring = next;
                },
                stats: () => ({ cells: counters.cells, pending: queue.length, transactions: counters.transactions }),
                takeScrollAdjust() {
                    const value = scrollAdjust;
                    scrollAdjust = null;
                    return value;
                }
            };
            // New data replaces everything the feed held for the old rows.
            const stopData = engine.onDataReplaced((kind) => {
                if (kind === 'reset') {
                    held.updates.clear();
                    pending.clear();
                }
            });
            // The rows an open edit held are placed when the editor closes.
            const stopEditing = engine.subscribe('editing', () => {
                if (pending.size > 0 && !editing()) scheduleRelease();
            });
            context.onUnmounted(stopData);
            context.onUnmounted(stopEditing);
            if (pauseTools) {
                context.registerCommand(
                    'live.togglePause',
                    () => {
                        if (paused) api.resume();
                        else api.pause();
                        return true;
                    },
                    { description: 'Pauses the live updates, or applies the held updates and resumes.' }
                );
                const stopItem = pauseTools.add('toolbar', { command: 'live.togglePause', id: 'live-pause', label: 'Pause updates', labelKey: 'livePause', pressed: () => paused });
                context.onUnmounted(stopItem);
            }
            return api;
        },
        {
            contributes: { commands: [] },
            modes: ['client']
        }
    );
}
