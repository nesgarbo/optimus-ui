import { describe, expect, it } from 'vitest';
import type { DiagramBounds, DiagramPath } from '@openng/optimus-ui/types/diagram';
import { countRouteBends, inflateDiagramObstacle, normalizeRoutingOptions, routeDiagramOrthogonal } from './routing';
import { diagramDecoratorGeometry, diagramPathDecorators, isValidDiagramDecorator } from './routing-decorators';
import {
    createDiagramPath,
    diagramPathBounds,
    diagramPathEndTangent,
    diagramPathLength,
    diagramPathPointAt,
    diagramPathToSvg,
    distanceToDiagramPath,
    flattenDiagramPath,
    isContinuousDiagramPath,
    orthogonalPoints,
    pathFromPoints
} from './routing-path';

const pts = (path: DiagramPath) => [path.segments[0].start, ...path.segments.map((s) => s.end)];

function pierces(path: DiagramPath, rect: DiagramBounds): boolean {
    for (const s of path.segments) {
        if (s.kind !== 'line') continue;
        const x0 = Math.min(s.start.x, s.end.x);
        const x1 = Math.max(s.start.x, s.end.x);
        const y0 = Math.min(s.start.y, s.end.y);
        const y1 = Math.max(s.start.y, s.end.y);
        if (x1 > rect.x + 1e-6 && x0 < rect.x + rect.width - 1e-6 && y1 > rect.y + 1e-6 && y0 < rect.y + rect.height - 1e-6) return true;
    }
    return false;
}

describe('path construction', () => {
    const a = { x: 0, y: 0 };
    const b = { x: 100, y: 50 };

    it('draws straight paths as one line and ignores waypoints', () => {
        const path = createDiagramPath(a, b, { kind: 'straight', waypoints: [{ x: 50, y: 90 }] });
        expect(path.segments).toEqual([{ kind: 'line', start: a, end: b }]);
    });

    it('joins polyline waypoints with straight legs', () => {
        const path = createDiagramPath(a, b, {
            kind: 'polyline',
            waypoints: [
                { x: 10, y: 40 },
                { x: 60, y: 60 }
            ]
        });
        expect(pts(path)).toEqual([a, { x: 10, y: 40 }, { x: 60, y: 60 }, b]);
        expect(isContinuousDiagramPath(path)).toBe(true);
    });

    it('routes orthogonal paths on the world axes', () => {
        const path = createDiagramPath(a, b, { kind: 'orthogonal' });
        expect(pts(path)).toEqual([a, { x: 50, y: 0 }, { x: 50, y: 50 }, b]);
        const withBend = createDiagramPath(a, b, { kind: 'orthogonal', waypoints: [{ x: 30, y: 30 }] });
        for (const s of withBend.segments) expect(s.start.x === s.end.x || s.start.y === s.end.y).toBe(true);
        expect(pts(withBend)).toContainEqual({ x: 30, y: 30 });
    });

    it('leaves and enters through the given sides', () => {
        const path = createDiagramPath(a, { x: 100, y: 100 }, { kind: 'orthogonal' }, { source: 'bottom', target: 'left' });
        const p = pts(path);
        expect(p[1]).toEqual({ x: 0, y: 100 });
        expect(p[p.length - 2].y).toBe(100);
    });

    it('adds a stub when the target lies behind the port side', () => {
        const p = orthogonalPoints(
            [
                { x: 100, y: 0 },
                { x: 0, y: 50 }
            ],
            'right',
            'left'
        );
        expect(p[1]).toEqual({ x: 112, y: 0 });
        for (let i = 1; i < p.length; i++) expect(p[i].x === p[i - 1].x || p[i].y === p[i - 1].y).toBe(true);
    });

    it('builds one cubic from authored controls and derives controls without them', () => {
        const controls = { control1: { x: 20, y: 0 }, control2: { x: 80, y: 50 } };
        const authored = createDiagramPath(a, b, { kind: 'bezier', controls });
        expect(authored.segments).toEqual([{ kind: 'cubic', start: a, control1: controls.control1, control2: controls.control2, end: b }]);
        const derived = createDiagramPath(a, b, { kind: 'bezier' });
        expect(derived.segments).toHaveLength(1);
        expect(derived.segments[0].kind).toBe('cubic');
        const spans = createDiagramPath(a, b, {
            kind: 'bezier',
            waypoints: [
                { x: 40, y: 40 },
                { x: 70, y: 10 }
            ]
        });
        expect(spans.segments).toHaveLength(3);
        expect(isContinuousDiagramPath(spans)).toBe(true);
    });

    it('uses the port side as the tangent of a derived curve', () => {
        const path = createDiagramPath(a, b, { kind: 'bezier' }, { source: 'top', target: 'top' });
        const seg = path.segments[0];
        if (seg.kind !== 'cubic') throw new Error('expected a cubic');
        expect(seg.control1.y).toBeLessThan(0);
    });
});

