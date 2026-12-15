import { describe, expect, it } from 'vitest';
import { createStars, resolveField, ShootingStarSim, shotSegment, starCell, starChance, starOpacity } from './starry-sky.logic';
import { STARRYSKY_SHADER } from './starry-sky.shader';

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

    it('fills the field defaults', () => {
        expect(resolveField()).toEqual({ density: 0.00015, allTwinkle: true, twinkleProbability: 0.7, minTwinkleSpeed: 0.5, maxTwinkleSpeed: 1 });
        expect(resolveField({ density: 0.01 }).density).toBe(0.01);
    });
    it('keeps the average GPU star density equal to the density input', () => {
        for (const density of [0.00015, 0.001, 0.01]) {
            const cell = starCell(density);
            expect(starChance(density, cell) / (cell * cell)).toBeCloseTo(density, 9);
        }
        // Very dense skies clamp the cell, and the chance to 1.
        expect(starCell(1)).toBe(3);
        expect(starChance(1, 3)).toBe(1);
        expect(starCell(0)).toBeGreaterThanOrEqual(3);
    });
    it('declares every shader uniform in both sources', () => {
        for (const name of STARRYSKY_SHADER.uniforms) {
            expect(STARRYSKY_SHADER.glsl).toMatch(new RegExp(`uniform \\w+ ${name};`));
            expect(STARRYSKY_SHADER.wgsl).toContain(`fn ${name}()`);
        }
    });
});

describe('shooting star sim', () => {
    const fixed = (...v: number[]) => {
        let i = 0;
        return () => v[i++ % v.length];
    };
    it('spawns on the first frame at an edge and moves along its angle', () => {
        const sim = new ShootingStarSim();
        // side 0 (top edge, 45deg), offset 0.5, speed at the minimum, delay at the minimum.
        const s = sim.update({ minSpeed: 10, maxSpeed: 30 }, 400, 200, 1 / 60, 0, fixed(0, 0.5, 0, 0))!;
        expect(s.angle).toBe(45);
        expect(s.x).toBeCloseTo(200 + 10 * Math.cos(Math.PI / 4), 5);
        expect(s.y).toBeCloseTo(10 * Math.sin(Math.PI / 4), 5);
    });
    it('waits for the delay before the next one and drops a shot that left the area', () => {
        const sim = new ShootingStarSim();
        const o = { minSpeed: 30, maxSpeed: 30, minDelay: 1000, maxDelay: 1000 };
        sim.update(o, 100, 100, 1 / 60, 0, fixed(0, 0, 0, 0));
        // 100 frames at 30 px/frame leave the 100 px area, with the 50 px margin.
        let t = 0;
        while (sim.shot) sim.update(o, 100, 100, 1 / 60, (t += 1 / 60), fixed(0.1));
        expect(sim.shot).toBeNull();
        // The next one is due 1 s after the first spawn, not before.
        expect(sim.update(o, 100, 100, 1 / 60, 0.5, fixed(0.1))).toBeNull();
        expect(sim.update(o, 100, 100, 1 / 60, 1.01, fixed(0.1))).not.toBeNull();
    });
    it('does not advance with dt 0 and can be reset', () => {
        const sim = new ShootingStarSim();
        const first = sim.update({}, 300, 300, 1 / 60, 0)!;
        const { x, y } = first;
        sim.update({}, 300, 300, 0, 0.1);
        expect([sim.shot!.x, sim.shot!.y]).toEqual([x, y]);
        sim.reset();
        expect(sim.shot).toBeNull();
    });
    it('puts the tail behind the head', () => {
        const [hx, hy, tx, ty] = shotSegment({ x: 100, y: 100, angle: 45, speed: 10 }, 60);
        expect([hx, hy]).toEqual([100, 100]);
        expect(Math.hypot(hx - tx, hy - ty)).toBeCloseTo(60, 6);
        expect(tx).toBeLessThan(hx);
        expect(ty).toBeLessThan(hy);
    });
});
