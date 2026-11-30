import { describe, expect, it } from 'vitest';
import {
    applyMatrix,
    boundsContain,
    boundsInRect,
    boundsIntersect,
    createDiagramSpatialIndex,
    effectiveNodeGeometry,
    identityMatrix,
    intersectBounds,
    invertMatrix,
    matrixRotation,
    multiplyMatrix,
    nodeWorldMatrix,
    normalizeBounds,
    pointInPolygon,
    rayExitPolygon,
    resolveRotationOrigin,
    rotateMatrix,
    segmentIntersection,
    transformBounds,
    translateMatrix,
    unionAllBounds,
    unionBounds,
    worldToLocal
} from './geometry';

const close = (a: number, b: number) => expect(a).toBeCloseTo(b, 6);

describe('matrices', () => {
    it('multiplies so that the right matrix applies first', () => {
        const m = multiplyMatrix(translateMatrix(10, 0), rotateMatrix(90));
        const p = applyMatrix(m, { x: 1, y: 0 });
        close(p.x, 10);
        close(p.y, 1);
    });

    it('rotates around an origin and snaps exact quarter turns', () => {
        const m = rotateMatrix(90, { x: 5, y: 5 });
        const p = applyMatrix(m, { x: 10, y: 5 });
        expect(p).toEqual({ x: 5, y: 10 });
        expect(rotateMatrix(180).a).toBe(-1);
    });

    it('inverts and round-trips a point', () => {
        const m = multiplyMatrix(translateMatrix(3, 4), rotateMatrix(33, { x: 2, y: 1 }));
        const inv = invertMatrix(m)!;
        const p = applyMatrix(inv, applyMatrix(m, { x: 7, y: -2 }));
        close(p.x, 7);
        close(p.y, -2);
        expect(invertMatrix({ a: 0, b: 0, c: 0, d: 0, e: 0, f: 0 })).toBeNull();
    });

    it('reports the rotation of a matrix', () => {
        close(matrixRotation(rotateMatrix(30)), 30);
        close(matrixRotation(identityMatrix()), 0);
    });
});

describe('bounds', () => {
    const a = { x: 0, y: 0, width: 10, height: 10 };
    const b = { x: 5, y: 5, width: 10, height: 10 };

    it('unions and intersects', () => {
        expect(unionBounds(a, b)).toEqual({ x: 0, y: 0, width: 15, height: 15 });
        expect(intersectBounds(a, b)).toEqual({ x: 5, y: 5, width: 5, height: 5 });
        expect(intersectBounds(a, { x: 20, y: 20, width: 1, height: 1 })).toBeNull();
        expect(unionAllBounds([])).toBeNull();
        expect(unionAllBounds([a, b])).toEqual({ x: 0, y: 0, width: 15, height: 15 });
    });

    it('tests containment and rectangle selection modes', () => {
        expect(boundsContain({ x: 0, y: 0, width: 20, height: 20 }, a)).toBe(true);
        expect(boundsContain(a, b)).toBe(false);
        expect(boundsIntersect(a, b)).toBe(true);
        expect(boundsInRect(b, a, 'contain')).toBe(false);
        expect(boundsInRect(b, a, 'intersect')).toBe(true);
    });

    it('normalizes a rectangle dragged backwards', () => {
        expect(normalizeBounds({ x: 10, y: 10 }, { x: 4, y: 2 })).toEqual({ x: 4, y: 2, width: 6, height: 8 });
    });

    it('grows to the axis-aligned box of a rotated body', () => {
        const box = transformBounds(rotateMatrix(45, { x: 5, y: 5 }), a);
        close(box.width, Math.SQRT2 * 10);
    });
});

