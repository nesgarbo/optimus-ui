/**
 * Hands the options of the root that belong to a plugin (`editMode`, `validate`, `exportLimit`, `dragToPin`...) to that plugin. The engine calls
 * it when it is made and in every `setOptions`, so the Angular layer only passes the inputs. An option whose plugin is not in the list
 * logs one `console.error` that names the line to add.
 */
import type { DataGridEditingOptions, DataGridEngineOptions, DataGridKey, DataGridPivotModel } from '@openng/optimus-ui/types/datagrid';
import type { DataGridEngine } from './engine';
import type { DataGridHistory } from './history';

/** The options of the root that `editingPlugin()` takes. */
const EDITING_KEYS = ['editMode', 'editTrigger', 'editingKeys', 'cellEditable', 'validate', 'validateRow', 'resortOnEdit', 'editOnDataChange'] as const;

/** Passes the options that are present to the plugins they belong to. Only options that are present change anything. */
export function forwardPluginOptions(engine: DataGridEngine, options: Partial<DataGridEngineOptions>, initial = false): void {
    if (EDITING_KEYS.some((key) => key in options)) {
        const editing = engine.use('editing');
        if (!editing) {
            if (options.editMode) engine.warnMissingPlugin('editing', 'editingPlugin', 'the editMode input');
        } else {
            const next: DataGridEditingOptions = {};
            if ('editMode' in options) next.mode = options.editMode;
            if ('editTrigger' in options) next.trigger = options.editTrigger;
            if ('editingKeys' in options) next.editingKeys = options.editingKeys;
            if ('cellEditable' in options) next.cellEditable = (options.cellEditable as DataGridEditingOptions['cellEditable']) ?? null;
            if ('validate' in options) next.validate = options.validate ?? null;
            if ('validateRow' in options) next.validateRow = (options.validateRow as DataGridEditingOptions['validateRow']) ?? null;
            if (options.resortOnEdit !== undefined) next.resortOnEdit = options.resortOnEdit;
            if (options.editOnDataChange !== undefined) next.editOnDataChange = options.editOnDataChange;
            editing.configure(next);
        }
    }
    if ('history' in options && options.history) {
        const history = engine.use('history');
        if (history) history.configure({ history: options.history as DataGridHistory } as never);
        else engine.warnMissingPlugin('history', 'historyPlugin', 'the history input');
    }
    if ('exportLimit' in options || 'printLimit' in options) {
        const api = engine.use('export');
        if (api) api.setLimits({ ...('exportLimit' in options ? { exportLimit: options.exportLimit as number } : {}), ...('printLimit' in options ? { printLimit: options.printLimit as number } : {}) });
    }
    if (options.autosizeOnData !== undefined) {
        const resize = engine.use('columnResize');
        if (resize) resize.setAutosizeOnData(options.autosizeOnData);
        else if (options.autosizeOnData) engine.warnMissingPlugin('columnResize', 'columnResizePlugin', 'autosizeOnData');
    }
    if (options.dragToPin !== undefined) engine.use('columnReorder')?.setDragToPin(options.dragToPin);
    forwardRowPluginOptions(engine, options, initial);
    forwardDataPluginOptions(engine, options);
}

const SERVER_KEYS = ['dataSource', 'blockSize', 'maxBlocks', 'requestDelay', 'groupCountField'] as const;
const LIVE_KEYS = ['liveSort', 'liveSortInterval', 'scrollAnchoring'] as const;

/** Hands the data inputs of the root (`dataSource`, `blockSize`, `maxBlocks`, `requestDelay`, `liveSort`, `liveSortInterval`, `scrollAnchoring`, `prepareKeys`) to their plugins. */
export function forwardDataPluginOptions(engine: DataGridEngine, options: Partial<DataGridEngineOptions>): void {
    if (SERVER_KEYS.some((key) => key in options)) {
        const server = engine.use('server');
        if (!server) {
            if (options.dataSource) engine.warnMissingPlugin('server', 'serverPlugin', 'the dataSource input');
        } else {
            const next: Parameters<typeof server.configure>[0] = {};
            if ('dataSource' in options) next.dataSource = options.dataSource ?? null;
            if ('blockSize' in options) next.blockSize = options.blockSize;
            if ('maxBlocks' in options) next.maxBlocks = options.maxBlocks === undefined ? undefined : Number(options.maxBlocks);
            if ('requestDelay' in options) next.requestDelay = options.requestDelay;
            if ('groupCountField' in options) next.groupCountField = options.groupCountField;
            server.configure(next);
        }
    }
    if (LIVE_KEYS.some((key) => key in options)) {
        const live = engine.use('live');
        if (!live) {
            if (options.liveSort !== undefined && options.liveSort !== 'immediate') engine.warnMissingPlugin('live', 'liveDataPlugin', 'the liveSort input');
        } else {
            if (options.liveSort !== undefined || options.liveSortInterval !== undefined) live.setLiveSort(options.liveSort ?? live.getLiveSort(), options.liveSortInterval);
            if (options.scrollAnchoring !== undefined) live.setScrollAnchoring(options.scrollAnchoring);
        }
    }
    if (options.prepareKeys !== undefined) engine.setPrepareKeys(options.prepareKeys);
}

