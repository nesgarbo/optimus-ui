# DataGrid engine

Framework free engine of `p-data-grid`: no Angular, no DOM. It runs under plain vitest and can run in a worker.
Types live in `@openng/optimus-ui/types/datagrid` (`src/types/datagrid/datagrid.types.ts`); import them with `import type`.

```ts
import { createDataGridEngine, paginationPlugin } from './core';

const engine = createDataGridEngine({ data, dataKey: 'id', plugins: [paginationPlugin({ paginator: true, rows: 20 })] });
engine.registerColumn({ field: 'name', width: 200 }, 0); // what a header cell does
engine.ready(); // after the first draw: announcements start, `ready` is emitted
engine.toggleSort('name', { shiftKey: false });
engine.getRowCount(); engine.getKey(i); engine.getValue(i, 'name'); engine.getFormatted(i, 'price');
```

## Files

| File | What it holds |
| --- | --- |
| `engine.ts` | `DataGridEngine`, `createDataGridEngine`: data, pipeline, slices, options, columns facade, selection, pagination, viewport, active cell, keys, state |
| `plugin.ts` | `defineDataGridPlugin`, `pluginEntry`, `DataGridPluginRegistry`, key bindings, errors |
| `columns.ts` | `DataGridColumns` (the column model), `layoutColumns`, `fitColumnWidths`, `defineColumns` |
| `rows.ts` | `DataGridRowSource`, row index helpers, aggregations, key helpers |
| `format.ts` | collation, `DataGridFormatter`, date reading |
| `sort.ts` / `filter.ts` / `selection.ts` | the built in plugins (`sortPlugin`, `filterPlugin`, `selectionPlugin`) and their pure helpers |
| `pagination.ts` / `frozen.ts` | `paginationPlugin`, `frozenPlugin` |
| `column-plugins.ts` | `columnResizePlugin`, `columnReorderPlugin`, `columnVisibilityPlugin` (engine arithmetic only) |
| `ui-plugins.ts` | `tooltipPlugin`, `revealTruncatedPlugin` |
| `row-commands.ts` | `rowCommandsPlugin` (emits `rowsAdd` and `rowsRemove`, never changes `data`) |
| `state.ts` | `statePlugin`, `getState` snapshot (de)serialization |
| `virtual.ts` | pure virtualization math: row layouts, windows, scaling, scroll targets |
| `navigation.ts` | pure keyboard model (APG grid keys) |
| `announce.ts` | the announcement queue (debounced messages, repeats) |
| `events.ts` | the typed event bus: names and payloads are `DataGridEmits` |
| `text.ts` | `defaultDataGridLocaleText` (English), plural and count helpers |
| `cell-utils.ts` | the cells of a range, typed text read by data type (`readEditText`, `parseNumberText`), value checks |
| `editing.ts` | `editingPlugin()`: cell and row edit, validation (sync and async), paste, fill, clear, `setValue` |
| `changes.ts` | `applyCellChanges`, `applyColumnChanges`, `emitCellChanges`, `changesPlugin()` |
| `history.ts` | `historyPlugin()`, the shareable `DataGridHistory`, `mergeChanges`, `describeUndoConflict` |
| `commands.ts` | `commandsPlugin(options)`: the catalog of sort/filter/selection/pagination/columns/frozen commands, typed arguments, `run`, `list`, `can` |
| `clipboard.ts` | copy (`copySelection`, `cutSelection`), parsing (`parseClipboardText`, `parseClipboardHtml`), `pasteClipboard` |
| `fill.ts` | `fillHandlePlugin()` and `continueSeries` (series for numbers, dates, text with a number) |
| `search.ts` | `searchPlugin()`: find, next, previous, replace, `findInText` |
| `export.ts` | `exportPlugin()`: scope, fields, CSV, XLSX sheet, HTML, print data, limits, `run` (what `exportCSV` and friends call) |
| `io.ts` | no DOM files: `csvLines`, `parseCsv`, the formula guard, `writeZip`, `writeXlsx`, `writeXlsxWorkbook`, `readXlsx`, `crc32`, `DataGridImportError` |
| `column-extras.ts` | column groups (segments, `groupShow`), autosize, resize a group, `columnGroupsInView`, `sampleRowsToMeasure` |
| `plugin-options.ts` | hands the options of the root (`editMode`, `validate`, `exportLimit`...) to their plugins |
| `row-structure.ts` | the ids of the view rows (`makeRowId`, `rowIdKind`), `groupKey`, the structure bound to a row index (`bindStructure`), `pageUnits` |
| `aggregate.ts` | `reduceAggregation`: sum, avg, min, max, count, first, last and functions, for groups, footers, tree parents and pivot cells |
| `expansion.ts` | `ExpansionState`: the open keys, or the default depth until one is written |
| `group-tree.ts`, `group.ts` | `groupPlugin(options)`, the groups, aggregates, footers, sticky headers, `groupMeta` runs, `createGroupPanelModel` |
| `tree-data.ts`, `tree.ts` | `treePlugin(options)`: parent key or children field, lazy children, sort and filter, selection, node moves; `moveTreeRow`, `flattenTreeRows` |
| `pivot.ts` | `pivotPlugin(options)`: pivot mode, generated columns and header rows, totals, subtotals, `maxColumns` |
| `detail.ts` | `detailPlugin()`: master and detail rows, `expandedRows`, `detailHeight` |
| `row-drop.ts` | `rowDropPlugin()`: drops of rows and text, the drag payload, `reorderRow`, `moveSlots` |
| `row-actions.ts` | what the root's row methods do (`toggleRow`, `groupInfo`, `moveRow`...) and the keys that open and close rows |
| `columnar.ts` | `createColumnarSource`, `columnarRowIndex`, `DataGridColumnarStore` (the row store over typed vectors, pooled row proxies), `buildKeyLookup`, `rowProxyPlugin` |
| `arrow.ts` | `readArrowIpc` (Arrow IPC stream and file, LZ4, no dependency), `lz4FrameDecode` |
| `server.ts`, `server-list.ts` | `serverPlugin()`: blocks, cache, cancellation, retry, loading rows, transactions; `DataGridServerList` (the chunks of one list) |
| `odata.ts` | `odataSource(endpoint, fields, send)` and the pieces that build `$skip`, `$top`, `$orderby`, `$filter` |
| `live.ts`, `flash.ts` | `liveDataPlugin()` (transactions, live sort hold, scroll anchoring, pause) and `flashPlugin()` |
| `live-patch.ts`, `transactions.ts` | the patch of a sorted index for changed rows; keys, `diffCells` and results of transactions |
| `worker.ts`, `worker-core.ts`, `datagrid.worker.ts` | `dataGridWorker(settings)`, `workerPlugin(options)`, the compute code (`workerEntry`) and the module worker entry |
| `ai.ts` | `gridAssistantRequest`, `gridAssistantAnswer`, `gridStateSchema`, `allowedState`, `explainRow`, `createColumnFill` |
| `testing.ts`, `testing-edit.ts`, `server-testing.ts`, `arrow-testing.ts` | fixtures for the tests; not exported |

