import { seededRandom } from './random';

export interface Quote {
    id: number;
    symbol: string;
    name: string;
    last: number;
    bid: number;
    ask: number;
    change: number;
    volume: number;
}

const SYLLABLES = ['kes', 'tor', 'vel', 'mir', 'ola', 'dun', 'fax', 'zer', 'lum', 'bri', 'cal', 'nox', 'pyr', 'shu', 'tav', 'wen'];
const SECTORS = ['Holdings', 'Freight', 'Labs', 'Foods', 'Works', 'Energy', 'Mobile', 'Marine'];
const LETTERS = 'ABCDEFGHJKLMNPRSTVWXZ';

function symbolOf(index: number): string {
    const [first, second] = syllablesOf(index);
    const series = Math.floor(index / (SYLLABLES.length * (SYLLABLES.length - 1)));

    return `${code(first)}${code(second)}${LETTERS[series % LETTERS.length]}${LETTERS[Math.floor(series / LETTERS.length) % LETTERS.length]}`;
}

const code = (syllable: string) =>
    syllable
        .replace(/[aeiou]/g, '')
        .toUpperCase()
        .slice(0, 2)
        .padEnd(2, 'X');

function syllablesOf(index: number): [string, string] {
    const first = index % SYLLABLES.length;
    const offset = 1 + (Math.floor(index / SYLLABLES.length) % (SYLLABLES.length - 1));

    return [SYLLABLES[first], SYLLABLES[(first + offset) % SYLLABLES.length]];
}

function nameOf(index: number): string {
    const [first, second] = syllablesOf(index);

    return `${first[0].toUpperCase()}${first.slice(1)}${second} ${SECTORS[Math.floor(index / (SYLLABLES.length * (SYLLABLES.length - 1))) % SECTORS.length]}`;
}

export function createQuotes(count: number, seed = 5): { quotes: Quote[]; open: Float64Array } {
    const random = seededRandom(seed);
    const quotes = new Array<Quote>(count);
    const open = new Float64Array(count);

    for (let i = 0; i < count; i++) {
        const price = Math.round((5 + random() * 495) * 100) / 100;

        open[i] = price;
        quotes[i] = { id: i + 1, symbol: symbolOf(i), name: nameOf(i), last: price, bid: price - 0.01, ask: price + 0.01, change: 0, volume: Math.floor(random() * 90_000) + 1000 };
    }

    return { quotes, open };
}

export function createMarket(count: number, seed = 5) {
    const { quotes, open } = createQuotes(count, seed);
    const random = seededRandom(seed + 1);
    const current = quotes.slice();

    return {
        rows: quotes,
        tick(size: number): Quote[] {
            const moved = new Map<number, Quote>();

            for (let n = 0; n < size; n++) {
                const i = Math.floor(random() * count);
                const quote = current[i];
                const price = Math.max(0.5, Math.round(quote.last * (1 + (random() - 0.5) * 0.01) * 100) / 100);

                current[i] = {
                    ...quote,
                    last: price,
                    bid: Math.round((price - 0.01) * 100) / 100,
                    ask: Math.round((price + 0.01) * 100) / 100,
                    change: Math.round(((price - open[i]) / open[i]) * 10_000) / 100,
                    volume: quote.volume + Math.floor(random() * 400)
                };
                moved.set(i, current[i]);
            }

            return [...moved.values()];
        }
    };
}

export interface FeedEvent {
    id: number;
    time: number;
    source: string;
    level: 'info' | 'notice' | 'warning';
    message: string;
}

const SOURCES = ['gateway', 'scheduler', 'ledger', 'mailer', 'indexer', 'billing'];
const MESSAGES = ['job finished', 'queue drained', 'retry scheduled', 'cache warmed', 'batch accepted', 'token rotated', 'shard moved'];

export function createEvents(count: number, from = 1, seed = 9): FeedEvent[] {
    const random = seededRandom(seed + from);

    return Array.from({ length: count }, (_, i) => ({
        id: from + i,
        time: Date.UTC(2026, 0, 1) + (from + i) * 1000,
        source: SOURCES[Math.floor(random() * SOURCES.length)],
        level: random() < 0.8 ? 'info' : random() < 0.7 ? 'notice' : 'warning',
        message: MESSAGES[Math.floor(random() * MESSAGES.length)]
    }));
}
