/**
 * Path construction and measurement: turns endpoints, waypoints and controls into `DiagramPath` segments for the four
 * saved connector kinds, and samples a path by arc length for labels, decorators and hit testing.
 *
 * @module diagram/core/routing-path
 */
import type { DiagramBounds, DiagramPoint } from '@openng/optimus-ui/types/diagram';
import type { DiagramPath, DiagramPathOptions, DiagramPathSample, DiagramPathSegment, DiagramRouteSide } from '@openng/optimus-ui/types/diagram';
import { boundsFromPoints, distanceToSegment, pointsEqual } from './geometry';

type Orientation = 'h' | 'v';

const SIDE_VECTOR: Record<DiagramRouteSide, DiagramPoint> = { left: { x: -1, y: 0 }, right: { x: 1, y: 0 }, top: { x: 0, y: -1 }, bottom: { x: 0, y: 1 } };

/** The outward unit vector of a side. */
export function sideVector(side: DiagramRouteSide): DiagramPoint {
    return { ...SIDE_VECTOR[side] };
}

/** The side whose outward vector is closest to the direction, for a world vector. */
export function sideOfVector(v: DiagramPoint): DiagramRouteSide {
    return Math.abs(v.x) >= Math.abs(v.y) ? (v.x >= 0 ? 'right' : 'left') : v.y >= 0 ? 'bottom' : 'top';
}

export function oppositeSide(side: DiagramRouteSide): DiagramRouteSide {
    return side === 'left' ? 'right' : side === 'right' ? 'left' : side === 'top' ? 'bottom' : 'top';
}

const sideAxis = (side: DiagramRouteSide): Orientation => (side === 'left' || side === 'right' ? 'h' : 'v');
const perp = (o: Orientation): Orientation => (o === 'h' ? 'v' : 'h');

// ---- orthogonal -----------------------------------------------------------------------------------------------------

function dropRedundant(points: DiagramPoint[]): DiagramPoint[] {
    const out: DiagramPoint[] = [];
    for (const p of points) {
        const last = out[out.length - 1];
        if (last && pointsEqual(last, p, 1e-6)) continue;
        out.push(p);
    }
    for (let i = out.length - 2; i > 0; i--) {
        const a = out[i - 1];
        const b = out[i];
        const c = out[i + 1];
        const collinearX = Math.abs(a.x - b.x) < 1e-6 && Math.abs(b.x - c.x) < 1e-6;
        const collinearY = Math.abs(a.y - b.y) < 1e-6 && Math.abs(b.y - c.y) < 1e-6;
        // Merge only when the middle point continues the same direction; a reversal is a real (if odd) bend.
        if ((collinearX && (a.y - b.y) * (b.y - c.y) >= 0) || (collinearY && (a.x - b.x) * (b.x - c.x) >= 0)) out.splice(i, 1);
    }
    return out;
}

/**
 * Axis-aligned legs through the anchors. The route leaves the source through `sourceSide` and enters the target through
 * `targetSide` when they are given; a short stub is added when the other end lies behind the side.
 *
 * @param points Source, authored anchors and target, in this order.
 * @param stub Length of the straight stub that leaves a side.
 */
