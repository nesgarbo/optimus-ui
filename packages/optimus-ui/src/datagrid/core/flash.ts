/**
 * `flashPlugin(options)`: the cells a transaction changed, for the flash layer of the body. A cell that went up, a cell that went down and any
 * other change are told apart; a cell that changed twice in a frame flashes once, tinted by the direction from its first value to its last;
 * only cells on screen flash, at most `limit` in a frame, and nothing flashes while the rows scroll.
 */
import type { DataGridFlashApi, DataGridFlashCell, DataGridFlashDirection, DataGridFlashOptions, DataGridFlashStats, DataGridKey, DataGridPlugin } from '@openng/optimus-ui/types/datagrid';
import { defineDataGridPlugin } from './plugin';
import { normalizeKey } from './rows';

const DEFAULT_PENDING = 5000;

function directionOf(first: unknown, last: unknown): DataGridFlashDirection {
    const numeric = (value: unknown): number | bigint | null => {
        if (typeof value === 'number' && !Number.isNaN(value)) return value;
        if (typeof value === 'bigint') return value;
        return null;
    };
    const a = numeric(first);
    const b = numeric(last);
    if (a === null || b === null) return 'none';
    return b > a ? 'up' : b < a ? 'down' : 'none';
}

function same(a: unknown, b: unknown): boolean {
    if (Object.is(a, b)) return true;
    return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
}

interface Pending {
    readonly field: string;
    readonly first: unknown;
    readonly key: DataGridKey;
    last: unknown;
}

/** The flash plugin. */
export function flashPlugin(options?: DataGridFlashOptions): DataGridPlugin<DataGridFlashOptions, DataGridFlashApi> {
    return defineDataGridPlugin<DataGridFlashOptions, DataGridFlashApi>(
        'flash',
        (context) => {
            const settings: Required<DataGridFlashOptions> = { direction: true, pending: DEFAULT_PENDING, ...(options ?? {}), ...(context.options ?? {}) };
            const cells = new Map<string, Pending>();
            const stats: DataGridFlashStats = { flagged: 0, flashed: 0, skipped: 0 };
            let scrolling = false;

            // The original flashes with no live plugin in the list (a grid that never takes a transaction): the live plugin is joined when it is there,
            // also when it stands after this one, so it is looked up once every plugin is installed.
            let stop: (() => void) | undefined;
            const attach = () => {
                if (stop) return;
                const live = context.engine.use('live');
                stop = live?.onTransaction(({ flash, result }) => {
                    // Updates a resume released do not flash.
                    if (!flash) return;
                    for (const change of result.cells) {
                        const id = `${typeof change.key}:${String(normalizeKey(change.key))}\u0000${change.field}`;
                        const known = cells.get(id);
                        if (known) {
                            known.last = change.value;
                            continue;
                        }
                        if (cells.size >= settings.pending) {
                            stats.skipped++;
                            continue;
                        }
                        cells.set(id, { field: change.field, first: change.oldValue, key: change.key, last: change.value });
                        stats.flagged++;
                    }
                });
            };
            attach();
            queueMicrotask(attach);
            context.onUnmounted(() => stop?.());

            return {
                configure(next) {
                    if (next.direction !== undefined) settings.direction = next.direction;
                    if (next.pending !== undefined) settings.pending = Math.max(1, next.pending);
                },
                hasPending: () => cells.size > 0,
                isScrolling: () => scrolling,
                setScrolling(value) {
                    scrolling = value;
                },
                stats: () => ({ ...stats }),
                take(limit, visible) {
                    if (scrolling || cells.size === 0) return [];
                    const out: DataGridFlashCell[] = [];
                    for (const item of cells.values()) {
                        if (same(item.first, item.last)) continue;
                        if (visible && !visible(item.key)) continue;
                        if (out.length >= limit) {
                            stats.skipped++;
                            continue;
                        }
                        out.push({ direction: settings.direction ? directionOf(item.first, item.last) : 'none', field: item.field, key: item.key });
                    }
                    cells.clear();
                    stats.flashed += out.length;
                    return out;
                }
            };
        },
        { modes: ['client'] }
    );
}