## What the Angular layer does

- One engine per root: `createDataGridEngine(options)` in the root, `engine.destroy()` on destroy. The `plugins` list is read once
  (`setPlugins` / `setOptions({ plugins })` with other names logs DataGrid error 129 and changes nothing).
- Inputs go to `engine.setOptions(partial)`. Models (`sort`, `filters`, `selection`, `page`, `rows`, `density`, `globalFilter`) are plain
  options; an equal value is a no-op, so a model binding does not loop.
- Outputs: subscribe with `engine.events.on(name, fn)`. `selectionEvent`, `sortEvent` are the user ones (clicks, keys); `sortChange`,
  `selectionChange`, `filtersChange`, `pageChange`... fire on every change and feed the `model()` signals.
- Rendering: read `engine.onChange(dirty => ...)` (one call per batch, with the slice names) and bump a signal; then read
  `getRowCount`, `getKey`, `getValue`, `getFormatted`, `getWindow()`, `renderedColumns()`, `getColumnLayout()`.
- DOM events: `setViewport({ width, height, scrollTop, scrollLeft })`, `setMeasuredRowHeight(viewIndex, px)`, `handleKey(keyInput)`,
  `selectFromClick(key, field, modifiers)`, `extendSelectionTo(key, field)`, `toggleSort(field, modifiers)`, `focusCell`, `focusHeaderCell`.