export function orthogonalPoints(points: readonly DiagramPoint[], sourceSide?: DiagramRouteSide, targetSide?: DiagramRouteSide, stub = 12): DiagramPoint[] {
    if (points.length < 2) return points.map((p) => ({ ...p }));
    const pts = points.map((p) => ({ ...p }));
    const first = pts[0];
    const last = pts[pts.length - 1];
    let startStub = false;
    let endStub = false;
    if (sourceSide) {
        const v = SIDE_VECTOR[sourceSide];
        const next = pts[1];
        if ((next.x - first.x) * v.x + (next.y - first.y) * v.y < stub) startStub = true;
    }
    if (targetSide) {
        const v = SIDE_VECTOR[targetSide];
        const prev = pts[pts.length - 2];
        if ((prev.x - last.x) * v.x + (prev.y - last.y) * v.y < stub) endStub = true;
    }
    if (startStub && sourceSide) pts.splice(1, 0, { x: first.x + SIDE_VECTOR[sourceSide].x * stub, y: first.y + SIDE_VECTOR[sourceSide].y * stub });
    if (endStub && targetSide) pts.splice(pts.length - 1, 0, { x: last.x + SIDE_VECTOR[targetSide].x * stub, y: last.y + SIDE_VECTOR[targetSide].y * stub });

    const pairs = pts.length - 1;
    const out: DiagramPoint[] = [pts[0]];
    let prevOrient: Orientation | null = null;
    for (let i = 0; i < pairs; i++) {
        const p = pts[i];
        const q = pts[i + 1];
        const dx = q.x - p.x;
        const dy = q.y - p.y;
        const aligned = Math.abs(dx) < 1e-6 || Math.abs(dy) < 1e-6;
        if (aligned) {
            out.push(q);
            prevOrient = Math.abs(dx) >= Math.abs(dy) ? 'h' : 'v';
            continue;
        }
        let oFirst: Orientation;
        if (prevOrient) oFirst = perp(prevOrient);
        else if (sourceSide && !startStub) oFirst = sideAxis(sourceSide);
        else oFirst = Math.abs(dx) >= Math.abs(dy) ? 'h' : 'v';
        let oLast: Orientation | undefined;
        if (endStub && targetSide) {
            if (i === pairs - 2) oLast = perp(sideAxis(targetSide));
        } else if (targetSide && i === pairs - 1) oLast = sideAxis(targetSide);
        // A lone leg with no side to honour is a Z: it leaves and arrives along the same axis.
        if (oLast === undefined && pairs === 1) oLast = oFirst;
        if (oLast === undefined || oLast !== oFirst) {
            out.push(oFirst === 'h' ? { x: q.x, y: p.y } : { x: p.x, y: q.y }, q);
            prevOrient = oFirst === 'h' ? 'v' : 'h';
        } else if (oFirst === 'h') {
            const mx = (p.x + q.x) / 2;
            out.push({ x: mx, y: p.y }, { x: mx, y: q.y }, q);
            prevOrient = 'h';
        } else {
            const my = (p.y + q.y) / 2;
            out.push({ x: p.x, y: my }, { x: q.x, y: my }, q);
            prevOrient = 'v';
        }
    }
    return dropRedundant(out);
}

// ---- bezier ---------------------------------------------------------------------------------------------------------

function autoControls(p0: DiagramPoint, p1: DiagramPoint, sourceSide?: DiagramRouteSide, targetSide?: DiagramRouteSide): { control1: DiagramPoint; control2: DiagramPoint } {
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const sSide = sourceSide ?? (Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : dy >= 0 ? 'bottom' : 'top');
    const tSide = targetSide ?? oppositeSide(sSide);
    const reach = Math.min(200, Math.max(20, Math.hypot(dx, dy) * 0.5));
    const sv = SIDE_VECTOR[sSide];
    const tv = SIDE_VECTOR[tSide];
    return { control1: { x: p0.x + sv.x * reach, y: p0.y + sv.y * reach }, control2: { x: p1.x + tv.x * reach, y: p1.y + tv.y * reach } };
}

/** Catmull-Rom through the points, as one cubic per span. */
function smoothSegments(pts: readonly DiagramPoint[]): DiagramPathSegment[] {
    const out: DiagramPathSegment[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[Math.min(pts.length - 1, i + 2)];
        out.push({
            kind: 'cubic',
            start: { ...p1 },
            control1: { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 },
            control2: { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 },
            end: { ...p2 }
        });
    }
    return out;
}

// ---- building -------------------------------------------------------------------------------------------------------

/** Line segments through the points. A single point gives one degenerate segment. */
export function pathFromPoints(points: readonly DiagramPoint[]): DiagramPath {
    if (points.length === 1) return { segments: [{ kind: 'line', start: { ...points[0] }, end: { ...points[0] } }] };
    const segments: DiagramPathSegment[] = [];
    for (let i = 0; i < points.length - 1; i++) segments.push({ kind: 'line', start: { ...points[i] }, end: { ...points[i + 1] } });
    return { segments };
}

/**
 * The path of a connector between resolved endpoints, in the coordinate space of the points given.
 *
 * - `straight`: one line; waypoints are ignored.
 * - `polyline`: straight legs through each waypoint.
 * - `orthogonal`: horizontal and vertical legs through each waypoint.
 * - `bezier`: one cubic from the explicit `controls` when there are no waypoints, otherwise derived controls per span.
 *
 * @param sides Port sides the route leaves and enters through (orthogonal and bezier only).
 */
