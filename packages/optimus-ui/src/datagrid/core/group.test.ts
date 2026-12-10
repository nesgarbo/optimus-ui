import { describe, expect, it, vi } from 'vitest';
import type { DataGridEngineOptions } from '@openng/optimus-ui/types/datagrid';
import { createDataGridEngine, type DataGridEngine } from './engine';
import { DataGridSetupError } from './plugin';
import { computeGroupRuns, createGroupPanelModel, groupMetaOf, groupPlugin, moveGroupLevel, moveGroupLevelTo, removeGroupLevel } from './group';
import { groupKey, groupValueText, isDataRowId, makeRowId, rowIdKind, rowIdPayload, ROW_ID_DETAIL, ROW_ID_FOOTER, ROW_ID_GROUP, rowKindOfId } from './row-structure';
import { buildGroupTree } from './group-tree';
import { paginationPlugin } from './pagination';
import { selectionPlugin } from './selection';
import { frozenPlugin } from './frozen';
import { detailPlugin } from './detail';
import { treePlugin } from './tree';
import { pivotPlugin } from './pivot';

interface Row {
    id: number;
    category: string;
    brand: string;
    status: string;
    price: number | null;
    qty: number;
}

const CATEGORIES = ['Accessories', 'Clothing', 'Electronics'];
const BRANDS = ['Halden', 'Okura'];

/** 12 rows: category cycles of three, brand of two, price 10, 20, 30... with one empty. */
function rows(count = 12): Row[] {
    return Array.from({ length: count }, (_, i) => ({
        brand: BRANDS[i % 2] as string,
        category: CATEGORIES[i % 3] as string,
        id: i + 1,
        price: i === 4 ? null : (i + 1) * 10,
        qty: (i % 4) + 1,
        status: i % 5 === 0 ? 'Open' : 'Closed'
    }));
}

function grid(options: DataGridEngineOptions<Row> = {}, count = 12, columns: Array<Record<string, unknown>> = []): DataGridEngine {
    const engine = createDataGridEngine<Row>({ data: rows(count), dataKey: 'id', ...options });
    const defs = columns.length
        ? columns
        : [
              { field: 'category', width: 120 },
              { field: 'brand', width: 100 },
              { field: 'status', width: 80 },
              { aggregate: 'sum', dataType: 'number', field: 'price', width: 100 },
              { dataType: 'number', field: 'qty', width: 60 }
          ];
    defs.forEach((def, i) => engine.registerColumn(def as never, i));
    engine.ready();
    return engine;
}

/** What the view shows: group headers as `[label]`, footers as `{label}`, data rows as ids and panels as `~id`. */
function shape(engine: DataGridEngine): string[] {
    return Array.from({ length: engine.getRowCount() }, (_, i) => {
        const id = engine.getRowId(i);
        const kind = rowIdKind(id);
        if (kind === ROW_ID_GROUP) return `[${engine.getRowIndex().structure?.groupLabel?.(rowIdPayload(id))}]`;
        if (kind === ROW_ID_FOOTER) return `{${engine.getRowIndex().structure?.groupLabel?.(rowIdPayload(id))}}`;
        if (kind === ROW_ID_DETAIL) return `~${rowIdPayload(id)}`;
        return String(engine.getKey(i));
    });
}

describe('row ids', () => {
    it('a data row is its slot and the other kinds carry their kind in the high bits', () => {
        expect(isDataRowId(0)).toBe(true);
        expect(isDataRowId(123456)).toBe(true);
        const group = makeRowId(ROW_ID_GROUP, 7);
        expect(isDataRowId(group)).toBe(false);
        expect(rowIdKind(group)).toBe(ROW_ID_GROUP);
        expect(rowIdPayload(group)).toBe(7);
        expect(rowKindOfId(group)).toBe('group');
        expect(rowKindOfId(makeRowId(ROW_ID_FOOTER, 1))).toBe('group');
        expect(rowKindOfId(makeRowId(ROW_ID_DETAIL, 1))).toBe('detail');
        expect(rowKindOfId(5)).toBe('data');
    });

    it('every id fits a Uint32Array without changing', () => {
        for (const kind of [1, 2, 3, 4]) {
            const id = makeRowId(kind, 0x1fffffff);
            expect(new Uint32Array([id])[0]).toBe(id);
            expect(rowIdPayload(id)).toBe(0x1fffffff);
            expect(rowIdKind(id)).toBe(kind);
        }
    });

    it('values that print the same share a group key', () => {
        expect(groupValueText(1)).toBe(groupValueText('1'));
        expect(groupValueText(null)).toBe('');
        expect(groupValueText(undefined)).toBe('');
        expect(groupValueText('')).toBe('');
        expect(groupValueText(Number.NaN)).toBe('');
        expect(groupValueText(new Date('x'))).toBe('');
        expect(groupValueText(Infinity)).toBe('Infinity');
        expect(groupValueText(-Infinity)).toBe('-Infinity');
        expect(groupValueText({ a: 1 })).toBe('{"a":1}');
        expect(groupValueText(new Date(Date.UTC(2024, 0, 1)))).toBe('2024-01-01T00:00:00.000Z');
    });

    it('groupKey builds the key down to a group, outermost first', () => {
        expect(groupKey(['Electronics'])).toBe('\u0001group:["Electronics"]');
        expect(groupKey(['Electronics', 'Halden'])).toBe('\u0001group:["Electronics","Halden"]');
        expect(groupKey([1])).toBe(groupKey(['1']));
        expect(groupKey([null])).toBe('\u0001group:[""]');
    });
});