- Live regions: `engine.events.on('announcement', ...)` or `engine.drainAnnouncements()`; `repeated` marks a text equal to the last one.
- Call `engine.ready()` after the first draw: before it nothing is announced.

## Extension points

### A plugin

```ts
export const topRowsPlugin = (field: string) =>
    defineDataGridPlugin<undefined, TopRowsApi>(
        'topRows',                                   // one word: names its state and commands
        (ctx) => {
            const state = ctx.defineState({ on: false, count: 10 });        // slices `topRows.on`, `topRows.count`
            ctx.defineStage('after', ({ input, source, rowIndex }) => ..., { order: 0 }); // returns `input` when idle
            ctx.registerCommand('topRows.toggle', () => (state.on = !state.on), { description: '...' });
            ctx.persistState({ save: () => ({ ...state }), restore: (v) => ... });
            ctx.onUnmounted(() => ...);                                      // release subscriptions
            return { /* the API: engine.use('topRows') */ };
        },
        { requires: [], conflicts: [], modes: ['client'], contributes: { commands: ['topRows.toggle'], keymap: { body: { 'Alt+T': 'topRows.toggle' } } } }
    );
```

- Places of the pipeline, in order: `source, filter, sort, group, paginate, viewport, after`. A stage is pure, reads `input`, `source`, `cache` and
  its own state, and returns the same `input` when it has nothing to do (the caches after it keep working). Cache by `input.version`.
- `createRowIndex(order, length, { pinned, pinnedBottom, depths })` makes a row index. `RowIndex.version` changes with every new index.
- A stage that throws is skipped and listed (`getStageErrors()`, `stageErrorChange`); a failed `filter` stage leaves no rows.
- A plugin with a stage and no `modes` is client only. `requires` order the install; `conflicts` and a cycle throw `DataGridSetupError` at creation.
- Plugins of one name are a chain: the later one reads `ctx.previous` to wrap it (the earlier stays), or does not read it to replace it
  (state, stages and commands of the earlier one are taken back). `filterPlugin({ ... })` in the list replaces the default.
- Core slices (`sort`, `filters`, `selection`, `pagination`, `frozen`, `columns`, `group`, `detail`, `pivot`, `editing`, `history`, `changes`...) belong to
  one plugin name; a second name writing one is left out and reported. `defineState(initial, { core: true })` binds keys named after a core slice.
- Add the API type to `DataGridPluginMap` by declaration merging so `engine.use('topRows')` is typed.
- `engine.use('x')` returns `undefined` for a missing plugin; for an input or method that needs one call
  `engine.warnMissingPlugin(name, factory, feature)` (one `console.error` per plugin) and return the empty result.

### Editing, history, changes, commands, clipboard, fill, search and export

The grid never writes its rows. Typing, a row save, paste, fill, replace, undo, revert and `setValue` all end in **one** `cellEdit` event
(`{ changes, origin }`); the application applies it with `applyCellChanges(rows, event.changes, dataKey)` and sets the new array as data.
`historyPlugin` and `changesPlugin` listen to `cellEdit`, so they work with any emitter and one paste is one undo step.

```ts
const engine = createDataGridEngine({ data, dataKey: 'id', editMode: 'cell', plugins: [editingPlugin(), historyPlugin(), changesPlugin(), commandsPlugin(), exportPlugin()] });
engine.events.on('cellEdit', (e) => engine.setData(applyCellChanges(rows, e.changes, 'id')));
const editing = engine.use('editing')!;
editing.startEdit(2, 'price'); editing.setDraftText('price', '12,5'); editing.commitEdit();   // typed text is read by the data type
editing.commitEditAsync();                                                                    // waits for an async validate
engine.use('history')!.undo();
await engine.use('export')!.run('xlsx', { fileName: 'products', totals: true });              // blob + name, or null / exportRequest
```

What the Angular layer does with them:

- Root inputs go to `engine.setOptions({ editMode, editTrigger, editingKeys, cellEditable, validate, validateRow, resortOnEdit, editOnDataChange, history,
  exportLimit, printLimit, autosizeOnData, dragToPin })`; `forwardPluginOptions` passes them to the plugins (also at creation). A missing plugin logs one line.
