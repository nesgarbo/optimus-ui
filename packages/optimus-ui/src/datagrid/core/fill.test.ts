import { describe, expect, it, vi } from 'vitest';
import { continueSeries, fillHandlePlugin, readTextNumber } from './fill';
import { editingPlugin } from './editing';
import { historyPlugin } from './history';
import { createSelection } from './selection';
import { makeEditEngine } from './testing-edit';

const setup = (extra: Parameters<typeof makeEditEngine>[0] = [], options: Parameters<typeof makeEditEngine>[1] = {}) => {
    const h = makeEditEngine([editingPlugin({ mode: 'cell' }), fillHandlePlugin(), ...extra], options, 12);
    // Rows from the third on hold values no series reaches, so a fill always has something to change.
    h.rows = h.rows.map((r) => (r.id >= 3 ? { ...r, name: `z${r.id}`, price: 1000 + r.id * r.id, qty: 2000 + r.id * r.id } : r));
    h.engine.setData(h.rows);
    return Object.assign(h, { fill: h.engine.use('fillHandle')! });
};
// Visible columns: id 0, name 1, price 2, qty 3, active 4, due 5, note 6.
const R = (rowStart: number, rowEnd: number, colStart: number, colEnd: number) => ({ colEnd, colStart, rowEnd, rowStart });

describe('continueSeries: numbers', () => {
    it('continues two numbers by their step', () => {
        expect(continueSeries([1, 2], 3)).toEqual([3, 4, 5]);
        expect(continueSeries([10, 20, 30], 2)).toEqual([40, 50]);
        expect(continueSeries([5, 3], 2)).toEqual([1, -1]);
    });

    it('copies numbers that do not step evenly, as a cycle', () => {
        expect(continueSeries([1, 2, 4], 4)).toEqual([1, 2, 4, 1]);
    });

    it('copies one number, and steps it by 1 with Ctrl held', () => {
        expect(continueSeries([7], 3)).toEqual([7, 7, 7]);
        expect(continueSeries([7], 3, { ctrl: true })).toEqual([8, 9, 10]);
    });

    it('keeps a stepped decimal free of floating point noise', () => {
        expect(continueSeries([0.1, 0.2], 2)).toEqual([0.3, 0.4]);
    });

    it('continues backwards for a fill up or left', () => {
        expect(continueSeries([3, 4], 3, { backwards: true })).toEqual([2, 1, 0]);
        expect(continueSeries([9], 2, { backwards: true, ctrl: true })).toEqual([8, 7]);
    });
});

describe('continueSeries: dates', () => {
    it('steps dates at midnight by days', () => {
        const out = continueSeries([new Date(2024, 0, 1), new Date(2024, 0, 3)], 2) as Date[];
        expect(out).toEqual([new Date(2024, 0, 5), new Date(2024, 0, 7)]);
    });

    it('a daylight saving change keeps midnight', () => {
        const out = continueSeries([new Date(2024, 2, 29), new Date(2024, 2, 30)], 3) as Date[];
        expect(out.map((d) => [d.getMonth(), d.getDate(), d.getHours()])).toEqual([
            [2, 31, 0],
            [3, 1, 0],
            [3, 2, 0]
        ]);
    });

    it('one date copies, and steps by a day with Ctrl held', () => {
        const day = new Date(2024, 0, 1);
        expect(continueSeries([day], 2)).toEqual([day, day]);
        expect(continueSeries([day], 2, { ctrl: true })).toEqual([new Date(2024, 0, 2), new Date(2024, 0, 3)]);
    });

    it('dates in the past direction', () => {
        expect(continueSeries([new Date(2024, 0, 10), new Date(2024, 0, 11)], 2, { backwards: true })).toEqual([new Date(2024, 0, 9), new Date(2024, 0, 8)]);
    });

    it('dates that do not step evenly are copied', () => {
        const dates = [new Date(2024, 0, 1), new Date(2024, 0, 2), new Date(2024, 0, 5)];
        expect(continueSeries(dates, 4)).toEqual([dates[0], dates[1], dates[2], dates[0]]);
    });

    it('dates with a time of day step by the elapsed time', () => {
        const a = new Date(2024, 0, 1, 10);
        const b = new Date(2024, 0, 1, 11, 30);
        expect(continueSeries([a, b], 1)).toEqual([new Date(2024, 0, 1, 13)]);
    });
});

