import { describe, expect, it, vi } from 'vitest';
import type { DataGridEngineOptions, DataGridKey, DataGridTreeNode } from '@openng/optimus-ui/types/datagrid';
import { createDataGridEngine, type DataGridEngine } from './engine';
import { DataGridSetupError } from './plugin';
import { buildChildren, findParentCycle, flattenTreeRows, moveTreeRow } from './tree-data';
import { frozenPlugin } from './frozen';
import { detailPlugin } from './detail';
import { groupPlugin } from './group';
import { paginationPlugin } from './pagination';
import { pivotPlugin } from './pivot';
import { editingPlugin } from './editing';
import { selectionPlugin } from './selection';
import { rowIdKind, ROW_ID_LOADING } from './row-structure';
import { treePlugin } from './tree';

interface Node {
    id: number;
    parent: number | null;
    name: string;
    amount?: number;
    lazy?: boolean;
}

const FILES: Node[] = [
    { amount: 10, id: 1, name: 'src', parent: null },
    { amount: 5, id: 2, name: 'index.ts', parent: 1 },
    { amount: 7, id: 3, name: 'utils', parent: 1 },
    { amount: 3, id: 4, name: 'dates.ts', parent: 3 },
    { amount: 20, id: 5, name: 'docs', parent: null },
    { amount: 8, id: 6, name: 'readme.md', parent: 5 }
];

const event = new Event('click');
const keyInput = (key: string, extra: Partial<{ altKey: boolean; ctrlKey: boolean }> = {}) => ({ altKey: false, ctrlKey: false, key, metaKey: false, shiftKey: false, ...extra });

function tree(options: DataGridEngineOptions<Node> = {}, data: Node[] = FILES, columns: Array<Record<string, unknown>> = []): DataGridEngine {
    const engine = createDataGridEngine<Node>({ data, dataKey: 'id', ...options });
    const defs = columns.length
        ? columns
        : [
              { field: 'name', width: 150 },
              { field: 'amount', dataType: 'number', width: 80 }
          ];
    defs.forEach((def, i) => engine.registerColumn(def as never, i));
    engine.ready();
    return engine;
}

const names = (engine: DataGridEngine): string[] => Array.from({ length: engine.getRowCount() }, (_, i) => (engine.getRowKind(i) === 'loading' ? '...' : String((engine.getItem(i) as Node | undefined)?.name)));
const open = (engine: DataGridEngine, ...ids: number[]) => engine.use('tree')?.setExpandedKeys(ids);

describe('tree data helpers', () => {
    it('flattens nested rows parents first and tells the slot of every parent', () => {
        const rows = [{ id: 1, children: [{ id: 2 }, { id: 3, children: [{ id: 4 }] }] }, { id: 5 }];
        const flat = flattenTreeRows(rows, { childrenKey: 'children', nodes: false });
        expect(flat.rows.map((r) => (r as { id: number }).id)).toEqual([1, 2, 3, 4, 5]);
        expect(Array.from(flat.parents)).toEqual([-1, 0, 0, 2, -1]);
        expect(flat.rows[0]).toBe(rows[0]);
    });

    it('reads nodes into rows made of the node, its data and the tree meta', () => {
        const nodes: DataGridTreeNode<{ name: string }>[] = [
            { children: [{ data: { name: 'b' }, key: '0-0' }], data: { name: 'a' }, key: '0' },
            { data: { name: 'c' }, key: '1', leaf: false }
        ];
        const flat = flattenTreeRows(nodes, { childrenKey: 'children', nodes: true });
        expect(flat.rows[0]).toMatchObject({ _treeHasChildren: true, _treeLeaf: false, _treeLevel: 0, _treeParentKey: null, key: '0', name: 'a' });
        expect(flat.rows[1]).toMatchObject({ _treeHasChildren: false, _treeLeaf: true, _treeLevel: 1, _treeParentKey: '0', name: 'b' });
        expect(flat.rows[2]).toMatchObject({ _treeHasChildren: true, _treeLeaf: false, name: 'c' });
    });

    it('throws a numbered error for a row that is its own ancestor', () => {
        const a: Record<string, unknown> = { id: 1 };
        a['children'] = [a];
        expect(() => flattenTreeRows([a], { childrenKey: 'children', nodes: false })).toThrow(/error 5/);
        const node: DataGridTreeNode = { key: 'x', children: [] };
        (node.children as DataGridTreeNode[]).push({ key: 'x' });
        expect(() => flattenTreeRows([node], { childrenKey: 'children', nodes: true })).toThrow(/error 6/);
    });

    it('builds the children of every row in the order of the rows', () => {
        const parents = Int32Array.from([-1, 0, 0, 2, -1, 4]);
        const table = buildChildren(parents, [0, 1, 2, 3, 4, 5], 6, 6);
        expect(Array.from(table.roots)).toEqual([0, 4]);
        expect(table.count[0]).toBe(2);
        expect(Array.from(table.list.subarray(table.start[0], (table.start[0] as number) + 2))).toEqual([1, 2]);
        expect(table.count[3]).toBe(0);
    });

    it('a row whose parent is not listed is a root', () => {
        const table = buildChildren(Int32Array.from([-1, 0, 1]), [0, 2], 2, 3);
        expect(Array.from(table.roots)).toEqual([0, 2]);
    });

    it('finds a cycle in the parents', () => {
        expect(findParentCycle(Int32Array.from([-1, 0, 1]))).toBe(-1);
        expect(findParentCycle(Int32Array.from([2, 0, 1]))).toBeGreaterThanOrEqual(0);
        expect(findParentCycle(Int32Array.from([0]))).toBe(0);
    });
});

