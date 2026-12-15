import { describe, expect, it } from 'vitest';
import { parseSeconds, projectPoint, sliceScale, VORTEX_VIEW, waveControl, wavePhase, wavePoint, waveKey } from './vortex.logic';
import { VORTEX_COMPUTE_WGSL, VORTEX_POINT_BYTES, VORTEX_RENDER_WGSL, VORTEX_UNIFORM_FLOATS } from './vortex.shader';

describe('vortex wave math', () => {
    it('offsets each wave by half a wave slot of the duration, like the CSS animation-delay', () => {
        expect(wavePhase(0, 0, 24, 8)).toBe(0);
        expect(wavePhase(0, 12, 24, 8)).toBeCloseTo(0.25, 9);
        expect(wavePhase(8, 0, 24, 8)).toBeCloseTo(0, 9);
        expect(wavePhase(2, 0, 24, 8)).toBeCloseTo(0.25, 9);
    });

    it('follows the p-vortex-spin keyframes', () => {
        const at = (p: number) => waveKey(p);
        expect(at(0).angle).toBe(0);
        expect(at(0).ty).toBeCloseTo(0, 9);
        expect(at(0).scale).toBe(1);
        expect(at(0.25).ty).toBeCloseTo(-0.02 * VORTEX_VIEW.height, 9);
        expect(at(0.25).scale).toBeCloseTo(0.97, 9);
        expect(at(0.5).ty).toBeCloseTo(0, 9);
        expect(at(0.5).scale).toBeCloseTo(1, 9);
        expect(at(0.75).ty).toBeCloseTo(0.02 * VORTEX_VIEW.height, 9);
        expect(at(0.75).scale).toBeCloseTo(1.03, 9);
        expect(at(0.5).angle).toBeCloseTo(Math.PI, 9);
        // Linear between keyframes: halfway to the 25% key.
        expect(at(0.125).scale).toBeCloseTo(0.985, 9);
    });

    it('builds the wave path from its index', () => {
        expect(waveControl(0)).toBe(120);
        expect(wavePoint(120, 0)).toEqual([0, 600]);
        const end = wavePoint(120, 1);
        expect(end[0]).toBeCloseTo(2000, 9);
        expect(end[1]).toBeCloseTo(600, 9);
        // Symmetric around the viewBox center at t = 0.5.
        expect(wavePoint(240, 0.5)[0]).toBeCloseTo(1000, 9);
        expect(wavePoint(240, 0.5)[1]).toBeCloseTo(600, 9);
    });

    it('slices the viewBox into the box and squashes y by cos(angle)', () => {
        expect(sliceScale(2200, 1200)).toBeCloseTo(1.1, 9);
        expect(sliceScale(1000, 1200)).toBe(1);
        // Center stays at the box center whatever the angle.
        expect(projectPoint([1000, 600], { angle: 1, ty: 0, scale: 1 }, 800, 400)).toEqual([400, 200]);
        // At 90 degrees the wave collapses to a horizontal line through the center.
        const [, y] = projectPoint([0, 0], { angle: Math.PI / 2, ty: 0, scale: 1 }, 2000, 1200);
        expect(y).toBeCloseTo(600, 6);
        // At 180 degrees it is mirrored.
        const flipped = projectPoint([0, 0], { angle: Math.PI, ty: 0, scale: 1 }, 2000, 1200);
        expect(flipped[1]).toBeCloseTo(1200, 6);
    });

    it('parses CSS times and falls back for anything else', () => {
        expect(parseSeconds('8s', 1)).toBe(8);
        expect(parseSeconds('500ms', 1)).toBeCloseTo(0.5, 9);
        expect(parseSeconds('2.5s, 1s', 1)).toBe(2.5);
        expect(parseSeconds('0s', 7)).toBe(7);
        expect(parseSeconds('', 7)).toBe(7);
        expect(parseSeconds('soon', 7)).toBe(7);
    });
});

describe('vortex shaders', () => {
    it('share one uniform layout of the size the component allocates', () => {
        for (const code of [VORTEX_COMPUTE_WGSL, VORTEX_RENDER_WGSL]) {
            expect(code).toContain('struct U {');
            expect(code).toContain('struct Pt { l: vec2f, r: vec2f, g: f32, hw: f32, pad0: f32, pad1: f32 }');
        }
        // 112 bytes: 28 floats.
        expect(VORTEX_UNIFORM_FLOATS * 4).toBe(112);
        expect(VORTEX_POINT_BYTES).toBe(32);
    });
    it('keeps the compute and render entry points', () => {
        expect(VORTEX_COMPUTE_WGSL).toMatch(/@compute @workgroup_size\(64\)\s+fn main/);
        expect(VORTEX_RENDER_WGSL).toContain('fn vs(');
        expect(VORTEX_RENDER_WGSL).toContain('fn fs(');
    });
});
