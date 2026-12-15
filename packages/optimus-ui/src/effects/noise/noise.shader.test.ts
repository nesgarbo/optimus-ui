import { describe, expect, it } from 'vitest';
import { NOISE_SHADER } from './noise.shader';

describe('NOISE_SHADER', () => {
    it('declares every uniform in GLSL and defines the WGSL entry', () => {
        const { uniforms, glsl, wgsl } = NOISE_SHADER;
        expect(uniforms).toEqual(['uColor', 'uAlpha', 'uSize', 'uScale', 'uSeed']);
        for (const name of uniforms) expect(glsl).toMatch(new RegExp(`uniform (float|vec[234]) ${name};`));
        expect(wgsl).toContain('fn effect(uv: vec2f) -> vec4f');
    });
});
