/**
 * Obstacle-avoiding orthogonal routing. The router searches a sparse grid made of the coordinates that matter (anchors,
 * inflated obstacle edges, midlines) with A*, charging distance, bends and crossings with already routed paths. The search
 * is bounded by a region and by a state budget; when it cannot succeed the route falls back to plain orthogonal geometry
 * and says why.
 *
 * @module diagram/core/routing
 */
import type { DiagramBounds, DiagramPoint } from '@openng/optimus-ui/types/diagram';
import type { DiagramRouteDiagnostic, DiagramRouteRequest, DiagramRouteResult, DiagramRouteSide, DiagramRoutingOptions } from '@openng/optimus-ui/types/diagram';
import { boundsFromPoints, inflateBounds, intersectBounds } from './geometry';
import { orthogonalPoints, pathFromPoints, sideVector } from './routing-path';

export { createDiagramPath, orthogonalPoints, pathFromPoints } from './routing-path';

export const DEFAULT_ROUTING = { clearance: 10, bendCost: 20, crossingCost: 12, separation: 8, bridgeRadius: 5, searchMargin: 100, maxObstacles: 160, maxStates: 16000 } as const;

/** The routing options with defaults applied and every number made finite, non-negative and (for budgets) integral. */
export function normalizeRoutingOptions(options?: DiagramRoutingOptions): Required<Omit<DiagramRoutingOptions, 'portSides' | 'deferred' | 'enabled' | 'bus'>> {
    const nonNegative = (v: number | undefined, fallback: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : fallback);
    const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.floor(v)));
    return {
        clearance: nonNegative(options?.clearance, DEFAULT_ROUTING.clearance),
        bendCost: nonNegative(options?.bendCost, DEFAULT_ROUTING.bendCost),
        crossingCost: nonNegative(options?.crossingCost, DEFAULT_ROUTING.crossingCost),
        separation: nonNegative(options?.separation, DEFAULT_ROUTING.separation),
        bridgeRadius: nonNegative(options?.bridgeRadius, DEFAULT_ROUTING.bridgeRadius),
        searchMargin: nonNegative(options?.searchMargin, DEFAULT_ROUTING.searchMargin),
        maxObstacles: clamp(nonNegative(options?.maxObstacles, DEFAULT_ROUTING.maxObstacles), 1, 512),
        maxStates: clamp(nonNegative(options?.maxStates, DEFAULT_ROUTING.maxStates), 1, 100000)
    };
}

/** The routing options as the router reads them: `enabled`, `bus`, `deferred` and `portSides` pass through, every number is defaulted and bounded. */
export function normalizeDiagramRouting(options?: DiagramRoutingOptions) {
    const numbers = normalizeRoutingOptions(options);
    return {
        enabled: options?.enabled === true,
        ...(options?.bus ? { bus: options.bus } : {}),
        ...(options?.deferred !== undefined ? { deferred: options.deferred } : {}),
        ...numbers,
        ...(options?.portSides ? { portSides: options.portSides } : {})
    };
}

/** An obstacle grown by the clearance every route keeps from it. */
export function inflateDiagramObstacle(obstacle: DiagramBounds, clearance: number): DiagramBounds {
    return inflateBounds(obstacle, clearance);
}

// ---- search ---------------------------------------------------------------------------------------------------------

const DX = [1, 0, -1, 0];
const DY = [0, 1, 0, -1];
const EPS = 1e-6;
const MAX_MANUAL_ANCHORS = 256;
const MAX_CLIP_POINTS = 64;

interface HeapNode {
    f: number;
    seq: number;
    state: number;
}

class Heap {
    private items: HeapNode[] = [];
    get size(): number {
        return this.items.length;
    }
    push(node: HeapNode): void {
        const a = this.items;
        a.push(node);
        let i = a.length - 1;
        while (i > 0) {
            const p = (i - 1) >> 1;
            if (this.less(a[i], a[p])) {
                [a[i], a[p]] = [a[p], a[i]];
                i = p;
            } else break;
        }
    }
    pop(): HeapNode | undefined {
        const a = this.items;
        if (!a.length) return undefined;
        const top = a[0];
        const last = a.pop()!;
        if (a.length) {
            a[0] = last;
            let i = 0;
            for (;;) {
                const l = i * 2 + 1;
                const r = l + 1;
                let m = i;
                if (l < a.length && this.less(a[l], a[m])) m = l;
                if (r < a.length && this.less(a[r], a[m])) m = r;
                if (m === i) break;
                [a[i], a[m]] = [a[m], a[i]];
                i = m;
            }
        }
        return top;
    }
    private less(x: HeapNode, y: HeapNode): boolean {
        return x.f < y.f || (x.f === y.f && x.seq < y.seq);
    }
}

