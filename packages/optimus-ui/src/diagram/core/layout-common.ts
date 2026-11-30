/**
 * Shared machinery of the layout providers: direction frames, option validation, component packing, pin handling and the overlap
 * test. Pure TypeScript, deterministic, with no browser objects and no locale-dependent ordering.
 */
import type {
    DiagramBounds,
    DiagramLayoutCapabilities,
    DiagramLayoutDiagnostic,
    DiagramLayoutDirection,
    DiagramLayoutInput,
    DiagramLayoutOptions,
    DiagramLayoutProgress,
    DiagramLayoutProvider,
    DiagramLayoutResult
} from '@openng/optimus-ui/types/diagram';

export type LayoutUnit = DiagramLayoutInput['nodes'][number];
export type LayoutEdge = DiagramLayoutInput['edges'][number];
export type LayoutGenerator = Generator<DiagramLayoutProgress, DiagramLayoutResult, void>;

export const LAYOUT_LIMITS = Object.freeze({ gap: 100000, coordinate: 1_000_000_000, preparedUnits: 10000, preparedEdges: 40000 });
export const OVERLAP_TOLERANCE = 0.02;
const PIN_TOLERANCE = 0.5;

export const DEFAULT_RANK_GAP = 64;
export const DEFAULT_NODE_GAP = 32;
export const DEFAULT_COMPONENT_GAP = 96;

/** A failure a provider reports as a diagnostic instead of positions. */
export class LayoutFailure extends Error {
    constructor(readonly diagnostic: DiagramLayoutDiagnostic) {
        super(diagnostic.message);
        this.name = 'LayoutFailure';
    }
}

export function fail(code: DiagramLayoutDiagnostic['code'], message: string, ids?: readonly string[]): never {
    throw new LayoutFailure(ids?.length ? { code, message, ids: ids.slice(0, 20) } : { code, message });
}

export const compareIds = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

export const OWN_KEYS = ['venn', 'specialized', 'structured', 'bracket', 'family', 'force', 'branchSides'] as const;

// ---- frames -----------------------------------------------------------------------------------------------------------

/** The main/cross axes of a direction. Main grows along `sign` on `x` (right/left) or `y` (down/up). */
export interface Frame {
    direction: DiagramLayoutDirection;
    mainIsX: boolean;
    sign: 1 | -1;
}

export function frameOf(direction: DiagramLayoutDirection | undefined): Frame {
    switch (direction) {
        case 'up':
            return { direction: 'up', mainIsX: false, sign: -1 };
        case 'right':
            return { direction: 'right', mainIsX: true, sign: 1 };
        case 'left':
            return { direction: 'left', mainIsX: true, sign: -1 };
        default:
            return { direction: 'down', mainIsX: false, sign: 1 };
    }
}

export const mainSize = (f: Frame, w: number, h: number): number => (f.mainIsX ? w : h);
export const crossSize = (f: Frame, w: number, h: number): number => (f.mainIsX ? h : w);

export function toReal(f: Frame, m: number, c: number): { x: number; y: number } {
    const main = m * f.sign;

    return f.mainIsX ? { x: main, y: c } : { x: c, y: main };
}

export function toAbstract(f: Frame, x: number, y: number): { m: number; c: number } {
    return f.mainIsX ? { m: x * f.sign, c: y } : { m: y * f.sign, c: x };
}

/** An abstract-frame view of a unit: the extents along the main and cross axes and its current centre. */
export interface AxisUnit {
    id: string;
    index: number;
    unit: LayoutUnit;
    /** Extent along the main axis. */
    M: number;
    /** Extent along the cross axis. */
    C: number;
    /** The current centre in the abstract frame. */
    m: number;
    c: number;
}

export function axisUnits(units: readonly LayoutUnit[], frame: Frame): AxisUnit[] {
    return units.map((unit, index) => {
        const f = unit.footprint;
        const centre = toAbstract(frame, f.x + f.width / 2, f.y + f.height / 2);

        return { id: unit.id, index, unit, M: mainSize(frame, f.width, f.height), C: crossSize(frame, f.width, f.height), m: centre.m, c: centre.c };
    });
}

