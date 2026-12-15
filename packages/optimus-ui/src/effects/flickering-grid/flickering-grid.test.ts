import { describe, expect, it } from 'vitest';
import { gridSize } from './flickering-grid.logic';

describe('gridSize', () => {
    it('rounds up to cover the area', () => expect(gridSize(100, 50, 4, 6)).toEqual({ cols: 10, rows: 5 }));
    it('rounds partial cells up', () => expect(gridSize(101, 51, 4, 6)).toEqual({ cols: 11, rows: 6 }));
    it('never divides by zero', () => expect(gridSize(10, 10, 0, 0)).toEqual({ cols: 10, rows: 10 }));
});
