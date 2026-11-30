/**
 * Diagram interchange geometry of the BPMN XML writer: absolute coordinates from parent-local records, coordinate frames of nested planes, edge
 * waypoints from authored geometry and estimated label bounds. Pure functions; nothing is measured or rendered.
 *
 * @module diagram/core/bpmn-xml-geometry
 */
import type { DiagramBounds, DiagramBpmnNode, DiagramConnectorRecord, DiagramNodeRecord, DiagramPoint, DiagramReadonly } from '@openng/optimus-ui/types/diagram';
import { diagramAttachmentBounds } from './attachment';
import { createDiagramPath, orthogonalPoints, sideOfVector, sideVector } from './routing-path';
import { diagramShapeBoundaryPoint } from './shapes';
import type { DiagramRouteSide } from '@openng/optimus-ui/types/diagram';

type Rec = DiagramReadonly<DiagramNodeRecord>;
type Data = DiagramReadonly<DiagramBpmnNode>;

export interface NodeGeometry {
    /** Page-world bounds, ancestors applied. */
    bounds(id: string): DiagramBounds;
    /** The collapsed subprocess whose plane draws the node, or `undefined` for the root plane of the page. */
    frame(id: string): string | undefined;
    /** Converts a page-world point into the coordinates of a frame. */
    toFrame(point: DiagramPoint, frame: string | undefined): DiagramPoint;
}

const shapeOf = (d: Data | undefined): 'ellipse' | 'diamond' | 'rectangle' => (d?.kind === 'event' || d?.kind === 'boundary' ? 'ellipse' : d?.kind === 'gateway' ? 'diamond' : 'rectangle');

/** Resolves absolute bounds and frames lazily, with memoization. A malformed ownership chain stops at the first repeated node. */
export function createNodeGeometry(nodes: ReadonlyMap<string, Rec>, data: ReadonlyMap<string, Data>): NodeGeometry {
    const boundsMemo = new Map<string, DiagramBounds>();
    const frameMemo = new Map<string, string | undefined>();

    const bounds = (id: string, seen = new Set<string>()): DiagramBounds => {
        const known = boundsMemo.get(id);

        if (known) return known;

        const rec = nodes.get(id);

        if (!rec || seen.has(id)) return { x: 0, y: 0, width: 0, height: 0 };

        seen.add(id);

        const parent = rec.parentId === undefined ? undefined : nodes.get(rec.parentId);
        let local: DiagramBounds = { ...rec.bounds };

        if (parent && rec.attachment && rec.attachment.nodeId === parent.id) local = diagramAttachmentBounds(parent.bounds, rec.attachment.side, rec.attachment.offset, rec.bounds);

        const origin = parent ? bounds(parent.id, seen) : { x: 0, y: 0 };
        const out = { x: origin.x + local.x, y: origin.y + local.y, width: local.width, height: local.height };

        boundsMemo.set(id, out);

        return out;
    };

    const frame = (id: string, seen = new Set<string>()): string | undefined => {
        if (frameMemo.has(id)) return frameMemo.get(id);

        const rec = nodes.get(id);

        if (!rec || seen.has(id)) return undefined;

        seen.add(id);

        const parent = rec.parentId === undefined ? undefined : nodes.get(rec.parentId);
        const d = data.get(id);
        let out: string | undefined;

        if (parent) {
            const pd = data.get(parent.id);

            out = d?.kind === 'boundary' ? frame(parent.id, seen) : pd?.kind === 'subprocess' && pd.collapsed ? parent.id : frame(parent.id, seen);
        }

        frameMemo.set(id, out);

        return out;
    };

    return {
        bounds: (id) => bounds(id),
        frame: (id) => frame(id),
        toFrame: (point, f) => {
            if (f === undefined) return point;

            const origin = bounds(f);

            return { x: point.x - origin.x, y: point.y - origin.y };
        }
    };
}

const near = (a: DiagramPoint, b: DiagramPoint): boolean => Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6;

export const dedupe = (points: readonly DiagramPoint[]): DiagramPoint[] => points.filter((p, i) => i === 0 || !near(p, points[i - 1]));

const center = (b: DiagramBounds): DiagramPoint => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });

function dock(b: DiagramBounds, shape: 'ellipse' | 'diamond' | 'rectangle', toward: DiagramPoint): DiagramPoint {
    const hit = diagramShapeBoundaryPoint(shape, b.width, b.height, { x: toward.x - b.x, y: toward.y - b.y });

    return { x: b.x + hit.x, y: b.y + hit.y };
}

function sidePoint(b: DiagramBounds, side: DiagramRouteSide): DiagramPoint {
    const c = center(b);
    const v = sideVector(side);

    return { x: c.x + (v.x * b.width) / 2, y: c.y + (v.y * b.height) / 2 };
}

/** The farthest an absolute-error flattening of a cubic can deviate from its chord, bounded through the control points. */
function flatness(a: DiagramPoint, c1: DiagramPoint, c2: DiagramPoint, b: DiagramPoint): number {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    const off = (p: DiagramPoint) => (len < 1e-9 ? Math.hypot(p.x - a.x, p.y - a.y) : Math.abs((p.x - a.x) * dy - (p.y - a.y) * dx) / len);

    return 0.75 * Math.max(off(c1), off(c2));
}