- Editor parts: `startEdit(key, field, { text? })`, `setDraft` / `setDraftText`, `commitEdit(value?, key?, fillCells?)` and `commitEditWith({ type: 'enter' | 'tab', fill, originalEvent })` (Ctrl+Enter writes into a range),
  `cancelEdit`, `getError`, `isChecking`, `getEditorKind(field)`, `opensOn('click' | 'dblclick' | 'key')`, `subscribe`. Row mode uses the same calls: a
  row is saved with `commitEdit(undefined, key)` and cancelled with `cancelEdit(key)`.
- Keys: `Enter`/`F2` (`editing.start`), `Delete`/`Backspace` (`editing.clear`), `Mod+Z`, `Mod+Shift+Z`, `Mod+Y`, `Mod+D`, `Mod+R` are in the keymaps; copy, cut and
  paste are plain functions (`copySelection`, `cutSelection`, `pasteClipboard`) for the part that owns the DOM events.
- Fill handle drag and double click: `fillRange(source, extent, { ctrl })`, `autoFillExtent(source)`; both take view rows and visible column indexes.
- Search UI: `find`, `next`, `matchesAt(viewIndex, field)` for the highlights, `state()`; replace goes through the editing plugin.
- Measuring is the UI's: `columnResize.autosize(fields, measure)` takes a callback that returns the widest text in px (or null for a column not drawn);
  `sampleRowsToMeasure` picks the rows to measure.

Registry additions these plugins use: `contributes.commandNamespaces` (a plugin may register `sort.toggle` under another prefix), `contributes.sharedKeys` (a
key two plugins share: the later runs when the first command returned false, as `Delete` does for cells and then rows), `engine.invokeCommand(id, ctx, rethrow)`
and `engine.addCommandHook({ before, after })` (every command run, whoever started it), `engine.isReady`.

### Groups, trees, pivots, detail panels and row moves

The view rows are **ids** (`row-structure.ts`). A data row is its source row; the rows a plugin adds carry a kind in the three high bits
(group header, group footer, detail panel, loading row) and a payload (the ordinal of the group, or the slot of the row a panel belongs to).
Pagination, the frozen rows and the detail stage derive indexes with `deriveIndex(from, order, length, extras)`, which keeps `depths` and binds
the structure to the new view rows. `RowIndex.structure` answers `structureAt(viewIndex)`, `aggregateAt(viewIndex, field)`, `detailRows()`.

What the root reads from the engine (all by view index unless a key is named):

| Method | Answer |
| --- | --- |
| `getRowKind(i)` | `data`, `group` (header and footer), `detail` or `loading` |
| `getRowStructure(i)` | `{ kind, level (1 based), posInSet, setSize, expanded }`, null for a frozen row and in a flat grid |
| `getParentRow(i)`, `getDetailRows()`, `getRowId(i)`, `getSourceRow(i)` (-1 for a row that is no data row) | |
| `getKey(i)` | data key; group header: its group key; footer: key + `#footer`; panel: key + `#detail`; loading row: key + `#loading`. `getOwnerKey(i)` gives the row a panel belongs to. `getViewIndexOfKey` finds all of them |
| `getItem(i)` | the row object; a panel and a loading row answer the object of their row, a group row none |
| `getValue(i, field)`, `getFormatted(i, field)` | a group row answers its aggregate (or its value in the grouped field); a tree parent shows the roll-up in `getFormatted` |
| `groupInfo(i)`, `groupAggregates(i)`, `nodeExpanded(i)`, `detailOpen(key)` | group (or pivot group) info, aggregates by field (also the roll-up of a tree parent), open state |
| `toggleRow(i, target?, announce?)`, `setRowExpanded(i, open, target?, announce?)`, `expandAllRows()`, `collapseAllRows()`, `expandTo(keyOrKeys)` | group, tree node (`node`) or detail panel (`detail`); `announce` tells the live region |
| `setGroupBy(fields)`, `pivotAggregations()`, `total(field)`, `getDataRowCount()` | `total` and the data row count cover every row, open groups or not |
| `getGroupMeta(i)` | `groupMeta` of the first field of `groupRowsBy` (runs of equal neighbours), with or without `groupPlugin()` |
| `getRowPosition(i)` | the number of a row (`pDataGridRowNumber`, `position`), from 1, across pages, null for a row that is no data row |
| `getStickyGroups(i)` | `[{ viewIndex, level, endsAt }]`: the headers held at the top for the row at the top of the view (needs `stickyGroupRows`) |
| `getRowReorderBlock()`, `moveRow(i, 1 or -1, event)`, `moveNode(i, direction, event)`, `reorderRow(key, targetKey, position, event)` | `rowReorder` and `rowMove` events; the grid never writes `data` |
| `viewRows()` | the data rows of the view (group headers, footers and panels are left out) |