describe('buildGroupTree', () => {
    const value = (slot: number, field: string): unknown => (rows()[slot] as unknown as Record<string, unknown>)[field];

    it('makes groups in the order their first row appears', () => {
        const tree = buildGroupTree(
            Array.from({ length: 12 }, (_, i) => i),
            12,
            12,
            ['category'],
            value
        );
        expect(tree.roots.map((g) => g.value)).toEqual(['Accessories', 'Clothing', 'Electronics']);
        expect(tree.roots.map((g) => g.rows.length)).toEqual([4, 4, 4]);
        expect(tree.nodes.map((g) => g.ordinal)).toEqual([0, 1, 2]);
    });

    it('nests levels and counts every row below a group', () => {
        const tree = buildGroupTree(
            Array.from({ length: 12 }, (_, i) => i),
            12,
            12,
            ['category', 'brand'],
            value
        );
        const first = tree.roots[0];
        expect(first?.children?.map((g) => g.value)).toEqual(['Halden', 'Okura']);
        expect(first?.rows.length).toBe(4);
        expect(first?.children?.[0]?.key).toBe(groupKey(['Accessories', 'Halden']));
        expect(first?.children?.[0]?.parent).toBe(first);
        expect(tree.leafOf[0]).toBe(first?.children?.[0]?.ordinal);
    });

    it('places a row in its last level group and tells its position there', () => {
        const tree = buildGroupTree([0, 3, 6, 9], 4, 12, ['category'], value);
        expect(tree.posOf[3]).toBe(1);
        expect(tree.posOf[9]).toBe(3);
        expect(tree.dataRows).toEqual(new Uint32Array([0, 3, 6, 9]));
    });

    it('puts blank values in one group', () => {
        const data = [{ k: null }, { k: '' }, { k: undefined }, { k: Number.NaN }, { k: 'a' }];
        const tree = buildGroupTree([0, 1, 2, 3, 4], 5, 5, ['k'], (slot, field) => (data[slot] as Record<string, unknown>)[field]);
        expect(tree.roots.map((g) => g.rows.length)).toEqual([4, 1]);
    });

    it('gives Infinity and -Infinity a group each', () => {
        const data = [{ k: Infinity }, { k: -Infinity }, { k: 1 }];
        const tree = buildGroupTree([0, 1, 2], 3, 3, ['k'], (slot, field) => (data[slot] as Record<string, unknown>)[field]);
        expect(tree.roots.length).toBe(3);
    });

    it('groups objects by their JSON text and 1 with "1"', () => {
        const data = [{ k: { a: 1 } }, { k: { a: 1 } }, { k: 1 }, { k: '1' }];
        const tree = buildGroupTree([0, 1, 2, 3], 4, 4, ['k'], (slot, field) => (data[slot] as Record<string, unknown>)[field]);
        expect(tree.roots.map((g) => g.rows.length)).toEqual([2, 2]);
    });

    it('works on no rows and on no fields', () => {
        expect(buildGroupTree([], 0, 0, ['a'], () => 1).roots).toEqual([]);
        expect(buildGroupTree([0, 1], 2, 2, [], () => 1).roots).toEqual([]);
    });
});

describe('groupPlugin: the view', () => {
    it('shows the group rows only while groups are closed', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] });
        expect(shape(engine)).toEqual(['[Accessories]', '[Clothing]', '[Electronics]']);
        expect(engine.getRowCount()).toBe(3);
        expect(Array.from({ length: 3 }, (_, i) => engine.getRowKind(i))).toEqual(['group', 'group', 'group']);
    });

    it('shows the rows of an open group under its header, in the order of the data', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin({ defaultExpandedDepth: 1 })] });
        expect(shape(engine)).toEqual(['[Accessories]', '1', '4', '7', '10', '[Clothing]', '2', '5', '8', '11', '[Electronics]', '3', '6', '9', '12']);
    });

    it('defaultExpandedDepth 0 opens nothing, 1 the first level and -1 every level', () => {
        const by = ['category', 'brand'];
        expect(shape(grid({ groupRowsBy: by, plugins: [groupPlugin()] })).length).toBe(3);
        expect(shape(grid({ groupRowsBy: by, plugins: [groupPlugin({ defaultExpandedDepth: 1 })] })).length).toBe(9);
        expect(shape(grid({ groupRowsBy: by, plugins: [groupPlugin({ defaultExpandedDepth: -1 })] })).length).toBe(3 + 6 + 12);
        expect(shape(grid({ groupRowsBy: by, plugins: [groupPlugin({ defaultExpandedDepth: 2 })] })).length).toBe(3 + 6 + 12);
    });

    it('takes the fields from the factory option `by`', () => {
        const engine = grid({ plugins: [groupPlugin({ by: ['category'] })] });
        expect(engine.getRowCount()).toBe(3);
        expect(engine.use('group')?.getGroupBy()).toEqual(['category']);
    });

    it('the root input wins over the factory', () => {
        const engine = grid({ groupRowsBy: ['brand'], plugins: [groupPlugin({ by: ['category'] })] });
        expect(engine.use('group')?.getGroupBy()).toEqual(['brand']);
        expect(engine.getRowCount()).toBe(2);
    });

    it('an empty list removes the grouping', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] });
        engine.setOptions({ groupRowsBy: [] });
        expect(engine.getRowCount()).toBe(12);
        expect(shape(engine)[0]).toBe('1');
        expect(engine.getRowIndex().structure).toBeUndefined();
    });

    it('regroups when the fields change and keeps the groups that are still there open', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] });
        engine.use('group')?.setExpandedKeys([groupKey(['Clothing'])]);
        expect(engine.getRowCount()).toBe(3 + 4);
        engine.setGroupBy(['category', 'brand']);
        expect(shape(engine)).toEqual(['[Accessories]', '[Clothing]', '[Okura]', '[Halden]', '[Electronics]']);
        expect(engine.getRowIndex().depths).toEqual(new Uint8Array([0, 0, 1, 1, 0]));
    });

    it('drops a field that is listed twice and a name that is not text', () => {
        const engine = grid({ plugins: [groupPlugin()] });
        engine.use('group')?.setGroupBy(['category', 'category', '' as string]);
        expect(engine.use('group')?.getGroupBy()).toEqual(['category']);
    });

    it('a field no row has makes one blank group', () => {
        const engine = grid({ groupRowsBy: ['nothing'], plugins: [groupPlugin()] });
        expect(engine.getRowCount()).toBe(1);
        expect(engine.groupInfo(0)).toMatchObject({ count: 12, key: groupKey(['']) });
    });

    it('an empty grid has no group rows', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] }, 0);
        expect(engine.getRowCount()).toBe(0);
        expect(engine.getDataRowCount()).toBe(0);
    });

    it('groups with several levels lay rows out depth first with their depths', () => {
        const engine = grid({ groupRowsBy: ['category', 'brand'], plugins: [groupPlugin({ defaultExpandedDepth: -1 })] });
        expect(engine.getRowIndex().depths?.slice(0, 7)).toEqual(new Uint8Array([0, 1, 2, 2, 1, 2, 2]));
        expect(shape(engine).slice(0, 4)).toEqual(['[Accessories]', '[Halden]', '1', '7']);
    });
});