describe('path measurement', () => {
    const l = pathFromPoints([
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 100 }
    ]);

    it('measures the length and samples by arc length with a tangent', () => {
        expect(diagramPathLength(l)).toBeCloseTo(200, 6);
        const mid = diagramPathPointAt(l, 0.5);
        expect(mid.point.x).toBeCloseTo(100, 6);
        expect(mid.point.y).toBeCloseTo(0, 6);
        const late = diagramPathPointAt(l, 0.75);
        expect(late.point).toEqual({ x: 100, y: expect.closeTo(50, 6) });
        expect(late.tangent).toEqual({ x: 0, y: 1 });
        expect(diagramPathPointAt(l, 0).point).toEqual({ x: 0, y: 0 });
        expect(diagramPathPointAt(l, 1).point.y).toBeCloseTo(100, 6);
        expect(diagramPathPointAt(l, 5).point.y).toBeCloseTo(100, 6);
    });

    it('answers a zero-length path with its start and a horizontal tangent', () => {
        const dot = pathFromPoints([{ x: 5, y: 7 }]);
        expect(diagramPathPointAt(dot, 0.5)).toEqual({ point: { x: 5, y: 7 }, tangent: { x: 1, y: 0 } });
    });

    it('samples a curve and reports bounds and distance', () => {
        const curve = createDiagramPath({ x: 0, y: 0 }, { x: 100, y: 0 }, { kind: 'bezier', controls: { control1: { x: 0, y: 80 }, control2: { x: 100, y: 80 } } });
        const mid = diagramPathPointAt(curve, 0.5);
        expect(mid.point.x).toBeCloseTo(50, 1);
        expect(mid.point.y).toBeGreaterThan(40);
        expect(diagramPathBounds(curve).height).toBeGreaterThan(50);
        expect(distanceToDiagramPath(l, { x: 50, y: 10 })).toBeCloseTo(10, 6);
        expect(flattenDiagramPath(curve).length).toBeGreaterThan(8);
    });

    it('reads the end tangents, falling back across degenerate ends', () => {
        expect(diagramPathEndTangent(l, 'start')).toEqual({ x: 1, y: 0 });
        expect(diagramPathEndTangent(l, 'end')).toEqual({ x: 0, y: 1 });
        const degenerate = pathFromPoints([
            { x: 0, y: 0 },
            { x: 0, y: 0 },
            { x: 0, y: 10 }
        ]);
        expect(diagramPathEndTangent(degenerate, 'start')).toEqual({ x: 0, y: 1 });
    });

    it('writes SVG path data with a new subpath at a gap', () => {
        expect(diagramPathToSvg(l)).toBe('M0 0 L100 0 L100 100');
        const gap: DiagramPath = {
            segments: [
                { kind: 'line', start: { x: 0, y: 0 }, end: { x: 1, y: 1 } },
                { kind: 'line', start: { x: 5, y: 5 }, end: { x: 6, y: 6 } }
            ]
        };
        expect(diagramPathToSvg(gap)).toBe('M0 0 L1 1 M5 5 L6 6');
        expect(isContinuousDiagramPath(gap)).toBe(false);
    });
});

