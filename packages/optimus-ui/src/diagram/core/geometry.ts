/**
 * Pure geometry for the diagram: affine matrices, rotation, parent/child transforms, bounds algebra, polygon helpers and
 * a spatial index. No DOM and no Angular.
 *
 * @module diagram/core/geometry
 */
import type { DiagramBounds, DiagramPoint } from '@openng/optimus-ui/types/diagram';
import type { DiagramMatrix, DiagramMeasurement, DiagramNodePreview, DiagramSpatialIndex } from '@openng/optimus-ui/types/diagram';

const DEG = Math.PI / 180;

/** Coordinates closer than this are the same point. */
export const DIAGRAM_EPSILON = 1e-9;

export const IDENTITY_MATRIX: Readonly<DiagramMatrix> = Object.freeze({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });

/** A fresh identity matrix. */
export function identityMatrix(): DiagramMatrix {
    return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
}

export function translateMatrix(x: number, y: number): DiagramMatrix {
    return { a: 1, b: 0, c: 0, d: 1, e: x, f: y };
}

export function scaleMatrix(sx: number, sy: number = sx): DiagramMatrix {
    return { a: sx, b: 0, c: 0, d: sy, e: 0, f: 0 };
}

/** A rotation by `degrees` (clockwise on a y-down canvas) around `origin`. */
export function rotateMatrix(degrees: number, origin: DiagramPoint = { x: 0, y: 0 }): DiagramMatrix {
    const r = degrees * DEG;
    // Snap exact quarter turns so that rotated axis-aligned boxes stay exact.
    const cos = snapUnit(Math.cos(r));
    const sin = snapUnit(Math.sin(r));
    return { a: cos, b: sin, c: -sin, d: cos, e: origin.x - cos * origin.x + sin * origin.y, f: origin.y - sin * origin.x - cos * origin.y };
}

function snapUnit(v: number): number {
    if (Math.abs(v) < 1e-12) return 0;
    if (Math.abs(v - 1) < 1e-12) return 1;
    if (Math.abs(v + 1) < 1e-12) return -1;
    return v;
}

/** `left` applied after `right`: `multiplyMatrix(parent, local)` maps local points into the parent's parent space. */
export function multiplyMatrix(left: DiagramMatrix, right: DiagramMatrix): DiagramMatrix {
    return {
        a: left.a * right.a + left.c * right.b,
        b: left.b * right.a + left.d * right.b,
        c: left.a * right.c + left.c * right.d,
        d: left.b * right.c + left.d * right.d,
        e: left.a * right.e + left.c * right.f + left.e,
        f: left.b * right.e + left.d * right.f + left.f
    };
}

/** The inverse, or null when the matrix is singular. */
export function invertMatrix(m: DiagramMatrix): DiagramMatrix | null {
    const det = m.a * m.d - m.b * m.c;
    if (!Number.isFinite(det) || Math.abs(det) < DIAGRAM_EPSILON) return null;
    return { a: m.d / det, b: -m.b / det, c: -m.c / det, d: m.a / det, e: (m.c * m.f - m.d * m.e) / det, f: (m.b * m.e - m.a * m.f) / det };
}

export function applyMatrix(m: DiagramMatrix, p: DiagramPoint): DiagramPoint {
    return { x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f };
}

/** Rotate and scale a vector without translating it. */
export function applyMatrixToVector(m: DiagramMatrix, v: DiagramPoint): DiagramPoint {
    return { x: m.a * v.x + m.c * v.y, y: m.b * v.x + m.d * v.y };
}

/** The rotation of a matrix in degrees, as seen on the x axis. */
export function matrixRotation(m: DiagramMatrix): number {
    return Math.atan2(m.b, m.a) / DEG;
}

export function matricesEqual(a: DiagramMatrix, b: DiagramMatrix, epsilon = 1e-9): boolean {
    return Math.abs(a.a - b.a) <= epsilon && Math.abs(a.b - b.b) <= epsilon && Math.abs(a.c - b.c) <= epsilon && Math.abs(a.d - b.d) <= epsilon && Math.abs(a.e - b.e) <= epsilon && Math.abs(a.f - b.f) <= epsilon;
}

