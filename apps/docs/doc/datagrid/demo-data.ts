/** The rows the DataGrid demos share. */

export const EPOCH = Date.UTC(2024, 0, 1);
export const YEAR = 31536000000;

export function seededRandom(seed = 42): () => number {
    let state = seed >>> 0;

    return () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

        return state / 4294967296;
    };
}

export interface Product {
    id: number;
    code: string;
    name: string;
    category: string;
    brand: string;
    price: number;
    cost: number;
    quantity: number;
    rating: number;
    status: string;
    warehouse: string;
    country: string;
    city: string;
    weight: number;
    created: Date;
    updated: Date;
    discount: number;
    supplier: string;
    sku: string;
    active: boolean;
}

const NAMES = [
    'Bamboo Watch',
    'Black Watch',
    'Blue Band',
    'Blue T-Shirt',
    'Bracelet',
    'Brown Purse',
    'Chakra Bracelet',
    'Galaxy Earrings',
    'Game Controller',
    'Gaming Set',
    'Gold Phone Case',
    'Green Earbuds',
    'Green T-Shirt',
    'Grey T-Shirt',
    'Headphones',
    'Light Green T-Shirt',
    'Lime Band',
    'Mini Speakers',
    'Painted Phone Case',
    'Pink Band'
];
const CATEGORIES = ['Accessories', 'Clothing', 'Electronics', 'Fitness'];
const CATALOG: Readonly<Record<string, readonly [category: string, from: number, to: number]>> = {
    'Bamboo Watch': ['Accessories', 59, 189],
    'Black Watch': ['Accessories', 79, 349],
    'Blue Band': ['Fitness', 19, 49],
    'Blue T-Shirt': ['Clothing', 15, 39],
    Bracelet: ['Accessories', 12, 85],
    'Brown Purse': ['Accessories', 45, 240],
    'Chakra Bracelet': ['Accessories', 18, 64],
    'Galaxy Earrings': ['Accessories', 22, 130],
    'Game Controller': ['Electronics', 39, 129],
    'Gaming Set': ['Electronics', 199, 899],
    'Gold Phone Case': ['Electronics', 14, 45],
    'Green Earbuds': ['Electronics', 49, 229],
    'Green T-Shirt': ['Clothing', 15, 39],
    'Grey T-Shirt': ['Clothing', 15, 39],
    Headphones: ['Electronics', 69, 549],
    'Light Green T-Shirt': ['Clothing', 15, 39],
    'Lime Band': ['Fitness', 19, 49],
    'Mini Speakers': ['Electronics', 35, 180],
    'Painted Phone Case': ['Electronics', 14, 45],
    'Pink Band': ['Fitness', 19, 49]
};
const LOW_STOCK = 25;
const VARIANTS = ['Pro', 'Lite', 'Max', 'Classic', 'Sport', 'Plus', 'Studio', 'Air', 'Neo', 'Edge'];

const priceOf = (name: string, chance: number) => Math.round((CATALOG[name][1] + chance * (CATALOG[name][2] - CATALOG[name][1])) * 100) / 100;
const stockOf = (status: string, drawn: number) => (status === 'Out of Stock' ? 0 : status === 'Low Stock' ? 1 + (drawn % (LOW_STOCK - 1)) : LOW_STOCK + (drawn % (500 - LOW_STOCK)));
const BRANDS = ['Halden', 'Brightwell', 'Corvane', 'Tessaly', 'Okura', 'Wrenfield'];
const STATUSES = ['In Stock', 'Low Stock', 'Out of Stock'];
const WAREHOUSES = ['Rotterdam', 'Leipzig', 'Memphis', 'Reno'];
const COUNTRIES = ['Germany', 'United Kingdom', 'United States', 'Japan', 'Brazil', 'Canada'];
const CITY_OF: Readonly<Record<string, string>> = { Germany: 'Berlin', 'United Kingdom': 'London', 'United States': 'Austin', Japan: 'Tokyo', Brazil: 'São Paulo', Canada: 'Toronto' };
const SUPPLIERS = ['Kessler Wholesale', 'Brightside Distribution', 'Marlowe Trading', 'Okafor & Sons'];

export type Severity = 'success' | 'warn' | 'danger' | 'info' | 'secondary' | 'contrast';

export const STOCK_SEVERITY: Record<string, Severity> = { 'In Stock': 'success', 'Low Stock': 'warn', 'Out of Stock': 'danger' };

export const CATEGORY_ICON: Record<string, string> = { Accessories: 'AC', Clothing: 'CL', Electronics: 'EL', Fitness: 'FI' };

export function createProducts(count: number, seed = 42): Product[] {
    const random = seededRandom(seed);
    const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)];
    const rows = new Array<Product>(count);
    const seen = new Map<string, number>();

    for (let i = 0; i < count; i++) {
        const chance = random();
        const created = EPOCH + Math.floor(random() * YEAR);
        const code = `${Math.floor(random() * 0xffffff)
            .toString(16)
            .padStart(6, '0')}${i % 1000}`;
        const base = pick(NAMES);
        const repeat = seen.get(base) ?? 0;
        const round = Math.ceil(repeat / VARIANTS.length);
        const name = repeat === 0 ? base : `${base} ${VARIANTS[(repeat - 1) % VARIANTS.length]}${round > 1 ? ` ${round}` : ''}`;

        seen.set(base, repeat + 1);
        pick(CATEGORIES);

        const brand = pick(BRANDS);
        const price = priceOf(base, chance);
        const cost = Math.round(price * (0.4 + random() * 0.4) * 100) / 100;
        const drawn = Math.floor(random() * 500);
        const rating = Math.round(random() * 50) / 10;
        const status = pick(STATUSES);
        const warehouse = pick(WAREHOUSES);
        const country = pick(COUNTRIES);

        random();

        rows[i] = {
            id: i + 1,
            code,
            name,
            category: CATALOG[base][0],
            brand,
            price,
            cost,
            quantity: stockOf(status, drawn),
            rating,
            status,
            warehouse,
            country,
            city: CITY_OF[country],
            weight: Math.round(random() * 5000) / 100,
            created: new Date(created),
            updated: new Date(created + Math.floor(random() * YEAR * 0.5)),
            discount: Math.floor(random() * 30),
            supplier: pick(SUPPLIERS),
            sku: `SKU-${String(i).padStart(7, '0')}`,
            active: random() > 0.3
        };
    }

    return rows;
}

export function describeProduct(product: Product): string {
    const facts = [
        `${product.name} is sold under the ${product.brand} label.`,
        product.quantity === 0 ? `Out of stock in ${product.warehouse}.` : `${product.quantity} units in ${product.warehouse}.`,
        `Supplied by ${product.supplier}.`,
        `Rated ${product.rating.toFixed(1)} of 5.`
    ];

    return facts.slice(0, 1 + (product.id % 4)).join(' ');
}

export function stockBy(rows: readonly Product[], field: keyof Product): Record<string, { low: number; out: number }> {
    const stock: Record<string, { low: number; out: number }> = {};

    for (const row of rows) {
        const entry = (stock[String(row[field])] ??= { low: 0, out: 0 });

        if (row.status === 'Low Stock') entry.low++;
        else if (row.status === 'Out of Stock') entry.out++;
    }

    return stock;
}