function uniqueSorted(values: number[]): number[] {
    const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
    const out: number[] = [];
    for (const v of sorted) if (!out.length || v - out[out.length - 1] > EPS) out.push(v);
    return out;
}

function indexOfCoord(coords: number[], v: number): number {
    let lo = 0;
    let hi = coords.length - 1;
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (coords[mid] < v - EPS) lo = mid + 1;
        else hi = mid;
    }
    return lo;
}

interface PairSearch {
    points: DiagramPoint[] | null;
    visited: number;
    reason?: 'blocked' | 'budget' | 'cancelled';
}

interface OccupiedSegment {
    a: DiagramPoint;
    b: DiagramPoint;
}

function searchPair(
    a: DiagramPoint,
    b: DiagramPoint,
    obstacles: readonly DiagramBounds[],
    occupied: readonly OccupiedSegment[],
    region: DiagramBounds,
    cfg: ReturnType<typeof normalizeRoutingOptions>,
    budget: { left: number },
    cancelled?: () => boolean
): PairSearch {
    const xs: number[] = [a.x, b.x, (a.x + b.x) / 2, region.x, region.x + region.width];
    const ys: number[] = [a.y, b.y, (a.y + b.y) / 2, region.y, region.y + region.height];
    for (const o of obstacles) {
        xs.push(o.x, o.x + o.width);
        ys.push(o.y, o.y + o.height);
    }
    if (cfg.separation > 0 && occupied.length) {
        let extra = 0;
        for (const s of occupied) {
            if (extra > 64) break;
            if (Math.abs(s.a.x - s.b.x) < EPS) {
                xs.push(s.a.x - cfg.separation, s.a.x + cfg.separation);
                extra += 2;
            } else if (Math.abs(s.a.y - s.b.y) < EPS) {
                ys.push(s.a.y - cfg.separation, s.a.y + cfg.separation);
                extra += 2;
            }
        }
    }
    const X = uniqueSorted(xs);
    const Y = uniqueSorted(ys);
    const nx = X.length;
    const ny = Y.length;
    // bit 1: the point is inside an obstacle, 2: the edge to the right is, 4: the edge downwards is.
    const flags = new Uint8Array(nx * ny);
    for (const o of obstacles) {
        const x0 = indexOfCoord(X, o.x);
        const x1 = indexOfCoord(X, o.x + o.width);
        const y0 = indexOfCoord(Y, o.y);
        const y1 = indexOfCoord(Y, o.y + o.height);
        for (let i = x0; i <= x1; i++) {
            for (let j = y0; j <= y1; j++) {
                const cell = j * nx + i;
                if (i > x0 && i < x1 && j > y0 && j < y1) flags[cell] |= 1;
                if (i >= x0 && i < x1 && j > y0 && j < y1) flags[cell] |= 2;
                if (j >= y0 && j < y1 && i > x0 && i < x1) flags[cell] |= 4;
            }
        }
    }
    const sx = indexOfCoord(X, a.x);
    const sy = indexOfCoord(Y, a.y);
    const gx = indexOfCoord(X, b.x);
    const gy = indexOfCoord(Y, b.y);
    if (flags[sy * nx + sx] & 1 || flags[gy * nx + gx] & 1) return { points: null, visited: 0, reason: 'blocked' };

    const edgeBlocked = (i: number, j: number, dir: number): boolean => {
        if (dir === 0) return (flags[j * nx + i] & 2) !== 0;
        if (dir === 1) return (flags[j * nx + i] & 4) !== 0;
        if (dir === 2) return (flags[j * nx + i - 1] & 2) !== 0;
        return (flags[(j - 1) * nx + i] & 4) !== 0;
    };
    const stepCost = (i: number, j: number, ni: number, nj: number): number => {
        let c = Math.abs(X[ni] - X[i]) + Math.abs(Y[nj] - Y[j]);
        if (occupied.length && cfg.crossingCost > 0) {
            const horizontal = j === nj;
            const lo = horizontal ? Math.min(X[i], X[ni]) : Math.min(Y[j], Y[nj]);
            const hi = horizontal ? Math.max(X[i], X[ni]) : Math.max(Y[j], Y[nj]);
            const fixed = horizontal ? Y[j] : X[i];
            for (const s of occupied) {
                const segHorizontal = Math.abs(s.a.y - s.b.y) < EPS;
                if (segHorizontal === horizontal) {
                    // Running on top of another route is charged like a crossing.
                    const sf = horizontal ? s.a.y : s.a.x;
                    const slo = horizontal ? Math.min(s.a.x, s.b.x) : Math.min(s.a.y, s.b.y);
                    const shi = horizontal ? Math.max(s.a.x, s.b.x) : Math.max(s.a.y, s.b.y);
                    if (Math.abs(sf - fixed) < EPS && Math.min(hi, shi) - Math.max(lo, slo) > EPS) c += cfg.crossingCost;
                } else {
                    const sf = segHorizontal ? s.a.y : s.a.x;
                    const slo = segHorizontal ? Math.min(s.a.x, s.b.x) : Math.min(s.a.y, s.b.y);
                    const shi = segHorizontal ? Math.max(s.a.x, s.b.x) : Math.max(s.a.y, s.b.y);
                    if (sf > lo + EPS && sf < hi - EPS && fixed > slo + EPS && fixed < shi - EPS) c += cfg.crossingCost;
                }
            }
        }
        return c;
    };

    // State layout: ((j * nx + i) * 5 + dir); dir 4 is the start, with no heading yet.
    const stateCount = nx * ny * 5;
    const best = new Float64Array(stateCount).fill(Infinity);
    const parent = new Int32Array(stateCount).fill(-1);
    const heap = new Heap();
    const h = (i: number, j: number) => Math.abs(X[i] - X[gx]) + Math.abs(Y[j] - Y[gy]);
    let seq = 0;
    const start = (sy * nx + sx) * 5 + 4;
    best[start] = 0;
    heap.push({ f: h(sx, sy), seq: seq++, state: start });
    let visited = 0;
    while (heap.size) {
        const node = heap.pop()!;
        const state = node.state;
        const dir = state % 5;
        const cell = (state - dir) / 5;
        const i = cell % nx;
        const j = (cell - i) / nx;
        const g = best[state];
        if (node.f > g + h(i, j) + EPS) continue;
        if (i === gx && j === gy) {
            const pts: DiagramPoint[] = [];
            for (let s = state; s !== -1; s = parent[s]) {
                const d2 = s % 5;
                const c2 = (s - d2) / 5;
                const ii = c2 % nx;
                pts.push({ x: X[ii], y: Y[(c2 - ii) / nx] });
            }
            pts.reverse();
            return { points: pts, visited };
        }
        visited++;
        budget.left--;
        if (budget.left < 0) return { points: null, visited, reason: 'budget' };
        if ((visited & 255) === 0 && cancelled?.()) return { points: null, visited, reason: 'cancelled' };
        for (let d = 0; d < 4; d++) {
            const ni = i + DX[d];
            const nj = j + DY[d];
            if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) continue;
            if (edgeBlocked(i, j, d) || flags[nj * nx + ni] & 1) continue;
            const ns = (nj * nx + ni) * 5 + d;
            const cost = g + stepCost(i, j, ni, nj) + (dir !== 4 && dir !== d ? cfg.bendCost : 0);
            if (cost + 1e-9 < best[ns]) {
                best[ns] = cost;
                parent[ns] = state;
                heap.push({ f: cost + h(ni, nj), seq: seq++, state: ns });
            }
        }
    }
    return { points: null, visited, reason: 'blocked' };
}