describe('groupPlugin: structure of the rows', () => {
    const open = (extra: DataGridEngineOptions<Row> = {}) => grid({ groupRowsBy: ['category', 'brand'], plugins: [groupPlugin({ defaultExpandedDepth: -1 })], ...extra });

    it('a group header reports its level, its place and whether it is open', () => {
        const engine = open();
        expect(engine.getRowStructure(0)).toEqual({ expanded: true, kind: 'group', level: 1, posInSet: 1, setSize: 3 });
        expect(engine.getRowStructure(1)).toEqual({ expanded: true, kind: 'group', level: 2, posInSet: 1, setSize: 2 });
    });

    it('a data row reports one more level than the deepest group, its place in the group and how many rows the group has', () => {
        const engine = open();
        expect(engine.getRowStructure(2)).toEqual({ expanded: null, kind: 'data', level: 3, posInSet: 1, setSize: 2 });
        expect(engine.getRowStructure(3)).toEqual({ expanded: null, kind: 'data', level: 3, posInSet: 2, setSize: 2 });
    });

    it('a closed group reports expanded false', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] });
        expect(engine.getRowStructure(0)?.expanded).toBe(false);
        expect(engine.nodeExpanded(0)).toBe(false);
    });

    it('nodeExpanded is null for a data row', () => {
        const engine = open();
        expect(engine.nodeExpanded(2)).toBeNull();
        expect(engine.nodeExpanded(0)).toBe(true);
    });

    it('a flat grid has no structure', () => {
        const engine = grid();
        expect(engine.getRowStructure(0)).toBeNull();
        expect(engine.getParentRow(3)).toBe(-1);
    });

    it('getParentRow finds the header of a row and of an inner group', () => {
        const engine = open();
        expect(engine.getParentRow(2)).toBe(1);
        expect(engine.getParentRow(1)).toBe(0);
        expect(engine.getParentRow(0)).toBe(-1);
        expect(engine.getParentRow(4)).toBe(0);
        expect(engine.getParentRow(5)).toBe(4);
    });

    it('getRowId holds the slot of a data row', () => {
        const engine = open();
        expect(engine.getRowId(2)).toBe(0);
        expect(isDataRowId(engine.getRowId(2))).toBe(true);
        expect(isDataRowId(engine.getRowId(0))).toBe(false);
        expect(engine.getRowId(-1)).toBe(-1);
    });

    it('getSourceRow is -1 for a group row', () => {
        const engine = open();
        expect(engine.getSourceRow(0)).toBe(-1);
        expect(engine.getSourceRow(2)).toBe(0);
    });

    it('a group row answers its group key, its value in the field it groups by and no item', () => {
        const engine = open();
        expect(engine.getKey(0)).toBe(groupKey(['Accessories']));
        expect(engine.getKey(1)).toBe(groupKey(['Accessories', 'Halden']));
        expect(engine.getItem(0)).toBeUndefined();
        expect(engine.getValue(0, 'category')).toBe('Accessories');
        expect(engine.getFormatted(0, 'category')).toBe('Accessories');
        expect(engine.getValue(0, 'brand')).toBeUndefined();
    });

    it('finds a group row by its key', () => {
        const engine = open();
        expect(engine.getViewIndexOfKey(groupKey(['Accessories', 'Okura']))).toBe(4);
        expect(engine.getViewIndexOfKey('\u0001group:["nothing"]')).toBe(-1);
        expect(engine.getViewIndexOfKey(7)).toBe(engine.getViewIndexOfRow(6));
    });

    it('getDataRowCount counts every data row whether or not a group is open', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] });
        expect(engine.getRowCount()).toBe(3);
        expect(engine.getDataRowCount()).toBe(12);
    });

    it('viewRows leaves the group rows out', () => {
        const engine = open();
        const found = Array.from(engine.viewRows<Row>());
        expect(found.length).toBe(12);
        expect(found[0]?.index).toBe(2);
        expect(found[0]?.item?.id).toBe(1);
    });

    it('getRowPosition numbers the data rows only', () => {
        const engine = open();
        expect(engine.getRowPosition(0)).toBeNull();
        expect(engine.getRowPosition(2)).toBe(1);
        expect(engine.getRowPosition(3)).toBe(2);
        expect(engine.getRowPosition(5)).toBe(3);
        expect(engine.getRowPosition(6)).toBe(4);
    });

    it('a group row has the plain row height', () => {
        const engine = open({ rowHeight: 40 });
        expect(engine.getRowLayout().totalHeight).toBe(engine.getRowCount() * 40);
    });
});

describe('groupPlugin: opening and closing', () => {
    it('toggleRow opens and closes the group at a view index', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] });
        expect(engine.toggleRow(0)).toBe(true);
        expect(engine.getRowCount()).toBe(3 + 4);
        expect(engine.toggleRow(0)).toBe(true);
        expect(engine.getRowCount()).toBe(3);
    });

    it('toggleRow on a data row of a grid with no detail changes nothing', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin({ defaultExpandedDepth: 1 })] });
        expect(engine.toggleRow(1)).toBe(false);
    });

    it('setRowExpanded says whether anything changed', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] });
        expect(engine.setRowExpanded(0, false)).toBe(false);
        expect(engine.setRowExpanded(0, true)).toBe(true);
        expect(engine.setRowExpanded(0, true)).toBe(false);
    });

    it('expandAllRows and collapseAllRows open and close every group', () => {
        const engine = grid({ groupRowsBy: ['category', 'brand'], plugins: [groupPlugin()] });
        engine.expandAllRows();
        expect(engine.getRowCount()).toBe(3 + 6 + 12);
        engine.collapseAllRows();
        expect(engine.getRowCount()).toBe(3);
    });

    it('opens the keys that are set and reports them', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] });
        const keys = [groupKey(['Electronics'])];
        engine.setOptions({ expandedGroups: keys });
        expect(shape(engine)).toEqual(['[Accessories]', '[Clothing]', '[Electronics]', '3', '6', '9', '12']);
        expect(engine.use('group')?.getExpandedKeys()).toEqual(keys);
    });

    it('starts from the keys the root was made with', () => {
        const engine = grid({ expandedGroups: [groupKey(['Clothing'])], groupRowsBy: ['category'], plugins: [groupPlugin()] });
        expect(engine.getRowCount()).toBe(3 + 4);
    });

    it('lists the groups that are open by default before anything was written', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin({ defaultExpandedDepth: 1 })] });
        expect(engine.use('group')?.getExpandedKeys()).toEqual([groupKey(['Accessories']), groupKey(['Clothing']), groupKey(['Electronics'])]);
    });

    it('the first change turns the default depth into the list of keys', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin({ defaultExpandedDepth: 1 })] });
        engine.toggleRow(0);
        expect(engine.use('group')?.getExpandedKeys()).toEqual([groupKey(['Clothing']), groupKey(['Electronics'])]);
    });

    it('emits expandedGroupsChange with the keys when a group opens', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] });
        const heard = vi.fn();
        engine.events.on('expandedGroupsChange', heard);
        engine.toggleRow(1);
        expect(heard).toHaveBeenCalledWith([groupKey(['Clothing'])]);
        engine.collapseAllRows();
        expect(heard).toHaveBeenLastCalledWith([]);
    });

    it('does not emit when the keys are the same', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] });
        engine.use('group')?.setExpandedKeys([groupKey(['Clothing'])]);
        const heard = vi.fn();
        engine.events.on('expandedGroupsChange', heard);
        engine.use('group')?.setExpandedKeys([groupKey(['Clothing'])]);
        expect(heard).not.toHaveBeenCalled();
    });

    it('keeps an open group open when the data is replaced', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] });
        engine.toggleRow(0);
        engine.setData(rows(6));
        expect(shape(engine)).toEqual(['[Accessories]', '1', '4', '[Clothing]', '[Electronics]']);
    });

    it('expandTo opens the groups that hold a row', () => {
        const engine = grid({ groupRowsBy: ['category', 'brand'], plugins: [groupPlugin()] });
        expect(engine.use('group')?.expandTo(6)).toBe(true);
        expect(shape(engine).includes('6')).toBe(true);
        expect(engine.use('group')?.expandTo(999)).toBe(false);
    });

    it('announces a row that opened when asked to', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] });
        engine.drainAnnouncements();
        engine.toggleRow(0, undefined, true);
        // An open group says how many rows it holds, as the original does.
        expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['Accessories expanded, 4 rows']);
        engine.toggleRow(0, undefined, true);
        expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['Accessories collapsed']);
    });

    it('is silent without the announce flag', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] });
        engine.drainAnnouncements();
        engine.toggleRow(0);
        expect(engine.drainAnnouncements()).toEqual([]);
    });

    it('describe and groupInfo report the key, the field, the value, the level, the count and whether it is open', () => {
        const engine = grid({ groupRowsBy: ['category', 'brand'], plugins: [groupPlugin()] });
        engine.toggleRow(0);
        expect(engine.groupInfo(0)).toEqual({ count: 4, expanded: true, field: 'category', key: groupKey(['Accessories']), level: 1, value: 'Accessories' });
        expect(engine.groupInfo(1)).toEqual({ count: 2, expanded: false, field: 'brand', key: groupKey(['Accessories', 'Halden']), level: 2, value: 'Halden' });
        expect(engine.groupInfo(99)).toBeNull();
    });

    it('groupInfo is null for a data row', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin({ defaultExpandedDepth: 1 })] });
        expect(engine.groupInfo(1)).toBeNull();
    });

    it('the commands group.by, group.expandAll and group.collapseAll run', () => {
        const engine = grid({ plugins: [groupPlugin()] });
        expect(engine.executeCommand('group.by', { fields: ['category'] })).toBe(true);
        expect(engine.getRowCount()).toBe(3);
        expect(engine.executeCommand('group.expandAll')).toBe(true);
        expect(engine.getRowCount()).toBe(15);
        expect(engine.executeCommand('group.collapseAll')).toBe(true);
        expect(engine.getRowCount()).toBe(3);
        expect(engine.executeCommand('group.by', { fields: 'category' })).toBe(false);
    });

    it('setGroupBy reports the new fields', () => {
        const engine = grid({ plugins: [groupPlugin()] });
        const heard = vi.fn();
        engine.events.on('groupRowsByChange', heard);
        expect(engine.setGroupBy(['brand'])).toBe(true);
        expect(heard).toHaveBeenCalledWith(['brand']);
        engine.setGroupBy(['brand']);
        expect(heard).toHaveBeenCalledTimes(1);
    });

    it('setGroupBy without the plugin logs once and says false', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const engine = grid();
        expect(engine.setGroupBy(['category'])).toBe(false);
        expect(engine.setGroupBy(['category'])).toBe(false);
        expect(spy).toHaveBeenCalledTimes(1);
        expect(String(spy.mock.calls[0]?.[0])).toContain('groupPlugin()');
    });

    it('configure changes the default depth and the footers', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] });
        engine.use('group')?.configure({ defaultExpandedDepth: 1 });
        expect(engine.getRowCount()).toBe(15);
        engine.use('group')?.configure({ footers: true });
        expect(engine.getRowCount()).toBe(18);
    });
});