describe('treePlugin: the view', () => {
    it('shows the roots while nodes are closed', () => {
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })] });
        expect(names(engine)).toEqual(['src', 'docs']);
    });

    it('defaultExpandedDepth 1 opens the first level, 2 the second and -1 every level', () => {
        expect(names(tree({ plugins: [treePlugin({ defaultExpandedDepth: 1, parentKey: 'parent' })] }))).toEqual(['src', 'index.ts', 'utils', 'docs', 'readme.md']);
        expect(names(tree({ plugins: [treePlugin({ defaultExpandedDepth: 2, parentKey: 'parent' })] }))).toEqual(['src', 'index.ts', 'utils', 'dates.ts', 'docs', 'readme.md']);
        expect(names(tree({ plugins: [treePlugin({ defaultExpandedDepth: -1, parentKey: 'parent' })] })).length).toBe(6);
    });

    it('a parent that names a key no row has makes the row a root', () => {
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })] }, [
            { id: 1, name: 'a', parent: 99 },
            { id: 2, name: 'b', parent: null }
        ]);
        expect(names(engine)).toEqual(['a', 'b']);
    });

    it('a row that is its own parent is a root', () => {
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })] }, [{ id: 1, name: 'a', parent: 1 }]);
        expect(names(engine)).toEqual(['a']);
    });

    it('tree data with a cycle is reported as a failed step and shows the rows', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })] }, [
            { id: 1, name: 'a', parent: 2 },
            { id: 2, name: 'b', parent: 1 }
        ]);
        expect(engine.getRowCount()).toBeGreaterThanOrEqual(0);
        expect(engine.getStageErrors().some((e) => e.plugin === 'tree' && /error 5/.test(e.message))).toBe(true);
        expect(spy).toHaveBeenCalled();
    });

    it('rows have levels, places among the siblings and whether they open', () => {
        const engine = tree({ plugins: [treePlugin({ defaultExpandedDepth: -1, parentKey: 'parent' })] });
        expect(engine.getRowStructure(0)).toEqual({ expanded: true, kind: 'data', level: 1, posInSet: 1, setSize: 2 });
        expect(engine.getRowStructure(1)).toEqual({ expanded: null, kind: 'data', level: 2, posInSet: 1, setSize: 2 });
        expect(engine.getRowStructure(2)).toEqual({ expanded: true, kind: 'data', level: 2, posInSet: 2, setSize: 2 });
        expect(engine.getRowStructure(3)).toEqual({ expanded: null, kind: 'data', level: 3, posInSet: 1, setSize: 1 });
        expect(engine.getRowStructure(4)).toMatchObject({ level: 1, posInSet: 2 });
    });

    it('depths follow the levels and getParentRow finds the parent', () => {
        const engine = tree({ plugins: [treePlugin({ defaultExpandedDepth: -1, parentKey: 'parent' })] });
        expect(Array.from(engine.getRowIndex().depths ?? [])).toEqual([0, 1, 1, 2, 0, 1]);
        expect(engine.getParentRow(3)).toBe(2);
        expect(engine.getParentRow(2)).toBe(0);
        expect(engine.getParentRow(4)).toBe(-1);
    });

    it('a closed node reports expanded false and a leaf null', () => {
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })] });
        expect(engine.nodeExpanded(0)).toBe(false);
        open(engine, 1);
        expect(engine.nodeExpanded(0)).toBe(true);
        expect(engine.nodeExpanded(1)).toBeNull();
    });

    it('rows are keyed by the data key and found by it', () => {
        const engine = tree({ plugins: [treePlugin({ defaultExpandedDepth: -1, parentKey: 'parent' })] });
        expect(engine.getKey(3)).toBe(4);
        expect(engine.getViewIndexOfKey(4)).toBe(3);
        expect(engine.getDataRowCount()).toBe(6);
    });

    it('describe tells the children, the level and whether the node is lazy or loading', () => {
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })] });
        expect(engine.use('tree')?.describe(0)).toEqual({ childCount: 2, expanded: false, key: 1, lazy: false, level: 1, loading: false });
        expect(engine.use('tree')?.describe(99)).toBeNull();
    });
});

describe('treePlugin: opening and closing', () => {
    it('toggleRow opens and closes a node', () => {
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })] });
        expect(engine.toggleRow(0)).toBe(true);
        expect(names(engine)).toEqual(['src', 'index.ts', 'utils', 'docs']);
        expect(engine.toggleRow(0)).toBe(true);
        expect(names(engine)).toEqual(['src', 'docs']);
    });

    it('a leaf does not open', () => {
        const engine = tree({ plugins: [treePlugin({ defaultExpandedDepth: 1, parentKey: 'parent' })] });
        expect(engine.toggleRow(1)).toBe(false);
        expect(engine.setRowExpanded(1, true)).toBe(false);
    });

    it('expandAllRows and collapseAllRows', () => {
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })] });
        engine.expandAllRows();
        expect(engine.getRowCount()).toBe(6);
        engine.collapseAllRows();
        expect(engine.getRowCount()).toBe(2);
    });

    it('expandedKeys holds the keys of the open nodes and is read back', () => {
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })] });
        engine.setOptions({ expandedKeys: [1, 3] });
        expect(names(engine)).toEqual(['src', 'index.ts', 'utils', 'dates.ts', 'docs']);
        expect(engine.use('tree')?.getExpandedKeys()).toEqual([1, 3]);
    });

    it('starts from the keys the root was made with', () => {
        const engine = tree({ expandedKeys: [5], plugins: [treePlugin({ parentKey: 'parent' })] });
        expect(names(engine)).toEqual(['src', 'docs', 'readme.md']);
    });

    it('expandTo opens the ancestors of a node and of a list of nodes', () => {
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })] });
        expect(engine.expandTo(4)).toBe(true);
        expect(names(engine)).toEqual(['src', 'index.ts', 'utils', 'dates.ts', 'docs']);
        engine.collapseAllRows();
        expect(engine.expandTo([6, 4])).toBe(true);
        expect(engine.getRowCount()).toBe(6);
        expect(engine.expandTo(999)).toBe(false);
    });

    it('emits rowExpand and rowCollapse with the row, its place, its key and the target node', () => {
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })] });
        const expand = vi.fn();
        const collapse = vi.fn();
        engine.events.on('rowExpand', expand);
        engine.events.on('rowCollapse', collapse);
        engine.toggleRow(0);
        expect(expand).toHaveBeenCalledWith({ data: FILES[0], index: 0, key: 1, target: 'node' });
        engine.toggleRow(0);
        expect(collapse).toHaveBeenCalledWith({ data: FILES[0], index: 0, key: 1, target: 'node' });
    });

    it('emits expandedKeysChange', () => {
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })] });
        const heard = vi.fn();
        engine.events.on('expandedKeysChange', heard);
        engine.toggleRow(0);
        expect(heard).toHaveBeenLastCalledWith([1]);
        engine.expandAllRows();
        expect(heard).toHaveBeenLastCalledWith([1, 3, 5]);
    });

    it('announces a node that opened when asked to', () => {
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })] });
        engine.drainAnnouncements();
        engine.toggleRow(0, undefined, true);
        expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['src expanded']);
    });

    it('the commands tree.expandAll, tree.collapseAll and tree.expandTo', () => {
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })] });
        expect(engine.executeCommand('tree.expandAll')).toBe(true);
        expect(engine.getRowCount()).toBe(6);
        expect(engine.executeCommand('tree.collapseAll')).toBe(true);
        expect(engine.executeCommand('tree.expandTo', { key: 4 })).toBe(true);
        expect(engine.getRowCount()).toBe(5);
        expect(engine.executeCommand('tree.expandTo', {})).toBe(false);
    });

    it('keys: Right opens, Left closes and goes to the parent, Alt works anywhere', () => {
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })] });
        engine.focusCell(1, 'name');
        expect(engine.handleKey(keyInput('ArrowRight')).handled).toBe(true);
        expect(engine.getRowCount()).toBe(4);
        engine.focusCell(2, 'name');
        expect(engine.handleKey(keyInput('ArrowLeft')).handled).toBe(true);
        expect(engine.getActiveCell()?.key).toBe(1);
        expect(engine.handleKey(keyInput('ArrowLeft')).handled).toBe(true);
        expect(engine.getRowCount()).toBe(2);
        engine.focusCell(1, 'amount');
        engine.handleKey(keyInput('ArrowRight', { altKey: true }));
        expect(engine.getRowCount()).toBe(4);
    });

    it('Enter on a tree row is left to editing', () => {
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })] });
        engine.focusCell(1, 'name');
        expect(engine.handleKey(keyInput('Enter')).handled).toBe(false);
        expect(engine.getRowCount()).toBe(2);
    });

    it('Right on a row that does not open moves to the next cell as usual', () => {
        const engine = tree({ plugins: [treePlugin({ defaultExpandedDepth: -1, parentKey: 'parent' })] });
        engine.focusCell(2, 'name');
        engine.handleKey(keyInput('ArrowRight'));
        expect(engine.getActiveCell()).toEqual({ field: 'amount', key: 2 });
        expect(engine.getRowCount()).toBe(6);
    });
});