// ---- options -----------------------------------------------------------------------------------------------------------

export interface OptionRules {
    /** Option keys other than the common ones this provider accepts. */
    allow: readonly (keyof DiagramLayoutOptions)[];
    /** Common keys the provider rejects. */
    reject?: readonly (keyof DiagramLayoutOptions)[];
    /** Rejected only when `true` (an explicit `false` is accepted). */
    rejectTrue?: readonly (keyof DiagramLayoutOptions)[];
}

export interface ResolvedOptions {
    frame: Frame;
    rankGap: number;
    nodeGap: number;
    componentGap: number;
    incremental: boolean;
    pinned: ReadonlySet<string>;
}

const COMMON_KEYS: readonly (keyof DiagramLayoutOptions)[] = ['direction', 'rankGap', 'nodeGap', 'componentGap', 'incremental', 'pinnedIds', 'parentId'];

export function resolveOptions(input: DiagramLayoutInput, rules: OptionRules, defaults: { nodeGap?: number } = {}): ResolvedOptions {
    const options = input.options as Record<string, unknown>;
    const allowed = new Set<string>([...COMMON_KEYS, ...rules.allow]);

    for (const key of rules.reject ?? []) allowed.delete(key);

    for (const key of Object.keys(options)) {
        if (options[key] === undefined) continue;

        if (!allowed.has(key)) fail('unsupported', `The option "${key}" is not supported by this layout.`);

        if (rules.rejectTrue?.includes(key as keyof DiagramLayoutOptions) && options[key] === true) fail('unsupported', `The option "${key}" is not supported by this layout.`);
    }

    const direction = input.options.direction;

    if (direction !== undefined && direction !== 'down' && direction !== 'up' && direction !== 'left' && direction !== 'right') fail('invalid-input', 'The direction must be down, up, right or left.');

    const gap = (name: 'rankGap' | 'nodeGap' | 'componentGap', fallback: number): number => {
        const value = input.options[name];

        if (value === undefined) return fallback;

        if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > LAYOUT_LIMITS.gap) fail('invalid-input', `${name} must be a finite number from 0 to ${LAYOUT_LIMITS.gap}.`);

        return value;
    };
    const known = new Set(input.nodes.map((n) => n.id));
    const pinned = new Set<string>();

    for (const id of input.options.pinnedIds ?? []) {
        if (typeof id !== 'string' || !known.has(id)) fail('invalid-input', 'A pinned ID does not name a unit of the layout scope.', [String(id)]);

        pinned.add(id);
    }

    if (input.options.incremental !== undefined && typeof input.options.incremental !== 'boolean') fail('invalid-input', 'incremental must be a boolean.');

    return {
        frame: frameOf(direction),
        rankGap: gap('rankGap', DEFAULT_RANK_GAP),
        nodeGap: gap('nodeGap', defaults.nodeGap ?? DEFAULT_NODE_GAP),
        componentGap: gap('componentGap', DEFAULT_COMPONENT_GAP),
        incremental: input.options.incremental === true,
        pinned
    };
}

/** Rejects an input larger than a provider's source resource caps. */
export function checkBudget(input: DiagramLayoutInput, units: number, edges: number, label: string): void {
    if (input.nodes.length > units) fail('budget', `${label} accepts at most ${units} units; the scope has ${input.nodes.length}.`);

    if (input.edges.length > edges) fail('budget', `${label} accepts at most ${edges} edges; the scope has ${input.edges.length}.`);
}

// ---- graph helpers -----------------------------------------------------------------------------------------------------

/** Undirected connected components over the edges whose both ends are units, ordered by their first unit. */
export function connectedComponents(units: readonly LayoutUnit[], edges: readonly LayoutEdge[]): string[][] {
    const parent = new Map<string, string>();

    for (const u of units) parent.set(u.id, u.id);

    const find = (id: string): string => {
        let root = id;

        while (parent.get(root) !== root) root = parent.get(root)!;

        for (let cur = id; cur !== root;) {
            const next = parent.get(cur)!;

            parent.set(cur, root);
            cur = next;
        }

        return root;
    };

    for (const e of edges) {
        if (!parent.has(e.source) || !parent.has(e.target)) continue;

        const a = find(e.source);
        const b = find(e.target);

        if (a !== b) parent.set(b, a);
    }

    const groups = new Map<string, string[]>();

    for (const u of units) {
        const root = find(u.id);
        const list = groups.get(root);

        if (list) list.push(u.id);
        else groups.set(root, [u.id]);
    }

    return [...groups.values()];
}

