/**
 * Outline geometry and hit testing of the built-in node shapes. Every shape is described in node-local space: the box
 * starts at (0, 0) and is `width` by `height`. Paths use only absolute `M`, `L`, `C` and `Z` commands so that they stay
 * valid in the portable export grammar.
 *
 * @module diagram/core/shapes
 */
import type { DiagramPoint, DiagramShape } from '@openng/optimus-ui/types/diagram';
import { distanceToPolygonEdge, pointInPolygon, rayExitPolygon } from './geometry';

/** The shapes this module can draw. `rectangle`, `ellipse` and `diamond` are the saved `DiagramShape` variants. */
export const DIAGRAM_SHAPES = ['rectangle', 'ellipse', 'diamond', 'rounded-rectangle', 'triangle', 'hexagon', 'parallelogram', 'cylinder', 'document'] as const;

export type DiagramShapeName = (typeof DIAGRAM_SHAPES)[number];

export interface DiagramShapeOutline {
    /** SVG path data in node-local coordinates. */
    path: string;
    /** The silhouette as a polygon, used for clipping, picking and docking. Curves are flattened. */
    polygon: DiagramPoint[];
}

const KAPPA = 0.5522847498307936;
const ELLIPSE_SEGMENTS = 48;
const CORNER_SEGMENTS = 6;
const WAVE_SEGMENTS = 10;

export function isKnownDiagramShape(shape: DiagramShape): shape is DiagramShapeName {
    return (DIAGRAM_SHAPES as readonly string[]).includes(shape);
}

const num = (n: number) => String(Math.round(n * 1e4) / 1e4);
const pt = (x: number, y: number): DiagramPoint => ({ x, y });

function polygonPath(points: readonly DiagramPoint[]): string {
    return points.map((p, i) => (i ? 'L' : 'M') + num(p.x) + ' ' + num(p.y)).join(' ') + ' Z';
}

function cubic(p0: DiagramPoint, c1: DiagramPoint, c2: DiagramPoint, p1: DiagramPoint, steps: number): DiagramPoint[] {
    const out: DiagramPoint[] = [];
    for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const u = 1 - t;
        out.push(pt(u * u * u * p0.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * p1.x, u * u * u * p0.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * p1.y));
    }
    return out;
}

const C = (c1: DiagramPoint, c2: DiagramPoint, p: DiagramPoint) => `C${num(c1.x)} ${num(c1.y)} ${num(c2.x)} ${num(c2.y)} ${num(p.x)} ${num(p.y)}`;

function ellipseOutline(w: number, h: number): DiagramShapeOutline {
    const rx = w / 2;
    const ry = h / 2;
    const cx = rx;
    const cy = ry;
    const kx = rx * KAPPA;
    const ky = ry * KAPPA;
    const path = [
        `M${num(cx + rx)} ${num(cy)}`,
        C(pt(cx + rx, cy + ky), pt(cx + kx, cy + ry), pt(cx, cy + ry)),
        C(pt(cx - kx, cy + ry), pt(cx - rx, cy + ky), pt(cx - rx, cy)),
        C(pt(cx - rx, cy - ky), pt(cx - kx, cy - ry), pt(cx, cy - ry)),
        C(pt(cx + kx, cy - ry), pt(cx + rx, cy - ky), pt(cx + rx, cy)),
        'Z'
    ].join(' ');
    const polygon: DiagramPoint[] = [];
    for (let i = 0; i < ELLIPSE_SEGMENTS; i++) {
        const a = (i / ELLIPSE_SEGMENTS) * Math.PI * 2;
        polygon.push(pt(cx + rx * Math.cos(a), cy + ry * Math.sin(a)));
    }
    return { path, polygon };
}