describe('treePlugin: nested children and nodes', () => {
    const nested = [
        {
            id: 1,
            name: 'src',
            children: [
                { id: 2, name: 'index.ts' },
                { id: 3, name: 'utils', children: [{ id: 4, name: 'dates.ts' }] }
            ]
        },
        { id: 5, name: 'docs' }
    ];

    it('flattens a children field when the data is set', () => {
        const engine = createDataGridEngine({ data: nested, dataKey: 'id', plugins: [treePlugin({ childrenKey: 'children', defaultExpandedDepth: -1 })] });
        engine.registerColumn({ field: 'name' } as never, 0);
        expect(Array.from({ length: engine.getRowCount() }, (_, i) => engine.getKey(i))).toEqual([1, 2, 3, 4, 5]);
        expect(engine.getRowStructure(3)).toMatchObject({ level: 3 });
    });

    it('a row that is its own ancestor throws when the data is set', () => {
        const a: Record<string, unknown> = { id: 1 };
        a['children'] = [a];
        const engine = createDataGridEngine({ dataKey: 'id', plugins: [treePlugin({ childrenKey: 'children' })] });
        expect(() => engine.setData([a])).toThrow(/error 5/);
    });

    it('treeMode reads { key, data, children } nodes and the data key is key', () => {
        const nodes: DataGridTreeNode<{ name: string; size: string }>[] = [
            { children: [{ data: { name: 'Work', size: '55 kb' }, key: '0-0' }], data: { name: 'Documents', size: '75 kb' }, key: '0' },
            { data: { name: 'Music', size: '12 mb' }, key: '3' }
        ];
        const engine = createDataGridEngine({ data: nodes, dataKey: 'key', plugins: [treePlugin({ childrenKey: 'children' })], treeMode: true });
        engine.registerColumn({ field: 'name' } as never, 0);
        expect(engine.getRowCount()).toBe(2);
        expect(engine.getValue(0, 'name')).toBe('Documents');
        engine.setOptions({ expandedKeys: ['0'] });
        expect(engine.getRowCount()).toBe(3);
        expect(engine.getValue(1, 'name')).toBe('Work');
        expect(engine.getItem(1)).toMatchObject({ _treeLevel: 1, _treeParentKey: '0', _treePosInSet: 1, _treeSetSize: 1 });
        expect(engine.getItem(0)).toMatchObject({ _treePosInSet: 1, _treeSetSize: 2 });
    });

    it('treeMode can be set after the grid was made', () => {
        const nodes = [{ children: [{ data: { name: 'b' }, key: 'b' }], data: { name: 'a' }, key: 'a' }];
        const engine = createDataGridEngine({ data: nodes, dataKey: 'key', plugins: [treePlugin({ childrenKey: 'children' })] });
        expect(engine.getRowCount()).toBe(1);
        engine.setOptions({ treeMode: true });
        expect(engine.getValue(0, 'name')).toBe('a');
        engine.use('tree')?.setTreeMode(false);
        expect(engine.getValue(0, 'name')).toBeUndefined();
    });

    it('treeMode without the plugin logs once', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        createDataGridEngine({ treeMode: true });
        expect(spy).toHaveBeenCalledTimes(1);
        expect(String(spy.mock.calls[0]?.[0])).toContain('treePlugin()');
    });

    it('a node marked leaf false loads its children', async () => {
        const nodes: DataGridTreeNode<{ name: string }>[] = [{ data: { name: 'lazy' }, key: 'a', leaf: false }];
        const load = vi.fn(() => Promise.resolve());
        const engine = createDataGridEngine({ data: nodes, dataKey: 'key', loadChildren: load, plugins: [treePlugin({ childrenKey: 'children' })], treeMode: true });
        engine.registerColumn({ field: 'name' } as never, 0);
        expect(engine.use('tree')?.describe(0)).toMatchObject({ lazy: true });
        engine.toggleRow(0);
        await Promise.resolve();
        expect(load).toHaveBeenCalledWith('a');
    });
});

