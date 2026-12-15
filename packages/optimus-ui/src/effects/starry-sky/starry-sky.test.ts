import { describe, expect, it } from 'vitest';
import { createStars, starOpacity } from './starry-sky.logic';

describe('starry sky', () => {
    it('scales star count with area and density', () => {
        expect(createStars(1000, 1000, { density: 0.0001 })).toHaveLength(100);
        expect(createStars(0, 100)).toHaveLength(0);
    });
    it('keeps stars inside the area', () => {
        for (const s of createStars(200, 100, { density: 0.01 })) {
            expect(s.x).toBeLessThanOrEqual(200);
            expect(s.y).toBeLessThanOrEqual(100);
        }
    });
    it('static stars keep their opacity, twinklers stay in 0.5..1', () => {
        expect(starOpacity({ x: 0, y: 0, r: 1, o: 0.8, tw: 0 }, 5)).toBe(0.8);
        for (let t = 0; t < 10; t += 0.7) {
            const v = starOpacity({ x: 0, y: 0, r: 1, o: 1, tw: 0.7 }, t);
            expect(v).toBeGreaterThanOrEqual(0.5);
            expect(v).toBeLessThanOrEqual(1);
        }
    });
});
