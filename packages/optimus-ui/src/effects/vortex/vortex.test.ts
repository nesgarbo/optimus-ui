import { describe, expect, it } from 'vitest';
import { gradientPair } from './vortex';

describe('gradientPair', () => {
    it('duplicates a single color', () => {
        expect(gradientPair(['#fff'])).toEqual(['#fff', '#fff']);
    });
    it('keeps two colors', () => {
        expect(gradientPair(['#000', '#fff'])).toEqual(['#000', '#fff']);
    });
    it('rejects empty and oversized lists', () => {
        expect(() => gradientPair([])).toThrow();
        expect(() => gradientPair(['a', 'b', 'c'])).toThrow();
    });
});