const TREE_MODE_WARNING = 'the treeMode input';

/**
 * Hands the options that change how the rows are read (`treeMode`) to their plugin before the data is set, so the first rows are already the
 * flat rows of the tree.
 */
export function forwardStructureOptions(engine: DataGridEngine, options: Partial<DataGridEngineOptions>): void {
    if (!('treeMode' in options)) return;
    const tree = engine.use('tree');
    if (tree) tree.setTreeMode(options.treeMode === true);
    else if (options.treeMode) engine.warnMissingPlugin('tree', 'treePlugin', TREE_MODE_WARNING);
}

/** The options of the root that belong to the group, tree, detail, pivot and row drop plugins. Plain options with no plugin are kept by the engine. */
export function forwardRowPluginOptions(engine: DataGridEngine, options: Partial<DataGridEngineOptions>, initial: boolean): void {
    const has = (key: keyof DataGridEngineOptions): boolean => key in options && options[key] !== undefined;
    if (has('groupRowsBy')) engine.use('group')?.setGroupBy(options.groupRowsBy as readonly string[]);
    if (has('expandedGroups')) {
        // The row groups of a pivot open the same way: its model takes the keys while the mode is on.
        const pivot = engine.use('pivot');
        const group = pivot?.isActive() === true ? pivot : engine.use('group');
        if (group) group.setExpandedKeys(options.expandedGroups as readonly string[]);
        else if ((options.expandedGroups?.length ?? 0) > 0) engine.warnMissingPlugin('group', 'groupPlugin', 'the expandedGroups input');
    }
    if (has('expandedKeys')) {
        const tree = engine.use('tree');
        if (tree) tree.setExpandedKeys(options.expandedKeys as readonly DataGridKey[]);
        else if ((options.expandedKeys?.length ?? 0) > 0) engine.warnMissingPlugin('tree', 'treePlugin', 'the expandedKeys input');
    }
    const rows = has('expandedRows') ? options.expandedRows : initial && has('defaultExpandedRows') ? options.defaultExpandedRows : undefined;
    if (rows !== undefined) {
        const detail = engine.use('detail');
        if (detail) detail.setExpandedKeys(rows);
        else if (rows.length > 0) engine.warnMissingPlugin('detail', 'detailPlugin', 'the expandedRows input');
    }
    if (has('detailHeight')) engine.use('detail')?.setDetailHeight(options.detailHeight);
    if ('loadChildren' in options) {
        const tree = engine.use('tree');
        if (tree) tree.setLoadChildren(options.loadChildren);
        else if (options.loadChildren) engine.warnMissingPlugin('tree', 'treePlugin', 'the loadChildren input');
    }
    if (has('pivotMode') || has('pivotRows') || has('pivotColumns') || has('pivotValues')) {
        const pivot = engine.use('pivot');
        if (!pivot) {
            if (options.pivotMode) engine.warnMissingPlugin('pivot', 'pivotPlugin', 'the pivotMode input');
        } else {
            const model: { rows?: readonly string[]; columns?: DataGridPivotModel['columns']; values?: DataGridPivotModel['values'] } = {};
            if (has('pivotRows')) model.rows = options.pivotRows as readonly string[];
            if (has('pivotColumns')) model.columns = options.pivotColumns as DataGridPivotModel['columns'];
            if (has('pivotValues')) model.values = options.pivotValues as DataGridPivotModel['values'];
            engine.batch(() => {
                if (Object.keys(model).length > 0) pivot.setModel(model);
                if (has('pivotMode')) pivot.setActive(options.pivotMode === true);
            });
        }
    }
    if (has('acceptDrop')) {
        const drop = engine.use('rowDrop');
        if (drop) drop.setAcceptDrop(options.acceptDrop === true);
        else if (options.acceptDrop) engine.warnMissingPlugin('rowDrop', 'rowDropPlugin', 'the acceptDrop input');
    }
}
