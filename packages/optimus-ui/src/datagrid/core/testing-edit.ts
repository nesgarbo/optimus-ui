/**
 * Fixtures for the tests of the editing family (editing, history, changes, clipboard, fill, search, export). Not exported from the entry point.
 */
import type { DataGridCellEditEvent, DataGridColumnDef, DataGridEngineOptions, DataGridPluginEntry } from '@openng/optimus-ui/types/datagrid';
import { applyCellChanges } from './changes';
import { createDataGridEngine, type DataGridEngine } from './engine';

export interface Item {
    id: number;
    name: string;
    price: number;
    qty: number;
    active: boolean;
    due: Date | null;
    note: string | null;
}

export function makeItems(count: number): Item[] {
    return Array.from({ length: count }, (_, i) => ({
        active: i % 2 === 0,
        due: new Date(2024, 0, 1 + i),
        id: i + 1,
        name: `Item ${i + 1}`,
        note: i % 3 === 0 ? null : `note ${i + 1}`,
        price: 10 + i,
        qty: i * 2
    }));
}

export const ITEM_COLUMNS: DataGridColumnDef[] = [
    { field: 'id', dataType: 'number', width: 60 },
    { editable: true, field: 'name', width: 120 },
    { dataType: 'number', editable: true, field: 'price', width: 90 },
    { dataType: 'number', editable: true, field: 'qty', width: 90 },
    { dataType: 'boolean', editable: true, field: 'active', width: 80 },
    { dataType: 'date', editable: true, field: 'due', width: 110 },
    { editable: true, field: 'note', width: 120 }
];

export interface EditHarness {
    readonly engine: DataGridEngine;
    /** The data as the application holds it: change lists are applied to it, as `(cellEdit)` handlers do. */
    rows: Item[];
    readonly events: DataGridCellEditEvent[];
}

/** An engine with editable columns. With `apply` (default) every `cellEdit` is applied to the data like an application would. */
export function makeEditEngine(plugins: readonly DataGridPluginEntry[], options: Partial<DataGridEngineOptions<Item>> = {}, count = 10, apply = true): EditHarness {
    const harness: EditHarness = { engine: undefined as unknown as DataGridEngine, events: [], rows: makeItems(count) };
    const engine = createDataGridEngine<Item>({ data: harness.rows, dataKey: 'id', plugins, ...options });
    (harness as { engine: DataGridEngine }).engine = engine;
    for (const [index, def] of ITEM_COLUMNS.entries()) engine.registerColumn(def, index);
    engine.events.on('cellEdit', (event) => {
        harness.events.push(event);
        if (apply) {
            harness.rows = applyCellChanges(harness.rows, event.changes, 'id');
            engine.setData(harness.rows);
        }
    });
    engine.ready();
    return harness;
}
