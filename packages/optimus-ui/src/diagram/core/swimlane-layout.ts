/**
 * Pool geometry: header, lane and phase rectangles and their dividers, derived from a pool record alone. Everything is pool-local, with no
 * DOM and no mutation. Lane contents live in lane-local coordinates whose origin is the lane's top-left corner, header strip included.
 *
 * @module diagram/core/swimlane-layout
 */
import type { DiagramBounds, DiagramPoint, DiagramPool, DiagramPoolHit, DiagramPoolLayout, DiagramReadonly } from '@openng/optimus-ui/types/diagram';

export const POOL_DEFAULTS = Object.freeze({ headerSize: 32, laneHeaderSize: 80, phaseHeaderSize: 28, minSize: 32, collapsedSize: 32, length: 400 });

type Pool = DiagramReadonly<DiagramPool>;

const nonNegative = (value: number | undefined, fallback: number) => (typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback);

/** The smallest size a lane or a phase may have. */
export const minimumSize = (item: { minSize?: number }): number => Math.max(POOL_DEFAULTS.minSize, item.minSize ?? 0);

/** The extent a lane takes across the pool: a collapsed lane is a compact strip. */
export const laneExtent = (lane: { size: number; collapsed?: boolean }): number => (lane.collapsed ? POOL_DEFAULTS.collapsedSize : lane.size);

export const poolHeaderSize = (pool: Pool): number => nonNegative(pool.headerSize, POOL_DEFAULTS.headerSize);
export const poolLaneHeaderSize = (pool: Pool): number => nonNegative(pool.laneHeaderSize, POOL_DEFAULTS.laneHeaderSize);
export const poolPhaseHeaderSize = (pool: Pool): number => (pool.phases.length ? nonNegative(pool.phaseHeaderSize, POOL_DEFAULTS.phaseHeaderSize) : 0);

/** The content extent along the pool: the phases decide it when there are any. */
export const poolAlongExtent = (pool: Pool): number => (pool.phases.length ? pool.phases.reduce((sum, phase) => sum + phase.size, 0) : nonNegative(pool.length, POOL_DEFAULTS.length));

/** Where a phase starts along the pool, in lane-local units (the lane header comes first). */
export function phaseStart(pool: Pool, phaseId: string): number | null {
    let at = poolLaneHeaderSize(pool);

    for (const phase of pool.phases) {
        if (phase.id === phaseId) return at;

        at += phase.size;
    }

    return null;
}

function computeLayout(pool: Pool): { layout: DiagramPoolLayout; phaseHeaders: Map<string, DiagramBounds> } {
    const horizontal = pool.orientation !== 'vertical';
    const headerSize = poolHeaderSize(pool);
    const left = pool.headerPosition === 'left';
    const laneHeader = poolLaneHeaderSize(pool);
    const phaseHeader = poolPhaseHeaderSize(pool);
    const along = poolAlongExtent(pool);
    const crossTotal = phaseHeader + pool.lanes.reduce((sum, lane) => sum + laneExtent(lane), 0);
    const alongTotal = laneHeader + along;
    // `u` runs along the pool and `v` across it. A horizontal pool maps u to x; a vertical pool transposes.
    const offX = left ? headerSize : 0;
    const offY = left ? 0 : headerSize;
    const rect = (u: number, v: number, du: number, dv: number): DiagramBounds => (horizontal ? { x: offX + u, y: offY + v, width: du, height: dv } : { x: offX + v, y: offY + u, width: dv, height: du });
    const point = (u: number, v: number): DiagramPoint => (horizontal ? { x: offX + u, y: offY + v } : { x: offX + v, y: offY + u });
    const inner = rect(0, 0, alongTotal, crossTotal);
    const bounds: DiagramBounds = { x: 0, y: 0, width: inner.width + (left ? headerSize : 0), height: inner.height + (left ? 0 : headerSize) };
    const header: DiagramBounds = left ? { x: 0, y: 0, width: headerSize, height: bounds.height } : { x: 0, y: 0, width: bounds.width, height: headerSize };
    const lanes: DiagramPoolLayout['lanes'] = [];
    const phases: DiagramPoolLayout['phases'] = [];
    const phaseHeaders = new Map<string, DiagramBounds>();
    let v = phaseHeader;

    for (const lane of pool.lanes) {
        const extent = laneExtent(lane);

        lanes.push({
            id: lane.id,
            bounds: rect(0, v, alongTotal, extent),
            header: rect(0, v, laneHeader, extent),
            content: rect(laneHeader, v, along, extent),
            divider: [point(0, v + extent), point(alongTotal, v + extent)]
        });
        v += extent;
    }

    let u = laneHeader;

    for (const phase of pool.phases) {
        phases.push({ id: phase.id, bounds: rect(u, 0, phase.size, crossTotal), divider: [point(u + phase.size, 0), point(u + phase.size, crossTotal)] });
        phaseHeaders.set(phase.id, rect(u, 0, phase.size, phaseHeader));
        u += phase.size;
    }

    return { layout: { bounds, header, lanes, phases }, phaseHeaders };
}

