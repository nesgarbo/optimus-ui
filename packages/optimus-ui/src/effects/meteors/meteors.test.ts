import { describe, expect, it } from 'vitest';
import { meteorSpecs } from './meteors.logic';

describe('meteorSpecs', () => {
    it('is deterministic and bounded', () => {
        const a = meteorSpecs(10, 2, 9);
        expect(a).toEqual(meteorSpecs(10, 2, 9));
        expect(a).toHaveLength(10);
        for (const m of a) {
            expect(m.left).toBeGreaterThanOrEqual(0);
            expect(m.left).toBeLessThanOrEqual(100);
            expect(m.duration).toBeGreaterThanOrEqual(2);
            expect(m.duration).toBeLessThanOrEqual(9);
        }
    });
    it('handles zero and negative counts', () => {
        expect(meteorSpecs(0, 1, 2)).toEqual([]);
        expect(meteorSpecs(-3, 1, 2)).toEqual([]);
    });
});