describe('groupPlugin: sort and filter', () => {
    it('sorts the rows inside every group', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin({ defaultExpandedDepth: 1 })], sort: [{ field: 'price', order: -1 }] });
        // The groups come in the order their first row has in the sorted rows: the dearest row is in Electronics.
        expect(shape(engine).slice(0, 5)).toEqual(['[Electronics]', '12', '9', '6', '3']);
    });

    it('a sort on the grouped field orders the groups', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()], sort: [{ field: 'category', order: -1 }] });
        expect(shape(engine)).toEqual(['[Electronics]', '[Clothing]', '[Accessories]']);
    });

    it('a filter removes the groups it empties and the counts follow', () => {
        const engine = grid({ filters: { category: { matchMode: 'equals', value: 'Clothing' } }, groupRowsBy: ['category'], plugins: [groupPlugin()] });
        expect(shape(engine)).toEqual(['[Clothing]']);
        expect(engine.groupInfo(0)?.count).toBe(4);
    });

    it('the global filter narrows the rows of a group', () => {
        const engine = grid({ globalFilter: 'Okura', globalFilterFields: ['brand'], groupRowsBy: ['category'], plugins: [groupPlugin({ defaultExpandedDepth: 1 })] });
        expect(engine.groupInfo(0)?.count).toBe(2);
    });

    it('keeps the order of the data inside a group when nothing is sorted', () => {
        const engine = grid({ groupRowsBy: ['brand'], plugins: [groupPlugin({ defaultExpandedDepth: 1 })] });
        expect(shape(engine).slice(0, 4)).toEqual(['[Halden]', '1', '3', '5']);
    });

    it('lays out again after a new sort without making the groups again', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin({ defaultExpandedDepth: 1 })] });
        const before = engine.use('group')?.stats().builds ?? 0;
        engine.setSort([{ field: 'price', order: -1 }]);
        engine.getRowIndex();
        expect((engine.use('group')?.stats().builds ?? 0) - before).toBe(1);
        engine.toggleRow(0);
        engine.getRowIndex();
        expect((engine.use('group')?.stats().builds ?? 0) - before).toBe(1);
    });
});

