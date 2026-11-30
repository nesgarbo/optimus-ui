import { describe, expect, it } from 'vitest';
import type { SpreadsheetSheet } from '@openng/optimus-ui/types/spreadsheet';
import { chartData, compareForSort, edges, hiddenRows, indexAt, mergeAt, overlaps, usedRange } from './spreadsheet-layout';

describe('layout', () => {
    it('finds the item at a position, passing over items of no size', () => {
        const e = edges([10, 0, 20, 10]);

        expect(e).toEqual([0, 10, 10, 30, 40]);
        expect(indexAt(e, 0)).toBe(0);
        expect(indexAt(e, 9)).toBe(0);
        expect(indexAt(e, 10)).toBe(2);
        expect(indexAt(e, 29)).toBe(2);
        expect(indexAt(e, 35)).toBe(3);
        expect(indexAt(e, 999)).toBe(3);
    });

    it('finds merged ranges and overlaps', () => {
        const merges = [{ startRow: 1, endRow: 2, startColumn: 1, endColumn: 3 }];

        expect(mergeAt(merges, 2, 3)).toBe(merges[0]);
        expect(mergeAt(merges, 0, 0)).toBeUndefined();
        expect(overlaps(merges[0], { startRow: 2, endRow: 5, startColumn: 3, endColumn: 4 })).toBe(true);
        expect(overlaps(merges[0], { startRow: 3, endRow: 5, startColumn: 0, endColumn: 9 })).toBe(false);
    });

    it('hides the rows a filter excludes, and never its header', () => {
        const sheet: SpreadsheetSheet = { filter: { startRow: 0, endRow: 3, startColumn: 0, endColumn: 1, exclude: { 0: ['b', ''] } } };
        const data = [['h'], ['a'], ['b'], [null]];

        expect([...hiddenRows(sheet, (r, c) => data[r]?.[c] ?? null)]).toEqual([2, 3]);
        expect(hiddenRows({}, () => null).size).toBe(0);
    });

    it('orders values, with empty ones last in both directions', () => {
        const values = [3, 'b', null, 1, 'a', true];

        expect([...values].sort((a, b) => compareForSort(a, b, false))).toEqual([1, 3, 'a', 'b', true, null]);
        expect([...values].sort((a, b) => compareForSort(a, b, true))).toEqual([true, 'b', 'a', 3, 1, null]);
        expect(compareForSort('a10', 'a9', false)).toBeGreaterThan(0);
    });

    it('finds the used range', () => {
        expect(usedRange({ cellData: { 2: { 3: { v: 1 } }, 0: { 0: { s: { bl: 1 } } } } })).toEqual({ startRow: 0, startColumn: 0, endRow: 2, endColumn: 3 });
        expect(usedRange({})).toBeNull();
    });

    it('reads a chart from its range, with or without titles', () => {
        const grid = [
            ['Month', 'Sales', 'Cost'],
            ['Jan', 10, 4],
            ['Feb', 20, 5]
        ];
        const valueOf = (r: number, c: number) => grid[r]?.[c] ?? null;
        const chart = { id: 'c', type: 'bar' as const, range: 'A1:C3', row: 0, column: 4, width: 1, height: 1 };

        expect(chartData(chart, valueOf)).toEqual({
            categories: ['Jan', 'Feb'],
            series: [
                { name: 'Sales', values: [10, 20] },
                { name: 'Cost', values: [4, 5] }
            ]
        });
        expect(chartData({ ...chart, range: 'A2:B3' }, valueOf)).toEqual({ categories: ['Jan', 'Feb'], series: [{ name: 'Series 1', values: [10, 20] }] });
        expect(chartData({ ...chart, range: 'A1:A3' }, valueOf)).toBeNull();
    });
});
