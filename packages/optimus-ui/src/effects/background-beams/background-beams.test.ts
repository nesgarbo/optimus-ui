import { describe, expect, it } from 'vitest';
import { beamPaths, beamTimings } from './background-beams.logic';

describe('background beams', () => {
    it('creates the requested number of paths between the reference curves', () => {
        const p = beamPaths(5);
        expect(p).toHaveLength(5);
        expect(p[0]).toBe('M-380 -189C-380 -189 -312 216 152 343C616 470 684 875 684 875');
        expect(p[4]).toContain('M-37 -581');
    });
    it('handles 0 and 1', () => {
        expect(beamPaths(0)).toEqual([]);
        expect(beamPaths(1)).toHaveLength(1);
    });
    it('timings are deterministic and in range', () => {
        expect(beamTimings(4)).toEqual(beamTimings(4));
        for (const t of beamTimings(20)) {
            expect(t.delay).toBeLessThan(10);
            expect(t.duration).toBeGreaterThanOrEqual(10);
            expect(t.y2).toBeGreaterThanOrEqual(93);
        }
    });
});