describe('groupPlugin: aggregates', () => {
    const agg = (extra: DataGridEngineOptions<Row> = {}) =>
        grid({ groupRowsBy: ['category'], plugins: [groupPlugin(extra.groupRowsBy ? undefined : undefined)], ...extra }, 12, [
            { field: 'category' },
            { aggregate: 'sum', dataType: 'number', field: 'price' },
            { aggregate: 'avg', dataType: 'number', field: 'qty' }
        ]);

    it('sums, averages and reads them back by field', () => {
        const engine = agg();
        expect(engine.groupAggregates(0)).toEqual({ price: 10 + 40 + 70 + 100, qty: (1 + 4 + 3 + 2) / 4 });
        expect(engine.use('group')?.aggregate(1, 'price')).toBe(20 + 80 + 110);
    });

    it('skips empty values: a null price is left out of the sum', () => {
        const engine = agg();
        // Row 5 (price null) is in Clothing... rows 2,5,8,11 hold prices 20, null, 80, 110.
        expect(engine.groupAggregates(1)['price']).toBe(20 + 80 + 110);
    });

    it('min, max, count, first and last', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin({ aggregations: { price: 'min' } })] }, 12, [{ field: 'category' }, { dataType: 'number', field: 'price' }]);
        expect(engine.groupAggregates(0)['price']).toBe(10);
        engine.use('group')?.configure({ aggregations: { price: 'max' } });
        expect(engine.groupAggregates(0)['price']).toBe(100);
        engine.use('group')?.configure({ aggregations: { price: 'count' } });
        expect(engine.groupAggregates(1)['price']).toBe(3);
        engine.use('group')?.configure({ aggregations: { price: 'first' } });
        expect(engine.groupAggregates(1)['price']).toBe(20);
        engine.use('group')?.configure({ aggregations: { price: 'last' } });
        expect(engine.groupAggregates(1)['price']).toBe(110);
    });

    it('a function gets the values of the group in view order and the context', () => {
        const seen: unknown[][] = [];
        const engine = grid(
            {
                groupRowsBy: ['category'],
                plugins: [
                    groupPlugin({
                        aggregations: {
                            price: (values, context) => {
                                seen.push([...values]);
                                const qty = context.valuesOf('qty') as number[];
                                return (values as number[]).reduce((sum, p, i) => sum + p * (qty[i] as number), 0) + context.field.length;
                            }
                        }
                    })
                ]
            },
            12,
            [{ field: 'category' }, { dataType: 'number', field: 'price' }, { dataType: 'number', field: 'qty' }]
        );
        expect(engine.groupAggregates(0)['price']).toBe(10 * 1 + 40 * 4 + 70 * 3 + 100 * 2 + 5);
        expect(seen[0]).toEqual([10, 40, 70, 100]);
    });

    it('a group of empty values has a blank cell and a count of 0', () => {
        const data = [{ id: 1, category: 'a', price: null }];
        const engine = createDataGridEngine({ data, dataKey: 'id', groupRowsBy: ['category'], plugins: [groupPlugin({ aggregations: { price: 'sum' } })] });
        engine.registerColumn({ dataType: 'number', field: 'price' } as never, 0);
        expect(engine.groupAggregates(0)['price']).toBeUndefined();
        engine.use('group')?.configure({ aggregations: { price: 'count' } });
        expect(engine.groupAggregates(0)['price']).toBe(0);
    });

    it('an outer group shows the aggregate of everything under it', () => {
        const engine = grid({ groupRowsBy: ['category', 'brand'], plugins: [groupPlugin({ defaultExpandedDepth: 1 })] });
        const outer = engine.groupAggregates(0)['price'] as number;
        expect(outer).toBe(10 + 40 + 70 + 100);
        // Accessories: Halden rows 1, 7 (slot 0, 6), Okura rows 4, 10.
        expect(engine.groupAggregates(1)['price']).toBe(10 + 70);
        expect(engine.groupAggregates(2)['price']).toBe(40 + 100);
    });

    it('formats the aggregate of a group row as an aggregate', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] }, 12, [{ field: 'category' }, { aggregate: 'sum', dataType: 'number', field: 'price', format: { maximumFractionDigits: 1, style: 'decimal' } }]);
        expect(engine.getValue(0, 'price')).toBe(220);
        expect(engine.getFormatted(0, 'price')).toBe('220');
    });

    it('the aggregations option serves fields whose column names none', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin({ aggregations: { qty: 'sum' } })] });
        expect([...(engine.use('group')?.aggregatedFields() ?? [])].sort()).toEqual(['price', 'qty']);
        expect(engine.use('group')?.aggregationOf('qty')).toBe('sum');
        expect(engine.groupAggregates(0)['qty']).toBe(10);
    });

    it('aggregatedFields lists the fields that have an aggregate', () => {
        const engine = agg();
        expect(engine.use('group')?.aggregatedFields()).toEqual(['price', 'qty']);
    });

    it('total is the aggregate over every row of the view, groups open or not', () => {
        const engine = agg();
        expect(engine.use('group')?.total('price')).toBe(730);
        expect(engine.total('price')).toBe(engine.use('group')?.total('price'));
        expect(engine.use('group')?.totals()).toMatchObject({ price: 730 });
    });

    it('total follows the filters', () => {
        const engine = grid({ filters: { category: { matchMode: 'equals', value: 'Clothing' } }, groupRowsBy: ['category'], plugins: [groupPlugin()] });
        expect(engine.total('price')).toBe(20 + 80 + 110);
    });

    it('a footer total of nothing is 0', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin({ defaultExpandedDepth: 1, footers: true })] });
        const footer = shape(engine).findIndex((s) => s === '{Accessories}');
        expect(engine.use('group')?.footerAggregates(footer)['price']).toBe(10 + 40 + 70 + 100);
    });

    it('aggregates of a row that is no group are empty', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin({ defaultExpandedDepth: 1 })] });
        expect(engine.groupAggregates(1)).toEqual({});
        expect(engine.use('group')?.aggregates(1)).toEqual({});
    });
});

describe('groupPlugin: footers', () => {
    const footed = (extra: DataGridEngineOptions<Row> = {}) => grid({ groupRowsBy: ['category'], plugins: [groupPlugin({ defaultExpandedDepth: 1, footers: true })], ...extra });

    it('ends every open group with a footer row', () => {
        const engine = footed();
        expect(shape(engine)).toEqual(['[Accessories]', '1', '4', '7', '10', '{Accessories}', '[Clothing]', '2', '5', '8', '11', '{Clothing}', '[Electronics]', '3', '6', '9', '12', '{Electronics}']);
    });

    it('a closed group has no footer', () => {
        const engine = footed();
        engine.toggleRow(0);
        expect(shape(engine)[1]).toBe('[Clothing]');
    });

    it('a footer is a group row that is not a header', () => {
        const engine = footed();
        expect(engine.getRowKind(5)).toBe('group');
        expect(engine.use('group')?.isFooter(5)).toBe(true);
        expect(engine.use('group')?.isFooter(0)).toBe(false);
        expect(engine.groupInfo(5)).toBeNull();
        expect(engine.use('group')?.describeFooter(5)).toMatchObject({ count: 4, field: 'category', value: 'Accessories' });
    });

    it('a footer cannot be toggled and does not move the rows of its group', () => {
        const engine = footed();
        expect(engine.toggleRow(5)).toBe(false);
        expect(engine.getRowCount()).toBe(18);
    });

    it('a footer key is its group key and a footer mark', () => {
        const engine = footed();
        expect(engine.getKey(5)).toBe(`${groupKey(['Accessories'])}\u0001footer`);
        expect(engine.getViewIndexOfKey(`${groupKey(['Accessories'])}\u0001footer`)).toBe(5);
    });

    it('nested groups end with their own footers, the inner one first', () => {
        const engine = grid({ groupRowsBy: ['category', 'brand'], plugins: [groupPlugin({ defaultExpandedDepth: -1, footers: true })] });
        const s = shape(engine);
        expect(s.slice(0, 10)).toEqual(['[Accessories]', '[Halden]', '1', '7', '{Halden}', '[Okura]', '4', '10', '{Okura}', '{Accessories}']);
    });

    it('the footer is not data: it counts in the view and not in the data rows', () => {
        const engine = footed();
        expect(engine.getRowCount()).toBe(18);
        expect(engine.getDataRowCount()).toBe(12);
    });

    it('a footer shows the label of its group and the aggregates', () => {
        const engine = footed();
        expect(engine.getValue(5, 'price')).toBe(220);
        expect(engine.getFormatted(5, 'price')).toBe('220');
        expect(engine.groupAggregates(5)['price']).toBe(220);
    });

    it('the footers option can be set after the grid is made', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin({ defaultExpandedDepth: 1 })] });
        expect(engine.getRowCount()).toBe(15);
        engine.use('group')?.configure({ footers: true });
        expect(engine.getRowCount()).toBe(18);
        expect(engine.use('group')?.footers()).toBe(true);
    });
});