describe('continueSeries: text', () => {
    it('one text with a number continues by 1 on a drag and copies with Ctrl held', () => {
        expect(continueSeries(['Item 1'], 3)).toEqual(['Item 2', 'Item 3', 'Item 4']);
        expect(continueSeries(['Item 1'], 2, { ctrl: true })).toEqual(['Item 1', 'Item 1']);
    });

    it('keeps the text around the number and its zero padding', () => {
        expect(continueSeries(['A-007-x'], 2)).toEqual(['A-008-x', 'A-009-x']);
        expect(continueSeries(['id09'], 2)).toEqual(['id10', 'id11']);
    });

    it('two such cells continue by their step', () => {
        expect(continueSeries(['Q1', 'Q3'], 2)).toEqual(['Q5', 'Q7']);
    });

    it('cells whose text around the number differs are copied', () => {
        expect(continueSeries(['Q1', 'R2'], 3)).toEqual(['Q1', 'R2', 'Q1']);
    });

    it('text without a number is copied as a cycle', () => {
        expect(continueSeries(['a', 'b'], 5)).toEqual(['a', 'b', 'a', 'b', 'a']);
    });

    it('text backwards', () => {
        expect(continueSeries(['Item 5'], 2, { backwards: true })).toEqual(['Item 4', 'Item 3']);
    });

    it('readTextNumber splits a text', () => {
        expect(readTextNumber('Item 007 b')).toEqual({ digits: 3, prefix: 'Item ', suffix: ' b', value: 7 });
        expect(readTextNumber('abc')).toBeNull();
        expect(readTextNumber('x5')).toMatchObject({ digits: 0, value: 5 });
    });
});

describe('continueSeries: edge cases', () => {
    it('nothing to continue gives nothing', () => {
        expect(continueSeries([], 3)).toEqual([]);
        expect(continueSeries([1, 2], 0)).toEqual([]);
    });

    it('mixed values are copied as a cycle', () => {
        expect(continueSeries([1, 'a', null], 4)).toEqual([1, 'a', null, 1]);
    });

    it('a backwards copy cycles from the end of the source', () => {
        expect(continueSeries(['a', 'b'], 3, { backwards: true })).toEqual(['b', 'a', 'b']);
    });
});

