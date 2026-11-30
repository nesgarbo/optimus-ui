import { describe, expect, it } from 'vitest';
import { clampZoom, constrainView, fitView, frameView, normalizeWheelDelta, panView, resolveNavigation, revealView, screenToWorld, worldToScreen, zoomView } from './viewport';

const nav = resolveNavigation({});
const size = { width: 800, height: 600 };

describe('resolveNavigation', () => {
    it('applies the defaults and ignores invalid members', () => {
        expect(resolveNavigation()).toEqual({ minZoom: 0.1, maxZoom: 4, fitMaxZoom: 4, scrollBounds: undefined });
        expect(resolveNavigation({ minZoom: -1, maxZoom: Infinity, fitMaxZoom: 0 })).toMatchObject({ minZoom: 0.1, maxZoom: 4, fitMaxZoom: 4 });
        expect(resolveNavigation({ minZoom: 0.5, maxZoom: 2, fitMaxZoom: 9 }).fitMaxZoom).toBe(2);
        expect(resolveNavigation({ minZoom: 0.5, maxZoom: 2, fitMaxZoom: 0.1 }).fitMaxZoom).toBe(0.5);
        expect(resolveNavigation({ scrollBounds: { x: 0, y: 0, width: 0, height: 10 } }).scrollBounds).toBeUndefined();
        expect(resolveNavigation({ scrollBounds: { x: 0, y: 0, width: 10, height: 10 } }).scrollBounds).toEqual({ x: 0, y: 0, width: 10, height: 10 });
    });

    it('clamps a zoom to the limits', () => {
        const n = resolveNavigation({ minZoom: 0.5, maxZoom: 2 });

        expect(clampZoom(0.1, n)).toBe(0.5);
        expect(clampZoom(9, n)).toBe(2);
        expect(clampZoom(1, n)).toBe(1);
    });
});

describe('coordinates', () => {
    it('converts both ways', () => {
        const view = { x: 10, y: 20, zoom: 2 };

        expect(worldToScreen(view, { x: 5, y: 5 })).toEqual({ x: 20, y: 30 });
        expect(screenToWorld(view, { x: 20, y: 30 })).toEqual({ x: 5, y: 5 });
    });
});

describe('pan and zoom', () => {
    it('pans by CSS pixels and ignores non-finite deltas', () => {
        const v = panView({ x: 0, y: 0, zoom: 1 }, 30, -10, size, nav);

        expect(v).toEqual({ x: 30, y: -10, zoom: 1 });
        expect(panView(v, NaN, 0, size, nav)).toBe(v);
    });

    it('zooms around an anchor and keeps the world point under it', () => {
        const start = { x: 0, y: 0, zoom: 1 };
        const anchor = { x: 120, y: 80 };
        const next = zoomView(start, 2, anchor, size, nav);

        expect(next.zoom).toBe(2);
        expect(screenToWorld(next, anchor)).toEqual({ x: 120, y: 80 });
    });

    it('anchors at the center by default and respects the zoom limits', () => {
        const next = zoomView({ x: 0, y: 0, zoom: 1 }, 100, undefined, size, nav);

        expect(next.zoom).toBe(4);
        expect(screenToWorld(next, { x: 400, y: 300 })).toEqual({ x: 400, y: 300 });
        expect(zoomView({ x: 0, y: 0, zoom: 1 }, -1, undefined, size, nav)).toEqual({ x: 0, y: 0, zoom: 1 });
    });
});

describe('scroll bounds', () => {
    const bounded = resolveNavigation({ scrollBounds: { x: 0, y: 0, width: 1000, height: 1000 } });

    it('clamps the edges of a larger extent', () => {
        expect(constrainView({ x: 500, y: 500, zoom: 1 }, size, bounded)).toEqual({ x: 0, y: 0, zoom: 1 });
        expect(constrainView({ x: -5000, y: -5000, zoom: 1 }, size, bounded)).toEqual({ x: -200, y: -400, zoom: 1 });
    });

    it('centers a smaller extent', () => {
        expect(constrainView({ x: 123, y: 456, zoom: 0.5 }, size, bounded)).toEqual({ x: 150, y: 50, zoom: 0.5 });
    });

    it('leaves the view alone without a measured size', () => {
        const v = { x: 9999, y: 9999, zoom: 1 };

        expect(constrainView(v, { width: 0, height: 0 }, bounded)).toBe(v);
    });

    it('is applied by pan', () => {
        expect(panView({ x: 0, y: 0, zoom: 1 }, 100, 100, size, bounded)).toEqual({ x: 0, y: 0, zoom: 1 });
    });
});

describe('fit, frame and reveal', () => {
    const bounds = { x: 100, y: 100, width: 400, height: 200 };

    it('fits with padding and centers the content', () => {
        const v = fitView(bounds, size, 32, nav)!;

        expect(v.zoom).toBeCloseTo(Math.min((800 - 64) / 400, (600 - 64) / 200), 9);
        expect(worldToScreen(v, { x: 300, y: 200 })).toEqual({ x: 400, y: 300 });
    });

    it('caps a fit at fitMaxZoom but leaves manual zoom alone', () => {
        const capped = resolveNavigation({ fitMaxZoom: 1.15 });

        expect(fitView({ x: 0, y: 0, width: 50, height: 50 }, size, 32, capped)!.zoom).toBe(1.15);
        expect(zoomView({ x: 0, y: 0, zoom: 1 }, 3, undefined, size, capped).zoom).toBe(3);
    });

    it('returns null for nothing to fit or an unmeasured viewport', () => {
        expect(fitView(null, size, 32, nav)).toBeNull();
        expect(fitView(bounds, { width: 0, height: 0 }, 32, nav)).toBeNull();
        expect(fitView(bounds, size, -1, nav)).toBeNull();
    });

    it('fits a point-sized target at the ceiling', () => {
        expect(fitView({ x: 5, y: 5, width: 0, height: 0 }, size, 32, nav)!.zoom).toBe(4);
    });

    it('frames with a readable zoom floor and aligns an oversized target to its leading edges', () => {
        const small = frameView({ x: 0, y: 0, width: 100, height: 100 }, size, undefined, nav)!;

        expect(small.zoom).toBeGreaterThanOrEqual(0.9);

        const huge = frameView({ x: 0, y: 0, width: 5000, height: 5000 }, size, undefined, nav)!;

        expect(huge.zoom).toBe(0.9);
        expect(worldToScreen(huge, { x: 0, y: 0 })).toEqual({ x: 16, y: 16 });
    });

    it('rejects invalid frame options', () => {
        expect(frameView(bounds, size, { minZoom: 0 }, nav)).toBeNull();
        expect(frameView(bounds, size, { padding: -4 }, nav)).toBeNull();
        expect(frameView(null, size, undefined, nav)).toBeNull();
    });

    it('reveals by centering at the current zoom', () => {
        const v = revealView({ x: 0, y: 0, zoom: 2 }, bounds, size, nav)!;

        expect(v.zoom).toBe(2);
        expect(worldToScreen(v, { x: 300, y: 200 })).toEqual({ x: 400, y: 300 });
        expect(revealView({ x: 0, y: 0, zoom: 1 }, null, size, nav)).toBeNull();
    });
});

describe('wheel', () => {
    it('normalizes line and page deltas to CSS pixels', () => {
        expect(normalizeWheelDelta(3, 0)).toBe(3);
        expect(normalizeWheelDelta(3, 1)).toBe(48);
        expect(normalizeWheelDelta(1, 2)).toBe(800);
    });
});