/** The CSS/SVG `matrix(...)` argument list. */
export function matrixToSvg(m: DiagramMatrix): string {
    return `matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`;
}

// ---- bounds ---------------------------------------------------------------------------------------------------------

export function boundsCorners(b: DiagramBounds): [DiagramPoint, DiagramPoint, DiagramPoint, DiagramPoint] {
    return [
        { x: b.x, y: b.y },
        { x: b.x + b.width, y: b.y },
        { x: b.x + b.width, y: b.y + b.height },
        { x: b.x, y: b.y + b.height }
    ];
}

export function boundsCenter(b: DiagramBounds): DiagramPoint {
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

/** The tight axis-aligned box of some points, or null when there are none. */
export function boundsFromPoints(points: readonly DiagramPoint[]): DiagramBounds | null {
    if (!points.length) return null;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of points) {
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
    }
    return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

/** The axis-aligned box of `b` after the matrix: a rotated body's width is not its local width. */
export function transformBounds(m: DiagramMatrix, b: DiagramBounds): DiagramBounds {
    return boundsFromPoints(boundsCorners(b).map((p) => applyMatrix(m, p)))!;
}

export function unionBounds(a: DiagramBounds, b: DiagramBounds): DiagramBounds {
    const x = Math.min(a.x, b.x);
    const y = Math.min(a.y, b.y);
    return { x, y, width: Math.max(a.x + a.width, b.x + b.width) - x, height: Math.max(a.y + a.height, b.y + b.height) - y };
}

/** The union of many boxes, or null when the list is empty. */
export function unionAllBounds(list: Iterable<DiagramBounds>): DiagramBounds | null {
    let out: DiagramBounds | null = null;
    for (const b of list) out = out ? unionBounds(out, b) : { ...b };
    return out;
}

/** The overlap of two boxes, or null when they are apart. Boxes that only touch give a zero-size overlap. */
export function intersectBounds(a: DiagramBounds, b: DiagramBounds): DiagramBounds | null {
    const x = Math.max(a.x, b.x);
    const y = Math.max(a.y, b.y);
    const r = Math.min(a.x + a.width, b.x + b.width);
    const t = Math.min(a.y + a.height, b.y + b.height);
    if (r < x || t < y) return null;
    return { x, y, width: r - x, height: t - y };
}

export function boundsIntersect(a: DiagramBounds, b: DiagramBounds): boolean {
    return a.x <= b.x + b.width && b.x <= a.x + a.width && a.y <= b.y + b.height && b.y <= a.y + a.height;
}

/** True when `inner` lies completely inside `outer`. */
export function boundsContain(outer: DiagramBounds, inner: DiagramBounds): boolean {
    return inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height;
}

export function boundsContainPoint(b: DiagramBounds, p: DiagramPoint, tolerance = 0): boolean {
    return p.x >= b.x - tolerance && p.x <= b.x + b.width + tolerance && p.y >= b.y - tolerance && p.y <= b.y + b.height + tolerance;
}

export function inflateBounds(b: DiagramBounds, amount: number): DiagramBounds {
    return { x: b.x - amount, y: b.y - amount, width: Math.max(0, b.width + amount * 2), height: Math.max(0, b.height + amount * 2) };
}

/** A box-select test: `contain` needs the whole box inside the rectangle, `intersect` only a touch. */
export function boundsInRect(bounds: DiagramBounds, rect: DiagramBounds, mode: 'contain' | 'intersect' = 'intersect'): boolean {
    return mode === 'contain' ? boundsContain(rect, bounds) : boundsIntersect(bounds, rect);
}

/** Normalize a rectangle dragged in any direction so that width and height are not negative. */
export function normalizeBounds(a: DiagramPoint, b: DiagramPoint): DiagramBounds {
    return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) };
}

