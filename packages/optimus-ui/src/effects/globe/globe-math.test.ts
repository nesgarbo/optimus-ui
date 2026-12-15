import { describe, expect, it } from 'vitest';
import { angle, landGrid, quadHead, quadPoint, arcPoint, decodeLandMask, greatCirclePoint, isLand, landDots, makeRotation, rotate, toLatLng, toVec } from './globe-math';

describe('globe-math', () => {
    it('decodes the land mask with a plausible land ratio', () => {
        const mask = decodeLandMask();
        expect(mask.length).toBe(64800);
        const land = mask.reduce((a, b) => a + b, 0) / mask.length;
        expect(land).toBeGreaterThan(0.25);
        expect(land).toBeLessThan(0.35);
    });

    it('knows land from sea', () => {
        expect(isLand(40, -100)).toBe(true); // USA
        expect(isLand(48, 10)).toBe(true); // Germany
        expect(isLand(-25, 135)).toBe(true); // Australia
        expect(isLand(0, -150)).toBe(false); // Pacific
        expect(isLand(-40, -30)).toBe(false); // South Atlantic
        expect(isLand(-80, 0)).toBe(true); // Antarctica
    });

    it('round-trips lat/lng and vectors', () => {
        const [lat, lng] = toLatLng(toVec(35, -120));
        expect(lat).toBeCloseTo(35);
        expect(lng).toBeCloseTo(-120);
    });

    it('rotates the center point to face the viewer', () => {
        const v = toVec(20, 60);
        const [x, y, z] = rotate(v[0], v[1], v[2], makeRotation(60, 20));
        expect(x).toBeCloseTo(0);
        expect(y).toBeCloseTo(0);
        expect(z).toBeCloseTo(1);
    });

    it('interpolates great circles and lifts arcs', () => {
        const a = toVec(0, 0);
        const b = toVec(0, 90);
        const mid = greatCirclePoint(a, b, 0.5);
        expect(angle(a, mid)).toBeCloseTo(Math.PI / 4);
        expect(Math.hypot(...mid)).toBeCloseTo(1);
        expect(Math.hypot(...arcPoint(a, b, 0.5, 0.3))).toBeCloseTo(1.3);
        expect(Math.hypot(...arcPoint(a, b, 0, 0.3))).toBeCloseTo(1);
    });

    it('samples dots only on land', () => {
        const dots = landDots(4000);
        expect(dots.length / 3).toBeGreaterThan(800);
        expect(dots.length / 3).toBeLessThan(1600);
    });
});

describe('dotted-grid', () => {
    it('builds a land-only staggered grid', () => {
        const dots = landGrid(60);
        expect(dots.length).toBeGreaterThan(2000);
        expect(dots.length).toBeLessThan(2900);
        expect(dots.every((d) => d.lat <= 90 && d.lat >= -90 && d.lng >= -180 && d.lng < 180)).toBe(true);
    });

    it('splits a quadratic curve consistently', () => {
        const head = quadHead(0, 0, 50, -100, 100, 0, 0.5);
        const mid = quadPoint(0, 0, 50, -100, 100, 0, 0.5);
        expect([head.ex, head.ey]).toEqual(mid);
        // Point at t=1 of the sub-curve is the original point at t=0.5; at t=.5 of it equals original t=.25.
        const sub = quadPoint(0, 0, head.cx, head.cy, head.ex, head.ey, 0.5);
        const orig = quadPoint(0, 0, 50, -100, 100, 0, 0.25);
        expect(sub[0]).toBeCloseTo(orig[0]);
        expect(sub[1]).toBeCloseTo(orig[1]);
    });
});