describe('treePlugin: loading children', () => {
    const lazyRows = (): Node[] => [
        { id: 1, lazy: true, name: 'src', parent: null },
        { id: 2, name: 'other', parent: null }
    ];

    it('shows a loading row while the children arrive, then the children', async () => {
        let resolve!: () => void;
        const engine = tree(
            {
                loadChildren: () => new Promise<void>((r) => (resolve = r)),
                plugins: [treePlugin({ hasChildrenKey: 'lazy', parentKey: 'parent' })]
            },
            lazyRows()
        );
        expect(engine.getRowStructure(0)?.expanded).toBe(false);
        engine.toggleRow(0);
        expect(engine.getRowKind(1)).toBe('loading');
        expect(rowIdKind(engine.getRowId(1))).toBe(ROW_ID_LOADING);
        expect(engine.getRowStructure(1)).toEqual({ expanded: null, kind: 'loading', level: 2, posInSet: 1, setSize: 1 });
        expect(engine.use('tree')?.isLoading(1)).toBe(true);
        expect(engine.getKey(1)).toBe('\u0001loading:1');
        expect(engine.getOwnerKey(1)).toBe(1);
        expect(engine.getViewIndexOfKey('\u0001loading:1')).toBe(1);
        engine.setData([...lazyRows(), { id: 3, name: 'child', parent: 1 }]);
        resolve();
        await Promise.resolve();
        await Promise.resolve();
        expect(engine.use('tree')?.isLoading(1)).toBe(false);
        expect(names(engine)).toEqual(['src', 'child', 'other']);
    });

    it('asks for the children once for a node', async () => {
        const load = vi.fn(() => Promise.resolve());
        const engine = tree({ loadChildren: load, plugins: [treePlugin({ hasChildrenKey: 'lazy', parentKey: 'parent' })] }, lazyRows());
        engine.toggleRow(0);
        await Promise.resolve();
        await Promise.resolve();
        engine.toggleRow(0);
        engine.toggleRow(0);
        await Promise.resolve();
        expect(load).toHaveBeenCalledTimes(1);
    });

    it('a node that loaded nothing stops offering the toggle', async () => {
        const engine = tree({ loadChildren: () => Promise.resolve(), plugins: [treePlugin({ hasChildrenKey: 'lazy', parentKey: 'parent' })] }, lazyRows());
        engine.toggleRow(0);
        await Promise.resolve();
        await Promise.resolve();
        expect(engine.getRowStructure(0)?.expanded).toBeNull();
        expect(engine.toggleRow(0)).toBe(false);
    });

    it('a promise that rejects closes the node so the user can try again', async () => {
        const errors = vi.fn();
        let fail = true;
        const load = vi.fn(() => (fail ? Promise.reject(new Error('no')) : Promise.resolve()));
        const engine = tree({ loadChildren: load, plugins: [treePlugin({ hasChildrenKey: 'lazy', parentKey: 'parent' })] }, lazyRows());
        engine.events.on('requestError', errors);
        engine.toggleRow(0);
        await Promise.resolve();
        await Promise.resolve();
        expect(errors).toHaveBeenCalledTimes(1);
        expect(names(engine)).toEqual(['src', 'other']);
        expect(engine.getRowStructure(0)?.expanded).toBe(false);
        fail = false;
        engine.toggleRow(0);
        expect(load).toHaveBeenCalledTimes(2);
    });

    it('a loader that throws closes the node too', () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const engine = tree(
            {
                loadChildren: () => {
                    throw new Error('x');
                },
                plugins: [treePlugin({ hasChildrenKey: 'lazy', parentKey: 'parent' })]
            },
            lazyRows()
        );
        engine.toggleRow(0);
        expect(engine.getRowStructure(0)?.expanded).toBe(false);
    });

    it('a loader that answers at once shows the rows already in data', () => {
        const engine = tree({ loadChildren: () => undefined, plugins: [treePlugin({ hasChildrenKey: 'lazy', parentKey: 'parent' })] }, lazyRows());
        engine.toggleRow(0);
        expect(engine.use('tree')?.isLoading(1)).toBe(false);
    });

    it('the loader of the factory works too, and setLoadChildren replaces it', async () => {
        const first = vi.fn(() => Promise.resolve());
        const second = vi.fn(() => Promise.resolve());
        const engine = tree({ plugins: [treePlugin({ hasChildrenKey: 'lazy', loadChildren: first, parentKey: 'parent' })] }, lazyRows());
        engine.use('tree')?.setLoadChildren(second);
        engine.toggleRow(0);
        await Promise.resolve();
        expect(first).not.toHaveBeenCalled();
        expect(second).toHaveBeenCalled();
    });

    it('a lazy row without a loader opens as a node with nothing to show', () => {
        const engine = tree({ plugins: [treePlugin({ hasChildrenKey: 'lazy', parentKey: 'parent' })] }, lazyRows());
        expect(engine.toggleRow(0)).toBe(true);
        expect(names(engine)).toEqual(['src', 'other']);
    });
});

describe('treePlugin: sort and filter', () => {
    it('sorts the children of every node among themselves', () => {
        const engine = tree({ plugins: [treePlugin({ defaultExpandedDepth: -1, parentKey: 'parent' })], sort: [{ field: 'name', order: -1 }] });
        expect(names(engine)).toEqual(['src', 'utils', 'dates.ts', 'index.ts', 'docs', 'readme.md']);
    });

    it('keeps the order of the data when nothing is sorted', () => {
        const engine = tree({ plugins: [treePlugin({ defaultExpandedDepth: -1, parentKey: 'parent' })] });
        expect(names(engine)).toEqual(['src', 'index.ts', 'utils', 'dates.ts', 'docs', 'readme.md']);
    });

    it('a parent sorts by the aggregate it shows on a column with an aggregate', () => {
        const columns = [{ field: 'name' }, { aggregate: 'sum', dataType: 'number', field: 'amount' }];
        const data: Node[] = [
            { amount: 0, id: 1, name: 'a', parent: null },
            { amount: 1, id: 2, name: 'a1', parent: 1 },
            { amount: 0, id: 3, name: 'b', parent: null },
            { amount: 50, id: 4, name: 'b1', parent: 3 }
        ];
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })], sort: [{ field: 'amount', order: -1 }] }, data, columns);
        expect(names(engine)).toEqual(['b', 'a']);
        engine.setSort([{ field: 'amount', order: 1 }]);
        expect(names(engine)).toEqual(['a', 'b']);
    });

    it('a filter keeps the matching rows with their ancestors and opens the branches that lead to a match', () => {
        const engine = tree({ globalFilter: 'dates', globalFilterFields: ['name'], plugins: [treePlugin({ parentKey: 'parent' })] });
        expect(names(engine)).toEqual(['src', 'utils', 'dates.ts']);
    });

    it('lenient mode keeps everything under a node that matches', () => {
        const engine = tree({ globalFilter: 'utils', globalFilterFields: ['name'], plugins: [treePlugin({ filterMode: 'lenient', parentKey: 'parent' })] });
        expect(names(engine)).toEqual(['src', 'utils']);
        engine.use('tree')?.setExpandedKeys([3]);
        expect(names(engine)).toEqual(['src', 'utils', 'dates.ts']);
    });

    it('strict mode keeps only the rows that match and their ancestors', () => {
        const engine = tree({ globalFilter: 'utils', globalFilterFields: ['name'], plugins: [treePlugin({ filterMode: 'strict', parentKey: 'parent' })] });
        engine.use('tree')?.setExpandedKeys([3]);
        expect(names(engine)).toEqual(['src', 'utils']);
    });

    it('the mode can change while a filter is on', () => {
        const engine = tree({ globalFilter: 'utils', globalFilterFields: ['name'], plugins: [treePlugin({ filterMode: 'strict', parentKey: 'parent' })] });
        engine.use('tree')?.setExpandedKeys([3]);
        expect(names(engine)).toEqual(['src', 'utils']);
        engine.use('tree')?.configure({ filterMode: 'lenient' });
        expect(names(engine)).toEqual(['src', 'utils', 'dates.ts']);
    });

    it('a node the user closes stays closed while the filter holds its branch open', () => {
        const engine = tree({ globalFilter: 'dates', globalFilterFields: ['name'], plugins: [treePlugin({ parentKey: 'parent' })] });
        expect(engine.toggleRow(0)).toBe(true);
        expect(names(engine)).toEqual(['src']);
        expect(engine.toggleRow(0)).toBe(true);
        expect(names(engine)).toEqual(['src', 'utils', 'dates.ts']);
    });

    it('clearing the filter brings the rest back', () => {
        const engine = tree({ globalFilter: 'dates', globalFilterFields: ['name'], plugins: [treePlugin({ parentKey: 'parent' })] });
        engine.setGlobalFilter('');
        expect(names(engine)).toEqual(['src', 'docs']);
    });

    it('a column filter works as the global filter does', () => {
        const engine = tree({ filters: { name: { matchMode: 'contains', value: 'readme' } }, plugins: [treePlugin({ parentKey: 'parent' })] });
        expect(names(engine)).toEqual(['docs', 'readme.md']);
    });

    it('a filter that matches nothing shows nothing', () => {
        const engine = tree({ globalFilter: 'zzz', globalFilterFields: ['name'], plugins: [treePlugin({ parentKey: 'parent' })] });
        expect(engine.getRowCount()).toBe(0);
    });

    it('sorts the ancestors of a match with the other nodes', () => {
        const engine = tree({ globalFilter: '.', globalFilterFields: ['name'], plugins: [treePlugin({ parentKey: 'parent' })], sort: [{ field: 'name', order: -1 }] });
        expect(names(engine)[0]).toBe('src');
    });
});

