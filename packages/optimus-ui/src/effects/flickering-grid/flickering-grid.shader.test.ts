import { describe, expect, it } from 'vitest';
import { FLICKERING_GRID_SHADER } from './flickering-grid.shader';

describe('FLICKERING_GRID_SHADER', () => {
    it('declares every uniform in GLSL and defines the WGSL entry', () => {
        const { uniforms, glsl, wgsl } = FLICKERING_GRID_SHADER;
        expect(uniforms).toEqual(['uColor', 'uMax', 'uSquare', 'uCell', 'uDpr', 'uClock']);
        for (const name of uniforms) expect(glsl).toMatch(new RegExp(`uniform (float|vec[234]) ${name};`));
        expect(wgsl).toContain('fn effect(uv: vec2f) -> vec4f');
    });

    it('has no per-cell state: the cell opacity is a hash of the cell id and the clock', () => {
        expect(FLICKERING_GRID_SHADER.wgsl).toContain('rnd(cx, cy,');
        expect(FLICKERING_GRID_SHADER.wgsl).toContain('uClock()');
    });
});
