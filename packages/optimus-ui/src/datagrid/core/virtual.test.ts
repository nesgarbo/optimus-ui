import { describe, expect, it } from 'vitest';
import { createDataGridEngine } from './engine';
import { frozenPlugin } from './frozen';
import {
    baseRowHeight,
    computeColumnWindow,
    computeRowWindow,
    createRowLayout,
    createScrollScale,
    DATA_GRID_DENSITY_ROW_HEIGHTS,
    DataGridColumnTrack,
    FixedRowLayout,
    rowHeightModeOf,
    rowsPerPage,
    scrollLeftForColumn,
    scrollTopForRow,
    VariableRowLayout
} from './virtual';
import { makeEngine, makeProducts, type Product } from './testing';

describe('row heights', () => {
    it('density presets: compact 32, comfortable 48, standard keeps rowHeight', () => {
        expect(DATA_GRID_DENSITY_ROW_HEIGHTS).toEqual({ comfortable: 48, compact: 32 });
        expect(baseRowHeight('compact', 99)).toBe(32);
        expect(baseRowHeight('comfortable', 99)).toBe(48);
        expect(baseRowHeight('standard', 55)).toBe(55);
        expect(baseRowHeight('standard', undefined)).toBe(40);
        expect(baseRowHeight(undefined, null)).toBe(40);
        expect(baseRowHeight('standard', -4)).toBe(40);
    });

    it('rowHeightModeOf reads the input', () => {
        expect(rowHeightModeOf(40)).toBe('fixed');
        expect(rowHeightModeOf(undefined)).toBe('fixed');
        expect(rowHeightModeOf('auto')).toBe('auto');
        expect(rowHeightModeOf(() => 3)).toBe('function');
    });
});

describe('FixedRowLayout', () => {
    it('is O(1) and exact for a million rows', () => {
        const layout = new FixedRowLayout(1_000_000, 40);
        expect(layout.totalHeight).toBe(40_000_000);
        expect(layout.offsetOf(500_000)).toBe(20_000_000);
        expect(layout.indexAtOffset(20_000_039)).toBe(500_000);
        expect(layout.indexAtOffset(20_000_040)).toBe(500_001);
        expect(layout.indexAtOffset(-5)).toBe(0);
        expect(layout.indexAtOffset(1e12)).toBe(999_999);
        expect(layout.heightOf(0)).toBe(40);
        expect(layout.heightOf(-1)).toBe(0);
    });

    it('an empty list has no row at any offset', () => {
        const layout = new FixedRowLayout(0, 40);
        expect(layout.indexAtOffset(10)).toBe(-1);
        expect(layout.totalHeight).toBe(0);
    });
});

