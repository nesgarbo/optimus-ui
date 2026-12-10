/**
 * `searchPlugin()`: find and replace over the text the cells show. It finds and marks cells without filtering the rows; the current match moves
 * with `next` and `previous`; replace writes through `editingPlugin()` as one change with the origin `replace`.
 */
import type { DataGridKey, DataGridPlugin, DataGridSearchApi, DataGridSearchMatch, DataGridSearchOptions, DataGridSearchQuery, DataGridSearchState } from '@openng/optimus-ui/types/datagrid';
import { isDataRowId } from './row-structure';
import type { DataGridEngine } from './engine';
import { defineDataGridPlugin } from './plugin';
import { normalizeKey } from './rows';

const idOf = (key: DataGridKey, field: string): string => `${typeof normalizeKey(key)}:${String(normalizeKey(key))}\u0000${field}`;

/** The places of a text that match a query: non overlapping, left to right. */
export function findInText(text: string, query: string, options: { caseSensitive?: boolean; wholeCell?: boolean } = {}): Array<{ length: number; start: number }> {
    if (query === '' || text === '') return [];
    const haystack = options.caseSensitive ? text : text.toLowerCase();
    const needle = options.caseSensitive ? query : query.toLowerCase();
    // Lower casing can change the length of a text (the dotted capital I); then the positions would not line up, so compare as typed.
    const same = haystack.length === text.length && needle.length === query.length;
    const a = same ? haystack : text;
    const b = same ? needle : query;
    if (options.wholeCell) return a === b ? [{ length: text.length, start: 0 }] : [];
    const out: Array<{ length: number; start: number }> = [];
    for (let at = a.indexOf(b); at >= 0; at = a.indexOf(b, at + b.length)) out.push({ length: b.length, start: at });
    return out;
}

/** The text with the matches replaced, from the last to the first so the positions stay valid. */
export function replaceInText(text: string, matches: ReadonlyArray<{ length: number; start: number }>, replacement: string): string {
    let result = text;
    for (const match of [...matches].sort((a, b) => b.start - a.start)) result = result.slice(0, match.start) + replacement + result.slice(match.start + match.length);
    return result;
}

