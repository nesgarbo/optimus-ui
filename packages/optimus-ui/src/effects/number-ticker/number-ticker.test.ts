import { describe, expect, it } from 'vitest';
import { easeOutExpo } from './number-ticker-logic';

describe('easeOutExpo', () => {
    it('goes from 0 to 1 and is monotonic', () => {
        expect(easeOutExpo(0)).toBe(0);
        expect(easeOutExpo(1)).toBe(1);
        expect(easeOutExpo(0.5)).toBeGreaterThan(easeOutExpo(0.25));
        expect(easeOutExpo(0.5)).toBeGreaterThan(0.9);
    });
});
