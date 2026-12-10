/**
 * `detailPlugin()`: master and detail rows. A detail panel is a view row of its own under the data row it belongs to. The plugin runs in the
 * `after` stage, so the panels open inside the page, and a group or node that is closed hides the panels of its rows.
 */
import type { DataGridDetailApi, DataGridKey, DataGridPlugin, RowIndex } from '@openng/optimus-ui/types/datagrid';
import type { DataGridEngine } from './engine';
import { defineDataGridPlugin } from './plugin';
import { deriveIndex, normalizeKey } from './rows';
import { isDataRowId, makeRowId, ROW_ID_DETAIL } from './row-structure';

/** The height assumed for a detail panel until it has been measured, in px. */
export const DEFAULT_DETAIL_HEIGHT = 160;

interface DetailSlice {
    readonly height: number | undefined;
    readonly keys: readonly DataGridKey[];
}

function sameKeys(a: readonly DataGridKey[], b: readonly DataGridKey[]): boolean {
    return a.length === b.length && a.every((key, i) => key === b[i]);
}

/** The detail plugin. */
export function detailPlugin(): DataGridPlugin<undefined, DataGridDetailApi> {
    return defineDataGridPlugin<undefined, DataGridDetailApi>(
        'detail',
        (context) => {
            const engine = context.engine as DataGridEngine;
            const state = context.defineState({ detail: { height: undefined, keys: [] } as DetailSlice }, { core: true });

            context.defineStage('after', (ctx) => {
                const { keys } = state.detail;
                if (keys.length === 0) return ctx.input;
                const cache = ctx.cache as { key?: string; result?: RowIndex };
                const key = `${ctx.input.version}/${ctx.rowsVersion}/${keys.join('\u0001')}`;
                if (cache.key === key && cache.result) return cache.result;
                const open = new Set<number>();
                for (const k of keys) {
                    const slot = ctx.rowOfKey(k);
                    if (slot >= 0) open.add(slot);
                }
                if (open.size === 0) {
                    cache.key = key;
                    cache.result = ctx.input;
                    return ctx.input;
                }
                const input = ctx.input;
                let panels = 0;
                for (let i = 0; i < input.length; i++) if (isDataRowId(input.order[i] as number) && open.has(input.order[i] as number)) panels++;
                if (panels === 0) {
                    cache.key = key;
                    cache.result = input;
                    return input;
                }
                const length = input.length + panels;
                const order = new Uint32Array(length);
                const depths = new Uint8Array(length);
                let at = 0;
                for (let i = 0; i < input.length; i++) {
                    const id = input.order[i] as number;
                    const depth = input.depths?.[i] ?? 0;
                    order[at] = id;
                    depths[at++] = depth;
                    if (isDataRowId(id) && open.has(id)) {
                        order[at] = makeRowId(ROW_ID_DETAIL, id);
                        depths[at++] = Math.min(255, depth + 1);
                    }
                }
                const result = deriveIndex(input, order, length, { depths });
                cache.key = key;
                cache.result = result;
                return result;
            });

            const emitToggle = (key: DataGridKey, open: boolean): void => {
                const viewIndex = engine.getViewIndexOfKey(key);
                engine.events.emit(open ? 'rowExpand' : 'rowCollapse', { data: engine.getItemOfKey(key), index: viewIndex, key, target: 'detail' });
            };
            const write = (keys: readonly DataGridKey[]): void => {
                state.detail = { ...state.detail, keys };
                engine.events.emit('expandedRowsChange', keys);
            };

            const api: DataGridDetailApi = {
                getDetailHeight: () => state.detail.height ?? DEFAULT_DETAIL_HEIGHT,
                getExpandedKeys: () => state.detail.keys,
                isOpen: (key) => state.detail.keys.includes(normalizeKey(key)),
                setDetailHeight(height) {
                    const next = typeof height === 'number' && height > 0 ? height : undefined;
                    if (state.detail.height === next) return;
                    state.detail = { ...state.detail, height: next };
                    engine.resetRowHeights();
                },
                setExpandedKeys(keys) {
                    const next = [...new Set(keys.map(normalizeKey))];
                    if (sameKeys(next, state.detail.keys)) return;
                    write(next);
                },
                setKeyOpen(key, open) {
                    const id = normalizeKey(key);
                    if (engine.rowOfKey(id) < 0) return false;
                    const has = state.detail.keys.includes(id);
                    if (has === open) return false;
                    write(open ? [...state.detail.keys, id] : state.detail.keys.filter((k) => k !== id));
                    emitToggle(id, open);
                    return true;
                },
                setOpen(viewIndex, open) {
                    if (viewIndex < 0 || viewIndex >= engine.getRowCount() || engine.getRowKind(viewIndex) !== 'data') return false;
                    return api.setKeyOpen(engine.getKey(viewIndex), open);
                },
                toggle(viewIndex) {
                    if (viewIndex < 0 || viewIndex >= engine.getRowCount() || engine.getRowKind(viewIndex) !== 'data') return false;
                    const key = engine.getKey(viewIndex);
                    return api.setKeyOpen(key, !api.isOpen(key));
                }
            };

            context.registerCommand(
                'detail.toggle',
                (ctx) => {
                    const key = ctx.args?.['key'] ?? ctx.cell?.key;
                    if (typeof key !== 'string' && typeof key !== 'number' && typeof key !== 'bigint') return false;
                    return engine.rowOfKey(key) >= 0 ? api.setKeyOpen(key, !api.isOpen(key)) : false;
                },
                { args: { 'key?': 'key: the row, the active row when left out' }, description: 'Open or close the detail panel of a row.' }
            );
            context.registerCommand(
                'detail.set',
                (ctx) => {
                    const key = ctx.args?.['key'];
                    const open = ctx.args?.['open'];
                    if ((typeof key !== 'string' && typeof key !== 'number' && typeof key !== 'bigint') || typeof open !== 'boolean') return false;
                    return engine.rowOfKey(key) >= 0 ? api.setKeyOpen(key, open) : false;
                },
                { args: { key: 'key: the row', open: 'boolean: whether the panel is open' }, description: 'Open or close the detail panel of a row.' }
            );
            context.persistState({
                restore(value) {
                    const saved = value as { keys?: unknown } | null;
                    if (saved && Array.isArray(saved.keys)) api.setExpandedKeys(saved.keys.filter((k): k is DataGridKey => ['string', 'number', 'bigint'].includes(typeof k)));
                },
                save: () => ({ keys: state.detail.keys })
            });
            return api;
        },
        { contributes: { commands: ['detail.toggle', 'detail.set'], stateKeys: ['detail'] }, interactsWith: ['group', 'tree', 'pivot', 'pagination', 'frozen'], modes: ['client', 'server', 'infinite'] }
    );
}