function pathSegments(paths: readonly { segments: readonly { kind: string; start: DiagramPoint; end: DiagramPoint }[] }[]): OccupiedSegment[] {
    const out: OccupiedSegment[] = [];
    for (const p of paths) for (const s of p.segments) if (s.kind === 'line') out.push({ a: s.start, b: s.end });
    return out;
}

/**
 * Route an orthogonal connector around obstacles. The request's `obstacles` should not include the nodes the connector is
 * attached to. Manual `waypoints` are required anchors: the route is searched between them and never moves them.
 *
 * The result is `settled` when every leg was found; otherwise `fallback` with plain orthogonal geometry and a `blocked`
 * or `budget` diagnostic (`cancelled` when the request's `cancelled()` fired).
 */
export function routeDiagramOrthogonal(request: DiagramRouteRequest): DiagramRouteResult {
    const cfg = normalizeRoutingOptions(request.options);
    const waypoints = request.waypoints ?? [];
    const diagnostics: DiagramRouteDiagnostic[] = [];
    if (waypoints.length > MAX_MANUAL_ANCHORS || (request.clip?.length ?? 0) > MAX_CLIP_POINTS) {
        const cut = [request.source, ...waypoints.slice(0, MAX_MANUAL_ANCHORS), request.target];
        const region = boundsFromPoints(cut)!;
        return {
            path: pathFromPoints(orthogonalPoints([request.source, ...waypoints, request.target], request.sourceSide, request.targetSide)),
            status: 'fallback',
            diagnostics: [{ code: 'budget', message: 'Too many manual anchors or clip points for derived routing.' }],
            visited: 0,
            obstacles: 0,
            region
        };
    }
    const stubOf = (p: DiagramPoint, side: DiagramRouteSide | undefined): DiagramPoint => {
        if (!side) return p;
        const v = sideVector(side);
        return { x: p.x + v.x * cfg.clearance, y: p.y + v.y * cfg.clearance };
    };
    const sourceStub = stubOf(request.source, request.sourceSide);
    const targetStub = stubOf(request.target, request.targetSide);
    const anchors = [sourceStub, ...waypoints, targetStub];
    const plain = () => pathFromPoints(orthogonalPoints([request.source, ...waypoints, request.target], request.sourceSide, request.targetSide));

    const box = boundsFromPoints([request.source, request.target, ...waypoints, sourceStub, targetStub])!;
    let region = inflateBounds(box, cfg.searchMargin);
    const clipBox = request.clip && request.clip.length <= MAX_CLIP_POINTS ? boundsFromPoints(request.clip) : null;
    // A clip polygon bounds the search, but never excludes the anchors themselves.
    if (clipBox) region = intersectBounds(region, inflateBounds(clipBox, 0)) ?? region;
    region = boundsFromPoints([{ x: region.x, y: region.y }, { x: region.x + region.width, y: region.y + region.height }, ...anchors])!;
    let candidates = request.obstacles.map((o) => inflateDiagramObstacle(o, cfg.clearance)).filter((o) => o.x < region.x + region.width && o.x + o.width > region.x && o.y < region.y + region.height && o.y + o.height > region.y);
    let truncated = false;
    if (candidates.length > cfg.maxObstacles) {
        // Keep the obstacles nearest to the straight line between the terminals; far ones rarely matter.
        const mid = { x: (request.source.x + request.target.x) / 2, y: (request.source.y + request.target.y) / 2 };
        candidates = candidates
            .map((o, index) => ({ o, index, d: Math.hypot(o.x + o.width / 2 - mid.x, o.y + o.height / 2 - mid.y) }))
            .sort((p, q) => p.d - q.d || p.index - q.index)
            .slice(0, cfg.maxObstacles)
            .map((e) => e.o);
        truncated = true;
        diagnostics.push({ code: 'budget', message: 'Obstacle budget exceeded; distant obstacles were ignored.' });
    }
    const obstacles = candidates;
    const occupied = pathSegments(request.occupied ?? []);

    const fail = (status: DiagramRouteResult['status'], code: DiagramRouteDiagnostic['code'], message: string, visited: number): DiagramRouteResult => ({
        path: plain(),
        status,
        diagnostics: [...diagnostics, { code, message }],
        visited,
        obstacles: obstacles.length,
        region
    });

    const budget = { left: cfg.maxStates };
    let totalVisited = 0;
    const route: DiagramPoint[] = [];
    for (let i = 0; i < anchors.length - 1; i++) {
        if (request.cancelled?.()) return fail('cancelled', 'cancelled', 'Routing was cancelled.', totalVisited);
        const found = searchPair(anchors[i], anchors[i + 1], obstacles, occupied, region, cfg, budget, request.cancelled);
        totalVisited += found.visited;
        if (!found.points) {
            if (found.reason === 'cancelled') return fail('cancelled', 'cancelled', 'Routing was cancelled.', totalVisited);
            if (found.reason === 'budget') return fail('fallback', 'budget', 'The search budget was exhausted before a route was found.', totalVisited);
            return fail('fallback', 'blocked', 'No route keeps the required clearance from the obstacles.', totalVisited);
        }
        route.push(...(i ? found.points.slice(1) : found.points));
    }
    // The stubs are the first and last route points already; the terminals join them with straight legs.
    const simplified = simplifyRoute([request.source, ...route, request.target]);
    return { path: pathFromPoints(simplified), status: truncated ? 'fallback' : 'settled', diagnostics, visited: totalVisited, obstacles: obstacles.length, region };
}