describe('VariableRowLayout', () => {
    it('starts with the estimated height and answers offsets and rows at offsets', () => {
        const layout = new VariableRowLayout(10, 30);
        expect(layout.totalHeight).toBe(300);
        expect(layout.offsetOf(4)).toBe(120);
        expect(layout.indexAtOffset(119)).toBe(3);
        expect(layout.indexAtOffset(120)).toBe(4);
        expect(layout.isMeasured(4)).toBe(false);
    });

    it('a measured height moves every row after it and the total', () => {
        const layout = new VariableRowLayout(10, 30);
        expect(layout.setHeight(2, 100)).toBe(true);
        expect(layout.setHeight(2, 100)).toBe(false);
        expect(layout.totalHeight).toBe(370);
        expect(layout.offsetOf(3)).toBe(160);
        expect(layout.offsetOf(10)).toBe(370);
        expect(layout.indexAtOffset(59)).toBe(1);
        expect(layout.indexAtOffset(60)).toBe(2);
        expect(layout.indexAtOffset(159)).toBe(2);
        expect(layout.indexAtOffset(160)).toBe(3);
        expect(layout.isMeasured(2)).toBe(true);
    });

    it('stays consistent with a brute force sum over random updates', () => {
        const n = 257;
        const layout = new VariableRowLayout(n, 20);
        const heights = new Array(n).fill(20) as number[];
        let seed = 7;
        const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
        for (let i = 0; i < 400; i++) {
            const index = Math.floor(rand() * n);
            const h = 5 + Math.floor(rand() * 200);
            layout.setHeight(index, h);
            heights[index] = h;
        }
        let sum = 0;
        for (let i = 0; i < n; i++) {
            expect(layout.offsetOf(i)).toBe(sum);
            expect(layout.indexAtOffset(sum + heights[i]! / 2)).toBe(i);
            sum += heights[i]!;
        }
        expect(layout.totalHeight).toBe(sum);
    });

    it('ignores a bad height or index', () => {
        const layout = new VariableRowLayout(3, 10);
        expect(layout.setHeight(9, 5)).toBe(false);
        expect(layout.setHeight(1, -2)).toBe(false);
        expect(layout.setHeight(1, NaN)).toBe(false);
        expect(layout.totalHeight).toBe(30);
    });

    it('createRowLayout: fixed gives the O(1) layout, function fills known heights, auto uses the estimate until measured', () => {
        expect(createRowLayout({ baseHeight: 40, count: 5, mode: 'fixed' })).toBeInstanceOf(FixedRowLayout);
        const fn = createRowLayout({ baseHeight: 40, count: 4, heightAt: (i) => (i === 1 ? 64 : null), mode: 'function' });
        expect([0, 1, 2, 3].map((i) => fn.heightOf(i))).toEqual([40, 64, 40, 40]);
        const auto = createRowLayout({ baseHeight: 40, count: 3, estimatedHeight: 80, heightAt: (i) => (i === 0 ? 20 : undefined), mode: 'auto' });
        expect([0, 1, 2].map((i) => auto.heightOf(i))).toEqual([40, 80, 80]);
    });
});

describe('the row window', () => {
    it('draws four rows before and five after the rows in view when no overscan is set (as the original)', () => {
        const layout = new FixedRowLayout(100_000, 40);
        const w = computeRowWindow(layout, { scrollTop: 40_000, viewportHeight: 339 });
        expect(w.range).toEqual({ first: 1000, last: 1008 });
        expect(w.rowStart).toBe(996);
        expect(w.rowEnd).toBe(1014);
    });
    it('draws the rows in view plus the overscan', () => {
        const layout = new FixedRowLayout(1000, 40);
        const w = computeRowWindow(layout, { overscan: 2, scrollTop: 400, viewportHeight: 200 });
        expect(w.range).toEqual({ first: 10, last: 14 });
        expect(w.rowStart).toBe(8);
        expect(w.rowEnd).toBe(17);
        expect(w.offsetY).toBe(320);
        expect(w.scrollHeight).toBe(40_000);
    });

    it('clamps at the start and the end of the list', () => {
        const layout = new FixedRowLayout(20, 40);
        const top = computeRowWindow(layout, { overscan: 5, scrollTop: 0, viewportHeight: 100 });
        expect(top.rowStart).toBe(0);
        const bottom = computeRowWindow(layout, { overscan: 5, scrollTop: 10_000, viewportHeight: 100 });
        expect(bottom.rowEnd).toBe(20);
        expect(bottom.range.last).toBe(19);
    });

    it('a viewport that ends exactly at a row boundary does not draw the next row as in view', () => {
        const layout = new FixedRowLayout(100, 40);
        const w = computeRowWindow(layout, { overscan: 0, scrollTop: 0, viewportHeight: 120 });
        expect(w.range).toEqual({ first: 0, last: 2 });
    });

    it('an empty list draws nothing', () => {
        expect(computeRowWindow(new FixedRowLayout(0, 40), { scrollTop: 0, viewportHeight: 300 })).toMatchObject({ rowEnd: 0, rowStart: 0, range: { first: -1, last: -1 } });
    });

    it('works over rows of their own heights', () => {
        const layout = new VariableRowLayout(100, 40);
        layout.setHeight(0, 200);
        const w = computeRowWindow(layout, { overscan: 0, scrollTop: 100, viewportHeight: 200 });
        expect(w.range.first).toBe(0);
        expect(w.range.last).toBe(3);
        expect(w.offsetY).toBe(0);
    });

    it('rowsPerPage counts the rows that fit from a row, at least one', () => {
        const layout = new FixedRowLayout(100, 40);
        expect(rowsPerPage(layout, 0, 400)).toBe(9);
        expect(rowsPerPage(layout, 0, 10)).toBe(1);
        expect(rowsPerPage(new FixedRowLayout(0, 40), 0, 400)).toBe(1);
    });
});