describe('groupPlugin: sticky groups', () => {
    const sticky = () => grid({ groupRowsBy: ['category', 'brand'], plugins: [groupPlugin({ defaultExpandedDepth: -1 })], stickyGroupRows: true });

    it('lists the headers of the row at the top, outermost first', () => {
        const engine = sticky();
        const groups = engine.getStickyGroups(2);
        expect(groups.map((g) => g.viewIndex)).toEqual([0, 1]);
        expect(groups.map((g) => g.level)).toEqual([1, 2]);
    });

    it('says where the next group pushes each one out', () => {
        const engine = sticky();
        const groups = engine.getStickyGroups(2);
        expect(groups[1]?.endsAt).toBe(4);
        expect(groups[0]?.endsAt).toBe(7);
    });

    it('a header at the top is held by the groups above it only', () => {
        const engine = sticky();
        expect(engine.getStickyGroups(1).map((g) => g.viewIndex)).toEqual([0]);
        expect(engine.getStickyGroups(0)).toEqual([]);
    });

    it('is empty without stickyGroupRows', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin({ defaultExpandedDepth: 1 })] });
        expect(engine.getStickyGroups(2)).toEqual([]);
        expect(engine.use('group')?.stickyGroups(2).length).toBe(1);
    });

    it('does not work while rows are frozen at the top', () => {
        const engine = grid({ frozenValue: [rows()[0] as Row], groupRowsBy: ['category'], plugins: [frozenPlugin(), groupPlugin({ defaultExpandedDepth: 1 })], stickyGroupRows: true });
        expect(engine.frozenRowCount()).toBe(1);
        expect(engine.getStickyGroups(3)).toEqual([]);
    });

    it('a row out of range holds nothing', () => {
        expect(sticky().getStickyGroups(99)).toEqual([]);
    });
});

describe('groupMeta: groupRowsBy without group rows', () => {
    const sorted = () => grid({ groupRowsBy: ['category'], sort: [{ field: 'category', order: 1 }] });

    it('describes the run of neighbouring rows that share the value', () => {
        const engine = sorted();
        expect(engine.getGroupMeta(0)).toEqual({ groupCount: 4, groupIndex: 0, groupValue: 'Accessories', isGroupEnd: false, isGroupStart: true });
        expect(engine.getGroupMeta(3)).toMatchObject({ groupCount: 4, isGroupEnd: true, isGroupStart: false });
        expect(engine.getGroupMeta(4)).toMatchObject({ groupIndex: 1, groupValue: 'Clothing', isGroupStart: true });
    });

    it('adds no group rows', () => {
        expect(sorted().getRowCount()).toBe(12);
        expect(sorted().getRowKind(0)).toBe('data');
    });

    it('a run breaks when other rows come between equal values', () => {
        const engine = grid({ groupRowsBy: ['category'] });
        expect(engine.getGroupMeta(0)).toMatchObject({ groupCount: 1, isGroupEnd: true, isGroupStart: true });
        expect(engine.getGroupMeta(3)).toMatchObject({ groupIndex: 3 });
    });

    it('is null without groupRowsBy', () => {
        expect(grid().getGroupMeta(0)).toBeNull();
    });

    it('is null for a row that is no data row', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] });
        expect(engine.getGroupMeta(0)).toBeNull();
    });

    it('follows the group plugin: rows of an open group form one run', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin({ defaultExpandedDepth: 1 })] });
        expect(engine.getGroupMeta(1)).toMatchObject({ groupCount: 4, groupValue: 'Accessories', isGroupStart: true });
        expect(engine.getGroupMeta(4)).toMatchObject({ isGroupEnd: true });
        expect(engine.getGroupMeta(6)).toMatchObject({ groupValue: 'Clothing', groupIndex: 1 });
    });

    it('runs are computed by a pure function over an index', () => {
        const engine = sorted();
        const table = computeGroupRuns(engine.getRowIndex(), 'category', (slot, field) => engine.getValueOfRow(slot, field));
        expect(table.count).toEqual([4, 4, 4]);
        expect(table.first).toEqual([0, 4, 8]);
        expect(groupMetaOf(table, 5)).toMatchObject({ groupIndex: 1 });
        expect(groupMetaOf(table, 99)).toBeNull();
    });

    it('blank values form a run of their own', () => {
        const engine = createDataGridEngine({
            data: [
                { id: 1, k: null },
                { id: 2, k: '' },
                { id: 3, k: 'a' }
            ],
            dataKey: 'id',
            groupRowsBy: ['k']
        });
        expect(engine.getGroupMeta(0)).toMatchObject({ groupCount: 2 });
    });

    it('is made again when the sort changes', () => {
        const engine = grid({ groupRowsBy: ['category'] });
        expect(engine.getGroupMeta(0)?.groupCount).toBe(1);
        engine.setSort([{ field: 'category', order: 1 }]);
        expect(engine.getGroupMeta(0)?.groupCount).toBe(4);
    });
});