/** The search plugin. */
export function searchPlugin(): DataGridPlugin<undefined, DataGridSearchApi> {
    return defineDataGridPlugin<undefined, DataGridSearchApi>(
        'search',
        (context) => {
            const engine = context.engine as DataGridEngine;
            const state = context.defineState({ version: 0 }, { affectsRows: false });
            let query: DataGridSearchQuery | null = null;
            let options: DataGridSearchOptions = {};
            let matches: DataGridSearchMatch[] = [];
            let byCell = new Map<string, DataGridSearchMatch[]>();
            let current = -1;
            let scanned = 0;
            const scanListeners = new Set<() => void>();

            const publish = (): void => {
                state.version = state.version + 1;
                for (const listener of [...scanListeners]) listener();
            };

            const scan = (): void => {
                matches = [];
                byCell = new Map();
                scanned = 0;
                if (query === null || query === '') return;
                const fields = options.fields ?? engine.columns.visible();
                const rows = engine.getUnpagedRowIndex();
                const source = engine.getSource();
                for (let i = 0; i < rows.length; i++) {
                    const slot = rows.order[i] as number;
                    if (!isDataRowId(slot)) continue;
                    const key = source.getKey(slot);
                    scanned++;
                    for (const field of fields) {
                        const text = engine.getFormattedOfRow(slot, field);
                        let found: Array<{ length: number; start: number }>;
                        if (typeof query === 'function') {
                            let hit = false;
                            try {
                                hit = query({ field, key, text, value: engine.getValueOfRow(slot, field) }) === true;
                            } catch (error) {
                                engine.reportProblem('search', 'the search function threw, so the cell did not match', error);
                            }
                            found = hit ? [{ length: text.length, start: 0 }] : [];
                        } else found = findInText(text, query, { ...(options.caseSensitive !== undefined ? { caseSensitive: options.caseSensitive } : {}), ...(options.wholeCell !== undefined ? { wholeCell: options.wholeCell } : {}) });
                        for (const place of found) {
                            const match: DataGridSearchMatch = { field, key, length: place.length, start: place.start };
                            matches.push(match);
                            const id = idOf(key, field);
                            const list = byCell.get(id);
                            if (list) list.push(match);
                            else byCell.set(id, [match]);
                        }
                    }
                }
            };

            const find: DataGridSearchApi['find'] = (next, nextOptions = {}) => {
                query = next;
                options = nextOptions;
                scan();
                // A new query has no current match until Next or Previous: the original reads "341 matches" and keeps Replace off.
                current = -1;
                publish();
                return matches.length;
            };

            const stopData = engine.onDataReplaced(() => {
                if (query === null) return;
                const before = matches[current];
                scan();
                const at = before ? matches.findIndex((m) => m.field === before.field && normalizeKey(m.key) === normalizeKey(before.key) && m.start === before.start) : -1;
                current = matches.length ? (at >= 0 ? at : Math.min(Math.max(current, 0), matches.length - 1)) : -1;
                publish();
            });
            context.onUnmounted(stopData);

            const move = (delta: 1 | -1): DataGridSearchMatch | null => {
                if (matches.length === 0) return null;
                current = (((current + delta) % matches.length) + matches.length) % matches.length;
                publish();
                return matches[current] ?? null;
            };

            const chosen = (all: boolean): DataGridSearchMatch[] => (all ? matches : matches[current] ? [matches[current] as DataGridSearchMatch] : []);

            /** The new text of every cell the replacement touches, with whether the cell can be written. */
            const replacements: DataGridSearchApi['replacements'] = (text, all) => {
                const groups = new Map<string, { field: string; key: DataGridKey; matches: DataGridSearchMatch[] }>();
                for (const match of chosen(all)) {
                    const id = idOf(match.key, match.field);
                    const group = groups.get(id);
                    if (group) group.matches.push(match);
                    else groups.set(id, { field: match.field, key: match.key, matches: [match] });
                }
                const editing = engine.use('editing');
                return [...groups.values()].map((group) => {
                    const slot = engine.rowOfKey(group.key);
                    const shown = slot < 0 ? '' : engine.getFormattedOfRow(slot, group.field);
                    const replaced = replaceInText(shown, group.matches, text);
                    const writable = editing?.isEditable(group.field, group.key) === true && typeof query !== 'function';
                    return { field: group.field, key: group.key, text: replaced, ...(writable ? {} : { unwritable: true as const }) };
                });
            };

            const replace: DataGridSearchApi['replace'] = (text, all) => {
                const editing = engine.use('editing');
                if (!editing) {
                    engine.warnMissingPlugin('editing', 'editingPlugin', 'replace');
                    return { applied: 0, rejected: 0, skipped: 0 };
                }
                const plan = replacements(text, all);
                const writable = plan.filter((item) => !item.unwritable);
                const result = editing.setValues(
                    writable.map((item) => ({ field: item.field, key: item.key, typed: true, value: item.text })),
                    'replace'
                );
                return { applied: result.applied, rejected: result.rejected, skipped: result.skipped + (plan.length - writable.length) };
            };

            const api: DataGridSearchApi = {
                clear() {
                    query = null;
                    options = {};
                    matches = [];
                    byCell = new Map();
                    current = -1;
                    scanned = 0;
                    publish();
                },
                current: () => matches[current] ?? null,
                find,
                matches: () => matches,
                matchesAt(viewIndex, field) {
                    if (viewIndex < 0 || viewIndex >= engine.getRowCount()) return [];
                    return byCell.get(idOf(engine.getKey(viewIndex), field)) ?? [];
                },
                matchesOf: (key, field) => byCell.get(idOf(key, field)) ?? [],
                next: () => move(1),
                onScan(listener) {
                    scanListeners.add(listener);
                    return () => scanListeners.delete(listener);
                },
                previous: () => move(-1),
                replace,
                replacements,
                state: (): DataGridSearchState => ({ count: matches.length, index: current, scanned, scanning: false }),
                whenScanned: () => Promise.resolve(matches.length)
            };

            context.registerCommand(
                'search.find',
                ({ args }) => {
                    const count = api.find(args?.['query'] as string, {
                        ...(args?.['caseSensitive'] !== undefined ? { caseSensitive: args['caseSensitive'] === true } : {}),
                        ...(args?.['wholeCell'] !== undefined ? { wholeCell: args['wholeCell'] === true } : {})
                    });
                    return count;
                },
                { args: { 'caseSensitive?': 'boolean: match the case', query: 'string: the text to find', 'wholeCell?': 'boolean: match whole cells only' }, description: 'Find and mark the cells that match a text.' }
            );
            context.registerCommand('search.next', () => api.next() !== null, { description: 'Make the next match the current one.' });
            context.registerCommand('search.previous', () => api.previous() !== null, { description: 'Make the previous match the current one.' });
            context.registerCommand('search.replace', ({ args }) => api.replace(args?.['text'] as string, args?.['all'] === true), {
                args: { 'all?': 'boolean: replace every match, not only the current one', text: 'string: the replacement' },
                description: 'Replace the current match, or every match, with a text.'
            });
            context.registerCommand('search.clear', () => (api.clear(), true), { description: 'Remove the marks of the last search.' });
            return api;
        },
        { contributes: { commands: ['search.find', 'search.next', 'search.previous', 'search.replace', 'search.clear'] }, modes: ['client'] }
    );
}