describe('tall lists', () => {
    it('the default cap is the original 8,900,000 px: 10M rows of 40 px scale to 44.94 px a pixel', () => {
        const layout = new FixedRowLayout(10_000_000, 40);
        const scale = createScrollScale(layout.totalHeight, 419);
        expect(scale.physicalHeight).toBe(8_900_000);
        const at4000 = computeRowWindow(layout, { scale, scrollTop: 4000, viewportHeight: 419 });
        expect(at4000.rowStart).toBe(4491 - 1);
    });

    it('follows the bar pixel for pixel near the anchor and maps it to the whole list on a long jump, as the original does', () => {
        const layout = new FixedRowLayout(10_000_000, 40);
        let scale = createScrollScale(layout.totalHeight, 419);
        expect(scale.needsAnchor(0)).toBe(true);
        const anchor = scale.anchorAt(0);
        scale = createScrollScale(layout.totalHeight, 419, undefined, anchor);
        expect(scale.needsAnchor(1500)).toBe(false);
        // The original, read at the row at the top: scroll position 400 -> row 10, 1500 -> row 37 (the list moves with the bar).
        expect(scale.toVirtual(400)).toBe(400);
        expect(scale.toVirtual(1500)).toBe(1500);
        // 4 viewports (1,676 px) away the bar maps to the whole list: 2,500 -> row 2,809 (drawn from id 2,806) (scroll 2,500 times 44.94 px).
        expect(scale.needsAnchor(2500)).toBe(true);
        expect(Math.floor(scale.toVirtual(2500) / 40)).toBe(2809);
        const moved = scale.anchorAt(5000);
        const again = createScrollScale(layout.totalHeight, 419, undefined, moved);
        expect(again.toVirtual(5100)).toBe(moved.virtual + 100);
        expect(again.toVirtual(4900)).toBe(moved.virtual - 100);
        // An anchor for another viewport height is not used.
        expect(createScrollScale(layout.totalHeight, 500, undefined, moved).anchor).toBeNull();
    });

    it('a list under the limit is not scaled', () => {
        const scale = createScrollScale(10_000, 500, 10_000_000);
        expect(scale.scaled).toBe(false);
        expect(scale.toVirtual(123)).toBe(123);
        expect(scale.physicalHeight).toBe(10_000);
    });

    it('a list over the limit scales the scroll range, so the bar still spans every row', () => {
        const layout = new FixedRowLayout(1_000_000, 40);
        const scale = createScrollScale(layout.totalHeight, 500, 10_000_000);
        expect(scale.scaled).toBe(true);
        expect(scale.physicalHeight).toBe(10_000_000);
        expect(scale.toVirtual(0)).toBe(0);
        expect(scale.toVirtual(10_000_000 - 500)).toBeCloseTo(layout.totalHeight - 500, 0);
        const end = computeRowWindow(layout, { overscan: 0, scale, scrollTop: 10_000_000 - 500, viewportHeight: 500 });
        expect(end.range.last).toBe(999_999);
        const mid = computeRowWindow(layout, { overscan: 0, scale, scrollTop: 5_000_000, viewportHeight: 500 });
        expect(mid.range.first).toBeGreaterThan(400_000);
        expect(mid.range.first).toBeLessThan(600_000);
        expect(mid.offsetY).toBeGreaterThan(4_999_000);
        expect(mid.offsetY).toBeLessThan(5_000_100);
    });

    it('scrollToRow lands on the exact row even when the range is scaled', () => {
        const layout = new FixedRowLayout(1_000_000, 40);
        const scale = createScrollScale(layout.totalHeight, 500, 10_000_000);
        const top = scrollTopForRow(layout, { align: 'start', index: 750_000, scale, scrollTop: 0, viewportHeight: 500 });
        const w = computeRowWindow(layout, { overscan: 0, scale, scrollTop: top, viewportHeight: 500 });
        expect(w.range.first).toBe(750_000);
    });
});