function roundedRectOutline(w: number, h: number): DiagramShapeOutline {
    const r = Math.max(0, Math.min(w, h) * 0.2);
    const k = r * KAPPA;
    const path = [
        `M${num(r)} 0`,
        `L${num(w - r)} 0`,
        C(pt(w - r + k, 0), pt(w, r - k), pt(w, r)),
        `L${num(w)} ${num(h - r)}`,
        C(pt(w, h - r + k), pt(w - r + k, h), pt(w - r, h)),
        `L${num(r)} ${num(h)}`,
        C(pt(r - k, h), pt(0, h - r + k), pt(0, h - r)),
        `L0 ${num(r)}`,
        C(pt(0, r - k), pt(r - k, 0), pt(r, 0)),
        'Z'
    ].join(' ');
    const polygon: DiagramPoint[] = [];
    const corner = (cx: number, cy: number, from: number) => {
        for (let i = 0; i <= CORNER_SEGMENTS; i++) {
            const a = from + (i / CORNER_SEGMENTS) * (Math.PI / 2);
            polygon.push(pt(cx + r * Math.cos(a), cy + r * Math.sin(a)));
        }
    };
    corner(w - r, r, -Math.PI / 2);
    corner(w - r, h - r, 0);
    corner(r, h - r, Math.PI / 2);
    corner(r, r, Math.PI);
    return { path, polygon };
}

function cylinderOutline(w: number, h: number): DiagramShapeOutline {
    const ry = Math.min(h * 0.15, w * 0.25);
    const rx = w / 2;
    const kx = rx * KAPPA;
    const ky = ry * KAPPA;
    const top = pt(rx, 0);
    const bottom = pt(rx, h);
    const path = [
        `M0 ${num(ry)}`,
        C(pt(0, ry - ky), pt(rx - kx, 0), top),
        C(pt(rx + kx, 0), pt(w, ry - ky), pt(w, ry)),
        `L${num(w)} ${num(h - ry)}`,
        C(pt(w, h - ry + ky), pt(rx + kx, h), bottom),
        C(pt(rx - kx, h), pt(0, h - ry + ky), pt(0, h - ry)),
        'Z',
        `M0 ${num(ry)}`,
        C(pt(0, ry + ky), pt(rx - kx, ry * 2), pt(rx, ry * 2)),
        C(pt(rx + kx, ry * 2), pt(w, ry + ky), pt(w, ry))
    ].join(' ');
    const polygon: DiagramPoint[] = [pt(0, ry)];
    polygon.push(...cubic(pt(0, ry), pt(0, ry - ky), pt(rx - kx, 0), top, CORNER_SEGMENTS));
    polygon.push(...cubic(top, pt(rx + kx, 0), pt(w, ry - ky), pt(w, ry), CORNER_SEGMENTS));
    polygon.push(pt(w, h - ry));
    polygon.push(...cubic(pt(w, h - ry), pt(w, h - ry + ky), pt(rx + kx, h), bottom, CORNER_SEGMENTS));
    polygon.push(...cubic(bottom, pt(rx - kx, h), pt(0, h - ry + ky), pt(0, h - ry), CORNER_SEGMENTS));
    return { path, polygon };
}

function documentOutline(w: number, h: number): DiagramShapeOutline {
    const y = h * 0.85;
    const a: [DiagramPoint, DiagramPoint, DiagramPoint, DiagramPoint] = [pt(w, y), pt(w * 0.8, h * 0.7), pt(w * 0.65, h * 0.7), pt(w * 0.5, y)];
    const b: [DiagramPoint, DiagramPoint, DiagramPoint, DiagramPoint] = [pt(w * 0.5, y), pt(w * 0.35, h), pt(w * 0.2, h), pt(0, y)];
    const path = [`M0 0`, `L${num(w)} 0`, `L${num(w)} ${num(y)}`, C(a[1], a[2], a[3]), C(b[1], b[2], b[3]), 'Z'].join(' ');
    const polygon: DiagramPoint[] = [pt(0, 0), pt(w, 0), pt(w, y), ...cubic(a[0], a[1], a[2], a[3], WAVE_SEGMENTS), ...cubic(b[0], b[1], b[2], b[3], WAVE_SEGMENTS)];
    return { path, polygon };
}

/**
 * The outline of a shape in node-local space. An unknown shape is a rectangle, as in the default scene.
 */