/** Flattens one cubic so no point of the curve lies farther than `error` from the polyline. Appends points after the start. */
export function flattenCubic(a: DiagramPoint, c1: DiagramPoint, c2: DiagramPoint, b: DiagramPoint, error: number, out: DiagramPoint[], budget: { left: number }, depth = 0): void {
    if (depth >= 18 || budget.left <= 0 || flatness(a, c1, c2, b) <= error) {
        budget.left--;
        out.push(b);

        return;
    }

    const m = (p: DiagramPoint, q: DiagramPoint): DiagramPoint => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
    const ab = m(a, c1);
    const bc = m(c1, c2);
    const cd = m(c2, b);
    const abc = m(ab, bc);
    const bcd = m(bc, cd);
    const mid = m(abc, bcd);

    flattenCubic(a, ab, abc, mid, error, out, budget, depth + 1);
    flattenCubic(mid, bcd, cd, b, error, out, budget, depth + 1);
}

export interface EdgeRoute {
    points: DiagramPoint[];
    curved: boolean;
    /** The waypoint ceiling was exceeded while flattening. */
    overflow: boolean;
}

export interface RouteInput {
    connector: DiagramReadonly<DiagramConnectorRecord>;
    source: { bounds: DiagramBounds; data?: Data };
    target: { bounds: DiagramBounds; data?: Data };
    /** The page-world origin of the coordinate space of the connector's own points. */
    origin: DiagramPoint;
    curveError: number;
    maxWaypoints: number;
}

/** The page-world waypoints of a connector between node shapes: docking points, authored bends and, for curves, a bounded polyline. */
export function routeEdge(input: RouteInput): EdgeRoute {
    const { connector, source, target, origin } = input;
    const authored = connector.waypoints.map((p) => ({ x: p.x + origin.x, y: p.y + origin.y }));
    const sc = center(source.bounds);
    const tc = center(target.bounds);
    const firstToward = authored[0] ?? tc;
    const lastToward = authored[authored.length - 1] ?? sc;
    const ss = shapeOf(source.data);
    const ts = shapeOf(target.data);

    if (connector.type === 'orthogonal') {
        const sourceSide = sideOfVector({ x: firstToward.x - sc.x, y: firstToward.y - sc.y });
        const targetSide = sideOfVector({ x: lastToward.x - tc.x, y: lastToward.y - tc.y });

        return { points: dedupe(orthogonalPoints([sidePoint(source.bounds, sourceSide), ...authored, sidePoint(target.bounds, targetSide)], sourceSide, targetSide)), curved: false, overflow: false };
    }

    const start = dock(source.bounds, ss, firstToward);
    const end = dock(target.bounds, ts, lastToward);

    if (connector.type !== 'bezier') return { points: dedupe([start, ...(connector.type === 'straight' ? [] : authored), end]), curved: false, overflow: false };

    const controls =
        connector.controls && !authored.length
            ? { control1: { x: connector.controls.control1.x + origin.x, y: connector.controls.control1.y + origin.y }, control2: { x: connector.controls.control2.x + origin.x, y: connector.controls.control2.y + origin.y } }
            : undefined;
    const path = createDiagramPath(start, end, { kind: 'bezier', waypoints: authored, ...(controls ? { controls } : {}) });
    const points: DiagramPoint[] = [start];
    const budget = { left: input.maxWaypoints + 1 };

    for (const seg of path.segments) {
        if (seg.kind === 'line') points.push({ x: seg.end.x, y: seg.end.y });
        else flattenCubic({ ...seg.start }, { ...seg.control1 }, { ...seg.control2 }, { ...seg.end }, input.curveError, points, budget);
    }

    return { points: dedupe(points), curved: true, overflow: budget.left < 0 };
}

/** A portable estimate of a label box: seven units per character, fourteen per line, centered at `at`. */
export function estimateLabel(text: string, at: DiagramPoint, below?: DiagramBounds): DiagramBounds {
    const lines = text.split('\n');
    const width = Math.min(160, Math.max(20, Math.max(...lines.map((l) => l.length)) * 7 + 4));
    const height = lines.length * 14 + 2;

    return below ? { x: below.x + below.width / 2 - width / 2, y: below.y + below.height + 4, width, height } : { x: at.x - width / 2, y: at.y - height / 2, width, height };
}

/** The point halfway along a polyline, by length. */
export function polylineMiddle(points: readonly DiagramPoint[]): DiagramPoint {
    let total = 0;

    for (let i = 1; i < points.length; i++) total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);

    let left = total / 2;

    for (let i = 1; i < points.length; i++) {
        const len = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);

        if (left <= len && len > 0) {
            const t = left / len;

            return { x: points[i - 1].x + (points[i].x - points[i - 1].x) * t, y: points[i - 1].y + (points[i].y - points[i - 1].y) * t };
        }

        left -= len;
    }

    return points[0] ?? { x: 0, y: 0 };
}
