import { describe, expect, it } from 'vitest';
import { remap, seedParticles, PARTICLE_STRIDE } from './particles.logic';

describe('remap', () => {
    it('maps linearly', () => expect(remap(10, 0, 20, 0, 1)).toBe(0.5));
    it('clamps below zero', () => expect(remap(-5, 0, 20, 0, 1)).toBe(0));
    it('exceeds 1 beyond the range (callers branch on it)', () => expect(remap(40, 0, 20, 0, 1)).toBe(2));
});

describe('seedParticles', () => {
    it('fills 12 floats per particle inside the area', () => {
        const a = seedParticles(10, 200, 100, 1);
        expect(a.length).toBe(10 * PARTICLE_STRIDE);
        for (let i = 0; i < 10; i++) {
            expect(a[i * PARTICLE_STRIDE]).toBeLessThanOrEqual(200);
            expect(a[i * PARTICLE_STRIDE + 6]).toBeGreaterThanOrEqual(1);
        }
    });
});