Root options the engine takes (`setOptions` and creation, passed to the plugins by `forwardPluginOptions`): `groupRowsBy`, `groupCountField`,
`stickyGroupRows`, `expandedGroups`, `expandedKeys`, `expandedRows` (and `defaultExpandedRows` at creation), `detailHeight`, `treeMode`,
`loadChildren`, `pivotMode`, `pivotRows`, `pivotColumns`, `pivotValues`, `reorderableRows`, `acceptDrop`. Events: `expandedGroupsChange`,
`expandedKeysChange`, `expandedRowsChange`, `groupRowsByChange`, `pivot*Change`, `rowExpand`, `rowCollapse`, `rowMove`, `rowReorder`, `rowDrop`,
`rowDragEnd`, `requestError` (a failed `loadChildren`).

Per plugin (`engine.use('group' | 'tree' | 'pivot' | 'detail' | 'rowDrop')`, types in `datagrid-structure.types.ts`):

- **group**: `groupBy` fields group rows in the order the first row of each appears, after the sort and the filters. Groups start closed
  (`defaultExpandedDepth`); the first write turns the default into the list `expandedGroups`. `footers`, `aggregations` (or the `aggregate` of a column),
  `keysOf(i)` (rows below a group, for selection), `flatRows()` (every group, row and footer, open or not, for export), `stickyGroups(i)`.
  `selectionPlugin({ groupSelectsChildren: true })` gives `selectGroup`, `toggleGroup`, `getGroupState`. `createGroupPanelModel(engine)` is the model of the
  group panel (`levels`, `choices`, `add`, `move`, `moveTo`, `remove`, `disabled`).
- **tree**: `parentKey`, or `childrenKey` (rows are flattened by `prepareData`), or `treeMode` (`{ key, data, children }` nodes). The `filter` step adds the
  ancestors of a match (and in `lenient` mode what is below it); the `group` step sorts each node's children and lays the nodes out depth first. A branch that
  leads to a match is open while a filter is on. `hasChildrenKey` plus `loadChildren(key)` loads on first open (a `loading` row, the node closes if the promise
  rejects). A parent shows the aggregate of its leaves in columns that have an `aggregate`, and sorts by it. `toggleSelection`, `isPartiallySelected`,
  `selectFilteredOut`. Pagination counts root nodes. `moveTreeRow(rows, move, shape)` applies a `rowMove`.
- **pivot**: pivot mode pauses `groupPlugin()`. Generated columns (`pivot:group`, `pivot:Q1|revenue:sum`, `pivot:total|...`, `pivot:subtotal:2024|...`) are
  registered in the column model and the declared ones are hidden (`columns.setOverlayHidden`); `layout()` gives the columns (with `kind`) and the header rows
  for `p-data-grid-pivot-header`. Cells are made when a view row asks for them. Row groups sort by value, or by a generated column.
- **detail**: panels are view rows under their row (stage `after`, so they sit inside the page); `detailHeight` (160) is the first guess, `setMeasuredRowHeight`
  keeps the measured one. Alt with Right or Left opens and closes, Left on a panel goes back to its row.
- **rowDrop**: `createPayload(key)` / `drop(...)` / `dragEnd(...)` for the drag between grids (`DataGridRowDragPayload`, `rowDrop` and `rowDragEnd` events), module level slot
  for drags inside one page.
- **frozen**: beside group, tree, detail or pivot the frozen rows stay in the flow too; with paging a frozen row counts toward the page it falls on.

Plugins that conflict: group and tree, tree and pivot (`DataGridSetupError`); detail with group, tree or pivot on a server (`modeConflicts`).