export function createDiagramPath(start: DiagramPoint, end: DiagramPoint, options: DiagramPathOptions, sides?: { source?: DiagramRouteSide; target?: DiagramRouteSide }): DiagramPath {
    const waypoints = options.waypoints ?? [];
    switch (options.kind) {
        case 'straight':
            return pathFromPoints([start, end]);
        case 'orthogonal':
            return pathFromPoints(orthogonalPoints([start, ...waypoints, end], sides?.source, sides?.target));
        case 'bezier': {
            if (!waypoints.length) {
                const c = options.controls ?? autoControls(start, end, sides?.source, sides?.target);
                return { segments: [{ kind: 'cubic', start: { ...start }, control1: { ...c.control1 }, control2: { ...c.control2 }, end: { ...end } }] };
            }
            return { segments: smoothSegments([start, ...waypoints, end]) };
        }
        case 'polyline':
        default:
            return pathFromPoints([start, ...waypoints, end]);
    }
}

// ---- measurement ----------------------------------------------------------------------------------------------------

function segmentSize(seg: DiagramPathSegment): number {
    if (seg.kind === 'line') return Math.hypot(seg.end.x - seg.start.x, seg.end.y - seg.start.y);
    return Math.hypot(seg.control1.x - seg.start.x, seg.control1.y - seg.start.y) + Math.hypot(seg.control2.x - seg.control1.x, seg.control2.y - seg.control1.y) + Math.hypot(seg.end.x - seg.control2.x, seg.end.y - seg.control2.y);
}

function cubicAt(seg: Extract<DiagramPathSegment, { kind: 'cubic' }>, t: number): DiagramPoint {
    const u = 1 - t;
    const a = u * u * u;
    const b = 3 * u * u * t;
    const c = 3 * u * t * t;
    const d = t * t * t;
    return { x: a * seg.start.x + b * seg.control1.x + c * seg.control2.x + d * seg.end.x, y: a * seg.start.y + b * seg.control1.y + c * seg.control2.y + d * seg.end.y };
}

/** The path as a polyline. Curves are subdivided in proportion to their control polygon length. */
export function flattenDiagramPath(path: Pick<DiagramPath, 'segments'>): DiagramPoint[] {
    const out: DiagramPoint[] = [];
    for (const seg of path.segments) {
        if (!out.length) out.push({ x: seg.start.x, y: seg.start.y });
        if (seg.kind === 'line') out.push({ x: seg.end.x, y: seg.end.y });
        else {
            const steps = Math.max(8, Math.min(64, Math.ceil(Math.sqrt(segmentSize(seg)) * 1.5)));
            for (let i = 1; i <= steps; i++) out.push(i === steps ? { x: seg.end.x, y: seg.end.y } : cubicAt(seg, i / steps));
        }
    }
    return out;
}

/** The arc length of the path. */
export function diagramPathLength(path: Pick<DiagramPath, 'segments'>): number {
    const pts = flattenDiagramPath(path);
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    return len;
}

function unit(dx: number, dy: number): DiagramPoint | null {
    const len = Math.hypot(dx, dy);
    return len < 1e-9 ? null : { x: dx / len, y: dy / len };
}

/**
 * The point at `fraction` (0-1) of the arc length and its unit tangent. A zero-length path answers with its start point and
 * a horizontal tangent.
 */