// ---- rows ----------------------------------------------------------------------------------------------------------------

/**
 * The positions closest (least squares) to `desired` that keep the order and at least `minDistance[i]` between item `i` and `i + 1`.
 * Pool-adjacent-violators on the offset-corrected targets.
 */
export function spreadRow(desired: readonly number[], minDistance: readonly number[]): number[] {
    const n = desired.length;

    if (!n) return [];

    const offset = new Array<number>(n);

    offset[0] = 0;

    for (let i = 1; i < n; i++) offset[i] = offset[i - 1] + minDistance[i - 1];

    const blocks: { sum: number; count: number }[] = [];

    for (let i = 0; i < n; i++) {
        blocks.push({ sum: desired[i] - offset[i], count: 1 });

        while (blocks.length > 1) {
            const last = blocks[blocks.length - 1];
            const prev = blocks[blocks.length - 2];

            if (prev.sum / prev.count <= last.sum / last.count) break;

            prev.sum += last.sum;
            prev.count += last.count;
            blocks.pop();
        }
    }

    const out: number[] = [];
    let i = 0;

    for (const block of blocks) {
        const value = block.sum / block.count;

        for (let k = 0; k < block.count; k++, i++) out.push(value + offset[i]);
    }

    return out;
}

// ---- placement assembly ------------------------------------------------------------------------------------------------

/** One independently arranged group of units: real-space centres in an arbitrary local origin. */
export interface Placement {
    ids: readonly string[];
    centers: ReadonlyMap<string, { x: number; y: number }>;
}

export interface AssembleOptions {
    resolved: ResolvedOptions;
    /** The main coordinates are absolute (no translation along the main axis): the numeric timeline. */
    lockMain?: boolean;
    /** Intentionally overlapping footprints (the trusted Venn provider only). */
    allowOverlap?: boolean;
}

const rectOf = (u: LayoutUnit, c: { x: number; y: number }): DiagramBounds => ({ x: c.x - u.footprint.width / 2, y: c.y - u.footprint.height / 2, width: u.footprint.width, height: u.footprint.height });