describe('groupPlugin: selection of groups', () => {
    const selectable = (extra: DataGridEngineOptions<Row> = {}, groupSelects = true) =>
        grid({ groupRowsBy: ['category'], plugins: [selectionPlugin({ groupSelectsChildren: groupSelects }), groupPlugin({ defaultExpandedDepth: 1 })], selectionMode: 'multiple', ...extra });

    it('a group header reports none, some or all of its rows', () => {
        const engine = selectable();
        const api = engine.use('selection');
        expect(api?.getGroupState(0)).toBe('none');
        engine.setSelection({ all: false, keys: new Set([1]), ranges: [] });
        expect(api?.getGroupState(0)).toBe('some');
        engine.setSelection({ all: false, keys: new Set([1, 4, 7, 10]), ranges: [] });
        expect(api?.getGroupState(0)).toBe('all');
    });

    it('selectGroup selects every row below the group and toggleGroup clears them again', () => {
        const engine = selectable();
        const api = engine.use('selection');
        expect(api?.selectsGroups()).toBe(true);
        expect(api?.selectGroup(0, true)).toBe(true);
        expect(engine.getSelection().keys).toEqual(new Set([1, 4, 7, 10]));
        expect(api?.toggleGroup(0)).toBe(true);
        expect(engine.getSelection().keys.size).toBe(0);
        expect(api?.toggleGroup(0)).toBe(true);
        expect(engine.getSelection().keys.size).toBe(4);
    });

    it('selects the rows of a closed group too', () => {
        const engine = selectable();
        engine.toggleRow(0);
        engine.use('selection')?.selectGroup(0, true);
        expect(engine.getSelection().keys).toEqual(new Set([1, 4, 7, 10]));
    });

    it('an outer header selects every row below it and an inner one reads its own rows', () => {
        const engine = grid({
            groupRowsBy: ['category', 'brand'],
            plugins: [selectionPlugin({ groupSelectsChildren: true }), groupPlugin({ defaultExpandedDepth: -1 })],
            selectionMode: 'multiple'
        });
        const api = engine.use('selection');
        api?.selectGroup(1, true);
        expect(engine.getSelection().keys).toEqual(new Set([1, 7]));
        expect(api?.getGroupState(0)).toBe('some');
        expect(api?.getGroupState(1)).toBe('all');
        api?.selectGroup(0, true);
        expect(engine.getSelection().keys.size).toBe(4);
    });

    it('skips the rows rowSelectable refuses', () => {
        const engine = selectable({ rowSelectable: ({ data }) => (data as Row).id !== 4 });
        engine.use('selection')?.selectGroup(0, true);
        expect(engine.getSelection().keys).toEqual(new Set([1, 7, 10]));
        expect(engine.use('selection')?.getGroupState(0)).toBe('all');
    });

    it('does nothing without the option', () => {
        const engine = selectable({}, false);
        const api = engine.use('selection');
        expect(api?.selectsGroups()).toBe(false);
        expect(api?.selectGroup(0, true)).toBe(false);
        expect(api?.toggleGroup(0)).toBe(false);
        expect(api?.getGroupState(0)).toBe('none');
    });

    it('does nothing for a row that is no group', () => {
        const engine = selectable();
        expect(engine.use('selection')?.selectGroup(1, true)).toBe(false);
        expect(engine.use('selection')?.getGroupState(1)).toBe('none');
    });

    it('works with a select all', () => {
        const engine = selectable();
        engine.setSelection({ all: true, keys: new Set([1]), ranges: [] });
        expect(engine.use('selection')?.getGroupState(0)).toBe('some');
        engine.use('selection')?.selectGroup(0, true);
        expect(engine.use('selection')?.getGroupState(0)).toBe('all');
    });

    it('Space on a header selects its group, and the click on a group row never selects the group key', () => {
        const engine = selectable();
        engine.focusCell(groupKey(['Accessories']), 'category');
        const result = engine.handleKey({ altKey: false, ctrlKey: false, key: ' ', metaKey: false, shiftKey: false });
        expect(result.handled).toBe(true);
        expect(engine.getSelection().keys).toEqual(new Set([1, 4, 7, 10]));
    });

    it('a footer has no selection of its own', () => {
        const engine = grid({
            groupRowsBy: ['category'],
            plugins: [selectionPlugin({ groupSelectsChildren: true }), groupPlugin({ defaultExpandedDepth: 1, footers: true })],
            selectionMode: 'multiple'
        });
        expect(engine.use('selection')?.getGroupState(5)).toBe('none');
        expect(engine.use('selection')?.selectGroup(5, true)).toBe(false);
    });
});

describe('groupPlugin: other plugins', () => {
    it('pages cut through group rows', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin({ defaultExpandedDepth: 1 }), paginationPlugin({ paginator: true, rows: 6 })] });
        expect(engine.getRowCount()).toBe(6);
        expect(shape(engine)).toEqual(['[Accessories]', '1', '4', '7', '10', '[Clothing]']);
        engine.setPage(1);
        expect(shape(engine)).toEqual(['2', '5', '8', '11', '[Electronics]', '3']);
        expect(engine.getRowStructure(0)).toMatchObject({ kind: 'data', level: 2 });
        expect(engine.use('pagination')?.getState().totalRecords).toBe(15);
    });

    it('opening a group does not change the page number', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin(), paginationPlugin({ paginator: true, rows: 2 })] });
        engine.setPage(1);
        engine.toggleRow(0);
        expect(engine.use('pagination')?.getState().page).toBe(1);
    });

    it('frozen rows stay among the rows of their group and show above the view', () => {
        const engine = grid({ frozenValue: [rows()[4] as Row], groupRowsBy: ['category'], plugins: [frozenPlugin(), groupPlugin({ defaultExpandedDepth: 1 })] });
        const s = shape(engine);
        expect(s[0]).toBe('5');
        expect(s.filter((k) => k === '5').length).toBe(2);
        expect(engine.frozenRowCount()).toBe(1);
        expect(engine.getRowStructure(0)).toBeNull();
        expect(engine.getRowStructure(1)).toMatchObject({ kind: 'group', level: 1 });
    });

    it('frozen rows stay above even when their group is closed', () => {
        const engine = grid({ frozenBottomValue: [rows()[4] as Row], groupRowsBy: ['category'], plugins: [frozenPlugin(), groupPlugin()] });
        expect(shape(engine)).toEqual(['[Accessories]', '[Clothing]', '[Electronics]', '5']);
    });

    it('detail panels open under their row and a closed group hides them', () => {
        const engine = grid({ expandedRows: [1], groupRowsBy: ['category'], plugins: [groupPlugin({ defaultExpandedDepth: 1 }), detailPlugin()] });
        expect(shape(engine).slice(0, 4)).toEqual(['[Accessories]', '1', '~0', '4']);
        engine.toggleRow(0);
        expect(shape(engine)[1]).toBe('[Clothing]');
        engine.toggleRow(0);
        expect(shape(engine).slice(0, 3)).toEqual(['[Accessories]', '1', '~0']);
        expect(engine.getDetailRows()).toEqual([2]);
    });

    it('a group and a tree cannot be used together', () => {
        expect(() => grid({ plugins: [groupPlugin(), treePlugin({ parentKey: 'id' })] })).toThrow(DataGridSetupError);
    });

    it('detail cannot go with a group on a server', () => {
        expect(() => createDataGridEngine({ dataMode: 'server', plugins: [groupPlugin(), detailPlugin()] })).toThrow(DataGridSetupError);
    });

    it('pivot mode pauses the grouping and restores it afterwards', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin(), pivotPlugin({ rows: ['brand'], values: [{ aggregation: 'sum', field: 'price' }] })] });
        expect(engine.getRowCount()).toBe(3);
        engine.use('pivot')?.setActive(true);
        expect(engine.getRowCount()).toBe(2);
        expect(engine.use('group')?.isPaused()).toBe(true);
        engine.use('pivot')?.setActive(false);
        expect(engine.getRowCount()).toBe(3);
        expect(engine.use('group')?.getGroupBy()).toEqual(['category']);
    });
});

describe('groupPlugin: flat rows for export', () => {
    it('lists every group, row and footer in order, open or closed', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin({ footers: true })] }, 6);
        const flat = engine.use('group')?.flatRows() ?? [];
        expect(flat.map((r) => r.kind)).toEqual(['group', 'data', 'data', 'footer', 'group', 'data', 'data', 'footer', 'group', 'data', 'data', 'footer']);
        expect(flat[0]).toMatchObject({ count: 2, level: 1, value: 'Accessories' });
        expect(flat[1]).toMatchObject({ key: 1, level: 2, slot: 0 });
        expect(flat[0]?.aggregates).toEqual({ price: 10 + 40 });
    });

    it('is empty without grouping', () => {
        expect(
            grid({ plugins: [groupPlugin()] })
                .use('group')
                ?.flatRows()
        ).toEqual([]);
    });
});

