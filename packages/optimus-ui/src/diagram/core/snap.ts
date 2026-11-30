/**
 * Snapping of a moving body to the grid, to the edges and centers of other nodes, and to ports. Tolerance is given in CSS
 * pixels and converted to world units through the viewport zoom.
 *
 * @module diagram/core/snap
 */
import type { DiagramBounds, DiagramPoint } from '@openng/optimus-ui/types/diagram';
import type { DiagramAidOptions, DiagramGuide, DiagramSnapResult, DiagramSnapTarget } from '@openng/optimus-ui/types/diagram';
import { boundsCenter } from './geometry';

export const DEFAULT_AIDS = { gridSize: 20, tolerance: 6, maxCandidates: 128 } as const;

const MAX_CANDIDATES_CAP = 512;

/** The aid options with their defaults. Candidate kinds default to on; grid, rulers and snap to off. */
export function normalizeAidOptions(aids: DiagramAidOptions = {}): Required<DiagramAidOptions> {
    const positive = (v: number | undefined, fallback: number) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : fallback);
    const tolerance = typeof aids.tolerance === 'number' && Number.isFinite(aids.tolerance) && aids.tolerance >= 0 ? aids.tolerance : DEFAULT_AIDS.tolerance;
    const max = typeof aids.maxCandidates === 'number' && Number.isFinite(aids.maxCandidates) && aids.maxCandidates >= 1 ? Math.min(MAX_CANDIDATES_CAP, Math.floor(aids.maxCandidates)) : DEFAULT_AIDS.maxCandidates;
    return { grid: aids.grid === true, rulers: aids.rulers === true, snap: aids.snap === true, gridSize: positive(aids.gridSize, DEFAULT_AIDS.gridSize), tolerance, geometry: aids.geometry !== false, ports: aids.ports !== false, maxCandidates: max };
}

/** The nearest multiple of `size`. */
export function snapToGrid(value: number, size: number): number {
    return Math.round(value / size) * size;
}

interface Candidate {
    axis: 'x' | 'y';
    position: number;
    kind: 'geometry' | 'port';
    targetId: string;
    /** Extent of the target along the other axis, for drawing the guide. */
    from: number;
    to: number;
}

/**
 * The correction that moves a body onto the nearest alignment.
 *
 * Per axis the closest geometry or port candidate within tolerance wins; the grid only applies when nothing else does, and it
 * snaps the body's top-left corner. Guides describe geometry and port winners; grid corrections stay quiet.
 *
 * @param moving The body's world bounds before the correction.
 * @param targets Nodes it may align to. The nearest `maxCandidates` candidate lines are examined; the search is bounded, not exhaustive.
 * @param zoom Viewport scale; the CSS-pixel tolerance divides by it.
 * @param movingPorts World anchors of the moving body's own ports, which can also align to targets.
 */
export function snapDiagramBounds(moving: DiagramBounds, targets: readonly DiagramSnapTarget[], aids: DiagramAidOptions, zoom = 1, movingPorts: readonly DiagramPoint[] = []): DiagramSnapResult {
    const o = normalizeAidOptions(aids);
    if (!o.snap) return { delta: { x: 0, y: 0 }, guides: [], candidates: 0 };
    const tol = o.tolerance / (zoom > 0 && Number.isFinite(zoom) ? zoom : 1);
    const center = boundsCenter(moving);
    const candidates: Candidate[] = [];
    let examined = 0;
    if (o.geometry || o.ports) {
        const nearest = targets
            .map((t, index) => ({ t, index, d: Math.hypot(boundsCenter(t.bounds).x - center.x, boundsCenter(t.bounds).y - center.y) }))
            .sort((a, b) => a.d - b.d || a.index - b.index)
            .map((e) => e.t);
        outer: for (const t of nearest) {
            const b = t.bounds;
            const push = (c: Candidate): boolean => {
                if (examined >= o.maxCandidates) return false;
                examined++;
                candidates.push(c);
                return true;
            };
            if (o.geometry) {
                for (const x of [b.x, b.x + b.width / 2, b.x + b.width]) if (!push({ axis: 'x', position: x, kind: 'geometry', targetId: t.id, from: b.y, to: b.y + b.height })) break outer;
                for (const y of [b.y, b.y + b.height / 2, b.y + b.height]) if (!push({ axis: 'y', position: y, kind: 'geometry', targetId: t.id, from: b.x, to: b.x + b.width })) break outer;
            }
            if (o.ports) {
                for (const p of t.ports ?? []) {
                    if (!push({ axis: 'x', position: p.x, kind: 'port', targetId: t.id, from: p.y, to: p.y })) break outer;
                    if (!push({ axis: 'y', position: p.y, kind: 'port', targetId: t.id, from: p.x, to: p.x })) break outer;
                }
            }
        }
    }
    const anchors = {
        x: [moving.x, moving.x + moving.width / 2, moving.x + moving.width, ...movingPorts.map((p) => p.x)],
        y: [moving.y, moving.y + moving.height / 2, moving.y + moving.height, ...movingPorts.map((p) => p.y)]
    };
    const delta = { x: 0, y: 0 };
    const winners: { x: number | null; y: number | null } = { x: null, y: null };
    for (const axis of ['x', 'y'] as const) {
        let best: { diff: number; position: number } | null = null;
        for (const c of candidates) {
            if (c.axis !== axis) continue;
            for (const a of anchors[axis]) {
                const diff = c.position - a;
                if (Math.abs(diff) <= tol && (!best || Math.abs(diff) < Math.abs(best.diff) - 1e-9)) best = { diff, position: c.position };
            }
        }
        if (best) {
            delta[axis] = best.diff;
            winners[axis] = best.position;
        } else if (o.grid) {
            delta[axis] = snapToGrid(moving[axis], o.gridSize) - moving[axis];
        }
    }
    const moved = { x: moving.x + delta.x, y: moving.y + delta.y, width: moving.width, height: moving.height };
    const guides: DiagramGuide[] = [];
    const seen = new Set<string>();
    for (const c of candidates) {
        const win = winners[c.axis];
        if (win === null || Math.abs(c.position - win) > 1e-6) continue;
        // Only a candidate that the body now actually lines up with draws a guide.
        const lined = anchors[c.axis].some((a) => Math.abs(a + delta[c.axis] - c.position) < 1e-6);
        if (!lined) continue;
        const key = c.axis + c.position + c.kind + c.targetId;
        if (seen.has(key)) continue;
        seen.add(key);
        const span = c.axis === 'x' ? [moved.y, moved.y + moved.height] : [moved.x, moved.x + moved.width];
        guides.push({ axis: c.axis, position: c.position, from: Math.min(span[0], c.from), to: Math.max(span[1], c.to), targetId: c.targetId, kind: c.kind });
    }
    return { delta, guides, candidates: examined };
}

/** Snap a single point (a drawing endpoint or a resize corner): a body of no size. */
export function snapDiagramPoint(point: DiagramPoint, targets: readonly DiagramSnapTarget[], aids: DiagramAidOptions, zoom = 1): DiagramSnapResult {
    return snapDiagramBounds({ x: point.x, y: point.y, width: 0, height: 0 }, targets, aids, zoom);
}
