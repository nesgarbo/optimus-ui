import { describe, expect, it, vi } from 'vitest';
import { createDataGridEngine } from './engine';
import { isTextTruncated, REVEAL_TRUNCATED_CLASS, revealTruncatedPlugin, tooltipPlugin } from './ui-plugins';
import { makeProducts, type Product } from './testing';

const make = () => {
    const engine = createDataGridEngine<Product>({ data: makeProducts(6), dataKey: 'id', plugins: [tooltipPlugin(), revealTruncatedPlugin()] });
    engine.registerColumn({ description: 'The name of the product', field: 'name', tooltip: (row: Product, value: unknown) => (row.id === 2 ? '' : `${String(value)} (id ${row.id})`) } as never, 0);
    engine.registerColumn(
        {
            field: 'price',
            dataType: 'number',
            tooltip: () => {
                throw new Error('bad');
            },
            description: ''
        } as never,
        1
    );
    engine.registerColumn({ field: 'category', valueFormatter: (v: unknown) => `<<${String(v)}>>` } as never, 2);
    engine.ready();
    return engine;
};

describe('tooltipPlugin', () => {
    it('gives the description of a column as the tooltip of its header', () => {
        const api = make().use('tooltip')!;
        expect(api.getColumnDescription('name')).toBe('The name of the product');
        expect(api.getColumnDescription('price')).toBeNull();
        expect(api.getColumnDescription('nope')).toBeNull();
    });

    it('gives the tooltip a column function makes for a cell', () => {
        const api = make().use('tooltip')!;
        expect(api.getCellTooltip(1, 'name')).toBe('Bracelet (id 1)');
        expect(api.getCellTooltip(3, 'name')).toBe('Headphones (id 3)');
    });

    it('an empty text shows none', () => {
        const api = make().use('tooltip')!;
        expect(api.getCellTooltip(2, 'name')).toBeNull();
    });

    it('a column with no tooltip function or a key with no row has none', () => {
        const api = make().use('tooltip')!;
        expect(api.getCellTooltip(1, 'category')).toBeNull();
        expect(api.getCellTooltip(99, 'name')).toBeNull();
    });

    it('a tooltip function that throws gives none and is reported once', () => {
        const reportError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const api = make().use('tooltip')!;
        expect(api.getCellTooltip(1, 'price')).toBeNull();
        expect(api.getCellTooltip(2, 'price')).toBeNull();
        expect(reportError).toHaveBeenCalledTimes(1);
    });

    it('runs the function only for the cell asked about', () => {
        const calls = vi.fn(() => 'tip');
        const engine = createDataGridEngine<Product>({ data: makeProducts(1000), dataKey: 'id', plugins: [tooltipPlugin()] });
        engine.registerColumn({ field: 'name', tooltip: calls } as never, 0);
        engine.use('tooltip')!.getCellTooltip(5, 'name');
        expect(calls).toHaveBeenCalledTimes(1);
    });

    it('is enabled', () => {
        expect(make().use('tooltip')!.enabled).toBe(true);
    });
});

describe('revealTruncatedPlugin', () => {
    it('gives the whole text a cell shows', () => {
        const api = make().use('revealTruncated')!;
        expect(api.getFullText(1, 'category')).toBe('<<Accessories>>');
        expect(api.getFullText(1, 'name')).toBe('Bracelet');
    });

    it('a key with no row has no text', () => {
        expect(make().use('revealTruncated')!.getFullText(99, 'name')).toBe('');
    });

    it('isTextTruncated compares the scroll size with the client size', () => {
        expect(isTextTruncated({ clientHeight: 20, clientWidth: 100, scrollHeight: 20, scrollWidth: 140 })).toBe(true);
        expect(isTextTruncated({ clientHeight: 20, clientWidth: 100, scrollHeight: 60, scrollWidth: 100 })).toBe(true);
        expect(isTextTruncated({ clientHeight: 20, clientWidth: 100, scrollHeight: 20, scrollWidth: 100 })).toBe(false);
    });

    it('a fraction of a pixel of rounding does not count', () => {
        expect(isTextTruncated({ clientHeight: 20, clientWidth: 100, scrollHeight: 21, scrollWidth: 101 })).toBe(false);
        expect(isTextTruncated({ clientHeight: 20, clientWidth: 100, scrollHeight: 21, scrollWidth: 102 })).toBe(true);
        expect(isTextTruncated({ clientHeight: 20, clientWidth: 100, scrollHeight: 21, scrollWidth: 101 }, 0)).toBe(true);
    });

    it('the layer has the class of the original', () => {
        expect(REVEAL_TRUNCATED_CLASS).toBe('p-data-grid-overflow-reveal');
    });
});
