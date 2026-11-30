import { describe, expect, it } from 'vitest';
import { normalizeAidOptions, snapDiagramBounds, snapDiagramPoint, snapToGrid } from './snap';

const target = { id: 't', bounds: { x: 0, y: 0, width: 100, height: 100 }, ports: [{ x: 100, y: 50 }] };

describe('aid options', () => {
    it('applies defaults, clamps the candidate budget and ignores bad numbers', () => {
        expect(normalizeAidOptions()).toEqual({ grid: false, rulers: false, snap: false, gridSize: 20, tolerance: 6, geometry: true, ports: true, maxCandidates: 128 });
        expect(normalizeAidOptions({ maxCandidates: 9999 }).maxCandidates).toBe(512);
        expect(normalizeAidOptions({ maxCandidates: 0 }).maxCandidates).toBe(128);
        expect(normalizeAidOptions({ gridSize: -5, tolerance: Number.NaN }).gridSize).toBe(20);
        expect(normalizeAidOptions({ tolerance: 0 }).tolerance).toBe(0);
        expect(snapToGrid(13, 20)).toBe(20);
    });
});

describe('snapDiagramBounds', () => {
    const moving = (x: number, y: number) => ({ x, y, width: 50, height: 50 });

    it('does nothing unless snap is on', () => {
        expect(snapDiagramBounds(moving(103, 3), [target], { grid: true, geometry: true })).toEqual({ delta: { x: 0, y: 0 }, guides: [], candidates: 0 });
    });

    it('snaps the top-left corner to the grid and draws no guide', () => {
        const r = snapDiagramBounds(moving(13, 27), [], { snap: true, grid: true, gridSize: 20 });
        expect(r.delta).toEqual({ x: 7, y: -7 });
        expect(r.guides).toEqual([]);
        expect(snapDiagramBounds(moving(13, 27), [], { snap: true, gridSize: 20 }).delta).toEqual({ x: 0, y: 0 });
    });

    it('snaps an edge to a neighbor edge and reports a geometry guide', () => {
        const r = snapDiagramBounds(moving(103, 300), [target], { snap: true, ports: false });
        expect(r.delta).toEqual({ x: -3, y: 0 });
        expect(r.guides).toEqual([{ axis: 'x', position: 100, from: 0, to: 350, targetId: 't', kind: 'geometry' }]);
        expect(r.candidates).toBeGreaterThan(0);
    });

    it('aligns centers and bottom edges', () => {
        const centered = snapDiagramBounds(moving(27, 300), [target], { snap: true }); // center x 52 -> 50
        expect(centered.delta.x).toBe(-2);
        const bottom = snapDiagramBounds(moving(300, 52), [target], { snap: true }); // bottom 102 -> 100
        expect(bottom.delta.y).toBe(-2);
    });

    it('converts the CSS-pixel tolerance through the zoom', () => {
        expect(snapDiagramBounds(moving(104, 300), [target], { snap: true, tolerance: 6 }, 1).delta.x).toBe(-4);
        expect(snapDiagramBounds(moving(104, 300), [target], { snap: true, tolerance: 6 }, 4).delta.x).toBe(0);
        expect(snapDiagramBounds(moving(104, 300), [target], { snap: true, tolerance: 6 }, 0.5).delta.x).toBe(-4);
    });

    it('lets geometry beat the grid and falls back to the grid otherwise', () => {
        const r = snapDiagramBounds(moving(103, 305), [target], { snap: true, grid: true, gridSize: 20 });
        expect(r.delta.x).toBe(-3);
        expect(r.delta.y).toBe(-5);
    });

    it('snaps to ports when enabled, and reports a port guide', () => {
        const r = snapDiagramBounds({ x: 500, y: 48, width: 50, height: 50 }, [{ id: 'p', bounds: { x: 1000, y: 1000, width: 10, height: 10 }, ports: [{ x: 700, y: 50 }] }], { snap: true });
        expect(r.delta.y).toBe(2);
        expect(r.guides[0]).toMatchObject({ axis: 'y', position: 50, kind: 'port', targetId: 'p' });
        const off = snapDiagramBounds({ x: 500, y: 48, width: 50, height: 50 }, [{ id: 'p', bounds: { x: 1000, y: 1000, width: 10, height: 10 }, ports: [{ x: 700, y: 50 }] }], { snap: true, ports: false });
        expect(off.delta.y).toBe(0);
    });

    it("aligns the moving body's own ports to a target", () => {
        const r = snapDiagramBounds(moving(300, 300), [target], { snap: true, geometry: false }, 1, [{ x: 350, y: 53 }]);
        expect(r.delta).toEqual({ x: 0, y: -3 });
        expect(r.guides[0].kind).toBe('port');
    });

    it('bounds the candidate search', () => {
        const many = Array.from({ length: 50 }, (_, i) => ({ id: 'n' + i, bounds: { x: i * 10, y: 500, width: 5, height: 5 } }));
        expect(snapDiagramBounds(moving(0, 0), many, { snap: true, maxCandidates: 7 }).candidates).toBe(7);
        expect(snapDiagramBounds(moving(0, 0), many, { snap: true }).candidates).toBe(128);
    });

    it('prefers the nearest candidate and keeps one guide per aligned target', () => {
        const far = { id: 'far', bounds: { x: 108, y: 400, width: 10, height: 10 } };
        const r = snapDiagramBounds(moving(103, 300), [far, target], { snap: true, ports: false });
        expect(r.delta.x).toBe(-3);
        expect(r.guides.filter((g) => g.axis === 'x').map((g) => g.targetId)).toEqual(['t']);
    });

    it('snaps a single point', () => {
        const r = snapDiagramPoint({ x: 98, y: 52 }, [target], { snap: true });
        expect(r.delta).toEqual({ x: 2, y: -2 });
    });
});