describe('fillHandlePlugin: fillRange', () => {
    it('drags a number down: two cells continue their step, one copies', () => {
        const h = setup();
        // Rows 0 and 1 (price 10 and 11) filled down to row 4.
        const result = h.fill.fillRange(R(0, 1, 2, 2), R(0, 4, 2, 2));
        expect(result.applied).toBe(3);
        expect(h.events[0]?.origin).toBe('fill');
        expect(h.events[0]?.changes.map((c) => [c.key, c.value])).toEqual([
            [3, 12],
            [4, 13],
            [5, 14]
        ]);
    });

    it('one text with a number continues by 1', () => {
        const h = setup();
        h.fill.fillRange(R(0, 0, 1, 1), R(0, 2, 1, 1));
        expect(h.events[0]?.changes.map((c) => c.value)).toEqual(['Item 3']);
    });

    it('each column continues its own values', () => {
        const h = setup();
        h.fill.fillRange(R(0, 1, 2, 3), R(0, 3, 2, 3));
        const byField = (f: string) => h.events[0]?.changes.filter((c) => c.field === f).map((c) => c.value);
        expect(byField('price')).toEqual([12, 13]);
        expect(byField('qty')).toEqual([4, 6]);
    });

    it('fills up, continuing before the first cell', () => {
        const h = setup();
        h.fill.fillRange(R(4, 5, 2, 2), R(2, 5, 2, 2));
        expect(h.events[0]?.changes.map((c) => [c.key, c.value]).sort()).toEqual([
            [3, 1003],
            [4, 1014]
        ]);
    });

    it('fills to the right, each row continuing its own values', () => {
        const h = setup();
        h.fill.fillRange(R(0, 1, 2, 2), R(0, 1, 2, 3));
        expect(h.events[0]?.changes.map((c) => [c.key, c.field, c.value])).toEqual([
            [1, 'qty', 10],
            [2, 'qty', 11]
        ]);
    });

    it('fills to the left', () => {
        const h = setup();
        h.fill.fillRange(R(0, 0, 3, 3), R(0, 0, 2, 3));
        expect(h.events[0]?.changes[0]).toMatchObject({ field: 'price', key: 1, value: 0 });
    });

    it('Ctrl steps one number by 1 where a plain drag copies it', () => {
        const h = setup();
        h.fill.fillRange(R(0, 0, 3, 3), R(0, 2, 3, 3), { ctrl: true });
        expect(h.events[0]?.changes.map((c) => c.value)).toEqual([1, 2]);
        const copy = setup();
        copy.fill.fillRange(R(0, 0, 3, 3), R(0, 2, 3, 3));
        expect(copy.events[0]?.changes.map((c) => c.value)).toEqual([0, 0]);
    });

    it('keeps the filled block selected and announces the count', () => {
        const h = setup();
        const spoken: string[] = [];
        h.engine.events.on('announcement', (a) => spoken.push(a.text));
        h.fill.fillRange(R(0, 1, 2, 2), R(0, 4, 2, 2));
        const [range] = h.engine.getSelection().ranges;
        expect(range).toMatchObject({ end: { field: 'price', rowKey: 5 }, start: { field: 'price', rowKey: 1 } });
        expect(spoken).toContain('Filled 3 cells');
    });

    it('skips read only cells and reports them', () => {
        const h = setup([], {});
        h.engine.use('editing')?.configure({ cellEditable: (row) => (row as { id: number }).id !== 4 });
        const result = h.fill.fillRange(R(0, 1, 2, 2), R(0, 4, 2, 2));
        expect(result).toMatchObject({ applied: 2, skipped: 1 });
    });

    it('an extent that is the source itself fills nothing', () => {
        const h = setup();
        expect(h.fill.fillRange(R(0, 1, 2, 2), R(0, 1, 2, 2))).toEqual({ applied: 0, rejected: 0, skipped: 0 });
        expect(h.events).toHaveLength(0);
    });

    it('a fill is one history step', () => {
        const h = setup([historyPlugin()]);
        const before = h.rows.map((r) => r.price);
        h.fill.fillRange(R(0, 1, 2, 2), R(0, 5, 2, 2));
        expect(h.rows.map((r) => r.price).slice(0, 6)).toEqual([10, 11, 12, 13, 14, 15]);
        expect(h.engine.use('history')?.getState().undo).toBe(1);
        h.engine.use('history')?.undo();
        expect(h.rows.map((r) => r.price)).toEqual(before);
    });

    it('without the editing plugin it reports the missing plugin once and fills nothing', () => {
        const reportError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const h = makeEditEngine([fillHandlePlugin()]);
        const fill = h.engine.use('fillHandle')!;
        expect(fill.fillRange(R(0, 1, 2, 2), R(0, 3, 2, 2))).toEqual({ applied: 0, rejected: 0, skipped: 0 });
        fill.fillRange(R(0, 1, 2, 2), R(0, 3, 2, 2));
        expect(reportError).toHaveBeenCalledTimes(1);
    });
});