/** Deterministic pool-local header, lane and divider geometry; no DOM or authored mutation. */
export function layoutDiagramPool(pool: Pool): DiagramPoolLayout {
    return computeLayout(pool).layout;
}

/** A phase's header cell as a pool-local rectangle; zero extent across the pool when the phase strip is hidden. */
export function phaseHeaderRect(pool: Pool, phaseId: string): DiagramBounds | null {
    return computeLayout(pool).phaseHeaders.get(phaseId) ?? null;
}

const contains = (b: DiagramBounds, p: DiagramPoint) => p.x >= b.x && p.x <= b.x + b.width && p.y >= b.y && p.y <= b.y + b.height;

const nearDivider = (line: readonly [DiagramPoint, DiagramPoint], p: DiagramPoint, tolerance: number): boolean => {
    const [a, b] = line;
    const minX = Math.min(a.x, b.x) - tolerance;
    const maxX = Math.max(a.x, b.x) + tolerance;
    const minY = Math.min(a.y, b.y) - tolerance;
    const maxY = Math.max(a.y, b.y) + tolerance;

    return p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY;
};

/** The part of a pool under a pool-local point. Dividers win over headers, headers over content. */
export function hitDiagramPool(pool: Pool, poolId: string, local: DiagramPoint, tolerance = 4): DiagramPoolHit | null {
    const { layout, phaseHeaders } = computeLayout(pool);

    if (!contains({ x: layout.bounds.x - tolerance, y: layout.bounds.y - tolerance, width: layout.bounds.width + tolerance * 2, height: layout.bounds.height + tolerance * 2 }, local)) return null;

    for (const lane of layout.lanes) if (nearDivider(lane.divider, local, tolerance)) return { poolId, kind: 'lane-divider', id: lane.id, point: local };

    for (const phase of layout.phases) if (nearDivider(phase.divider, local, tolerance)) return { poolId, kind: 'phase-divider', id: phase.id, point: local };

    if (layout.header.width > 0 && layout.header.height > 0 && contains(layout.header, local)) return { poolId, kind: 'pool-header', id: poolId, point: local };

    for (const lane of layout.lanes) {
        if (lane.header.width > 0 && lane.header.height > 0 && contains(lane.header, local)) return { poolId, kind: 'lane-header', id: lane.id, point: local };

        if (contains(lane.content, local)) {
            const phaseId = layout.phases.find((phase) => contains(phase.bounds, local))?.id;

            return { poolId, kind: 'lane-content', id: lane.id, ...(phaseId !== undefined ? { phaseId } : {}), point: local };
        }
    }

    for (const [phaseId, rect] of phaseHeaders) if (rect.width > 0 && rect.height > 0 && contains(rect, local)) return { poolId, kind: 'phase-header', id: phaseId, phaseId, point: local };

    return null;
}