function unionRect(list: readonly DiagramBounds[]): DiagramBounds {
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;

    for (const r of list) {
        x0 = Math.min(x0, r.x);
        y0 = Math.min(y0, r.y);
        x1 = Math.max(x1, r.x + r.width);
        y1 = Math.max(y1, r.y + r.height);
    }

    return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

export const rectsOverlap = (a: DiagramBounds, b: DiagramBounds, tolerance = OVERLAP_TOLERANCE): boolean => a.x + a.width - b.x > tolerance && b.x + b.width - a.x > tolerance && a.y + a.height - b.y > tolerance && b.y + b.height - a.y > tolerance;

/** The first overlapping pair of rectangles, found with a sweep over the x axis. */
export function findOverlap(rects: readonly { id: string; rect: DiagramBounds }[], tolerance = OVERLAP_TOLERANCE): [string, string] | null {
    const sorted = [...rects].sort((a, b) => a.rect.x - b.rect.x || compareIds(a.id, b.id));

    for (let i = 0; i < sorted.length; i++) {
        const a = sorted[i];

        for (let j = i + 1; j < sorted.length; j++) {
            const b = sorted[j];

            if (b.rect.x >= a.rect.x + a.rect.width - tolerance) break;

            if (rectsOverlap(a.rect, b.rect, tolerance)) return [a.id, b.id];
        }
    }

    return null;
}

const round2 = (v: number): number => Math.round(v * 100) / 100;

/**
 * Packs the placements into the scope: placements holding a pinned (or fixed) unit are translated onto their pins, the others are anchored
 * at the top-left of the current arrangement and stacked along the cross axis with the component gap. Returns the unit positions.
 */
export function assemble(input: DiagramLayoutInput, placements: readonly Placement[], options: AssembleOptions): DiagramLayoutResult['positions'] {
    const { resolved } = options;
    const frame = resolved.frame;
    const unitById = new Map(input.nodes.map((u) => [u.id, u]));
    const pinned = new Set<string>(resolved.pinned);

    for (const u of input.nodes) if (u.fixed) pinned.add(u.id);

    const current = unionRect(input.nodes.map((u) => u.footprint));
    const items = placements.map((p) => {
        const rects = new Map<string, DiagramBounds>();

        for (const id of p.ids) rects.set(id, rectOf(unitById.get(id)!, p.centers.get(id)!));

        const box = unionRect([...rects.values()]);
        const pins = p.ids.filter((id) => pinned.has(id));
        const currentBox = unionRect(p.ids.map((id) => unitById.get(id)!.footprint));

        return { placement: p, rects, box, pins, currentBox, dx: 0, dy: 0, anchored: pins.length > 0 };
    });

    // Anchor on pins: one rigid translation per placement.
    for (const item of items) {
        if (!item.pins.length) continue;

        const first = item.pins[0];
        const fp = unitById.get(first)!.footprint;
        const r = item.rects.get(first)!;

        item.dx = options.lockMain && frame.mainIsX ? 0 : fp.x - r.x;
        item.dy = options.lockMain && !frame.mainIsX ? 0 : fp.y - r.y;

        const bad = item.pins.filter((id) => {
            const f = unitById.get(id)!.footprint;
            const rr = item.rects.get(id)!;

            return Math.abs(rr.x + item.dx - f.x) > PIN_TOLERANCE || Math.abs(rr.y + item.dy - f.y) > PIN_TOLERANCE;
        });

        if (bad.length) fail('constraint', 'The pinned units cannot keep their exact positions in one arrangement.', item.pins);
    }

    // Anchored placements may not overlap each other: nothing can move them.
    const anchoredRects = items.flatMap((i) => (i.anchored ? [...i.rects].map(([id, r]) => ({ id, rect: { ...r, x: r.x + i.dx, y: r.y + i.dy } })) : []));
    const clash = options.allowOverlap ? null : findOverlap(anchoredRects);

    if (clash) fail('constraint', 'Pinned or fixed units overlap each other, so no arrangement can keep them in place.', clash);

    // Stack the free placements along the cross axis.
    const free = items.filter((i) => !i.anchored);

    if (resolved.incremental) free.sort((a, b) => (frame.mainIsX ? a.currentBox.y - b.currentBox.y : a.currentBox.x - b.currentBox.x));

    const placed: DiagramBounds[] = items.filter((i) => i.anchored).map((i) => ({ x: i.box.x + i.dx, y: i.box.y + i.dy, width: i.box.width, height: i.box.height }));
    const gap = resolved.componentGap;
    let cursor = frame.mainIsX ? current.y : current.x;

    for (const item of free) {
        let dx: number;
        let dy: number;

        if (resolved.incremental) {
            dx = options.lockMain && frame.mainIsX ? 0 : item.currentBox.x - item.box.x;
            dy = options.lockMain && !frame.mainIsX ? 0 : item.currentBox.y - item.box.y;
        } else if (frame.mainIsX) {
            dx = options.lockMain ? 0 : current.x - item.box.x;
            dy = cursor - item.box.y;
        } else {
            dx = cursor - item.box.x;
            dy = options.lockMain ? 0 : current.y - item.box.y;
        }

        let box: DiagramBounds = { x: item.box.x + dx, y: item.box.y + dy, width: item.box.width, height: item.box.height };

        // Move past anything it would sit on, along the cross axis.
        for (let guard = 0; guard < placed.length + 1; guard++) {
            const hit = placed.find((p) => rectsOverlap({ x: p.x - gap, y: p.y - gap, width: p.width + 2 * gap, height: p.height + 2 * gap }, box, 1e-6));

            if (!hit) break;

            if (frame.mainIsX) {
                const shift = hit.y + hit.height + gap - box.y;

                dy += shift;
                box = { ...box, y: box.y + shift };
            } else {
                const shift = hit.x + hit.width + gap - box.x;

                dx += shift;
                box = { ...box, x: box.x + shift };
            }
        }

        item.dx = dx;
        item.dy = dy;
        placed.push(box);
        cursor = frame.mainIsX ? Math.max(cursor, box.y + box.height + gap) : Math.max(cursor, box.x + box.width + gap);
    }

    // Containment: shift the whole arrangement when nothing is anchored, else it must already fit.
    const all = items.map((i) => ({ x: i.box.x + i.dx, y: i.box.y + i.dy, width: i.box.width, height: i.box.height }));
    const whole = unionRect(all);
    const bounds = input.containment;

    if (bounds) {
        const shiftAxis = (lo: number, size: number, cLo: number, cSize: number): number | null => {
            if (size > cSize + 1e-6) return null;

            if (lo < cLo) return cLo - lo;

            if (lo + size > cLo + cSize) return cLo + cSize - size - lo;

            return 0;
        };
        const sx = shiftAxis(whole.x, whole.width, bounds.x, bounds.width);
        const sy = shiftAxis(whole.y, whole.height, bounds.y, bounds.height);
        const anchoredAny = items.some((i) => i.anchored);
        const lockedX = options.lockMain && frame.mainIsX;
        const lockedY = options.lockMain && !frame.mainIsX;

        if (sx === null || sy === null) fail('constraint', 'The arrangement does not fit inside the container.');

        if ((sx !== 0 && (anchoredAny || lockedX)) || (sy !== 0 && (anchoredAny || lockedY))) fail('constraint', 'The arrangement does not fit inside the container without moving pinned or time-mapped units.');

        for (const item of items) {
            item.dx += sx;
            item.dy += sy;
        }
    }

    const positions: { id: string; x: number; y: number }[] = [];

    for (const item of items) {
        for (const [id, r] of item.rects) {
            const u = unitById.get(id)!;

            positions.push({ id, x: round2(r.x + item.dx + (u.position.x - u.footprint.x)), y: round2(r.y + item.dy + (u.position.y - u.footprint.y)) });
        }
    }

    const order = new Map(input.nodes.map((u, i) => [u.id, i]));

    positions.sort((a, b) => order.get(a.id)! - order.get(b.id)!);

    return positions;
}

/** A provider whose `create` runs `run`, turning a `LayoutFailure` into a diagnostic result with the current positions. */
export function defineProvider(
    id: string,
    capabilities: DiagramLayoutCapabilities,
    run: (input: DiagramLayoutInput) => Generator<DiagramLayoutProgress, { positions: DiagramLayoutResult['positions']; reversedEdges?: readonly string[] }, void>
): DiagramLayoutProvider {
    return {
        id,
        capabilities,
        *create(input) {
            try {
                const out = yield* run(input);

                return { version: 1, requestId: input.requestId, positions: out.positions, diagnostics: [], reversedEdges: out.reversedEdges ?? [] };
            } catch (error) {
                if (error instanceof LayoutFailure) {
                    return {
                        version: 1,
                        requestId: input.requestId,
                        positions: input.nodes.map((n) => ({ id: n.id, x: n.position.x, y: n.position.y })),
                        diagnostics: [error.diagnostic],
                        reversedEdges: []
                    };
                }

                throw error;
            }
        }
    };
}

export const ALL_DIRECTIONS: readonly DiagramLayoutDirection[] = ['down', 'up', 'right', 'left'];

export function capabilities(overrides: Partial<DiagramLayoutCapabilities> = {}): DiagramLayoutCapabilities {
    return { directions: ALL_DIRECTIONS, cycles: false, disconnected: true, compounds: 'rigid-scoped', measuredBodies: true, portsAndLabels: true, pinned: true, incremental: true, ...overrides };
}

/** A small deterministic generator (mulberry32). */
export function createRandom(seed: number): () => number {
    let a = seed >>> 0;

    return () => {
        a = (a + 0x6d2b79f5) >>> 0;

        let t = a;

        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** The positions as the result of the current layout (nothing moves). */
export const currentPositions = (input: DiagramLayoutInput): DiagramLayoutResult['positions'] => input.nodes.map((n) => ({ id: n.id, x: n.position.x, y: n.position.y }));