describe('groupPlugin: keys', () => {
    const key = (k: string, extra: Partial<{ altKey: boolean; ctrlKey: boolean; shiftKey: boolean }> = {}) => ({ altKey: false, ctrlKey: false, key: k, metaKey: false, shiftKey: false, ...extra });

    it('Enter on a group row opens and closes the group', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] });
        engine.focusCell(groupKey(['Accessories']), 'category');
        expect(engine.handleKey(key('Enter')).handled).toBe(true);
        expect(engine.getRowCount()).toBe(7);
        engine.handleKey(key('Enter'));
        expect(engine.getRowCount()).toBe(3);
    });

    it('Space opens and closes the group while rows cannot be selected', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] });
        engine.focusCell(groupKey(['Accessories']), 'category');
        engine.handleKey(key(' '));
        expect(engine.getRowCount()).toBe(7);
    });

    it('Right opens a closed group on its first cell and Left closes an open one', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] });
        engine.focusCell(groupKey(['Clothing']), 'category');
        expect(engine.handleKey(key('ArrowRight')).handled).toBe(true);
        expect(engine.getRowCount()).toBe(7);
        expect(engine.handleKey(key('ArrowLeft')).handled).toBe(true);
        expect(engine.getRowCount()).toBe(3);
    });

    it('Right on an open group row goes past the columns its label covers to the first aggregate', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin({ defaultExpandedDepth: 1 })] });
        engine.focusCell(groupKey(['Accessories']), 'category');
        const result = engine.handleKey(key('ArrowRight'));
        expect(result.handled).toBe(true);
        expect(engine.getActiveCell()).toMatchObject({ field: 'price', key: groupKey(['Accessories']) });
        engine.handleKey(key('ArrowRight'));
        expect(engine.getActiveCell()?.field).toBe('qty');
    });

    it('the arrows swap in a right to left grid', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()], rtl: true });
        engine.focusCell(groupKey(['Clothing']), 'category');
        engine.handleKey(key('ArrowLeft'));
        expect(engine.getRowCount()).toBe(7);
    });

    it('Left on the first cell of a row goes to its group row', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin({ defaultExpandedDepth: 1 })] });
        engine.focusCell(1, 'category');
        const result = engine.handleKey(key('ArrowLeft'));
        expect(result.handled).toBe(true);
        expect(engine.getActiveCell()?.key).toBe(groupKey(['Accessories']));
    });

    it('Alt with Right or Left toggles from any cell', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] });
        engine.focusCell(groupKey(['Accessories']), 'price');
        engine.handleKey(key('ArrowRight', { altKey: true }));
        expect(engine.getRowCount()).toBe(7);
        engine.handleKey(key('ArrowLeft', { altKey: true }));
        expect(engine.getRowCount()).toBe(3);
    });

    it('Right on a cell that is not the first moves as usual', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] });
        engine.focusCell(groupKey(['Accessories']), 'category');
        engine.handleKey(key('ArrowRight', { altKey: false }));
        expect(engine.getRowCount()).toBe(7);
        const before = engine.getActiveCell()?.field;
        engine.handleKey(key('ArrowRight'));
        expect(engine.getActiveCell()?.field).not.toBe(before);
    });

    it('Enter on a data row is left to the other plugins', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin({ defaultExpandedDepth: 1 })] });
        engine.focusCell(2, 'category');
        expect(engine.handleKey(key('Enter')).handled).toBe(false);
    });
});

describe('the model of the group panel', () => {
    it('moves a level out or in, to a place, and removes it', () => {
        expect(moveGroupLevel(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c']);
        expect(moveGroupLevel(['a', 'b', 'c'], 'b', 1)).toEqual(['a', 'c', 'b']);
        expect(moveGroupLevel(['a', 'b', 'c'], 'a', -1)).toEqual(['a', 'b', 'c']);
        expect(moveGroupLevel(['a', 'b'], 'x', 1)).toEqual(['a', 'b']);
        expect(moveGroupLevelTo(['a', 'b'], 'c')).toEqual(['a', 'b', 'c']);
        expect(moveGroupLevelTo(['a', 'b'], 'c', 0)).toEqual(['c', 'a', 'b']);
        expect(moveGroupLevelTo(['a', 'b', 'c'], 'a', 3)).toEqual(['b', 'c', 'a']);
        expect(removeGroupLevel(['a', 'b'], 'a')).toEqual(['b']);
    });

    it('lists the levels and the columns that can become one', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] });
        const panel = createGroupPanelModel(engine);
        expect(panel.levels()).toEqual([{ field: 'category', title: 'category' }]);
        expect(panel.choices().map((c) => c.field)).toEqual(['brand', 'status', 'price', 'qty']);
        expect(panel.disabled()).toBe(false);
    });

    it('adds, moves and removes a level through the grid', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] });
        const panel = createGroupPanelModel(engine);
        expect(panel.add('brand')).toBe(true);
        expect(engine.use('group')?.getGroupBy()).toEqual(['category', 'brand']);
        expect(panel.add('brand')).toBe(false);
        expect(panel.move('brand', -1)).toBe(true);
        expect(engine.use('group')?.getGroupBy()).toEqual(['brand', 'category']);
        expect(panel.moveTo('status', 1)).toBe(true);
        expect(engine.use('group')?.getGroupBy()).toEqual(['brand', 'status', 'category']);
        expect(panel.remove('status')).toBe(true);
        expect(panel.remove('status')).toBe(false);
        expect(engine.use('group')?.getGroupBy()).toEqual(['brand', 'category']);
    });

    it('refuses a column the grid does not have', () => {
        const engine = grid({ plugins: [groupPlugin()] });
        expect(createGroupPanelModel(engine).add('nothing')).toBe(false);
    });

    it('is disabled without the plugin and in pivot mode', () => {
        expect(createGroupPanelModel(grid()).disabled()).toBe(true);
        expect(createGroupPanelModel(grid()).add('brand')).toBe(false);
        const engine = grid({ plugins: [groupPlugin(), pivotPlugin({ active: true, rows: ['category'] })] });
        expect(createGroupPanelModel(engine).disabled()).toBe(true);
        expect(createGroupPanelModel(engine).add('brand')).toBe(false);
    });

    it('says what it did through the live region when the texts exist', () => {
        const engine = grid({ groupRowsBy: ['category'], localeText: { groupAdded: '{field} added to the groups', groupMoved: '{field} moved to {position}', groupRemoved: '{field} removed' }, plugins: [groupPlugin()] });
        engine.drainAnnouncements();
        const panel = createGroupPanelModel(engine);
        panel.add('brand');
        panel.move('brand', -1);
        panel.remove('brand');
        expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['brand added to the groups', 'brand moved to 1', 'brand removed']);
    });
});

describe('groupPlugin: state', () => {
    it('saves the fields and the open groups with the plugin state, and restores them', () => {
        const engine = grid({ groupRowsBy: ['category'], plugins: [groupPlugin()] });
        engine.toggleRow(1);
        const saved = engine.getState(['plugins']);
        expect(saved.plugins?.['group']).toEqual({ by: ['category'], expanded: [groupKey(['Clothing'])] });
        const other = grid({ plugins: [groupPlugin()] });
        other.applyState(saved);
        expect(other.use('group')?.getGroupBy()).toEqual(['category']);
        expect(other.getRowCount()).toBe(7);
    });
});