describe('decorators', () => {
    const tip = { x: 100, y: 0 };
    const back = { x: -1, y: 0 };

    it('draws a closed filled arrow whose tip touches the endpoint', () => {
        const g = diagramDecoratorGeometry({ kind: 'arrow', size: 10 }, tip, back);
        expect(g.shapes).toHaveLength(1);
        expect(g.shapes[0][0]).toEqual(tip);
        expect(g.shapes[0][g.shapes[0].length - 1]).toEqual(tip);
        expect(g.styles).toEqual([{ fill: 'solid' }]);
        expect(Math.max(...g.shapes[0].map((p) => p.x))).toBe(100);
        expect(Math.min(...g.shapes[0].map((p) => p.x))).toBe(90);
    });

    it('chooses solid, open and surface fills by kind', () => {
        const fill = (kind: Parameters<typeof diagramDecoratorGeometry>[0]['kind']) => diagramDecoratorGeometry({ kind, size: 8, ...(kind === 'crow-foot' ? { cardinality: '1..many' } : {}) }, tip, back).styles.map((s) => s.fill);
        expect(fill('diamond')).toEqual(['solid']);
        expect(fill('circle')).toEqual(['solid']);
        for (const k of ['open-arrow', 'open-diamond', 'open-circle', 'slash'] as const) expect(fill(k)).toEqual(['none']);
        expect(fill('hollow-triangle')).toEqual(['surface']);
        expect(fill('hollow-diamond')).toEqual(['surface']);
        expect(fill('crow-foot')).toContain('none');
    });

    it('keeps an open arrow open and a circle round', () => {
        const open = diagramDecoratorGeometry({ kind: 'open-arrow', size: 10 }, tip, back).shapes[0];
        expect(open).toHaveLength(3);
        const c = diagramDecoratorGeometry({ kind: 'circle', size: 10 }, tip, back).shapes[0];
        const xs = c.map((p) => p.x);
        expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(9, 6);
    });

    it('builds crow-feet by cardinality: a fork for many, a bar for one, a circle or bar for the minimum', () => {
        const many = diagramDecoratorGeometry({ kind: 'crow-foot', size: 10, cardinality: '0..many' }, tip, back);
        expect(many.shapes).toHaveLength(4);
        expect(many.styles[3].fill).toBe('surface');
        const one = diagramDecoratorGeometry({ kind: 'crow-foot', size: 10, cardinality: '1..1' }, tip, back);
        expect(one.shapes).toHaveLength(2);
        expect(one.styles.every((s) => s.fill === 'none')).toBe(true);
    });

    it('validates size and cardinality', () => {
        expect(isValidDiagramDecorator({ kind: 'arrow', size: 10 })).toBe(true);
        expect(isValidDiagramDecorator({ kind: 'arrow', size: 0 })).toBe(false);
        expect(isValidDiagramDecorator({ kind: 'arrow', size: 10, cardinality: '1..1' })).toBe(false);
        expect(isValidDiagramDecorator({ kind: 'crow-foot', size: 10 })).toBe(false);
        expect(isValidDiagramDecorator({ kind: 'crow-foot', size: 10, cardinality: '2..3' })).toBe(false);
    });

    it('orients markers to both ends of a path', () => {
        const path = pathFromPoints([
            { x: 0, y: 0 },
            { x: 100, y: 0 }
        ]);
        const g = diagramPathDecorators(path, { kind: 'arrow', size: 10 }, { kind: 'arrow', size: 10 });
        expect(g.shapes).toHaveLength(2);
        expect(g.shapes[0][0]).toEqual({ x: 0, y: 0 });
        expect(Math.max(...g.shapes[0].map((p) => p.x))).toBe(10);
        expect(g.shapes[1][0]).toEqual({ x: 100, y: 0 });
        expect(Math.min(...g.shapes[1].map((p) => p.x))).toBe(90);
    });

    it('drops an invalid decorator', () => {
        const path = pathFromPoints([
            { x: 0, y: 0 },
            { x: 100, y: 0 }
        ]);
        expect(diagramPathDecorators(path, { kind: 'arrow', size: -1 }, undefined).shapes).toHaveLength(0);
    });
});