describe('treePlugin: aggregates', () => {
    const columns = [{ field: 'name' }, { aggregate: 'sum', dataType: 'number', field: 'amount' }];
    const leaves = (): Node[] => [
        { id: 1, name: 'a', parent: null },
        { amount: 2, id: 2, name: 'a1', parent: 1 },
        { amount: 3, id: 3, name: 'a2', parent: 1 },
        { amount: 10, id: 4, name: 'b', parent: null }
    ];

    it('a parent shows the sum of the leaf rows below it', () => {
        const engine = tree({ defaultExpandedDepth: undefined, plugins: [treePlugin({ parentKey: 'parent' })] } as never, leaves(), columns);
        expect(engine.getRowIndex().structure?.rollsUp).toBe(true);
        expect(engine.groupAggregates(0)).toEqual({ amount: 5 });
        expect(engine.getValue(0, 'amount')).toBeUndefined();
        expect(engine.getFormatted(0, 'amount')).toBe('5');
        expect(engine.use('tree')?.rollsUp(1, 'amount')).toBe(true);
        expect(engine.use('tree')?.rollsUp(4, 'amount')).toBe(false);
    });

    it('a leaf shows its own value', () => {
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })] }, leaves(), columns);
        expect(engine.getFormatted(1, 'amount')).toBe('10');
    });

    it('the filters decide which leaves a parent sums', () => {
        const engine = tree({ filters: { name: { matchMode: 'equals', value: 'a1' } }, plugins: [treePlugin({ filterMode: 'strict', parentKey: 'parent' })] }, leaves(), columns);
        expect(engine.groupAggregates(0)).toEqual({ amount: 2 });
    });

    it('total is the aggregate of the leaf rows the filters keep', () => {
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })] }, leaves(), columns);
        expect(engine.use('tree')?.total('amount')).toBe(15);
        expect(engine.total('amount')).toBe(15);
        expect(engine.use('tree')?.total('name')).toBeUndefined();
    });

    it('a parent cell that shows an aggregate is not editable, a leaf cell is', () => {
        const editable = [{ field: 'name' }, { aggregate: 'sum', dataType: 'number', editable: true, field: 'amount' }];
        const engine = tree({ editMode: 'cell', plugins: [editingPlugin(), treePlugin({ parentKey: 'parent' })] }, leaves(), editable);
        expect(engine.use('editing')?.isEditable('amount', 1)).toBe(false);
        expect(engine.use('editing')?.isEditable('amount', 2)).toBe(true);
        expect(engine.use('editing')?.isEditable('amount', 4)).toBe(true);
    });

    it('a column with no aggregate rolls nothing up', () => {
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })] }, leaves(), [{ field: 'name' }, { dataType: 'number', field: 'amount' }]);
        expect(engine.getRowIndex().structure?.rollsUp).toBeUndefined();
        expect(engine.groupAggregates(0)).toEqual({});
    });
});