Other hooks the engine already had: `getUnpagedRowIndex()`, `getRowLayout()`, `onRowsChanged`, `onDataReplaced`, `invalidateField`, `patchOrder`, `prepareData`,
`listCommands()` / `executeCommand(id, args)` (commands `group.by`, `group.expandAll`, `group.collapseAll`, `tree.expandAll`, `tree.collapseAll`, `tree.expandTo`,
`detail.toggle`, `detail.set` are registered by their plugins). Server, infinite and live data plugins go in their own files (see Server, live, large and AI data).

### Server, live, large and AI data (E5)

**Server and infinite data.** `dataMode` is read at creation (`createDataGridEngine({ dataMode })`, plugin modes are checked then). The root hands its inputs to the plugin
with `engine.setOptions({ dataSource, blockSize, maxBlocks, requestDelay })` (`forwardDataPluginOptions`); `dataSource: null` gives the rows back to `data`.

```ts
const engine = createDataGridEngine({ dataKey: 'id', dataMode: 'server', plugins: [serverPlugin()] });
engine.setOptions({ dataSource: { getRows: async ({ start, end, sort, filters, signal }) => ({ rows, rowCount }) }, blockSize: 100 });
engine.getRowCount(); engine.isRowLoading(i); engine.getItem(i);   // an empty object while the block is on its way
engine.use('server')!.state();                                      // { busy, computing, failure }; slice 'server.state' notifies
```

- The row store is `DataGridServerStore`: slot `n` is row `n` of the server's order, an unloaded slot has the key `#row<n>` and the item `{}` (`LOADING_ITEM`). The sort and
  filter steps return their input in a `server` or `infinite` mode, and select all is `{ all: true }`. `blockSize` is 100, or the page size with a paginator.
- Requests: `start`, `end`, `sort`, `filters`, `globalFilter` and `filterQuery` (only while set), `locale`, `selection`, `signal`. The first request and the one after a new sort or filter
  go out at once (after the pager went back to page 0); scrolling waits `requestDelay` (100 ms) of stillness, and the block past the window in the scroll direction is asked ahead.
- A block that leaves the window is aborted; a new sort or filter cancels everything, drops the rows and asks again. Chunks beyond `maxBlocks` (50) leave, least recently used first.
- `requestError` is emitted with `{ error, block }` and `loadFailed` is announced once; a failed block is not asked again until `retryRequests()`. `loadStart` and `loadEnd` bracket a burst.
- Infinite: `rowCount` of the answer behaves like server data; otherwise `hasMore: false` or a block shorter than `blockSize` ends the list and one loading row stands at the end while more may follow
  (`engine.hasMoreRows()` is the `aria-rowcount` of -1).
- `engine.applyTransaction(tx)` goes to `serverPlugin().replace`: a loaded `update` is put in place, a loaded `remove` takes the row out (rows after it move up, no request), `add` with `addIndex`
  inserts, anything the plugin cannot place (`add` without `addIndex`, a key that is not loaded) asks again for the rows in view and keeps them on screen (`refresh()`). `reloadRows()` drops the rows.
- Export (`exportPlugin().run`) reads the rows through `getRows` (requests of 5,000, selected keys in one) and writes with a grid made of them; past `exportLimit` it emits `exportRequest`.
- Plugins that need every row (`frozenPlugin`, `searchPlugin`, `liveDataPlugin`, `flashPlugin`) throw `DataGridSetupError` in these modes.
- Groups and trees on the server (`server-hier.ts`): with `groupRowsBy` and `groupPlugin()`, or `treePlugin({ hasChildrenKey })`, the row store is `DataGridHierModel`: one `DataGridServerList` per open group or open row, each loaded by blocks.
  The first request has `groupBy` and an empty `groupKeys` (or an empty `parentKeys`); opening a group or row asks for the list below it with the path in `groupKeys` (or the keys of the ancestors in `parentKeys`).
  A group header is an item of the list of its parent (the grouped value, the count under `groupCountField` and the aggregates by field name); only the lists that hold data rows (the last level of a group, every list of a tree) take slots.
  The group and tree plugins lay out what is loaded (`engine.use('server').hierarchy()`); a new sort or filter drops the lists, asks for the top level and asks again for every list the open keys name. `expandAll` throws, `expandTo` returns false.
  Pivot on the server is not built.
- `odataSource(endpoint, fields, send)` is a ready adapter; `odataUrl(endpoint, fields, request)` builds the query alone.

