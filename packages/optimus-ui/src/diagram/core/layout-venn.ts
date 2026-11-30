/**
 * The qualitative Venn provider: two or three equal circles on a fixed template and one rectangular label per declared region. Circle
 * areas carry no quantity. The overlap of circles and labels is intentional, so only this exact built-in instance is trusted with it.
 */
import type { DiagramBounds, DiagramLayoutInput, DiagramLayoutProgress } from '@openng/optimus-ui/types/diagram';
import { assemble, capabilities, checkBudget, defineProvider, fail, resolveOptions, type Placement } from './layout-common';

const MAX_MEMBERS = 24;
const MIN_DIAMETER = 100;
const MAX_DIAMETER = 10000;
const DEFAULT_PADDING = 8;
const GRID = 60;

interface VennModel {
    sets: string[];
    members: { id: string; mask: number }[];
    padding: number;
    radius: number;
}

/** Validates the options and the captured bodies, and returns the compiled model. */
export function compileVenn(input: DiagramLayoutInput): VennModel {
    const venn = input.options.venn;

    if (!venn) fail('invalid-input', 'The Venn layout needs explicit venn sets and members.');

    const { sets, members } = venn;

    if (!Array.isArray(sets) || (sets.length !== 2 && sets.length !== 3) || new Set(sets).size !== sets.length) fail('invalid-input', 'venn.sets must name two or three distinct circles.');

    if (!Array.isArray(members) || members.length > MAX_MEMBERS) fail('invalid-input', `venn.members must list at most ${MAX_MEMBERS} region nodes.`);

    const byId = new Map(input.nodes.map((n) => [n.id, n]));
    let diameter = -1;

    for (const id of sets) {
        const body = byId.get(id)?.vennBody;

        if (!body || body.shape !== 'circle') fail('invalid-input', 'A Venn set must be a plain, unrotated ellipse without ports or annotations.', [id]);

        const { width, height } = body.bounds;

        if (Math.abs(width - height) > 1e-6) fail('invalid-input', 'Venn circles must have equal width and height.', [id]);

        if (width < MIN_DIAMETER || width > MAX_DIAMETER) fail('invalid-input', `A Venn circle diameter is from ${MIN_DIAMETER} to ${MAX_DIAMETER}.`, [id]);

        if (diameter >= 0 && Math.abs(diameter - width) > 1e-6) fail('invalid-input', 'All Venn circles must have the same diameter.', [id]);

        diameter = width;
    }

    const roles = new Set<string>(sets);
    const compiled: VennModel['members'] = [];

    for (const m of members) {
        const body = byId.get(m.id)?.vennBody;

        if (!body || body.shape !== 'rectangle') fail('invalid-input', 'A Venn region label must be a plain, unrotated rectangle.', [m.id]);

        if (roles.has(m.id)) fail('invalid-input', 'A unit has more than one Venn role.', [m.id]);

        roles.add(m.id);

        let mask = 0;

        for (const s of m.sets) {
            const k = sets.indexOf(s);

            if (k < 0 || mask & (1 << k)) fail('invalid-input', 'A region label names an unknown or repeated set.', [m.id]);

            mask |= 1 << k;
        }

        compiled.push({ id: m.id, mask });
    }

    const unassigned = input.nodes.filter((n) => !roles.has(n.id)).map((n) => n.id);

    if (unassigned.length) fail('invalid-input', 'Every visible unit needs exactly one Venn role.', unassigned);

    if (input.edges.length)
        fail(
            'unsupported',
            'The Venn layout does not accept connectors.',
            input.edges.slice(0, 5).map((e) => e.id)
        );

    const radius = diameter / 2;
    const padding = venn.padding ?? DEFAULT_PADDING;

    if (!Number.isFinite(padding) || padding < 0 || padding > 1000 || padding >= radius / 4) fail('invalid-input', 'venn.padding must be from 0 to 1,000 and less than a quarter of the circle radius.');

    return { sets: [...sets], members: compiled, padding, radius };
}