export function isFiniteBounds(b: DiagramBounds): boolean {
    return Number.isFinite(b.x) && Number.isFinite(b.y) && Number.isFinite(b.width) && Number.isFinite(b.height);
}

// ---- node geometry --------------------------------------------------------------------------------------------------

/** The size and pose a node is drawn with, and where it came from. */
export interface DiagramEffectiveGeometry {
    /** Parent-local, as authored. Width and height are the effective size. */
    bounds: DiagramBounds;
    rotation: number;
    source: 'model' | 'measurement' | 'preview';
}

/**
 * The geometry a node is drawn with: a preview wins over a measurement, which wins over the saved size. A measurement
 * only replaces the size; the saved position stays. A preview replaces position, size and rotation.
 */
export function effectiveNodeGeometry(record: { bounds: DiagramBounds; rotation: number }, measurement?: Pick<DiagramMeasurement, 'width' | 'height'>, preview?: DiagramNodePreview): DiagramEffectiveGeometry {
    if (preview) return { bounds: { x: preview.bounds.x, y: preview.bounds.y, width: preview.bounds.width, height: preview.bounds.height }, rotation: preview.rotation, source: 'preview' };
    if (measurement && measurement.width > 0 && measurement.height > 0) {
        return { bounds: { x: record.bounds.x, y: record.bounds.y, width: measurement.width, height: measurement.height }, rotation: record.rotation, source: 'measurement' };
    }
    return { bounds: { ...record.bounds }, rotation: record.rotation, source: 'model' };
}

/** The node-local point a node rotates around: an override, otherwise the center of its effective size. */
export function resolveRotationOrigin(width: number, height: number, override?: DiagramPoint): DiagramPoint {
    return override ? { x: override.x, y: override.y } : { x: width / 2, y: height / 2 };
}

/** Local (unrotated, origin at the top-left corner) to parent space for a node at `bounds` rotated `rotation` degrees around `origin`. */
export function nodeLocalMatrix(x: number, y: number, rotation: number, origin: DiagramPoint): DiagramMatrix {
    const rot = rotation % 360 === 0 ? identityMatrix() : rotateMatrix(rotation, origin);
    return multiplyMatrix(translateMatrix(x, y), rot);
}

/** Node-local to world, given the parent's local-to-world matrix (identity for a root). */
export function nodeWorldMatrix(parentWorld: DiagramMatrix | null, x: number, y: number, rotation: number, origin: DiagramPoint): DiagramMatrix {
    const local = nodeLocalMatrix(x, y, rotation, origin);
    return parentWorld ? multiplyMatrix(parentWorld, local) : local;
}

/** Convert a world point into a node's local coordinates, or null for a degenerate transform. */
export function worldToLocal(world: DiagramMatrix, p: DiagramPoint): DiagramPoint | null {
    const inv = invertMatrix(world);
    return inv ? applyMatrix(inv, p) : null;
}

/** The local-to-world matrix of a frame that holds parent-local coordinates but does not have a body of its own (connectors, labels). */
export function parentSpaceMatrix(parentWorld: DiagramMatrix | null | undefined): DiagramMatrix {
    return parentWorld ? { ...parentWorld } : identityMatrix();
}

// ---- points, segments, polygons -------------------------------------------------------------------------------------

