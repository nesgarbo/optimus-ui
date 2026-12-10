/**
 * Frozen rows: rows pinned under the header (`frozenValue`) or above the footer (`frozenBottomValue`) that stay in view while the others
 * scroll. `frozenPlugin()` works with client data only.
 *
 * A frozen row is taken out of the scrolling rows, so it shows once, and a filter does not hide it. It sits at the start of the row index
 * (`pinned` rows) or at its end (`pinnedBottom` rows). Beside groups, a tree, detail panels or a pivot the frozen rows stay in the flow too:
 * they show above the view and are still listed in their group or under their parent, and a frozen row counts toward the page it falls on.
 */
import type { DataGridFrozenApi, DataGridKey, DataGridPlugin, RowIndex } from '@openng/optimus-ui/types/datagrid';
import type { DataGridEngine } from './engine';
import { defineDataGridPlugin } from './plugin';
import { createRowIndex, deriveIndex, normalizeKey } from './rows';

interface FrozenValue {
    readonly bottom: readonly DataGridKey[];
    readonly top: readonly DataGridKey[];
}

function uniqueKeys(keys: readonly DataGridKey[]): DataGridKey[] {
    const seen = new Set<DataGridKey>();
    const out: DataGridKey[] = [];
    for (const raw of keys) {
        const key = normalizeKey(raw);
        if (!seen.has(key)) {
            seen.add(key);
            out.push(key);
        }
    }
    return out;
}

/** The frozen rows plugin. */
export function frozenPlugin(): DataGridPlugin<undefined, DataGridFrozenApi> {
    return defineDataGridPlugin<undefined, DataGridFrozenApi>(
        'frozen',
        (context) => {
            const engine = context.engine as DataGridEngine;
            const state = context.defineState({ frozen: { bottom: [], top: [] } as FrozenValue }, { core: true });

            /** The slots of the frozen rows the data holds, top first; a row named at the top and the bottom stays at the top. */
            const slots = (ctx: { rowOfKey(key: DataGridKey): number }): { top: number[]; bottom: number[] } => {
                const taken = new Set<number>();
                const read = (keys: readonly DataGridKey[]): number[] => {
                    const out: number[] = [];
                    for (const key of keys) {
                        const slot = ctx.rowOfKey(key);
                        if (slot >= 0 && !taken.has(slot)) {
                            taken.add(slot);
                            out.push(slot);
                        }
                    }
                    return out;
                };
                const top = read(state.frozen.top);
                return { bottom: read(state.frozen.bottom), top };
            };

            const set = (side: 'top' | 'bottom', keys: readonly DataGridKey[]): void => {
                const current = state.frozen;
                const next = uniqueKeys(keys);
                const before = current[side];
                if (before.length === next.length && before.every((key, i) => key === next[i])) return;
                state.frozen = { ...current, [side]: next } as FrozenValue;
                engine.events.emit('frozenValueChange', state.frozen);
            };

            /** Whether the frozen rows stay among the others: a view with groups, nodes or panels shows them twice. */
            const inFlow = (): boolean => engine.hasPlugin('group') || engine.hasPlugin('tree') || engine.hasPlugin('detail') || engine.hasPlugin('pivot');

            // Frozen rows leave the rows that scroll before the pages are cut, so every page holds its full number of rows.
            context.defineStage(
                'group',
                (ctx) => {
                    const { top, bottom } = slots(ctx);
                    if (top.length + bottom.length === 0 || inFlow()) return ctx.input;
                    const cache = ctx.cache as { key?: string; result?: RowIndex };
                    const key = `${ctx.input.version}/${top.join(',')}/${bottom.join(',')}`;
                    if (cache.key === key && cache.result) return cache.result;
                    const drop = new Set([...top, ...bottom]);
                    const out = new Uint32Array(ctx.input.length);
                    let count = 0;
                    for (let i = 0; i < ctx.input.length; i++) {
                        const row = ctx.input.order[i] as number;
                        if (!drop.has(row)) out[count++] = row;
                    }
                    cache.key = key;
                    cache.result = createRowIndex(out, count);
                    return cache.result;
                },
                { order: -100 }
            );

            // The last stage puts them back: the top rows first, the bottom rows last, whatever the filters kept.
            context.defineStage(
                'after',
                (ctx) => {
                    const { top, bottom } = slots(ctx);
                    if (top.length + bottom.length === 0) return ctx.input;
                    const cache = ctx.cache as { afterKey?: string; afterResult?: RowIndex };
                    const key = `${ctx.input.version}/${top.join(',')}/${bottom.join(',')}`;
                    if (cache.afterKey === key && cache.afterResult) return cache.afterResult;
                    const length = top.length + ctx.input.length + bottom.length;
                    const out = new Uint32Array(length);
                    out.set(top, 0);
                    out.set(ctx.input.order.subarray(0, ctx.input.length), top.length);
                    out.set(bottom, top.length + ctx.input.length);
                    cache.afterKey = key;
                    let depths: Uint8Array | undefined;
                    if (ctx.input.depths) {
                        depths = new Uint8Array(length);
                        depths.set(ctx.input.depths.subarray(0, ctx.input.length), top.length);
                    }
                    cache.afterResult = deriveIndex(ctx.input, out, length, { ...(depths ? { depths } : {}), pinned: top.length, pinnedBottom: bottom.length });
                    return cache.afterResult;
                },
                { order: 100 }
            );

            return {
                getBottomCount: () => slots({ rowOfKey: (key) => engine.rowOfKey(key) }).bottom.length,
                getCount: () => slots({ rowOfKey: (key) => engine.rowOfKey(key) }).top.length,
                getFrozen: () => state.frozen.top,
                getFrozenBottom: () => state.frozen.bottom,
                setFrozen: (keys) => set('top', keys),
                setFrozenBottom: (keys) => set('bottom', keys)
            };
        },
        { modes: ['client'], contributes: { stateKeys: ['frozen'] } }
    );
}