export function diagramShapeOutline(shape: DiagramShape, width: number, height: number): DiagramShapeOutline {
    const w = Math.max(0, width);
    const h = Math.max(0, height);
    switch (shape) {
        case 'ellipse':
            return ellipseOutline(w, h);
        case 'diamond': {
            const polygon = [pt(w / 2, 0), pt(w, h / 2), pt(w / 2, h), pt(0, h / 2)];
            return { path: polygonPath(polygon), polygon };
        }
        case 'rounded-rectangle':
            return roundedRectOutline(w, h);
        case 'triangle': {
            const polygon = [pt(w / 2, 0), pt(w, h), pt(0, h)];
            return { path: polygonPath(polygon), polygon };
        }
        case 'hexagon': {
            const i = w * 0.25;
            const polygon = [pt(i, 0), pt(w - i, 0), pt(w, h / 2), pt(w - i, h), pt(i, h), pt(0, h / 2)];
            return { path: polygonPath(polygon), polygon };
        }
        case 'parallelogram': {
            const s = w * 0.2;
            const polygon = [pt(s, 0), pt(w, 0), pt(w - s, h), pt(0, h)];
            return { path: polygonPath(polygon), polygon };
        }
        case 'cylinder':
            return cylinderOutline(w, h);
        case 'document':
            return documentOutline(w, h);
        default: {
            const polygon = [pt(0, 0), pt(w, 0), pt(w, h), pt(0, h)];
            return { path: polygonPath(polygon), polygon };
        }
    }
}

/** SVG path data for the shape. */
export function diagramShapePath(shape: DiagramShape, width: number, height: number): string {
    return diagramShapeOutline(shape, width, height).path;
}

/** The silhouette as polygon clip points, in node-local space. */
export function diagramShapePolygon(shape: DiagramShape, width: number, height: number): DiagramPoint[] {
    return diagramShapeOutline(shape, width, height).polygon;
}

/**
 * Whether a node-local point hits the shape. `tolerance` grows the hit area outward (and, for a frame, thickens its border).
 *
 * @param borderOnly A frame is picked by its border alone, never by its inside.
 */
export function pointInDiagramShape(shape: DiagramShape, width: number, height: number, local: DiagramPoint, tolerance = 0, borderOnly = false): boolean {
    if (!(width >= 0) || !(height >= 0)) return false;
    if (local.x < -tolerance || local.y < -tolerance || local.x > width + tolerance || local.y > height + tolerance) return false;
    if (shape === 'rectangle' || !isKnownDiagramShape(shape)) {
        if (!borderOnly) return true;
        return Math.min(local.x, width - local.x, local.y, height - local.y) <= tolerance;
    }
    if (shape === 'ellipse' && !borderOnly) {
        const rx = width / 2 + tolerance;
        const ry = height / 2 + tolerance;
        if (rx <= 0 || ry <= 0) return false;
        const dx = (local.x - width / 2) / rx;
        const dy = (local.y - height / 2) / ry;
        return dx * dx + dy * dy <= 1;
    }
    const polygon = diagramShapePolygon(shape, width, height);
    if (borderOnly) return distanceToPolygonEdge(local, polygon) <= tolerance;
    return pointInPolygon(local, polygon) || (tolerance > 0 && distanceToPolygonEdge(local, polygon) <= tolerance);
}

/**
 * The point on the shape's border that a connector docks to: where the line from the body center to `toward` leaves the
 * silhouette. Both points are node-local.
 */
export function diagramShapeBoundaryPoint(shape: DiagramShape, width: number, height: number, toward: DiagramPoint): DiagramPoint {
    const center = pt(width / 2, height / 2);
    let dx = toward.x - center.x;
    let dy = toward.y - center.y;
    if (Math.hypot(dx, dy) < 1e-9) {
        dx = 1;
        dy = 0;
    }
    const len = Math.hypot(dx, dy);
    const hit = rayExitPolygon(center, pt(dx / len, dy / len), diagramShapePolygon(shape, width, height));
    return hit ?? center;
}