export function distance(a: DiagramPoint, b: DiagramPoint): number {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

export function pointsEqual(a: DiagramPoint, b: DiagramPoint, epsilon = 1e-6): boolean {
    return Math.abs(a.x - b.x) <= epsilon && Math.abs(a.y - b.y) <= epsilon;
}

export function distanceToSegment(p: DiagramPoint, a: DiagramPoint, b: DiagramPoint): number {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    if (len2 === 0) return distance(p, a);
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** Even-odd point-in-polygon test. */
export function pointInPolygon(p: DiagramPoint, polygon: readonly DiagramPoint[]): boolean {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
        const a = polygon[i];
        const b = polygon[j];
        if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
    }
    return inside;
}

/** The distance from a point to the border of a polygon. */
export function distanceToPolygonEdge(p: DiagramPoint, polygon: readonly DiagramPoint[]): number {
    let best = Infinity;
    for (let i = 0; i < polygon.length; i++) best = Math.min(best, distanceToSegment(p, polygon[i], polygon[(i + 1) % polygon.length]));
    return best;
}

export function polygonArea(polygon: readonly DiagramPoint[]): number {
    let s = 0;
    for (let i = 0; i < polygon.length; i++) {
        const a = polygon[i];
        const b = polygon[(i + 1) % polygon.length];
        s += a.x * b.y - b.x * a.y;
    }
    return s / 2;
}

/** The parameter along `p + t*r` and `q + u*s` where two segments cross, or null. */
export function segmentIntersection(p: DiagramPoint, p2: DiagramPoint, q: DiagramPoint, q2: DiagramPoint): { point: DiagramPoint; t: number; u: number } | null {
    const rx = p2.x - p.x;
    const ry = p2.y - p.y;
    const sx = q2.x - q.x;
    const sy = q2.y - q.y;
    const denom = rx * sy - ry * sx;
    if (Math.abs(denom) < DIAGRAM_EPSILON) return null;
    const t = ((q.x - p.x) * sy - (q.y - p.y) * sx) / denom;
    const u = ((q.x - p.x) * ry - (q.y - p.y) * rx) / denom;
    if (t < -1e-9 || t > 1 + 1e-9 || u < -1e-9 || u > 1 + 1e-9) return null;
    return { point: { x: p.x + t * rx, y: p.y + t * ry }, t, u };
}

/** Where a ray from `origin` along `direction` first leaves a polygon that contains the origin: the farthest crossing. */
export function rayExitPolygon(origin: DiagramPoint, direction: DiagramPoint, polygon: readonly DiagramPoint[]): DiagramPoint | null {
    const far: DiagramPoint = { x: origin.x + direction.x * 1e7, y: origin.y + direction.y * 1e7 };
    let best: { point: DiagramPoint; t: number } | null = null;
    for (let i = 0; i < polygon.length; i++) {
        const hit = segmentIntersection(origin, far, polygon[i], polygon[(i + 1) % polygon.length]);
        if (hit && (!best || hit.t > best.t)) best = { point: hit.point, t: hit.t };
    }
    return best?.point ?? null;
}

/** Clip a polyline to a convex-or-not polygon by sampling it: used for coarse visibility checks, not for painting. */
export function polylineTouchesPolygon(points: readonly DiagramPoint[], polygon: readonly DiagramPoint[]): boolean {
    if (points.some((p) => pointInPolygon(p, polygon))) return true;
    for (let i = 0; i < points.length - 1; i++) {
        for (let j = 0; j < polygon.length; j++) {
            if (segmentIntersection(points[i], points[i + 1], polygon[j], polygon[(j + 1) % polygon.length])) return true;
        }
    }
    return false;
}

// ---- spatial index --------------------------------------------------------------------------------------------------

interface IndexEntry {
    bounds: DiagramBounds;
    seq: number;
    cells: string[] | null;
}

/**
 * A uniform-grid spatial index with an overflow list for boxes that span many cells. It keeps no runtime dependency, is
 * dynamic (`set` replaces) and answers rectangle and point queries in insertion order, so results are deterministic.
 *
 * @param cellSize World units per grid cell.
 */
export function createDiagramSpatialIndex(cellSize = 256): DiagramSpatialIndex {
    const size = cellSize > 0 && Number.isFinite(cellSize) ? cellSize : 256;
    const MAX_CELLS_PER_ENTRY = 64;
    const entries = new Map<string, IndexEntry>();
    const grid = new Map<string, Set<string>>();
    const oversize = new Set<string>();
    let seq = 0;
    let total: DiagramBounds | null = null;
    let totalDirty = false;
    let lastQueryTruncated = false;
    let lastQueryVisits = 0;

    const range = (b: DiagramBounds) => ({ x0: Math.floor(b.x / size), x1: Math.floor((b.x + b.width) / size), y0: Math.floor(b.y / size), y1: Math.floor((b.y + b.height) / size) });

    function detach(id: string, entry: IndexEntry): void {
        if (entry.cells) {
            for (const key of entry.cells) {
                const set = grid.get(key);
                if (set) {
                    set.delete(id);
                    if (!set.size) grid.delete(key);
                }
            }
        } else oversize.delete(id);
    }

    function attach(id: string, entry: IndexEntry): void {
        const r = range(entry.bounds);
        if ((r.x1 - r.x0 + 1) * (r.y1 - r.y0 + 1) > MAX_CELLS_PER_ENTRY) {
            entry.cells = null;
            oversize.add(id);
            return;
        }
        const cells: string[] = [];
        for (let x = r.x0; x <= r.x1; x++) {
            for (let y = r.y0; y <= r.y1; y++) {
                const key = x + ',' + y;
                cells.push(key);
                let set = grid.get(key);
                if (!set) grid.set(key, (set = new Set()));
                set.add(id);
            }
        }
        entry.cells = cells;
    }

    const index: DiagramSpatialIndex = {
        get size() {
            return entries.size;
        },
        get bounds() {
            if (totalDirty) {
                total = unionAllBounds([...entries.values()].map((e) => e.bounds));
                totalDirty = false;
            }
            return total ? { ...total } : null;
        },
        get lastQueryTruncated() {
            return lastQueryTruncated;
        },
        get lastQueryVisits() {
            return lastQueryVisits;
        },
        set(id, bounds) {
            const old = entries.get(id);
            if (old) detach(id, old);
            const entry: IndexEntry = { bounds: { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height }, seq: old ? old.seq : seq++, cells: null };
            entries.set(id, entry);
            attach(id, entry);
            if (!totalDirty) total = total ? unionBounds(total, entry.bounds) : { ...entry.bounds };
            if (old) totalDirty = true;
        },
        delete(id) {
            const old = entries.get(id);
            if (!old) return false;
            detach(id, old);
            entries.delete(id);
            totalDirty = true;
            return true;
        },
        query(bounds, limit) {
            lastQueryTruncated = false;
            lastQueryVisits = 0;
            const found = new Set<string>();
            const r = range(bounds);
            const cellCount = (r.x1 - r.x0 + 1) * (r.y1 - r.y0 + 1);
            if (cellCount > grid.size + 1) {
                // A very large window is cheaper to answer by scanning every entry than by visiting empty cells.
                for (const [id, e] of entries) {
                    lastQueryVisits++;
                    if (boundsIntersect(e.bounds, bounds)) found.add(id);
                }
            } else {
                for (let x = r.x0; x <= r.x1; x++) {
                    for (let y = r.y0; y <= r.y1; y++) {
                        const set = grid.get(x + ',' + y);
                        if (!set) continue;
                        for (const id of set) {
                            lastQueryVisits++;
                            if (!found.has(id) && boundsIntersect(entries.get(id)!.bounds, bounds)) found.add(id);
                        }
                    }
                }
                for (const id of oversize) {
                    lastQueryVisits++;
                    if (boundsIntersect(entries.get(id)!.bounds, bounds)) found.add(id);
                }
            }
            const ids = [...found].sort((a, b) => entries.get(a)!.seq - entries.get(b)!.seq);
            if (limit !== undefined && ids.length > limit) {
                lastQueryTruncated = true;
                return ids.slice(0, Math.max(0, limit));
            }
            return ids;
        },
        queryPoint(point, tolerance = 0) {
            return index.query({ x: point.x - tolerance, y: point.y - tolerance, width: tolerance * 2, height: tolerance * 2 });
        },
        clear() {
            entries.clear();
            grid.clear();
            oversize.clear();
            total = null;
            totalDirty = false;
            lastQueryTruncated = false;
            lastQueryVisits = 0;
        },
        stats() {
            let references = oversize.size;
            for (const set of grid.values()) references += set.size;
            return { entries: entries.size, branches: grid.size, references, height: 1 };
        }
    };
    return index;
}