/** Circle centres of the template for a direction, around the origin. */
function templateCenters(model: VennModel, direction: string): { x: number; y: number }[] {
    const R = model.radius;
    const base =
        model.sets.length === 2
            ? [
                  { x: -0.55 * R, y: 0 },
                  { x: 0.55 * R, y: 0 }
              ]
            : [
                  { x: -0.6 * R, y: -(0.6 * Math.sqrt(3) * R) / 3 },
                  { x: 0.6 * R, y: -(0.6 * Math.sqrt(3) * R) / 3 },
                  { x: 0, y: (2 * 0.6 * Math.sqrt(3) * R) / 3 }
              ];
    const angle = ({ right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 } as Record<string, number>)[direction] ?? 0;
    const cos = Math.round(Math.cos(angle));
    const sin = Math.round(Math.sin(angle));

    return base.map((p) => ({ x: p.x * cos - p.y * sin, y: p.x * sin + p.y * cos }));
}

/** Whether the rectangle lies exactly in the region of `mask`: inside every included circle and outside the others, with padding. */
export function rectFitsRegion(rect: DiagramBounds, mask: number, centers: readonly { x: number; y: number }[], radius: number, padding: number): boolean {
    for (let k = 0; k < centers.length; k++) {
        const c = centers[k];
        const far = Math.max(...[rect.x, rect.x + rect.width].flatMap((x) => [rect.y, rect.y + rect.height].map((y) => Math.hypot(x - c.x, y - c.y))));
        const dx = Math.max(rect.x - c.x, 0, c.x - (rect.x + rect.width));
        const dy = Math.max(rect.y - c.y, 0, c.y - (rect.y + rect.height));
        const near = Math.hypot(dx, dy);

        if (mask & (1 << k)) {
            if (far > radius - padding) return false;
        } else if (near < radius + padding) return false;
    }

    return true;
}

const pointInRegion = (x: number, y: number, mask: number, centers: readonly { x: number; y: number }[], radius: number): boolean => centers.every((c, k) => Math.hypot(x - c.x, y - c.y) <= radius === !!(mask & (1 << k)));

/** The violation message of a result, or null when circles and labels realize the declared regions. Used by the trusted controller. */
export function vennViolation(input: DiagramLayoutInput, positions: ReadonlyMap<string, { x: number; y: number }>): string | null {
    let model: VennModel;

    try {
        model = compileVenn(input);
    } catch (error) {
        return error instanceof Error ? error.message : 'The Venn input is invalid.';
    }

    const byId = new Map(input.nodes.map((n) => [n.id, n]));
    const moved = (id: string): { dx: number; dy: number } => {
        const u = byId.get(id)!;
        const p = positions.get(id)!;

        return { dx: p.x - u.position.x, dy: p.y - u.position.y };
    };
    const circles = model.sets.map((id) => {
        const body = byId.get(id)!.vennBody!.bounds;
        const { dx, dy } = moved(id);

        return { x: body.x + dx + body.width / 2, y: body.y + dy + body.height / 2 };
    });

    for (let a = 0; a < circles.length; a++) {
        for (let b = a + 1; b < circles.length; b++) {
            const d = Math.hypot(circles[a].x - circles[b].x, circles[a].y - circles[b].y);

            if (d < model.radius * 0.5 || d > model.radius * 1.9) return 'The Venn circles are no longer in a valid overlapping arrangement.';
        }
    }

    const placed: DiagramBounds[] = [];

    for (const m of model.members) {
        const f = byId.get(m.id)!.footprint;
        const { dx, dy } = moved(m.id);
        const rect = { x: f.x + dx, y: f.y + dy, width: f.width, height: f.height };

        if (!rectFitsRegion(rect, m.mask, circles, model.radius, model.padding - 1e-6)) return `The label ${m.id} is not inside its declared region.`;

        if (placed.some((p) => p.x + p.width > rect.x + 0.02 && rect.x + rect.width > p.x + 0.02 && p.y + p.height > rect.y + 0.02 && rect.y + rect.height > p.y + 0.02)) return 'Two Venn labels overlap.';

        placed.push(rect);
    }

    return null;
}

