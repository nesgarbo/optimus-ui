/**
 * Shared org chart buses: connectors from one parent share a stem, a perpendicular bus and one drop per report.
 * The planner is pure geometry over resolved endpoints; the scene decides which connectors take part and what they dock on.
 *
 * @module diagram/core/routing-bus
 */
import type { DiagramBusRoutingOptions, DiagramPoint, DiagramRouteSide } from '@openng/optimus-ui/types/diagram';
import { oppositeSide } from './routing-path';

export type DiagramBusDirection = NonNullable<DiagramBusRoutingOptions['direction']>;

const DIRECTIONS: readonly DiagramBusDirection[] = ['down', 'up', 'right', 'left'];
const EPS = 1e-6;

export interface BusSettings {
    direction: DiagramBusDirection;
    alignment: number;
    connectorIds: ReadonlySet<string> | null;
}

/** The bus options with defaults applied, or the reason they cannot be used. */
export function normalizeBusOptions(options: DiagramBusRoutingOptions): { ok: true; value: BusSettings } | { ok: false; message: string } {
    const direction = options.direction ?? 'down';
    if (!DIRECTIONS.includes(direction)) return { ok: false, message: 'The bus direction must be down, up, right or left.' };
    const alignment = options.alignment ?? 0.5;
    if (typeof alignment !== 'number' || !Number.isFinite(alignment)) return { ok: false, message: 'The bus alignment must be a finite number.' };
    return { ok: true, value: { direction, alignment: Math.min(1, Math.max(0, alignment)), connectorIds: Array.isArray(options.connectorIds) ? new Set(options.connectorIds) : null } };
}

/** The side of the parent the stems leave through. */
export function busParentSide(direction: DiagramBusDirection): DiagramRouteSide {
    return direction === 'down' ? 'bottom' : direction === 'up' ? 'top' : direction === 'right' ? 'right' : 'left';
}

/** The side of a report the drops enter through. */
export function busReportSide(direction: DiagramBusDirection): DiagramRouteSide {
    return oppositeSide(busParentSide(direction));
}

/**
 * Whether the connectors form a directed forest: one parent per report and no cycles. Returns the source node of every connector that
 * breaks it, so the whole group of that parent can be refused together.
 */
export function busTopologyViolations(edges: readonly { sourceId: string; targetId: string }[]): Set<string> {
    const bad = new Set<string>();
    const incoming = new Map<string, number>();
    for (const e of edges) incoming.set(e.targetId, (incoming.get(e.targetId) ?? 0) + 1);
    for (const e of edges) if ((incoming.get(e.targetId) ?? 0) > 1) bad.add(e.sourceId);
    // Kahn: what remains after the roots are peeled away lies on, or below, a cycle.
    const degree = new Map(incoming);
    const out = new Map<string, string[]>();
    for (const e of edges) {
        const list = out.get(e.sourceId);
        if (list) list.push(e.targetId);
        else out.set(e.sourceId, [e.targetId]);
    }
    const nodes = new Set<string>();
    for (const e of edges) {
        nodes.add(e.sourceId);
        nodes.add(e.targetId);
    }
    const queue = [...nodes].filter((n) => !degree.get(n));
    const peeled = new Set<string>();
    while (queue.length) {
        const n = queue.pop()!;
        peeled.add(n);
        for (const t of out.get(n) ?? []) {
            degree.set(t, (degree.get(t) ?? 0) - 1);
            if (!degree.get(t)) queue.push(t);
        }
    }
    for (const e of edges) if (!peeled.has(e.sourceId) || !peeled.has(e.targetId)) bad.add(e.sourceId);
    return bad;
}

export interface BusEnd {
    point: DiagramPoint;
    /** The world side the endpoint docks on. */
    side?: DiagramRouteSide;
    /** The endpoint is an explicit port, which keeps its attachment point. */
    port: boolean;
}

export interface BusMember {
    id: string;
    source: BusEnd;
    target: BusEnd;
}

export type BusPlan = { ok: true; paths: Map<string, DiagramPoint[]> } | { ok: false; message: string };

/**
 * Plans the shared routes of one parent's reports.
 *
 * @param stub The least length of a stem and of a drop, in world units.
 */
export function planDiagramBus(members: readonly BusMember[], settings: Pick<BusSettings, 'direction' | 'alignment'>, stub: number): BusPlan {
    const { direction, alignment } = settings;
    const vertical = direction === 'down' || direction === 'up';
    const flow = direction === 'down' || direction === 'right' ? 1 : -1;
    const along = (p: DiagramPoint) => (vertical ? p.y : p.x) * flow;
    const cross = (p: DiagramPoint) => (vertical ? p.x : p.y);
    const point = (a: number, c: number): DiagramPoint => (vertical ? { x: c, y: a * flow } : { x: a * flow, y: c });
    const exit = busParentSide(direction);
    const entry = busReportSide(direction);
    for (const m of members) {
        if (m.source.port && m.source.side !== exit) return { ok: false, message: 'A source port does not face the bus flow.' };
        if (m.target.port && m.target.side !== entry) return { ok: false, message: 'A target port does not face the bus flow.' };
    }
    const start = Math.max(...members.map((m) => along(m.source.point)));
    const end = Math.min(...members.map((m) => along(m.target.point)));
    const gap = end - start;
    if (!(gap > EPS)) return { ok: false, message: 'The reports do not lie beyond the parent in the bus direction.' };
    const margin = Math.min(stub, gap / 3);
    const bus = Math.min(end - margin, Math.max(start + margin, start + gap * alignment));
    const paths = new Map<string, DiagramPoint[]>();
    for (const m of members) {
        const a = m.source.point;
        const b = m.target.point;
        paths.set(m.id, dedupe([a, point(bus, cross(a)), point(bus, cross(b)), b]));
    }
    return { ok: true, paths };
}

function dedupe(points: DiagramPoint[]): DiagramPoint[] {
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
        if ((Math.abs(a.x - b.x) < EPS && Math.abs(b.x - c.x) < EPS) || (Math.abs(a.y - b.y) < EPS && Math.abs(b.y - c.y) < EPS)) out.splice(i, 1);
    }
    return out;
}
