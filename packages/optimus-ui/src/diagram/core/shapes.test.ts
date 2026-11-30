import { describe, expect, it } from 'vitest';
import { DIAGRAM_SHAPES, diagramShapeBoundaryPoint, diagramShapeOutline, diagramShapePath, diagramShapePolygon, isKnownDiagramShape, pointInDiagramShape } from './shapes';

describe('shape outlines', () => {
    it('describes every shape with portable path commands and a polygon', () => {
        for (const shape of DIAGRAM_SHAPES) {
            const { path, polygon } = diagramShapeOutline(shape, 120, 80);
            expect(path).toMatch(/^M/);
            expect(path).toMatch(/^[MLCZ0-9.\s-]+$/);
            expect(polygon.length).toBeGreaterThanOrEqual(3);
            for (const p of polygon) {
                expect(p.x).toBeGreaterThanOrEqual(-1e-9);
                expect(p.x).toBeLessThanOrEqual(120 + 1e-9);
                expect(p.y).toBeGreaterThanOrEqual(-1e-9);
                expect(p.y).toBeLessThanOrEqual(80 + 1e-9);
            }
        }
    });

    it('draws the diamond through the middle of each side', () => {
        expect(diagramShapePolygon('diamond', 100, 60)).toEqual([
            { x: 50, y: 0 },
            { x: 100, y: 30 },
            { x: 50, y: 60 },
            { x: 0, y: 30 }
        ]);
        expect(diagramShapePath('diamond', 100, 60)).toBe('M50 0 L100 30 L50 60 L0 30 Z');
    });

    it('treats an unknown shape as a rectangle', () => {
        expect(diagramShapePolygon('mystery', 10, 20)).toEqual(diagramShapePolygon('rectangle', 10, 20));
        expect(isKnownDiagramShape('hexagon')).toBe(true);
        expect(isKnownDiagramShape('mystery')).toBe(false);
    });

    it('inscribes the ellipse in its box', () => {
        const poly = diagramShapePolygon('ellipse', 100, 40);
        const xs = poly.map((p) => p.x);
        expect(Math.min(...xs)).toBeCloseTo(0, 6);
        expect(Math.max(...xs)).toBeCloseTo(100, 6);
    });
});

describe('hit testing', () => {
    it('hits inside and misses outside each shape', () => {
        for (const shape of DIAGRAM_SHAPES) {
            expect(pointInDiagramShape(shape, 100, 100, { x: 50, y: 45 }), shape).toBe(true);
            expect(pointInDiagramShape(shape, 100, 100, { x: 150, y: 50 }), shape).toBe(false);
        }
    });

    it('excludes the corners of an ellipse and a diamond', () => {
        expect(pointInDiagramShape('ellipse', 100, 100, { x: 5, y: 5 })).toBe(false);
        expect(pointInDiagramShape('diamond', 100, 100, { x: 5, y: 5 })).toBe(false);
        expect(pointInDiagramShape('rectangle', 100, 100, { x: 5, y: 5 })).toBe(true);
    });

    it('grows the hit area with tolerance', () => {
        expect(pointInDiagramShape('diamond', 100, 100, { x: 5, y: 5 }, 0)).toBe(false);
        expect(pointInDiagramShape('diamond', 100, 100, { x: 5, y: 5 }, 40)).toBe(true);
        expect(pointInDiagramShape('rectangle', 100, 100, { x: -3, y: 50 }, 4)).toBe(true);
    });

    it('picks a frame by its border only', () => {
        expect(pointInDiagramShape('rectangle', 100, 100, { x: 50, y: 50 }, 2, true)).toBe(false);
        expect(pointInDiagramShape('rectangle', 100, 100, { x: 1, y: 50 }, 2, true)).toBe(true);
        expect(pointInDiagramShape('ellipse', 100, 100, { x: 50, y: 50 }, 2, true)).toBe(false);
        expect(pointInDiagramShape('ellipse', 100, 100, { x: 0.5, y: 50 }, 2, true)).toBe(true);
    });

    it('rejects a degenerate size', () => {
        expect(pointInDiagramShape('rectangle', -1, 10, { x: 0, y: 0 })).toBe(false);
    });
});

describe('docking', () => {
    it('finds the boundary point toward a target', () => {
        const right = diagramShapeBoundaryPoint('rectangle', 100, 50, { x: 500, y: 25 });
        expect(right.x).toBeCloseTo(100, 6);
        expect(right.y).toBeCloseTo(25, 6);
        const top = diagramShapeBoundaryPoint('diamond', 100, 100, { x: 50, y: -300 });
        expect(top.x).toBeCloseTo(50, 6);
        expect(top.y).toBeCloseTo(0, 6);
    });

    it('falls back to the right side when the target is the center', () => {
        const p = diagramShapeBoundaryPoint('ellipse', 100, 100, { x: 50, y: 50 });
        expect(p.x).toBeCloseTo(100, 1);
    });
});