/** Drop repeated points and merge collinear same-direction runs. */
function simplifyRoute(points: DiagramPoint[]): DiagramPoint[] {
    const out: DiagramPoint[] = [];
    for (const p of points) {
        const last = out[out.length - 1];
        if (last && Math.abs(last.x - p.x) < EPS && Math.abs(last.y - p.y) < EPS) continue;
        out.push({ ...p });
    }
    for (let i = out.length - 2; i > 0; i--) {
        const a = out[i - 1];
        const b = out[i];
        const c = out[i + 1];
        const sameX = Math.abs(a.x - b.x) < EPS && Math.abs(b.x - c.x) < EPS && (a.y - b.y) * (b.y - c.y) >= 0;
        const sameY = Math.abs(a.y - b.y) < EPS && Math.abs(b.y - c.y) < EPS && (a.x - b.x) * (b.x - c.x) >= 0;
        if (sameX || sameY) out.splice(i, 1);
    }
    return out;
}

/** The number of bends of a polyline route. */
export function countRouteBends(points: readonly DiagramPoint[]): number {
    let bends = 0;
    for (let i = 1; i < points.length - 1; i++) {
        const h1 = Math.abs(points[i].y - points[i - 1].y) < EPS;
        const h2 = Math.abs(points[i + 1].y - points[i].y) < EPS;
        if (h1 !== h2) bends++;
    }
    return bends;
}