describe('treePlugin: selection', () => {
    const grid = (extra: DataGridEngineOptions<Node> = {}, options = {}) => tree({ plugins: [selectionPlugin(), treePlugin({ defaultExpandedDepth: -1, parentKey: 'parent', ...options })], selectionMode: 'multiple', ...extra });

    it('a checkbox selects a node and every descendant', () => {
        const engine = grid();
        const next = engine.use('tree')?.toggleSelection(engine.getSelection(), 1);
        expect(next?.keys).toEqual(new Set([1, 2, 3, 4]));
    });

    it('toggling a selected node clears it with its descendants', () => {
        const engine = grid();
        const api = engine.use('tree');
        const on = api?.toggleSelection(engine.getSelection(), 1) as never;
        expect(api?.toggleSelection(on, 1).keys.size).toBe(0);
    });

    it('a node with some descendants selected is partly selected', () => {
        const engine = grid();
        const api = engine.use('tree');
        const selection = { all: false, keys: new Set<DataGridKey>([4]), ranges: [] };
        expect(api?.isPartiallySelected(selection, 3)).toBe(true);
        expect(api?.isPartiallySelected(selection, 1)).toBe(true);
        expect(api?.isPartiallySelected(selection, 5)).toBe(false);
        expect(api?.isPartiallySelected({ all: false, keys: new Set([3]), ranges: [] }, 3)).toBe(false);
    });

    it('selects a partly selected node whole', () => {
        const engine = grid();
        const api = engine.use('tree');
        const next = api?.toggleSelection({ all: false, keys: new Set([4]), ranges: [] }, 1);
        expect(next?.keys).toEqual(new Set([1, 2, 3, 4]));
    });

    it('settles the ancestors: one is on when every child is on', () => {
        const engine = grid();
        const api = engine.use('tree');
        let selection = engine.getSelection();
        selection = api?.toggleSelection(selection, 4) as never;
        expect(selection.keys).toEqual(new Set([4, 3]));
        selection = api?.toggleSelection(selection, 2) as never;
        expect(selection.keys).toEqual(new Set([4, 3, 2, 1]));
        selection = api?.toggleSelection(selection, 4) as never;
        expect(selection.keys).toEqual(new Set([2]));
    });

    it('skips the rows rowSelectable refuses', () => {
        const engine = grid({ rowSelectable: ({ data }) => (data as Node).id !== 2 });
        expect(engine.use('tree')?.toggleSelection(engine.getSelection(), 1).keys).toEqual(new Set([1, 3, 4]));
    });

    it('works with a select all, where the keys are the exceptions', () => {
        const engine = grid();
        const api = engine.use('tree');
        const all = { all: true, keys: new Set<DataGridKey>([2]), ranges: [] };
        const next = api?.toggleSelection(all, 3);
        expect(next?.all).toBe(true);
        expect(next?.keys).toEqual(new Set([2, 3, 4, 1]));
        expect(api?.toggleSelection(next as never, 3).keys).toEqual(new Set([2, 1]));
    });

    it('by default a checkbox also selects the descendants the filters hide', () => {
        const engine = grid({ filters: { name: { matchMode: 'equals', value: 'utils' } } });
        expect(engine.getRowCount()).toBe(3);
        expect(engine.use('tree')?.toggleSelection(engine.getSelection(), 3).keys).toEqual(new Set([3, 4]));
    });

    it('selectFilteredOut false selects only what the filters keep', () => {
        const engine = grid({ filters: { name: { matchMode: 'equals', value: 'utils' } } }, { filterMode: 'strict', selectFilteredOut: false });
        expect(engine.use('tree')?.toggleSelection(engine.getSelection(), 3).keys).toEqual(new Set([3]));
    });

    it('lists the keys of a node with everything below it', () => {
        const engine = grid();
        expect(engine.use('tree')?.subtree(3)).toEqual([3, 4]);
        expect(engine.use('tree')?.subtree(999)).toEqual([]);
    });

    it('an unknown key changes nothing', () => {
        const engine = grid();
        const selection = engine.getSelection();
        expect(engine.use('tree')?.toggleSelection(selection, 999)).toBe(selection);
    });
});

describe('treePlugin: pages, frozen rows and detail panels', () => {
    it('a tree pages by its root nodes and a page holds them with their open descendants', () => {
        const engine = tree({ plugins: [treePlugin({ defaultExpandedDepth: -1, parentKey: 'parent' }), paginationPlugin({ paginator: true, rows: 1 })] });
        expect(names(engine)).toEqual(['src', 'index.ts', 'utils', 'dates.ts']);
        expect(engine.use('pagination')?.getState()).toMatchObject({ pageCount: 2, totalRecords: 2 });
        engine.setPage(1);
        expect(names(engine)).toEqual(['docs', 'readme.md']);
    });

    it('opening a node never moves a root to another page', () => {
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' }), paginationPlugin({ paginator: true, rows: 1 })] });
        engine.toggleRow(0);
        expect(names(engine)).toEqual(['src', 'index.ts', 'utils']);
        expect(engine.use('pagination')?.getState().page).toBe(0);
        expect(engine.use('pagination')?.pageOfKey(5)).toBe(1);
        engine.setPage(1);
        engine.toggleRow(0);
        expect(names(engine)).toEqual(['docs', 'readme.md']);
        expect(engine.use('pagination')?.getState().page).toBe(1);
    });

    it('finds the page of a row by its root', () => {
        const engine = tree({ plugins: [treePlugin({ defaultExpandedDepth: -1, parentKey: 'parent' }), paginationPlugin({ paginator: true, rows: 1 })] });
        expect(engine.use('pagination')?.pageOfKey(4)).toBe(0);
        expect(engine.use('pagination')?.pageOfKey(6)).toBe(1);
    });

    it('rows in a page keep their level', () => {
        const engine = tree({ plugins: [treePlugin({ defaultExpandedDepth: -1, parentKey: 'parent' }), paginationPlugin({ paginator: true, rows: 1 })] });
        engine.setPage(1);
        expect(engine.getRowStructure(1)).toMatchObject({ level: 2, posInSet: 1 });
    });

    it('frozen rows stay in the flow and show above', () => {
        const engine = tree({ frozenValue: [FILES[5] as Node], plugins: [frozenPlugin(), treePlugin({ defaultExpandedDepth: -1, parentKey: 'parent' })] });
        expect(names(engine)[0]).toBe('readme.md');
        expect(names(engine).filter((n) => n === 'readme.md').length).toBe(2);
        expect(engine.getRowStructure(0)).toBeNull();
    });

    it('a detail panel opens under a node and toggleRow with target detail opens it', () => {
        const engine = tree({ plugins: [detailPlugin(), treePlugin({ defaultExpandedDepth: 1, parentKey: 'parent' })] });
        expect(engine.toggleRow(1, 'detail')).toBe(true);
        expect(engine.getRowKind(2)).toBe('detail');
        expect(engine.getRowStructure(2)).toMatchObject({ kind: 'detail', level: 3 });
        expect(engine.toggleRow(0, 'node')).toBe(true);
        expect(engine.getRowCount()).toBe(3);
    });

    it('toggleRow with no target opens the node when the row has children and the panel when it has none', () => {
        const engine = tree({ plugins: [detailPlugin(), treePlugin({ defaultExpandedDepth: 1, parentKey: 'parent' })] });
        engine.toggleRow(1);
        expect(engine.detailOpen(2)).toBe(true);
        expect(engine.getRowCount()).toBe(6);
        engine.toggleRow(0);
        expect(engine.getRowCount()).toBe(3);
    });

    it('a tree and a group cannot be used together, nor a tree and a pivot', () => {
        expect(() => tree({ plugins: [treePlugin({ parentKey: 'parent' }), groupPlugin()] })).toThrow(DataGridSetupError);
        expect(() => tree({ plugins: [treePlugin({ parentKey: 'parent' }), pivotPlugin()] })).toThrow(DataGridSetupError);
    });
});

