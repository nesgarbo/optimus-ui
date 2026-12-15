import { describe, expect, it } from 'vitest';
import { flashFactor } from './flash';

describe('flashFactor', () => {
    it('starts bright and decays', () => {
        expect(flashFactor(0, 1000)).toBeGreaterThan(flashFactor(0.5, 1000));
        expect(flashFactor(0.5, 1000)).toBeGreaterThan(1);
    });
    it('caps the peak', () => {
        expect(flashFactor(0, 1000)).toBe(75);
    });
    it('stays dark during the timeout and then repeats', () => {
        expect(flashFactor(1.5, 1000)).toBe(0);
        expect(flashFactor(2.25, 1000)).toBe(75);
    });
});