export const vennDiagramLayout = defineProvider('venn', capabilities({ cycles: false, disconnected: false, incremental: false }), function* (input) {
    const resolved = resolveOptions(input, { allow: ['venn'], reject: ['rankGap', 'componentGap', 'incremental'] }, { nodeGap: 8 });
    const model = compileVenn(input);

    checkBudget(input, 27, 0, 'The Venn layout');

    yield { phase: 'coordinates', completed: 0, total: 1 } as DiagramLayoutProgress;

    const centers = templateCenters(model, resolved.frame.direction);
    const R = model.radius;
    const byId = new Map(input.nodes.map((n) => [n.id, n]));
    const outcome = new Map<string, { x: number; y: number }>();

    model.sets.forEach((id, k) => outcome.set(id, centers[k]));

    const box = {
        x0: Math.min(...centers.map((c) => c.x)) - R,
        y0: Math.min(...centers.map((c) => c.y)) - R,
        x1: Math.max(...centers.map((c) => c.x)) + R,
        y1: Math.max(...centers.map((c) => c.y)) + R
    };
    const largest = Math.max(0, ...model.members.map((m) => Math.max(byId.get(m.id)!.footprint.width, byId.get(m.id)!.footprint.height)));
    const margin = largest + 2 * model.padding + resolved.nodeGap;
    const placed: DiagramBounds[] = [];

    for (const m of model.members) {
        const f = byId.get(m.id)!.footprint;
        const region = m.mask === 0 ? { x0: box.x0 - margin, y0: box.y0 - margin, x1: box.x1 + margin, y1: box.y1 + margin } : box;
        const stepX = Math.max(1, (region.x1 - region.x0) / GRID);
        const stepY = Math.max(1, (region.y1 - region.y0) / GRID);
        const samples: { x: number; y: number }[] = [];
        const candidates: { x: number; y: number }[] = [];

        for (let gx = region.x0; gx <= region.x1; gx += stepX) {
            for (let gy = region.y0; gy <= region.y1; gy += stepY) {
                if (m.mask !== 0 && pointInRegion(gx, gy, m.mask, centers, R)) samples.push({ x: gx, y: gy });

                const rect = { x: gx - f.width / 2, y: gy - f.height / 2, width: f.width, height: f.height };

                if (rectFitsRegion(rect, m.mask, centers, R, model.padding)) candidates.push({ x: gx, y: gy });
            }
        }

        const target = m.mask === 0 ? { x: region.x0, y: region.y0 } : samples.length ? { x: samples.reduce((s, p) => s + p.x, 0) / samples.length, y: samples.reduce((s, p) => s + p.y, 0) / samples.length } : { x: 0, y: 0 };

        candidates.sort((a, b) => Math.hypot(a.x - target.x, a.y - target.y) - Math.hypot(b.x - target.x, b.y - target.y));

        const free = candidates.find((c) => {
            const rect = { x: c.x - f.width / 2 - resolved.nodeGap / 2, y: c.y - f.height / 2 - resolved.nodeGap / 2, width: f.width + resolved.nodeGap, height: f.height + resolved.nodeGap };

            return !placed.some((p) => p.x < rect.x + rect.width && rect.x < p.x + p.width && p.y < rect.y + rect.height && rect.y < p.y + p.height);
        });

        if (!free) fail('constraint', 'A Venn region is too small or crowded for its label; the layout does not resize labels or change membership.', [m.id]);

        outcome.set(m.id, free);
        placed.push({ x: free.x - f.width / 2, y: free.y - f.height / 2, width: f.width, height: f.height });
    }

    const placement: Placement = { ids: [...outcome.keys()], centers: outcome };

    yield { phase: 'coordinates', completed: 1, total: 1 } as DiagramLayoutProgress;

    return { positions: assemble(input, [placement], { resolved, allowOverlap: true }) };
});
