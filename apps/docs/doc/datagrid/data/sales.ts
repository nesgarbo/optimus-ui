import { YEAR, seededRandom } from './random';

export interface Sale {
    id: number;
    region: string;
    country: string;
    category: string;
    product: string;
    channel: string;
    year: number;
    quarter: string;
    date: Date;
    units: number;
    revenue: number;
    cost: number;
}

const SALE_COUNTRIES: Readonly<Record<string, readonly string[]>> = {
    Europe: ['France', 'Germany', 'United Kingdom'],
    'North America': ['Canada', 'Mexico', 'United States'],
    Asia: ['India', 'Japan', 'Singapore'],
    'South America': ['Argentina', 'Brazil', 'Chile']
};
const SALE_CATEGORIES: Readonly<Record<string, readonly string[]>> = {
    Accessories: ['Bracelet', 'Brown Purse', 'Gold Phone Case'],
    Electronics: ['Game Controller', 'Headphones', 'Mini Speakers'],
    Fitness: ['Blue Band', 'Lime Band', 'Yoga Mat']
};
const CHANNELS = ['Online', 'Retail', 'Partner'];

export function createSales(count: number, seed = 5): Sale[] {
    const random = seededRandom(seed);
    const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)];
    const regions = Object.keys(SALE_COUNTRIES);
    const categories = Object.keys(SALE_CATEGORIES);
    const rows = new Array<Sale>(count);

    for (let i = 0; i < count; i++) {
        const region = pick(regions);
        const category = pick(categories);
        const date = new Date(Date.UTC(2023, 0, 1) + Math.floor(random() * 3 * YEAR));
        const units = 1 + Math.floor(random() * 20);
        const price = 10 + Math.round(random() * 4000) / 10;
        const revenue = Math.round(units * price * 100) / 100;

        rows[i] = {
            id: i + 1,
            region,
            country: pick(SALE_COUNTRIES[region]),
            category,
            product: pick(SALE_CATEGORIES[category]),
            channel: pick(CHANNELS),
            year: date.getUTCFullYear(),
            quarter: `Q${Math.floor(date.getUTCMonth() / 3) + 1}`,
            date,
            units,
            revenue,
            cost: Math.round(revenue * (0.45 + random() * 0.3) * 100) / 100
        };
    }

    return rows;
}
