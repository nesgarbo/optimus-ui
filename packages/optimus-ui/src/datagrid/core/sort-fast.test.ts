import { describe, expect, it } from 'vitest';
import { createColumnarSource } from './columnar';
import { createDataGridEngine } from './engine';
import { FAST_SORT_MIN_ROWS } from './worker';

const N = FAST_SORT_MIN_ROWS + 1000;

function rng(seed: number): () => number {
    let s = seed;
    return () => (s = (s * 1103515245 + 12345) & 0x7fffffff);
}

interface Row {
    id: number;
    n: number | null;
    t: string | null;
    d: Date | null;
    b: boolean;
}

function rows(): Row[] {
    const next = rng(5);
    const words = ['pear', 'Apple', 'apple', 'éclair', 'fig', 'Zebra', 'kiwi', '10', '9'];
    return Array.from({ length: N }, (_, i) => ({
        b: next() % 2 === 0,
        d: next() % 40 === 0 ? null : new Date(Date.UTC(2020, 0, 1 + (next() % 300))),
        id: i + 1,
        n: next() % 25 === 0 ? null : (next() % 2000) / 8 - 100,
        t: next() % 30 === 0 ? null : (words[next() % words.length] as string)
    }));
}

function slow(data: Row[], sort: Array<{ field: keyof Row; order: 1 | -1 }>, nullFirst: boolean): number[] {
    const collator = new Intl.Collator(undefined);
    const empty = (v: unknown): boolean => v === null || v === undefined || v === '';
    const list = [...data];
    list.sort((a, b) => {
        for (const { field, order } of sort) {
            const x = a[field];
            const y = b[field];
            const ex = empty(x);
            const ey = empty(y);
            if (ex || ey) {
                if (ex && ey) continue;
                const first = nullFirst && order === 1;
                return ex ? (first ? -1 : 1) : first ? 1 : -1;
            }
            let r: number;
            if (field === 't') r = collator.compare(x as string, y as string);
            else if (field === 'd') r = (x as Date).getTime() - (y as Date).getTime();
            else if (field === 'b') r = Number(x) - Number(y);
            else r = (x as number) - (y as number);
            if (r !== 0) return r * order;
        }
        return a.id - b.id;
    });
    return list.map((r) => r.id);
}

function grid(data: Row[], extra: Record<string, unknown> = {}) {
    const engine = createDataGridEngine({ data, dataKey: 'id', ...extra });
    engine.registerColumn({ dataType: 'number', field: 'n' });
    engine.registerColumn({ field: 't' });
    engine.registerColumn({ dataType: 'date', field: 'd' });
    engine.registerColumn({ dataType: 'boolean', field: 'b' });
    return engine;
}

const keys = (engine: ReturnType<typeof grid>): number[] => Array.from({ length: engine.getRowCount() }, (_, i) => engine.getKey(i) as number);

describe('the typed fast path of big sorts gives the order of the comparator sort', () => {
    const data = rows();
    it.each<[string, Array<{ field: keyof Row; order: 1 | -1 }>]>([
        ['number ascending', [{ field: 'n', order: 1 as const }]],
        ['number descending', [{ field: 'n', order: -1 as const }]],
        ['text ascending', [{ field: 't', order: 1 as const }]],
        ['text descending', [{ field: 't', order: -1 as const }]],
        ['date ascending', [{ field: 'd', order: 1 as const }]],
        ['boolean descending', [{ field: 'b', order: -1 as const }]],
        [
            'text then number',
            [
                { field: 't', order: 1 as const },
                { field: 'n', order: -1 as const }
            ]
        ],
        [
            'boolean then date then number',
            [
                { field: 'b', order: 1 as const },
                { field: 'd', order: -1 as const },
                { field: 'n', order: 1 as const }
            ]
        ]
    ])('%s', (_name, sort) => {
        const engine = grid(data);
        engine.setSort(sort);
        expect(keys(engine)).toEqual(slow(data, sort, false));
    });
    it('puts empty values first for ascending with nullOrder first', () => {
        const engine = grid(data, { nullOrder: 'first' });
        engine.setSort([{ field: 'n', order: 1 }]);
        expect(keys(engine)).toEqual(slow(data, [{ field: 'n', order: 1 }], true));
        engine.setSort([{ field: 'n', order: -1 }]);
        expect(keys(engine)).toEqual(slow(data, [{ field: 'n', order: -1 }], true));
    });
    it('sorts a filtered view', () => {
        const engine = grid(data);
        engine.setFilters({ n: { matchMode: 'gte', value: 50 } });
        engine.setSort([{ field: 'n', order: 1 }]);
        const filtered = data.filter((r) => r.n !== null && r.n >= 50);
        expect(keys(engine)).toEqual(slow(filtered, [{ field: 'n', order: 1 }], false));
    });
    it('a column with a comparator keeps its own sort', () => {
        const engine = grid(data);
        engine.registerColumn({ comparator: (a, b) => (b as number) - (a as number), dataType: 'number', field: 'n' });
        engine.setSort([{ field: 'n', order: 1 }]);
        expect(engine.getValue(0, 'n')).toBe(Math.max(...data.filter((r) => r.n !== null).map((r) => r.n as number)));
    });
    it('a columnar source sorts the same way, from its vectors', () => {
        const n = Float64Array.from(data.map((r) => r.n ?? 0));
        const nulls = new Uint32Array(Math.ceil(N / 32));
        data.forEach((r, i) => {
            if (r.n === null) nulls[i >>> 5] = (nulls[i >>> 5] as number) | (1 << (i & 31));
        });
        const source = createColumnarSource(N, { id: { type: 'number', values: Int32Array.from(data.map((r) => r.id)) }, n: { nulls, type: 'number', values: n } });
        const engine = createDataGridEngine({ data: source, dataKey: 'id' });
        engine.setSort([{ field: 'n', order: -1 }]);
        expect(Array.from({ length: N }, (_, i) => engine.getKey(i) as number)).toEqual(slow(data, [{ field: 'n', order: -1 }], false));
    });
});

describe('transactions on a big sorted grid', () => {
    it('patch the order of 60,000 rows and give the order of a new sort', async () => {
        const { liveDataPlugin } = await import('./live');
        const data = rows();
        const engine = grid(data, { plugins: [liveDataPlugin()] });
        engine.setSort([{ field: 'n', order: 1 }]);
        keys(engine);
        const before = engine.use('sort')!.getStats().sorts;
        let model = data;
        const next = rng(77);
        for (let step = 0; step < 8; step++) {
            const update = Array.from({ length: 20 }, () => ({ ...(model[next() % model.length] as Row), n: (next() % 2000) / 8 - 100 }));
            const byId = new Map(update.map((u) => [u.id, u]));
            engine.applyTransaction({ update });
            model = model.map((r) => byId.get(r.id) ?? r);
            expect(keys(engine)).toEqual(slow(model, [{ field: 'n', order: 1 }], false));
        }
        expect(engine.use('sort')!.getStats().sorts).toBe(before);
        expect(engine.use('sort')!.getStats().patches).toBe(8);
    });
});