describe('treePlugin: moving nodes', () => {
    const grid = (extra: DataGridEngineOptions<Node> = {}) => tree({ plugins: [selectionPlugin(), treePlugin({ defaultExpandedDepth: -1, parentKey: 'parent' })], reorderableRows: true, selectionMode: 'multiple', ...extra });

    it('moveNode up puts the node before the sibling above it', () => {
        const engine = grid();
        const moved = vi.fn();
        engine.events.on('rowMove', moved);
        expect(engine.moveNode(2, 'up', event)).toBe(true);
        expect(moved).toHaveBeenCalledWith({ data: FILES[2], key: 3, keys: [3], originalEvent: event, parentKey: 1, position: 'before', targetKey: 2 });
    });

    it('moveNode down puts it after the sibling below', () => {
        const engine = grid();
        const moved = vi.fn();
        engine.events.on('rowMove', moved);
        expect(engine.moveNode(1, 'down', event)).toBe(true);
        expect(moved.mock.calls[0]?.[0]).toMatchObject({ key: 2, parentKey: 1, position: 'after', targetKey: 3 });
    });

    it('moveNode in puts it into the sibling above and out puts it after its parent', () => {
        const engine = grid();
        const moved = vi.fn();
        engine.events.on('rowMove', moved);
        expect(engine.moveNode(2, 'in', event)).toBe(true);
        expect(moved.mock.calls[0]?.[0]).toMatchObject({ key: 3, parentKey: 2, position: 'inside', targetKey: 2 });
        expect(engine.moveNode(3, 'out', event)).toBe(true);
        expect(moved.mock.calls[1]?.[0]).toMatchObject({ key: 4, parentKey: 1, position: 'after', targetKey: 3 });
    });

    it('a move the node cannot make is announced', () => {
        const engine = grid();
        engine.drainAnnouncements();
        expect(engine.moveNode(1, 'up', event)).toBe(false);
        expect(engine.moveNode(4, 'out', event)).toBe(false);
        expect(engine.moveNode(1, 'in', event)).toBe(false);
        expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['index.ts cannot move that way', 'docs cannot move that way', 'index.ts cannot move that way']);
    });

    it('announces where a node moved', () => {
        const engine = grid();
        engine.drainAnnouncements();
        engine.moveNode(2, 'up', event);
        expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['utils moved before index.ts']);
        engine.moveNode(2, 'in', event);
        expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['utils moved into index.ts']);
    });

    it('a sort or a filter blocks the move', () => {
        const sorted = grid({ sort: [{ field: 'name', order: 1 }] });
        expect(sorted.moveNode(2, 'up', event)).toBe(false);
        const filtered = grid({ globalFilter: 'a', globalFilterFields: ['name'] });
        expect(filtered.use('tree')?.drop([3], 2, 'before', event)).toBe(false);
    });

    it('a drop onto the node itself or one of its descendants is refused', () => {
        const engine = grid();
        const api = engine.use('tree');
        expect(api?.drop([1], 1, 'inside', event)).toBe(false);
        expect(api?.drop([1], 4, 'before', event)).toBe(false);
        expect(api?.drop([3], 4, 'after', event)).toBe(false);
        expect(api?.drop([4], 6, 'inside', event)).toBe(true);
    });

    it('a drop with no keys or an unknown target is refused', () => {
        const engine = grid();
        expect(engine.use('tree')?.drop([], 1, 'before', event)).toBe(false);
        expect(engine.use('tree')?.drop([1], 999, 'before', event)).toBe(false);
    });

    it('a node that is selected moves every selected row as one block', () => {
        const engine = grid();
        engine.setSelection({ all: false, keys: new Set([2, 5]), ranges: [] });
        const moved = vi.fn();
        engine.events.on('rowMove', moved);
        // The row of index.ts is selected with docs: moving it by the keys moves both.
        engine.moveNode(1, 'in', event);
        expect(moved).not.toHaveBeenCalled();
        engine.moveNode(2, 'up', event);
        expect(moved.mock.calls[0]?.[0]).toMatchObject({ key: 3, keys: [3] });
        engine.setSelection({ all: false, keys: new Set([3, 5]), ranges: [] });
        engine.moveNode(2, 'up', event);
        expect(moved.mock.calls[1]?.[0]).toMatchObject({ key: 3, keys: [3, 5] });
        engine.use('tree')?.drop([2, 6], 4, 'before', event);
        expect(moved.mock.calls[2]?.[0]).toMatchObject({ key: 2, keys: [2, 6], position: 'before', targetKey: 4 });
    });

    it('moveRow in a tree moves the node as a sibling', () => {
        const engine = grid();
        const moved = vi.fn();
        engine.events.on('rowMove', moved);
        expect(engine.moveRow(2, -1, event)).toBe(true);
        expect(moved.mock.calls[0]?.[0]).toMatchObject({ key: 3, position: 'before', targetKey: 2 });
    });

    it('moveNode without the plugin logs once', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const engine = tree();
        expect(engine.moveNode(0, 'up', event)).toBe(false);
        expect(String(spy.mock.calls[0]?.[0])).toContain('treePlugin()');
    });
});