describe('scroll targets for rows', () => {
    const layout = new FixedRowLayout(100, 40);
    const base = { scrollTop: 400, viewportHeight: 200 };

    it('start puts the row at the top, and is the default', () => {
        expect(scrollTopForRow(layout, { ...base, index: 50 })).toBe(2000);
        expect(scrollTopForRow(layout, { ...base, align: 'start', index: 50 })).toBe(2000);
    });

    it('center and end', () => {
        expect(scrollTopForRow(layout, { ...base, align: 'center', index: 50 })).toBe(2000 - 80);
        expect(scrollTopForRow(layout, { ...base, align: 'end', index: 50 })).toBe(2040 - 200);
    });

    it('nearest leaves a visible row alone and moves the least otherwise', () => {
        expect(scrollTopForRow(layout, { ...base, align: 'nearest', index: 11 })).toBe(400);
        expect(scrollTopForRow(layout, { ...base, align: 'nearest', index: 2 })).toBe(80);
        expect(scrollTopForRow(layout, { ...base, align: 'nearest', index: 30 })).toBe(1240 - 200);
    });

    it('clamps to the list', () => {
        expect(scrollTopForRow(layout, { ...base, align: 'start', index: 99 })).toBe(4000 - 200);
        expect(scrollTopForRow(layout, { ...base, align: 'center', index: 0 })).toBe(0);
        expect(scrollTopForRow(layout, { ...base, index: 5000 })).toBe(4000 - 200);
    });
});

describe('the column window', () => {
    const track = new DataGridColumnTrack(Array.from({ length: 16384 }, () => 100));

    it('knows the width and offsets of thousands of columns', () => {
        expect(track.totalWidth).toBe(1_638_400);
        expect(track.offsetOf(10)).toBe(1000);
        expect(track.indexAtOffset(1050)).toBe(10);
        expect(track.indexAtOffset(-1)).toBe(0);
        expect(track.indexAtOffset(1e9)).toBe(16383);
    });

    it('draws only the columns in view plus the overscan', () => {
        const w = computeColumnWindow(track, { overscan: 2, scrollLeft: 5000, viewportWidth: 1000 });
        expect(w.range).toEqual({ first: 50, last: 59 });
        expect(w.colStart).toBe(48);
        expect(w.colEnd).toBe(62);
        expect(w.offsetX).toBe(4800);
    });

    it('the frozen columns take room from the center viewport', () => {
        const w = computeColumnWindow(track, { frozenEndWidth: 100, frozenStartWidth: 300, overscan: 0, scrollLeft: 5000, viewportWidth: 1000 });
        expect(w.range).toEqual({ first: 50, last: 55 });
    });

    it('clamps at both ends and handles no columns', () => {
        expect(computeColumnWindow(track, { overscan: 3, scrollLeft: 0, viewportWidth: 300 }).colStart).toBe(0);
        expect(computeColumnWindow(track, { overscan: 3, scrollLeft: 1e12, viewportWidth: 300 }).colEnd).toBe(16384);
        expect(computeColumnWindow(new DataGridColumnTrack([]), { scrollLeft: 0, viewportWidth: 300 })).toMatchObject({ colEnd: 0, range: { first: -1, last: -1 } });
    });

    it('scrollLeftForColumn: nearest, start, center, end', () => {
        const t = new DataGridColumnTrack(Array.from({ length: 50 }, () => 100));
        const base = { scrollLeft: 1000, viewportWidth: 500 };
        expect(scrollLeftForColumn(t, { ...base, index: 11 })).toBe(1000);
        expect(scrollLeftForColumn(t, { ...base, index: 2 })).toBe(200);
        expect(scrollLeftForColumn(t, { ...base, index: 30 })).toBe(3100 - 500);
        expect(scrollLeftForColumn(t, { ...base, align: 'start', index: 20 })).toBe(2000);
        expect(scrollLeftForColumn(t, { ...base, align: 'center', index: 20 })).toBe(2000 - 200);
        expect(scrollLeftForColumn(t, { ...base, align: 'end', index: 20 })).toBe(2100 - 500);
        expect(scrollLeftForColumn(t, { ...base, frozenStartWidth: 100, align: 'end', index: 20 })).toBe(2100 - 400);
    });
});