**Live data.** `liveDataPlugin(options)` (name `live`) and `flashPlugin(options)` (name `flash`, needs `live`), client data only.

```ts
engine.applyTransaction({ add, update, remove });                  // remove, then update, then add; result { added, removed, cells, skipped }
void engine.applyTransactionAsync(tx); engine.flushTransactions(); // one frame of transactions in one pass
engine.use('live')!.pause(); engine.use('live')!.resume();
engine.setOptions({ liveSort: 'deferred', liveSortInterval: 1000, scrollAnchoring: 'auto' });
engine.releaseLiveSort();
```

- `engine.patchRows` changes the rows in place (the source copies the array on the first write); the sort and filter steps patch what they kept from the delta of the transaction (`ctx.deltaSince`),
  so a transaction of 1,000 rows on 1,000,000 sorted rows is one pass over the order (see Measurements). A removal moves the slots, so the pipeline starts again; groups and trees rebuild.
- Live sort hold (`ctx.liveHold`): `immediate`, `deferred` (`liveSortInterval`, 1000 ms), `paused` (pointer or focus in the grid, 800 ms after). The UI reports `setInteraction('pointer' | 'focus' | 'press' | 'range', on)`;
  a press holds the rows 500 ms after it ends and an open edit holds them in every mode. Rows that were added are placed at once. `getPendingRows()` of the sort is the number held.
- Scroll anchoring: before a transaction the plugin reads the first row in view (or the focused row) and after it moves `scrollTop` by the change of its place (`takeScrollAdjust()` gives
  the value the scroller must be set to; the engine viewport is already updated). `newRows()` counts rows that arrived above; `clearNewRows()` on a click. Not at the top, not grouped, not past about 222,500 rows.
- Flash: `take(limit, visible?)` gives `{ key, field, direction }` for the cells changed since the last call (a cell that changed twice flashes once, from its first value to its last; at most `pending`
  (5,000) are kept); `setScrolling(true)` holds them while the rows scroll (the UI clears it 150 ms after). Updates that `resume()` released do not flash.

**Columnar sources and Arrow.** `data` may be a `ColumnarSource`; the engine reads cells from the vectors (no row objects), sorts from the typed arrays (dictionary ranks for text), and follows `source.update(field, vector)`
(a source with no `subscribe` is read again at the next row index). `readArrowIpc(bytes, { columns, maxRows, maxBytes })` gives `{ source, fields, rowCount }`. Keys: `prepareKeys` (root input,
`engine.setPrepareKeys`) builds the lookup while idle: a binary search over increasing keys (0 bytes), a sorted list of rows (4 bytes a row), the first row of every text.

**Worker.** `dataGridWorker({ workerThreshold: 200000, sliceMs: 5, retainMs: 10000, worker: true, workerUrl })`. From the threshold the sort step hands its key columns to the worker (radix sort for one typed column, merge sort for
several) and the order on screen stays until the answer (`ctx.compute`, `engine.use('worker').busy()`, slice `worker.busy`); the filter walks the rows in slices on the main thread; a comparator or a `valueGetter`
sorts in slices on the main thread. No `Worker`, `worker: false`, or a failed worker: the same compute code (`workerEntry`) runs in the page (`createInlineTransport`), once with a console warning. The blob worker is made
from `workerSource()`; an application with a strict policy builds `datagrid.worker.ts` as a module worker and passes its URL. Below the threshold, and without the plugin, sorts of 50,000 rows and more already use
the typed columns and the radix code on the calling thread (`fastSortRowIndex`).

**AI helpers.** `gridAssistantRequest` / `gridAssistantAnswer` / `allowedState` / `gridStateSchema` check everything against the allowlist; `explainRow(engine, key)` reads the filter results the grid holds
(`filter.failingFilters(slot)`); `createColumnFill(engine, { field, fill })` needs `liveDataPlugin()` and asks for the rows `request(first, last)` names.

What the Angular layer does with them (names the root has to wire):

- `engine.setOptions` takes `dataMode` (at creation), `dataSource`, `blockSize`, `maxBlocks`, `requestDelay`, `liveSort`, `liveSortInterval`, `scrollAnchoring`, `prepareKeys`; `data` may be a `ColumnarSource`.
- Root methods: `applyTransaction`, `applyTransactionAsync`, `flushTransactions`, `releaseLiveSort`, `retryRequests` are `engine.applyTransaction` (throws an error naming the missing plugin: the root answers its skipped result),
  `engine.applyTransactionAsync`, `engine.flushTransactions`, `engine.releaseLiveSort`, `engine.retryRequests`. `reloadRows`, `isRowLoaded(viewIndex)`, `hasMoreRows()` are on the engine too.