describe('moveTreeRow', () => {
    const flat = FILES.map((f) => ({ ...f }));
    const shape = { dataKey: 'id', parentKey: 'parent' };
    const order = (rows: Node[]) => rows.map((r) => `${r.id}<${r.parent ?? '-'}`);

    it('moves a node before a sibling', () => {
        const next = moveTreeRow(flat, { key: 3, position: 'before', targetKey: 2 }, shape);
        expect(order(next)).toEqual(['1<-', '3<1', '2<1', '4<3', '5<-', '6<5']);
        expect(next.findIndex((r) => r.id === 3)).toBeLessThan(next.findIndex((r) => r.id === 2));
        expect(next.find((r) => r.id === 3)?.parent).toBe(1);
    });

    it('moves a node after a sibling', () => {
        const next = moveTreeRow(flat, { key: 2, position: 'after', targetKey: 3 }, shape);
        expect(next.findIndex((r) => r.id === 2)).toBeGreaterThan(next.findIndex((r) => r.id === 3));
    });

    it('moves a node into another as its last child', () => {
        const next = moveTreeRow(flat, { key: 6, position: 'inside', targetKey: 3 }, shape);
        expect(next.find((r) => r.id === 6)?.parent).toBe(3);
        const siblings = next.filter((r) => r.parent === 3).map((r) => r.id);
        expect(siblings).toEqual([4, 6]);
    });

    it('moves a node to another parent when it lands next to a row of that parent', () => {
        const next = moveTreeRow(flat, { key: 6, position: 'before', targetKey: 2 }, shape);
        expect(next.find((r) => r.id === 6)?.parent).toBe(1);
    });

    it('moves a node to the top level next to a root', () => {
        const next = moveTreeRow(flat, { key: 3, position: 'after', targetKey: 5 }, shape);
        expect(next.find((r) => r.id === 3)?.parent).toBeNull();
        expect(next.find((r) => r.id === 4)?.parent).toBe(3);
    });

    it('leaves the rows it does not change as they were and does not change the input', () => {
        const next = moveTreeRow(flat, { key: 6, position: 'inside', targetKey: 3 }, shape);
        expect(next.find((r) => r.id === 1)).toBe(flat[0]);
        expect(flat[5]?.parent).toBe(5);
    });

    it('refuses a move onto the node itself or a descendant', () => {
        const same = moveTreeRow(flat, { key: 1, position: 'inside', targetKey: 4 }, shape);
        expect(same).toEqual(flat);
        expect(moveTreeRow(flat, { key: 1, position: 'before', targetKey: 1 }, shape)).toEqual(flat);
    });

    it('ignores keys the rows do not hold', () => {
        expect(moveTreeRow(flat, { key: 99, position: 'before', targetKey: 1 }, shape)).toEqual(flat);
        expect(moveTreeRow(flat, { key: 1, position: 'before', targetKey: 99 }, shape)).toEqual(flat);
    });

    it('moves several nodes as one block, in the order of the keys', () => {
        const next = moveTreeRow(flat, { key: 2, keys: [2, 6], position: 'inside', targetKey: 4 }, shape);
        expect(next.find((r) => r.id === 2)?.parent).toBe(4);
        expect(next.find((r) => r.id === 6)?.parent).toBe(4);
        expect(next.filter((r) => r.parent === 4).map((r) => r.id)).toEqual([2, 6]);
    });

    it('a node that moves with its parent keeps that parent', () => {
        const next = moveTreeRow(flat, { key: 3, keys: [3, 4], position: 'inside', targetKey: 5 }, shape);
        expect(next.find((r) => r.id === 3)?.parent).toBe(5);
        expect(next.find((r) => r.id === 4)?.parent).toBe(3);
    });

    describe('rows with children', () => {
        const nested = [
            { id: 1, children: [{ id: 2 }, { id: 3, children: [{ id: 4 }] }] },
            { id: 5, children: [{ id: 6 }] }
        ];
        const shapeN = { childrenKey: 'children', dataKey: 'id' };
        const ids = (rows: Array<{ id: number; children?: unknown[] }>): unknown[] => rows.map((r) => (r.children ? [r.id, ids(r.children as never)] : r.id));

        it('moves a node before a sibling', () => {
            expect(ids(moveTreeRow(nested, { key: 3, position: 'before', targetKey: 2 }, shapeN))).toEqual([
                [1, [[3, [4]], 2]],
                [5, [6]]
            ]);
        });

        it('moves a node after another and out to the top level', () => {
            expect(ids(moveTreeRow(nested, { key: 3, position: 'after', targetKey: 5 }, shapeN))).toEqual([
                [1, [2]],
                [5, [6]],
                [3, [4]]
            ]);
        });

        it('moves a node into another as its last child, also one with no children', () => {
            expect(ids(moveTreeRow(nested, { key: 6, position: 'inside', targetKey: 2 }, shapeN))).toEqual([
                [
                    1,
                    [
                        [2, [6]],
                        [3, [4]]
                    ]
                ],
                [5, []]
            ]);
            expect(ids(moveTreeRow(nested, { key: 2, position: 'inside', targetKey: 6 }, shapeN))).toEqual([
                [1, [[3, [4]]]],
                [5, [[6, [2]]]]
            ]);
        });

        it('refuses a move into a descendant', () => {
            expect(moveTreeRow(nested, { key: 1, position: 'inside', targetKey: 4 }, shapeN)).toEqual(nested);
        });

        it('keeps untouched rows and does not change the input', () => {
            const next = moveTreeRow(nested, { key: 6, position: 'inside', targetKey: 2 }, shapeN);
            expect(next[0]).not.toBe(nested[0]);
            expect(nested[1]?.children?.length).toBe(1);
            const other = moveTreeRow(nested, { key: 2, position: 'after', targetKey: 3 }, shapeN);
            expect(other[1]).toBe(nested[1]);
        });

        it('moves several nodes as a block', () => {
            expect(ids(moveTreeRow(nested, { key: 2, keys: [2, 6], position: 'before', targetKey: 3 }, shapeN))).toEqual([
                [1, [2, 6, [3, [4]]]],
                [5, []]
            ]);
        });
    });
});

describe('treePlugin: other', () => {
    it('viewRows and getRowPosition number the rows of a tree', () => {
        const engine = tree({ plugins: [treePlugin({ defaultExpandedDepth: -1, parentKey: 'parent' })] });
        expect(Array.from(engine.viewRows()).length).toBe(6);
        expect(engine.getRowPosition(3)).toBe(4);
    });

    it('configure changes the keys the tree is read from', () => {
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })] });
        engine.use('tree')?.configure({ defaultExpandedDepth: -1 });
        expect(engine.getRowCount()).toBe(6);
        engine.use('tree')?.configure({ parentKey: undefined } as never);
        expect(engine.getRowCount()).toBe(6);
    });

    it('parentOf tells the key of a parent', () => {
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })] });
        expect(engine.use('tree')?.parentOf(4)).toBe(3);
        expect(engine.use('tree')?.parentOf(1)).toBeNull();
        expect(engine.use('tree')?.parentOf(99)).toBeUndefined();
    });

    it('flatRows lists the nodes open or closed', () => {
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })] });
        expect(
            engine
                .use('tree')
                ?.flatRows()
                .map((r) => [r.key, r.level])
        ).toEqual([
            [1, 1],
            [2, 2],
            [3, 2],
            [4, 3],
            [5, 1],
            [6, 2]
        ]);
    });

    it('stats counts the layouts', () => {
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })] });
        engine.getRowIndex();
        const before = engine.use('tree')?.stats().builds ?? 0;
        engine.toggleRow(0);
        engine.getRowIndex();
        expect((engine.use('tree')?.stats().builds ?? 0) - before).toBe(1);
    });

    it('the state saves the open nodes', () => {
        const engine = tree({ plugins: [treePlugin({ parentKey: 'parent' })] });
        engine.toggleRow(0);
        const saved = engine.getState(['plugins']);
        expect(saved.plugins?.['tree']).toEqual({ expanded: [1] });
        const other = tree({ plugins: [treePlugin({ parentKey: 'parent' })] });
        other.applyState(saved);
        expect(other.getRowCount()).toBe(4);
    });

    it('a grid without a tree answers the empty results', () => {
        const engine = tree();
        expect(engine.expandTo(1)).toBe(false);
        expect(engine.getRowStructure(0)).toBeNull();
    });
});