describe('the engine window', () => {
    function big(extra: Record<string, unknown> = {}, count = 100_000) {
        const engine = createDataGridEngine<Product>({ data: makeProducts(count), dataKey: 'id', rowHeight: 40, overscan: 3, ...extra } as never);
        [{ field: 'id', width: 60, frozen: 'start' as const }, ...Array.from({ length: 30 }, (_, i) => ({ field: `c${i}`, width: 100 }))].forEach((d, i) => engine.registerColumn(d, i));
        engine.setViewport({ height: 440, scrollLeft: 0, scrollTop: 0, width: 1000 });
        return engine;
    }

    it('the window follows the scroll position and the header height', () => {
        const engine = big();
        let w = engine.getWindow();
        expect([w.rowStart, w.rowEnd]).toEqual([0, 3 + 1 + 9]);
        engine.setViewport({ scrollTop: 4000 });
        w = engine.getWindow();
        expect(w.rowStart).toBe(97);
        expect(w.scrollHeight).toBe(4_000_000);
        expect(engine.getRowWindow()).toEqual({ first: 100, last: 109 });
    });

    it('a tall list scales its scroll range by the whole viewport height, header included, like the original', () => {
        const engine = big({}, 300_000);
        engine.setViewport({ height: 419, scrollTop: 4_449_811 });
        const factor = (300_000 * 40 - 419) / (8_900_000 - 419);
        expect(engine.getWindow().scrollHeight).toBe(8_900_000);
        expect(engine.getRowWindow()?.first).toBe(Math.floor((4_449_811 * factor) / 40));
    });

    it('keeps the drawn rows while the view stays inside them, as the original does (read at 100 px steps)', () => {
        const engine = big({ overscan: undefined });
        engine.setViewport({ height: 419, scrollTop: 0 });
        const starts: number[] = [];
        for (const top of [0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1500]) {
            engine.setViewport({ scrollTop: top });
            starts.push(engine.getWindow().rowStart);
        }
        // The original's first drawn id by scroll position (ids are row + 1): a new set only when the view leaves the drawn one.
        expect(starts.map((row) => row + 1)).toEqual([1, 1, 2, 2, 7, 7, 12, 12, 17, 17, 22, 22, 34]);
        // Back inside the drawn rows nothing is drawn again.
        engine.setViewport({ scrollTop: 1450 });
        expect(engine.getWindow().rowStart + 1).toBe(34);
    });

    it('a jump to the last row of a tall list lands where the end of the list meets the end of the element', () => {
        const engine = big({}, 300_000);
        engine.setViewport({ height: 419 });
        // 8.9M px of rows, a 40 px header over a 419 px element: the scroll bar ends at 8,899,621.
        expect(engine.scrollToRow(299_999)?.scrollTop).toBe(8_899_621);
    });

    it('density changes the row height', () => {
        const engine = big();
        engine.setDensity('compact');
        expect(engine.getWindow().scrollHeight).toBe(3_200_000);
    });

    it('column window: frozen columns are always drawn and the center follows scrollLeft', () => {
        const engine = big();
        engine.setViewport({ scrollLeft: 1500 });
        const rendered = engine.renderedColumns();
        expect(rendered[0]).toBe('id');
        expect(rendered).toContain('c15');
        expect(rendered).not.toContain('c0');
        expect(engine.getWindow().scrollWidth).toBe(3000);
    });

    it('a row height function gives rows of their own heights and keeps scrolling exact', () => {
        const engine = big({ rowHeight: (item: Product) => (item.id % 2 === 0 ? 80 : 40) }, 1000);
        expect(engine.getWindow().scrollHeight).toBe(500 * 80 + 500 * 40);
        const target = engine.scrollToRow(10, { align: 'start' })!;
        expect(target.scrollTop).toBe(5 * 80 + 5 * 40);
        engine.setViewport({ scrollTop: target.scrollTop });
        expect(engine.getRowWindow()?.first).toBe(10);
    });

    it('resetRowHeights asks the function again', () => {
        let tall = false;
        const engine = big({ rowHeight: () => (tall ? 100 : 40) }, 100);
        expect(engine.getWindow().scrollHeight).toBe(4000);
        tall = true;
        expect(engine.getWindow().scrollHeight).toBe(4000);
        engine.resetRowHeights();
        expect(engine.getWindow().scrollHeight).toBe(10_000);
    });

    it('auto rows use estimatedRowHeight until measured, then keep the measured height through a sort', () => {
        const engine = big({ rowHeight: 'auto', estimatedRowHeight: 60 }, 100);
        expect(engine.getWindow().scrollHeight).toBe(6000);
        engine.setMeasuredRowHeight(0, 120);
        expect(engine.getWindow().scrollHeight).toBe(6060);
        engine.setMeasuredRowHeight(0, 10);
        expect(engine.getWindow().scrollHeight).toBe(6000 + 40 - 60);
        engine.setMeasuredRowHeight(0, 120);
        const key = engine.getKey(0);
        engine.setSort([{ field: 'id', order: -1 }]);
        expect(engine.getWindow().scrollHeight).toBe(6060);
        expect(engine.getViewIndexOfKey(key)).toBe(99);
        expect(engine.getRowLayout().heightOf(99)).toBe(120);
    });

    it('scrollToRow by index or by key, and null for a row that does not exist', () => {
        const engine = big();
        expect(engine.scrollToRow(500, { align: 'start' })).toEqual({ index: 500, scrollTop: 20_000 });
        expect(engine.scrollToRow({ key: 70_000 }, { align: 'start' })?.index).toBe(69_999);
        expect(engine.scrollToRow({ key: 'zzz' as never })).toBeNull();
        expect(engine.scrollToRow(-1)).toBeNull();
        expect(engine.scrollToRow(1e9)).toBeNull();
    });

    it('scrollToCell gives both offsets, nearest by default, and focuses on request', () => {
        const engine = big();
        const target = engine.scrollToCell(100, 'c20', { align: 'nearest', focus: true })!;
        expect(target.scrollTop).toBeGreaterThan(0);
        expect(target.scrollLeft).toBeGreaterThan(0);
        expect(engine.getActiveCell()).toEqual({ field: 'c20', key: 101 });
        expect(engine.scrollToCell(1, 'nope')).toBeNull();
        const frozen = engine.scrollToCell(1, 'id')!;
        expect(frozen.scrollLeft).toBe(0);
    });

    it('frozen rows are outside the scrolling rows: scrollToRow of a frozen row does not move', () => {
        const rows = makeProducts(50);
        const engine = createDataGridEngine<Product>({ data: rows, dataKey: 'id', plugins: [frozenPlugin()], frozenValue: [rows[40]!], rowHeight: 40 });
        engine.registerColumn({ field: 'id' });
        engine.setViewport({ height: 440, width: 800, scrollTop: 200 });
        expect(engine.scrollToRow(0)).toEqual({ index: 0, scrollTop: 200 });
        const layout = engine.getRowLayout();
        expect(layout.count).toBe(49);
        const w = engine.getWindow();
        expect(w.rowStart).toBeGreaterThanOrEqual(1);
    });

    it('emits rowWindowChange when the first or last row in view changes, and endReached at the end', () => {
        const engine = makeEngine({ rowHeight: 40, overscan: 1 }, 50);
        const windows: unknown[] = [];
        const reached = vi_fn();
        engine.events.on('rowWindowChange', (w) => windows.push(w));
        engine.events.on('endReached', reached);
        engine.setViewport({ height: 240, width: 600, scrollTop: 0 });
        engine.setViewport({ scrollTop: 10 });
        engine.setViewport({ scrollTop: 400 });
        engine.setViewport({ scrollTop: 1000 });
        engine.setViewport({ scrollTop: 1800 });
        expect(windows[0]).toEqual({ first: 0, last: 4 });
        expect(windows.length).toBeGreaterThan(2);
        expect(reached.calls).toBe(1);
    });
});

function vi_fn() {
    const fn = Object.assign(
        () => {
            fn.calls++;
        },
        { calls: 0 }
    );
    return fn;
}
