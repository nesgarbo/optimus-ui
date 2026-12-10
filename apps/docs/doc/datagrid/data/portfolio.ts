import { seededRandom } from './random';

export type AssetClass = 'Equity' | 'Bond' | 'ETF' | 'Crypto' | 'Commodity';

export interface Position {
    id: number;
    ticker: string;
    name: string;
    assetClass: AssetClass;
    quantity: number;
    cost: number;
    price: number;
    change: number;
    pnl: number;
    value: number;
    weight: number;
    trend: Float32Array;
}

const NAMES: Record<AssetClass, readonly string[]> = {
    Equity: [
        'Aurora Semiconductors',
        'Halcyon Bank',
        'Norvale Energy',
        'Vantage Robotics',
        'Kestrel Airlines',
        'Meridian Health',
        'Solace Pharma',
        'Bluewater Shipping',
        'Cobalt Mining',
        'Lumen Networks',
        'Orchid Retail',
        'Pioneer Foods',
        'Quasar Software',
        'Redwood Insurance',
        'Summit Telecom',
        'Tidal Utilities',
        'Umbra Security',
        'Verdant Agritech',
        'Wavecrest Media',
        'Zephyr Motors'
    ],
    Bond: ['Treasury 10Y', 'Treasury 30Y', 'Bund 10Y', 'Gilt 15Y', 'Corporate AA 2031', 'Municipal 2029', 'Euro Covered 2030', 'Inflation Linked 2034'],
    ETF: ['World Equity Index', 'Emerging Markets', 'Clean Energy Index', 'Global REIT', 'Short Duration Bond', 'Technology Select', 'Dividend Leaders', 'Water Infrastructure'],
    Crypto: ['Bitcoin', 'Ether', 'Solar Token', 'Stellar Coin'],
    Commodity: ['Gold Spot', 'Silver Spot', 'Brent Crude', 'Copper Futures', 'Wheat Futures', 'Natural Gas']
};

const PRICE: Record<AssetClass, [number, number]> = { Equity: [20, 480], Bond: [85, 112], ETF: [30, 260], Crypto: [0.4, 64_000], Commodity: [3, 2400] };
const VOLATILITY: Record<AssetClass, number> = { Equity: 0.006, Bond: 0.0008, ETF: 0.003, Crypto: 0.014, Commodity: 0.005 };
const POINTS = 32;

const tickerOf = (name: string, assetClass: AssetClass, n: number) =>
    assetClass === 'Bond'
        ? name.replace(/[^A-Z0-9]/g, '').slice(0, 6) || `BD${n}`
        : name
              .split(' ')
              .map((word) => word.replace(/[^A-Za-z]/g, '').slice(0, word === name.split(' ')[0] ? 3 : 1))
              .join('')
              .toUpperCase()
              .slice(0, 5);

export function createPortfolio(seed = 11) {
    const random = seededRandom(seed);
    const rows: Position[] = [];
    let id = 1;

    for (const assetClass of Object.keys(NAMES) as AssetClass[]) {
        for (const name of NAMES[assetClass]) {
            const [low, high] = PRICE[assetClass];
            const price = Math.round((low + random() * (high - low)) * 100) / 100;
            const quantity = Math.max(1, Math.round((50_000 + random() * 450_000) / price));
            const trend = new Float32Array(POINTS);
            let walk = price;

            for (let i = POINTS - 1; i >= 0; i--) {
                trend[i] = walk;
                walk *= 1 - (random() - 0.5) * VOLATILITY[assetClass] * 6;
            }

            rows.push({ id: id++, ticker: tickerOf(name, assetClass, id), name, assetClass, quantity, cost: trend[0], price, change: 0, pnl: 0, value: price * quantity, weight: 0, trend });
        }
    }

    const open = rows.map((row) => row.price);
    let current = rows.map((row) => ({ ...row }));

    const weigh = (list: Position[]) => {
        const total = list.reduce((sum, row) => sum + row.value, 0);

        return list.map((row) => ({ ...row, weight: Math.round((row.value / total) * 10_000) / 100 }));
    };

    current = weigh(current);

    return {
        rows: current.slice(),
        tick(size: number): Position[] {
            const moved = new Map<number, Position>();

            for (let n = 0; n < size; n++) {
                const i = Math.floor(random() * current.length);
                const row = current[i];
                const price = Math.max(0.01, row.price * (1 + (random() - 0.5) * VOLATILITY[row.assetClass] * 2));
                const rounded = price > 1000 ? Math.round(price) : Math.round(price * 100) / 100;
                const trend = new Float32Array(POINTS);

                trend.set(row.trend.subarray(1));
                trend[POINTS - 1] = rounded;

                const value = rounded * row.quantity;

                current[i] = { ...row, price: rounded, change: Math.round(((rounded - open[i]) / open[i]) * 10_000) / 100, pnl: Math.round((rounded - open[i]) * row.quantity), value, trend };
                moved.set(current[i].id, current[i]);
            }

            return [...moved.values()];
        },
        totals(): { value: number; pnl: number } {
            return current.reduce((sum, row) => ({ value: sum.value + row.value, pnl: sum.pnl + row.pnl }), { value: 0, pnl: 0 });
        }
    };
}