- Row context `loading` is `engine.isRowLoading(viewIndex)`; `p-data-grid-error` reads `engine.use('server').state().failure` and `retryRequests`; `aria-busy` reads `state().busy` / `use('worker').busy()`.
- The parts report `setInteraction` and `flash.setScrolling`, write `takeScrollAdjust()` to the scroller, and read `flash.take(500, visible)` each frame; `new-rows` reads `use('live').newRows()`.

## Measurements

`DATAGRID_BENCH=1 node_modules/.bin/vitest run src/datagrid/core/bench.test.ts -t "prints the table"` (writes `/tmp/datagrid-bench.txt`). Node 22 on an Apple laptop that was running other work, so every number moves by a factor
of two between runs; read the shape. Median of one or five runs.

| What | 1,000,000 rows | 10,000,000 rows |
| --- | --- | --- |
| Row index and 30 cells read, columnar | 9 to 120 ms | under 1 ms (made when the data is set) |
| Sort a number column, main thread (radix) | 280 to 650 ms | 7 to 10 s |
| Sort a text column (dictionary ranks) | 165 to 260 ms | 1.5 to 3 s |
| Sort three columns (merge) | 0.8 to 2 s | 23 to 35 s |
| Filter, number range / text contains | 30 to 70 ms / 140 to 470 ms | 390 to 780 ms / 1.5 to 3.5 s |
| Key lookup, first / 50,000 more | 2 to 6 ms / 8 to 21 ms | 15 to 43 ms / 17 to 29 ms |
| Select all | 0.2 ms | 0.2 ms |
| Radix sort in the compute code, number / text ranks | 100 to 570 ms / 40 to 190 ms | 1.9 to 3 s / 0.44 to 0.54 s |
| Worker plugin over the page executor, sort a number column to the final order | 160 to 830 ms in 24 to 63 turns of the event loop | not run |
| Memory beyond the data: array buffers of 5 columns | 56 to 76 MB | 364 MB |

Transactions on 1,000,000 sorted object rows: the first one copies the array and builds the key index (130 to 600 ms); then 1 update 7 ms, 100 updates 15 ms, 1,000 updates 27 ms (median of five, worst 78 ms),
1,000 appends 175 ms (the identity index grows), 1,000 removals 640 ms (the pipeline starts again).

## Rules the engine follows (from the contract pages)

- Rows are keyed by `dataKey` (field path or function); `5` and `5n` are the same key; a missing `dataKey` keys by position.
- Pipeline: filter, sort, group, paginate, frozen rows added last. A new sort or filter goes back to page 0 unless the same change set the page.
- Sort: single `toggle` replaces, a modified click (`multiple`) adds or cycles in place; empty values (`null`, `undefined`, `''`, NaN) go last,
  or first ascending with `nullOrder: 'first'`; custom comparators are written ascending and never see empty values; text is ranked once per
  column and locale; stable.
- Filter: match modes per data type, text folded without accents and case, `dateIs` is a calendar day, a rule with an empty value does not
  filter, `between` is inclusive, a cell without a value matches only `notEquals`, `notContains`, `dateIsNot` (and `isEmpty`, `in` with `null`).
- Selection: value `{ all, keys, ranges }`; select all under a filter lists the filtered keys instead of `all: true`; keys of rows that leave the
  data leave the selection; rows added after a select all join the exceptions.
- Virtualization: `FixedRowLayout` is O(1); variable heights use a Fenwick tree; a list taller than `maxScrollHeight` scales the scroll range.
- Announcements: filter count after 500 ms, selection after 250 ms, sort and page at once (`announcer.announceLater`).

## Tests

`cd packages/optimus-ui && node_modules/.bin/vitest run src/datagrid/core` (plain vitest, no Angular builder, about 0.5 s).
Type-check: a tsconfig that extends `packages/optimus-ui/tsconfig.json` with `strict: true` over `src/datagrid/core` and `src/types/datagrid`.
