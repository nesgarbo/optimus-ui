/**
 * Crossing bridges: a derived path graphic that hops a route over the routes of higher priority it crosses.
 * A bridge is not a junction. It is best effort: crossings that cannot hold it are silently left as they are.
 *
 * @module diagram/core/routing-bridge
 */
import type { DiagramBounds, DiagramPoint } from '@openng/optimus-ui/types/diagram';
import type { DiagramPath, DiagramPathSegment } from '@openng/optimus-ui/types/diagram';
import { boundsIntersect, pointInPolygon } from './geometry';

const EPS = 1e-6;

interface Line {
    a: DiagramPoint;
    b: DiagramPoint;
}

function lines(path: Pick<DiagramPath, 'segments'>): Line[] {
    const out: Line[] = [];
    for (const s of path.segments) if (s.kind === 'line') out.push({ a: s.start, b: s.end });
    return out;
}

/** The parameters (positions along the axis) where `other` properly crosses the horizontal or vertical segment. */
function crossings(seg: Line, horizontal: boolean, others: readonly Line[], margin: number): number[] {
    const lo = horizontal ? Math.min(seg.a.x, seg.b.x) : Math.min(seg.a.y, seg.b.y);
    const hi = horizontal ? Math.max(seg.a.x, seg.b.x) : Math.max(seg.a.y, seg.b.y);
    const fixed = horizontal ? seg.a.y : seg.a.x;
    const out: number[] = [];
    for (const o of others) {
        const oHorizontal = Math.abs(o.a.y - o.b.y) < EPS;
        const oVertical = Math.abs(o.a.x - o.b.x) < EPS;
        if (horizontal ? !oVertical || oHorizontal : !oHorizontal || oVertical) continue;
        const at = horizontal ? o.a.x : o.a.y;
        const olo = horizontal ? Math.min(o.a.y, o.b.y) : Math.min(o.a.x, o.b.x);
        const ohi = horizontal ? Math.max(o.a.y, o.b.y) : Math.max(o.a.x, o.b.x);
        // Proper crossing: strictly inside both, and far enough from the end of this segment for a bridge to fit.
        if (fixed <= olo + EPS || fixed >= ohi - EPS) continue;
        if (at <= lo + margin || at >= hi - margin) continue;
        out.push(at);
    }
    return out.sort((x, y) => x - y);
}

/**
 * Hops `path` over every proper crossing with `others`, which are the paths of higher priority. Shared endpoints and collinear overlap never
 * bridge. A crossing is skipped when the bridge would meet an obstacle, leave the clip polygon or touch another bridge.
 *
 * @param radius Half the width of a bridge, in world units. Zero (or less) returns the path untouched.
 */
export function bridgeDiagramRoute(path: Pick<DiagramPath, 'segments'>, others: readonly Pick<DiagramPath, 'segments'>[], radius: number, obstacles: readonly DiagramBounds[] = [], clip?: readonly DiagramPoint[]): DiagramPath {
    if (!(radius > 0) || !others.length) return path as DiagramPath;
    const lined = others.flatMap(lines);
    if (!lined.length) return path as DiagramPath;
    const out: DiagramPathSegment[] = [];
    const bulge = (radius * 4) / 3;
    let changed = false;
    for (const seg of path.segments) {
        if (seg.kind !== 'line') {
            out.push(seg);
            continue;
        }
        const horizontal = Math.abs(seg.start.y - seg.end.y) < EPS && Math.abs(seg.start.x - seg.end.x) > EPS;
        const vertical = Math.abs(seg.start.x - seg.end.x) < EPS && Math.abs(seg.start.y - seg.end.y) > EPS;
        if (!horizontal && !vertical) {
            out.push(seg);
            continue;
        }
        const along = (p: DiagramPoint) => (horizontal ? p.x : p.y);
        const sign = along(seg.end) >= along(seg.start) ? 1 : -1;
        const fixed = horizontal ? seg.start.y : seg.start.x;
        const point = (t: number, offset = 0): DiagramPoint => (horizontal ? { x: t, y: fixed - offset } : { x: fixed + offset, y: t });
        const accepted: number[] = [];
        for (const at of crossings({ a: seg.start, b: seg.end }, horizontal, lined, radius + 0.5)) {
            if (accepted.length && at - accepted[accepted.length - 1] < radius * 2 + 1) continue;
            const box: DiagramBounds = horizontal ? { x: at - radius, y: fixed - radius, width: radius * 2, height: radius * 2 } : { x: fixed, y: at - radius, width: radius * 2, height: radius * 2 };
            if (obstacles.some((o) => boundsIntersect(box, o))) continue;
            if (clip && clip.length > 2 && !pointInPolygon(point(at), clip)) continue;
            accepted.push(at);
        }
        if (!accepted.length) {
            out.push(seg);
            continue;
        }
        changed = true;
        const ordered = sign > 0 ? accepted : [...accepted].reverse();
        let cursor: DiagramPoint = seg.start;
        for (const at of ordered) {
            const enter = point(at - sign * radius);
            const exit = point(at + sign * radius);
            out.push({ kind: 'line', start: cursor, end: enter });
            out.push({ kind: 'cubic', start: enter, control1: point(at - sign * radius, bulge), control2: point(at + sign * radius, bulge), end: exit });
            cursor = exit;
        }
        out.push({ kind: 'line', start: cursor, end: seg.end });
    }
    return changed ? { segments: out } : (path as DiagramPath);
}