describe('orthogonal obstacle routing', () => {
    const source = { x: 0, y: 50 };
    const target = { x: 200, y: 50 };

    it('keeps an unobstructed route straight', () => {
        const r = routeDiagramOrthogonal({ source, target, obstacles: [] });
        expect(r.status).toBe('settled');
        expect(pts(r.path as DiagramPath)).toEqual([source, target]);
    });

    it('goes around an obstacle with the requested clearance', () => {
        const wall = { x: 80, y: 20, width: 40, height: 60 };
        const r = routeDiagramOrthogonal({ source, target, obstacles: [wall], options: { clearance: 10 } });
        expect(r.status).toBe('settled');
        const path = r.path as DiagramPath;
        expect(pierces(path, inflateDiagramObstacle(wall, 10))).toBe(false);
        expect(isContinuousDiagramPath(path)).toBe(true);
        const route = pts(path);
        expect(route[0]).toEqual(source);
        expect(route[route.length - 1]).toEqual(target);
        for (let i = 1; i < route.length; i++) expect(route[i].x === route[i - 1].x || route[i].y === route[i - 1].y).toBe(true);
        expect(r.obstacles).toBe(1);
    });

    it('prefers fewer bends when bends cost more than distance', () => {
        const wall = { x: 80, y: 40, width: 40, height: 20 };
        const cheap = routeDiagramOrthogonal({ source, target, obstacles: [wall], options: { bendCost: 0 } });
        const dear = routeDiagramOrthogonal({ source, target, obstacles: [wall], options: { bendCost: 500 } });
        expect(countRouteBends(pts(dear.path as DiagramPath))).toBeLessThanOrEqual(countRouteBends(pts(cheap.path as DiagramPath)));
    });

    it('treats manual waypoints as required anchors', () => {
        const anchor = { x: 100, y: 150 };
        const r = routeDiagramOrthogonal({ source, target, waypoints: [anchor], obstacles: [] });
        expect(pts(r.path as DiagramPath)).toContainEqual(anchor);
    });

    it('leaves and enters through port sides', () => {
        const r = routeDiagramOrthogonal({ source, target: { x: 200, y: 150 }, obstacles: [], sourceSide: 'right', targetSide: 'left' });
        const p = pts(r.path as DiagramPath);
        expect(p[1].y).toBe(50);
        expect(p[1].x).toBeGreaterThan(0);
        expect(p[p.length - 2].y).toBe(150);
        expect(p[p.length - 2].x).toBeLessThan(200);
    });

    it('falls back with a blocked diagnostic when a terminal sits inside the clearance', () => {
        const r = routeDiagramOrthogonal({ source, target, obstacles: [{ x: -5, y: 40, width: 30, height: 20 }] });
        expect(r.status).toBe('fallback');
        expect(r.diagnostics[0].code).toBe('blocked');
        expect(isContinuousDiagramPath(r.path as DiagramPath)).toBe(true);
    });

    it('falls back with a budget diagnostic when the state budget is exhausted', () => {
        const wall = { x: 80, y: -500, width: 40, height: 1000 };
        const r = routeDiagramOrthogonal({ source, target, obstacles: [wall], options: { maxStates: 1 } });
        expect(r.status).toBe('fallback');
        expect(r.diagnostics.map((d) => d.code)).toContain('budget');
    });

    it('reports a cancelled request', () => {
        const r = routeDiagramOrthogonal({ source, target, obstacles: [], cancelled: () => true });
        expect(r.status).toBe('cancelled');
        expect(r.diagnostics[0].code).toBe('cancelled');
    });

    it('limits the obstacles it considers', () => {
        const many = Array.from({ length: 5 }, (_, i) => ({ x: 20 + i * 30, y: 300, width: 10, height: 10 }));
        const r = routeDiagramOrthogonal({ source, target, obstacles: many, options: { maxObstacles: 2, searchMargin: 1000 } });
        expect(r.obstacles).toBe(2);
        expect(r.diagnostics.map((d) => d.code)).toContain('budget');
        expect(r.status).toBe('fallback');
    });

    it('avoids running on top of an occupied route when it can', () => {
        const occupied = pathFromPoints([
            { x: 0, y: 50 },
            { x: 200, y: 50 }
        ]);
        const free = routeDiagramOrthogonal({ source, target, obstacles: [], occupied: [occupied], options: { crossingCost: 1000, separation: 8 } });
        const p = pts(free.path as DiagramPath);
        expect(p.length).toBeGreaterThan(2);
    });

    it('normalizes option numbers and budgets', () => {
        const n = normalizeRoutingOptions({ clearance: -1, maxObstacles: 9999, maxStates: 0.4, bendCost: Number.NaN });
        expect(n.clearance).toBe(10);
        expect(n.maxObstacles).toBe(512);
        expect(n.maxStates).toBe(1);
        expect(n.bendCost).toBe(20);
        expect(inflateDiagramObstacle({ x: 0, y: 0, width: 10, height: 10 }, 5)).toEqual({ x: -5, y: -5, width: 20, height: 20 });
    });
});
