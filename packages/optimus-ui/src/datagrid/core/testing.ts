/**
 * Fixtures for the tests of the engine. Not exported from the entry point.
 */
import { createDataGridEngine, type DataGridEngine } from './engine';
import type { DataGridEngineOptions } from '@openng/optimus-ui/types/datagrid';

export interface Product {
    id: number;
    name: string;
    category: string;
    price: number;
    stock: boolean;
    date: Date;
    vendor: { name: string; country: string };
    note?: string | null;
}

const CATEGORIES = ['Accessories', 'Clothing', 'Electronics', 'Fitness'];
const NAMES = ['Bracelet', 'Blue T-Shirt', 'Headphones', 'Gold Phone Case', 'Bamboo Watch', 'Pink Band', 'Éclair Mug', 'Zebra Pen'];

/** `count` products with ids from 1, predictable names, prices and dates. */
export function makeProducts(count: number): Product[] {
    return Array.from({ length: count }, (_, i) => ({
        category: CATEGORIES[i % CATEGORIES.length] as string,
        date: new Date(2024, 0, 1 + i),
        id: i + 1,
        name: NAMES[i % NAMES.length] as string,
        note: i % 5 === 0 ? null : `note ${i}`,
        price: 10 + ((i * 37) % 90),
        stock: i % 3 !== 0,
        vendor: { country: i % 2 ? 'ES' : 'DE', name: `Vendor ${i % 4}` }
    }));
}

/** An engine with the product columns registered and the grid marked ready. */
export function makeEngine(options: DataGridEngineOptions<Product> = {}, count = 20): DataGridEngine {
    const engine = createDataGridEngine<Product>({ data: makeProducts(count), dataKey: 'id', ...options });
    for (const [index, def] of [
        { field: 'id', dataType: 'number' as const, width: 60 },
        { field: 'name', flex: 2 },
        { field: 'category', width: 140 },
        { field: 'price', dataType: 'number' as const, width: 100 },
        { field: 'stock', dataType: 'boolean' as const, width: 80 },
        { field: 'date', dataType: 'date' as const, width: 120 },
        { field: 'vendor.name', header: 'Vendor', width: 120 }
    ].entries()) {
        engine.registerColumn(def, index);
    }
    engine.ready();
    return engine;
}

/** The keys of the view in order. */
export function keysOf(engine: DataGridEngine): Array<string | number | bigint> {
    return Array.from({ length: engine.getRowCount() }, (_, i) => engine.getKey(i));
}