describe('fillHandlePlugin: Ctrl+D and Ctrl+R', () => {
    it('Ctrl+D copies the first row of the range into the rows below', () => {
        const h = setup();
        const result = h.fill.fillSelection('down', R(1, 3, 1, 2));
        expect(result.applied).toBe(4);
        expect(h.events[0]?.changes.map((c) => [c.key, c.field, c.value])).toEqual([
            [3, 'name', 'Item 2'],
            [3, 'price', 11],
            [4, 'name', 'Item 2'],
            [4, 'price', 11]
        ]);
    });

    it('a range one row tall takes the row above', () => {
        const h = setup();
        h.fill.fillSelection('down', R(3, 3, 1, 2));
        expect(h.events[0]?.changes.map((c) => [c.key, c.field, c.value])).toEqual([
            [4, 'name', 'z3'],
            [4, 'price', 1009]
        ]);
    });

    it('the first row has no row above', () => {
        const h = setup();
        expect(h.fill.fillSelection('down', R(0, 0, 1, 2)).applied).toBe(0);
    });

    it('Ctrl+R copies the first column into the columns to its right', () => {
        const h = setup();
        h.fill.fillSelection('right', R(0, 1, 2, 3));
        expect(h.events[0]?.changes.map((c) => [c.key, c.field, c.value])).toEqual([
            [1, 'qty', 10],
            [2, 'qty', 11]
        ]);
    });

    it('a range one column wide takes the column to the left', () => {
        const h = setup();
        h.fill.fillSelection('right', R(0, 0, 3, 3));
        expect(h.events[0]?.changes[0]).toMatchObject({ field: 'qty', key: 1, value: 10 });
    });

    it('uses the range selected last when none is given', () => {
        const h = setup();
        h.engine.setSelection({ ...createSelection(), ranges: [{ end: { field: 'name', rowKey: 4 }, start: { field: 'name', rowKey: 2 } }] });
        h.fill.fillSelection('down');
        expect(h.events[0]?.changes.map((c) => c.key)).toEqual([3, 4]);
    });

    it('the keys run the commands and keep the block selected', () => {
        const h = setup();
        h.engine.setSelection({ ...createSelection(), ranges: [{ end: { field: 'name', rowKey: 4 }, start: { field: 'name', rowKey: 2 } }] });
        h.engine.focusCell(2, 'name');
        const mod = { altKey: false, ctrlKey: !h.engine.options.mac, metaKey: h.engine.options.mac, shiftKey: false };
        expect(h.engine.handleKey({ ...mod, key: 'd' })).toMatchObject({ command: 'fillHandle.down', handled: true });
        expect(h.events).toHaveLength(1);
        expect(h.engine.getSelection().ranges).toHaveLength(1);
        expect(h.engine.handleKey({ ...mod, key: 'r' })).toMatchObject({ command: 'fillHandle.right' });
    });

    it('nothing selected fills nothing', () => {
        const h = setup();
        expect(h.fill.fillSelection('down').applied).toBe(0);
    });
});

describe('fillHandlePlugin: double click', () => {
    it('reads the column left of the range down to the first empty cell', () => {
        const h = setup();
        h.rows = h.rows.map((r) => (r.id > 6 ? { ...r, name: '' } : r));
        h.engine.setData(h.rows);
        // The range is the price cell of row 0; the name column (left) holds text down to row 5.
        expect(h.fill.autoFillExtent(R(0, 0, 2, 2))).toEqual(R(0, 5, 2, 2));
    });

    it('uses the right column when the left one is empty below the range', () => {
        const h = setup();
        h.rows = h.rows.map((r) => ({ ...r, name: '' }));
        h.engine.setData(h.rows);
        expect(h.fill.autoFillExtent(R(0, 0, 2, 2))).toEqual(R(0, 11, 2, 2));
    });

    it('nothing happens when no neighbor has a value below the range', () => {
        const h = setup();
        h.rows = h.rows.map((r) => ({ ...r, name: '', qty: null as never }));
        h.engine.setData(h.rows);
        expect(h.fill.autoFillExtent(R(0, 0, 2, 2))).toBeNull();
    });

    it('reads at most the limit', () => {
        const h = setup();
        expect(h.fill.autoFillExtent(R(0, 0, 2, 2), 3)).toEqual(R(0, 3, 2, 2));
    });

    it('a range at the end of the data has nothing below it', () => {
        const h = setup();
        expect(h.fill.autoFillExtent(R(11, 11, 2, 2))).toBeNull();
    });
});