describe('node geometry', () => {
    const rec = { bounds: { x: 10, y: 20, width: 100, height: 50 }, rotation: 0 };

    it('prefers a preview over a measurement over the model', () => {
        expect(effectiveNodeGeometry(rec).source).toBe('model');
        const measured = effectiveNodeGeometry(rec, { width: 120, height: 60 });
        expect(measured).toMatchObject({ source: 'measurement', bounds: { x: 10, y: 20, width: 120, height: 60 } });
        const previewed = effectiveNodeGeometry(rec, { width: 120, height: 60 }, { bounds: { x: 0, y: 0, width: 5, height: 5 }, rotation: 15 });
        expect(previewed).toMatchObject({ source: 'preview', rotation: 15, bounds: { width: 5 } });
    });

    it('ignores a non-positive measurement', () => {
        expect(effectiveNodeGeometry(rec, { width: 0, height: 10 }).source).toBe('model');
    });

    it('rotates around the center by default and around an override when given', () => {
        expect(resolveRotationOrigin(100, 50)).toEqual({ x: 50, y: 25 });
        expect(resolveRotationOrigin(100, 50, { x: 0, y: 0 })).toEqual({ x: 0, y: 0 });
    });

    it('composes a child local to its rotated parent', () => {
        const parent = nodeWorldMatrix(null, 100, 100, 90, { x: 50, y: 50 });
        const child = nodeWorldMatrix(parent, 10, 0, 0, { x: 0, y: 0 });
        // The parent's x axis points down after a quarter turn, so the child's origin sits 10 units below the parent's rotated corner.
        const corner = applyMatrix(parent, { x: 0, y: 0 });
        const childOrigin = applyMatrix(child, { x: 0, y: 0 });
        close(childOrigin.x, corner.x);
        close(childOrigin.y, corner.y + 10);
        expect(worldToLocal(child, childOrigin)).toEqual({ x: expect.closeTo(0, 6), y: expect.closeTo(0, 6) });
    });
});

describe('polygons', () => {
    const square = [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 10, y: 10 },
        { x: 0, y: 10 }
    ];
    it('tests points and finds a ray exit', () => {
        expect(pointInPolygon({ x: 5, y: 5 }, square)).toBe(true);
        expect(pointInPolygon({ x: 15, y: 5 }, square)).toBe(false);
        const exit = rayExitPolygon({ x: 5, y: 5 }, { x: 1, y: 0 }, square)!;
        close(exit.x, 10);
    });
    it('finds segment crossings', () => {
        const hit = segmentIntersection({ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }, { x: 10, y: 0 })!;
        expect(hit.point).toEqual({ x: 5, y: 5 });
        expect(segmentIntersection({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 })).toBeNull();
    });
});

describe('spatial index', () => {
    it('answers rectangle and point queries in insertion order', () => {
        const index = createDiagramSpatialIndex(100);
        index.set('a', { x: 0, y: 0, width: 50, height: 50 });
        index.set('b', { x: 40, y: 40, width: 50, height: 50 });
        index.set('c', { x: 1000, y: 1000, width: 10, height: 10 });
        expect(index.query({ x: 45, y: 45, width: 1, height: 1 })).toEqual(['a', 'b']);
        expect(index.queryPoint({ x: 1005, y: 1005 })).toEqual(['c']);
        expect(index.query({ x: -5000, y: -5000, width: 100, height: 100 })).toEqual([]);
        expect(index.size).toBe(3);
    });

    it('replaces, deletes and recomputes its bounds', () => {
        const index = createDiagramSpatialIndex(100);
        index.set('a', { x: 0, y: 0, width: 10, height: 10 });
        index.set('b', { x: 500, y: 500, width: 10, height: 10 });
        expect(index.bounds).toEqual({ x: 0, y: 0, width: 510, height: 510 });
        index.set('a', { x: 600, y: 600, width: 10, height: 10 });
        expect(index.query({ x: 0, y: 0, width: 20, height: 20 })).toEqual([]);
        expect(index.delete('b')).toBe(true);
        expect(index.delete('b')).toBe(false);
        expect(index.bounds).toEqual({ x: 600, y: 600, width: 10, height: 10 });
        index.clear();
        expect(index.size).toBe(0);
        expect(index.bounds).toBeNull();
    });

    it('keeps boxes that span many cells findable and truncates on limit', () => {
        const index = createDiagramSpatialIndex(10);
        index.set('huge', { x: 0, y: 0, width: 100000, height: 100000 });
        for (let i = 0; i < 5; i++) index.set('n' + i, { x: i * 3, y: 0, width: 2, height: 2 });
        expect(index.query({ x: 50000, y: 50000, width: 1, height: 1 })).toEqual(['huge']);
        const limited = index.query({ x: 0, y: 0, width: 20, height: 5 }, 2);
        expect(limited).toHaveLength(2);
        expect(index.lastQueryTruncated).toBe(true);
        expect(index.stats().entries).toBe(6);
    });

    it('scans entries when the window is far larger than the populated grid', () => {
        const index = createDiagramSpatialIndex(1);
        index.set('a', { x: 3, y: 3, width: 1, height: 1 });
        expect(index.query({ x: -1e6, y: -1e6, width: 2e6, height: 2e6 })).toEqual(['a']);
    });
});