export function diagramPathPointAt(path: Pick<DiagramPath, 'segments'>, fraction: number): DiagramPathSample {
    const pts = flattenDiagramPath(path);
    if (!pts.length) return { point: { x: 0, y: 0 }, tangent: { x: 1, y: 0 } };
    const lens: number[] = [0];
    for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    const total = lens[lens.length - 1];
    const f = Math.min(1, Math.max(0, Number.isFinite(fraction) ? fraction : 0));
    if (total < 1e-9) return { point: { ...pts[0] }, tangent: { x: 1, y: 0 } };
    const target = f * total;
    let i = 1;
    while (i < pts.length - 1 && lens[i] < target) i++;
    const a = pts[i - 1];
    const b = pts[i];
    const span = lens[i] - lens[i - 1];
    const t = span < 1e-12 ? 0 : (target - lens[i - 1]) / span;
    let tangent = unit(b.x - a.x, b.y - a.y);
    if (!tangent) {
        // Walk to the nearest non-degenerate leg so the tangent never points nowhere.
        for (let k = 1; k < pts.length && !tangent; k++) tangent = unit(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y);
    }
    return { point: { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, tangent: tangent ?? { x: 1, y: 0 } };
}

/**
 * The unit direction of the path at its start (`'start'`) or end (`'end'`), pointing along the path's travel direction. A
 * degenerate end falls back to another non-zero direction, then to the x axis.
 */
export function diagramPathEndTangent(path: Pick<DiagramPath, 'segments'>, end: 'start' | 'end'): DiagramPoint {
    const segs = path.segments;
    if (!segs.length) return { x: 1, y: 0 };
    const order = end === 'start' ? segs : [...segs].reverse();
    for (const seg of order) {
        let candidates: (DiagramPoint | null)[];
        if (seg.kind === 'line') candidates = [unit(seg.end.x - seg.start.x, seg.end.y - seg.start.y)];
        else if (end === 'start') candidates = [unit(seg.control1.x - seg.start.x, seg.control1.y - seg.start.y), unit(seg.control2.x - seg.start.x, seg.control2.y - seg.start.y), unit(seg.end.x - seg.start.x, seg.end.y - seg.start.y)];
        else candidates = [unit(seg.end.x - seg.control2.x, seg.end.y - seg.control2.y), unit(seg.end.x - seg.control1.x, seg.end.y - seg.control1.y), unit(seg.end.x - seg.start.x, seg.end.y - seg.start.y)];
        const found = candidates.find((c) => c);
        if (found) return found;
    }
    return { x: 1, y: 0 };
}

/** The tight bounds of the flattened path. */
export function diagramPathBounds(path: Pick<DiagramPath, 'segments'>): DiagramBounds {
    return boundsFromPoints(flattenDiagramPath(path)) ?? { x: 0, y: 0, width: 0, height: 0 };
}

/** The distance from a point to the path. */
export function distanceToDiagramPath(path: Pick<DiagramPath, 'segments'>, p: DiagramPoint): number {
    const pts = flattenDiagramPath(path);
    if (pts.length === 1) return Math.hypot(p.x - pts[0].x, p.y - pts[0].y);
    let best = Infinity;
    for (let i = 1; i < pts.length; i++) best = Math.min(best, distanceToSegment(p, pts[i - 1], pts[i]));
    return best;
}

/** The start and end points of the path, or null for an empty one. */
export function diagramPathEndpoints(path: Pick<DiagramPath, 'segments'>): { start: DiagramPoint; end: DiagramPoint } | null {
    const segs = path.segments;
    if (!segs.length) return null;
    return { start: { ...segs[0].start }, end: { ...segs[segs.length - 1].end } };
}

/** True when each segment starts where the previous one ended. */
export function isContinuousDiagramPath(path: Pick<DiagramPath, 'segments'>, epsilon = 1e-3): boolean {
    for (let i = 1; i < path.segments.length; i++) if (!pointsEqual(path.segments[i - 1].end, path.segments[i].start, epsilon)) return false;
    return path.segments.length > 0;
}

const n = (v: number) => String(Math.round(v * 1e4) / 1e4);

/** SVG path data with absolute `M`, `L` and `C` commands. A gap between segments starts a new subpath. */
export function diagramPathToSvg(path: Pick<DiagramPath, 'segments'>): string {
    const parts: string[] = [];
    let cursor: DiagramPoint | null = null;
    for (const seg of path.segments) {
        if (!cursor || !pointsEqual(cursor, seg.start, 1e-9)) parts.push(`M${n(seg.start.x)} ${n(seg.start.y)}`);
        if (seg.kind === 'line') parts.push(`L${n(seg.end.x)} ${n(seg.end.y)}`);
        else parts.push(`C${n(seg.control1.x)} ${n(seg.control1.y)} ${n(seg.control2.x)} ${n(seg.control2.y)} ${n(seg.end.x)} ${n(seg.end.y)}`);
        cursor = seg.end;
    }
    return parts.join(' ');
}

/** The vertices of a polyline path (line segments only), or the flattened curve. */
export function diagramPathPoints(path: Pick<DiagramPath, 'segments'>): DiagramPoint[] {
    return flattenDiagramPath(path);
}

/** Apply a point mapping to every point of a path. */
export function mapDiagramPath(path: Pick<DiagramPath, 'segments'>, fn: (p: DiagramPoint) => DiagramPoint): DiagramPath {
    return {
        segments: path.segments.map((seg) => (seg.kind === 'line' ? { kind: 'line', start: fn(seg.start), end: fn(seg.end) } : { kind: 'cubic', start: fn(seg.start), control1: fn(seg.control1), control2: fn(seg.control2), end: fn(seg.end) }))
    };
}
