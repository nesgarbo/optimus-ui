/**
 * Pure planners of the node editor: given the scene and the model they turn an edit command into new node geometry or store commands.
 * Nothing here writes; the editor checks policy first and commits what these return.
 *
 * Geometry is computed on the effective (possibly measured) frame of each node, in the coordinate space of its parent, so a nested node
 * under a rotated container moves and scales along its own axes.
 *
 * @module diagram/core/editor-plan
 */
import type {
    DiagramBounds,
    DiagramCommand,
    DiagramEditCommand,
    DiagramModel,
    DiagramNodePreview,
    DiagramNodeRecord,
    DiagramPoint,
    DiagramReadonly,
    DiagramResizeAnchor,
    DiagramSceneCache,
    DiagramSceneNode,
    DiagramStoreDiagnostic
} from '@openng/optimus-ui/types/diagram';
import { applyMatrix, applyMatrixToVector, boundsCenter, IDENTITY_MATRIX, invertMatrix, unionAllBounds } from './geometry';
import { planDiagramRemoval } from './references';
import { sizeLimits, type EditPolicy } from './editor-policy';
import { diag, isFinitePoint, isFiniteNumber } from './session-support';

export interface NodeChange {
    /** The effective frame in parent-local coordinates. */
    bounds: DiagramBounds;
    rotation: number;
    /** Whether the size is part of the edit; otherwise a commit keeps the saved width and height. */
    resized: boolean;
}

export type GeometryPlan = { ok: true; changes: Map<string, NodeChange> } | { ok: false; diagnostics: DiagramStoreDiagnostic[] };

export interface PlanContext {
    model: DiagramReadonly<DiagramModel>;
    scene: DiagramSceneCache;
    policy: EditPolicy;
}

export const ANCHOR_FRACTIONS: Readonly<Record<DiagramResizeAnchor, DiagramPoint>> = {
    nw: { x: 0, y: 0 },
    n: { x: 0.5, y: 0 },
    ne: { x: 1, y: 0 },
    e: { x: 1, y: 0.5 },
    se: { x: 1, y: 1 },
    s: { x: 0.5, y: 1 },
    sw: { x: 0, y: 1 },
    w: { x: 0, y: 0.5 },
    center: { x: 0.5, y: 0.5 }
};

export const OPPOSITE_ANCHOR: Readonly<Record<DiagramResizeAnchor, DiagramResizeAnchor>> = { nw: 'se', n: 's', ne: 'sw', e: 'w', se: 'nw', s: 'n', sw: 'ne', w: 'e', center: 'center' };

const fail = (path: string, message: string): GeometryPlan => ({ ok: false, diagnostics: [diag('invalid-command', path, message)] });

/**
 * The node roots an edit acts on: visible nodes of the scene, with duplicates removed and every node that has a selected ancestor
 * absorbed. A border-attached node follows its host when the host is selected too and otherwise counts as its own root.
 */
export function selectionRoots(scene: DiagramSceneCache, ids: readonly string[], model?: DiagramReadonly<DiagramModel>): DiagramSceneNode[] {
    const wanted = new Set<string>();
    const hosts = new Map<string, string>();

    for (const n of model?.nodes ?? []) if (n.attachment) hosts.set(n.id, n.attachment.nodeId);

    for (const id of ids) if (scene.nodes.has(id) && scene.isVisible(id)) wanted.add(id);

    const roots: DiagramSceneNode[] = [];

    for (const id of wanted) {
        const node = scene.nodes.get(id)!;
        let absorbed = hosts.has(id) && wanted.has(hosts.get(id)!);

        for (let p = node.parentId; p !== undefined && !absorbed; p = scene.nodes.get(p)?.parentId) absorbed = wanted.has(p);

        if (!absorbed) roots.push(node);
    }

    return roots;
}

function parentMatrix(scene: DiagramSceneCache, node: DiagramSceneNode) {
    return (node.parentId !== undefined ? scene.nodes.get(node.parentId)?.transform : undefined) ?? IDENTITY_MATRIX;
}

/** A world-space vector as seen from the parent space of a node. */
function toParentVector(scene: DiagramSceneCache, node: DiagramSceneNode, delta: DiagramPoint): DiagramPoint {
    const inv = invertMatrix(parentMatrix(scene, node));

    return inv ? applyMatrixToVector(inv, delta) : delta;
}

function toParentPoint(scene: DiagramSceneCache, node: DiagramSceneNode, world: DiagramPoint): DiagramPoint {
    const inv = invertMatrix(parentMatrix(scene, node));

    return inv ? applyMatrix(inv, world) : world;
}

function record(ctx: PlanContext, id: string): DiagramReadonly<DiagramNodeRecord> | undefined {
    return ctx.model.nodes.find((n) => n.id === id);
}

/** Rejects an independent edit of a node that a border attachment positions. */
function attachedBlock(ctx: PlanContext, roots: readonly DiagramSceneNode[], what: string): DiagramStoreDiagnostic[] {
    return roots.filter((r) => record(ctx, r.id)?.attachment).map((r) => diag('invalid-command', `/${r.id}`, `An attached node is positioned by its host, so it cannot be ${what} on its own.`));
}

function movedFrame(node: DiagramSceneNode, rec: DiagramReadonly<DiagramNodeRecord>, delta: DiagramPoint, scene: DiagramSceneCache): NodeChange {
    const d = toParentVector(scene, node, delta);

    return { bounds: { x: rec.bounds.x + d.x, y: rec.bounds.y + d.y, width: node.localBounds.width, height: node.localBounds.height }, rotation: rec.rotation, resized: false };
}

/** Moves each root by its own world delta. */
export function planWorldDeltas(ctx: PlanContext, roots: readonly DiagramSceneNode[], deltas: ReadonlyMap<string, DiagramPoint>): GeometryPlan {
    const blocked = attachedBlock(ctx, roots, 'moved');

    if (blocked.length) return { ok: false, diagnostics: blocked };

    const changes = new Map<string, NodeChange>();

    for (const node of roots) {
        const rec = record(ctx, node.id);
        const delta = deltas.get(node.id);

        if (!rec || !delta) continue;

        if (!isFinitePoint(delta)) return fail('/delta', 'The movement must be finite.');

        changes.set(node.id, movedFrame(node, rec, delta, ctx.scene));
    }

    return { ok: true, changes };
}

export function planMove(ctx: PlanContext, roots: readonly DiagramSceneNode[], delta: DiagramPoint): GeometryPlan {
    if (!isFinitePoint(delta)) return fail('/delta', 'The movement must be finite.');

    return planWorldDeltas(ctx, roots, new Map(roots.map((r) => [r.id, delta])));
}

export function planResize(ctx: PlanContext, roots: readonly DiagramSceneNode[], command: Extract<DiagramEditCommand, { kind: 'resize' }>): GeometryPlan {
    const { scaleX, scaleY } = command;

    if (!isFiniteNumber(scaleX) || !isFiniteNumber(scaleY) || scaleX <= 0 || scaleY <= 0) return fail('/scale', 'The scale factors must be positive and finite.');

    const anchor = command.anchor ?? 'nw';
    const fraction = ANCHOR_FRACTIONS[anchor];

    if (!fraction) return fail('/anchor', 'The anchor is not known.');

    const blocked = attachedBlock(ctx, roots, 'resized');

    if (blocked.length) return { ok: false, diagnostics: blocked };

    // Aspect is kept when asked for, or when any affected node asks for it.
    const preserve = command.preserveAspect === true || roots.some((r) => ctx.policy.constraintsOf(r.id)?.aspectRatio === true);
    let sx = scaleX;
    let sy = scaleY;

    if (preserve) {
        const s = Math.abs(sy - 1) > Math.abs(sx - 1) ? sy : sx;

        sx = s;
        sy = s;
    }

    const changes = new Map<string, NodeChange>();
    const diagnostics: DiagramStoreDiagnostic[] = [];
    const check = (id: string, width: number, height: number) => {
        const limits = sizeLimits(ctx.policy.constraintsOf(id));

        if (width < limits.minWidth - 1e-9 || width > limits.maxWidth + 1e-9 || height < limits.minHeight - 1e-9 || height > limits.maxHeight + 1e-9) {
            diagnostics.push(diag('invalid-command', `/${id}`, 'The resulting size is outside the allowed range.'));
        }
    };

    if (roots.length === 1) {
        const node = roots[0];
        const rec = record(ctx, node.id);

        if (!rec) return fail('/ids', 'The node does not exist.');

        const w = node.localBounds.width;
        const h = node.localBounds.height;
        const w2 = w * sx;
        const h2 = h * sy;

        check(node.id, w2, h2);

        // The fixed anchor keeps its place in parent space even when the node is rotated around its center.
        const rad = (rec.rotation * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        const rotate = (v: DiagramPoint): DiagramPoint => ({ x: v.x * cos - v.y * sin, y: v.x * sin + v.y * cos });
        const o = node.rotationOrigin;
        const a = { x: fraction.x * w, y: fraction.y * h };
        const rotatedOld = rotate({ x: a.x - o.x, y: a.y - o.y });
        const fixed = { x: rec.bounds.x + o.x + rotatedOld.x, y: rec.bounds.y + o.y + rotatedOld.y };
        const o2 = { x: w2 / 2, y: h2 / 2 };
        const a2 = { x: fraction.x * w2, y: fraction.y * h2 };
        const rotatedNew = rotate({ x: a2.x - o2.x, y: a2.y - o2.y });

        changes.set(node.id, { bounds: { x: fixed.x - o2.x - rotatedNew.x, y: fixed.y - o2.y - rotatedNew.y, width: w2, height: h2 }, rotation: rec.rotation, resized: true });
    } else {
        const frame = unionAllBounds(roots.map((r) => r.worldBounds));

        if (!frame) return fail('/ids', 'There is nothing to resize.');

        const fixed = { x: frame.x + fraction.x * frame.width, y: frame.y + fraction.y * frame.height };

        for (const node of roots) {
            const rec = record(ctx, node.id);

            if (!rec) continue;

            const w2 = node.localBounds.width * sx;
            const h2 = node.localBounds.height * sy;
            const center = applyMatrix(node.transform, node.rotationOrigin);
            const moved = toParentPoint(ctx.scene, node, { x: fixed.x + (center.x - fixed.x) * sx, y: fixed.y + (center.y - fixed.y) * sy });

            check(node.id, w2, h2);
            changes.set(node.id, { bounds: { x: moved.x - w2 / 2, y: moved.y - h2 / 2, width: w2, height: h2 }, rotation: rec.rotation, resized: true });
        }
    }

    return diagnostics.length ? { ok: false, diagnostics } : { ok: true, changes };
}

export function planRotate(ctx: PlanContext, roots: readonly DiagramSceneNode[], command: Extract<DiagramEditCommand, { kind: 'rotate' }>): GeometryPlan {
    if (!isFiniteNumber(command.degrees)) return fail('/degrees', 'The angle must be finite.');

    if (command.center !== undefined && !isFinitePoint(command.center)) return fail('/center', 'The center must be finite.');

    const blocked = attachedBlock(ctx, roots, 'rotated');

    if (blocked.length) return { ok: false, diagnostics: blocked };

    const frame = unionAllBounds(roots.map((r) => r.worldBounds));

    if (!frame) return fail('/ids', 'There is nothing to rotate.');

    // A lone node turns around its own center; several nodes turn around the center of their combined world bounds.
    const pivot = command.center ?? (roots.length > 1 ? boundsCenter(frame) : undefined);
    const rad = (command.degrees * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const changes = new Map<string, NodeChange>();

    for (const node of roots) {
        const rec = record(ctx, node.id);

        if (!rec) continue;

        const w = node.localBounds.width;
        const h = node.localBounds.height;
        let x = rec.bounds.x;
        let y = rec.bounds.y;

        if (pivot) {
            const c = applyMatrix(node.transform, node.rotationOrigin);
            const turned = { x: pivot.x + (c.x - pivot.x) * cos - (c.y - pivot.y) * sin, y: pivot.y + (c.x - pivot.x) * sin + (c.y - pivot.y) * cos };
            const local = toParentPoint(ctx.scene, node, turned);

            x = local.x - node.rotationOrigin.x;
            y = local.y - node.rotationOrigin.y;
        }

        changes.set(node.id, { bounds: { x, y, width: w, height: h }, rotation: rec.rotation + command.degrees, resized: false });
    }

    return { ok: true, changes };
}

export function planAlign(ctx: PlanContext, roots: readonly DiagramSceneNode[], command: Extract<DiagramEditCommand, { kind: 'align' }>): GeometryPlan {
    if (roots.length < 2) return fail('/ids', 'Aligning needs at least two independent nodes.');

    if ((command.axis !== 'x' && command.axis !== 'y') || !['start', 'center', 'end'].includes(command.edge)) return fail('/command', 'The axis or edge is not valid.');

    const frame = unionAllBounds(roots.map((r) => r.worldBounds))!;
    const start = command.axis === 'x' ? 'x' : 'y';
    const size = command.axis === 'x' ? 'width' : 'height';
    const deltas = new Map<string, DiagramPoint>();

    for (const node of roots) {
        const b = node.worldBounds;
        const d = command.edge === 'start' ? frame[start] - b[start] : command.edge === 'center' ? frame[start] + frame[size] / 2 - (b[start] + b[size] / 2) : frame[start] + frame[size] - (b[start] + b[size]);

        deltas.set(node.id, command.axis === 'x' ? { x: d, y: 0 } : { x: 0, y: d });
    }

    return planWorldDeltas(ctx, roots, deltas);
}

export function planDistribute(ctx: PlanContext, roots: readonly DiagramSceneNode[], command: Extract<DiagramEditCommand, { kind: 'distribute' }>): GeometryPlan {
    if (roots.length < 3) return fail('/ids', 'Distributing needs at least three independent nodes.');

    if (command.axis !== 'x' && command.axis !== 'y') return fail('/axis', 'The axis is not valid.');

    const start = command.axis;
    const size = command.axis === 'x' ? 'width' : 'height';
    const sorted = roots.map((node, index) => ({ node, index })).sort((a, b) => a.node.worldBounds[start] - b.node.worldBounds[start] || a.index - b.index);
    const first = sorted[0].node.worldBounds;
    const last = sorted[sorted.length - 1].node.worldBounds;
    const span = last[start] + last[size] - first[start];
    const total = sorted.reduce((sum, e) => sum + e.node.worldBounds[size], 0);
    // The first and last extents define the span, so a crowded selection yields a negative gap instead of an error.
    const gap = (span - total) / (sorted.length - 1);
    const deltas = new Map<string, DiagramPoint>();
    let cursor = first[start];

    for (const { node } of sorted) {
        const d = cursor - node.worldBounds[start];

        deltas.set(node.id, command.axis === 'x' ? { x: d, y: 0 } : { x: 0, y: d });
        cursor += node.worldBounds[size] + gap;
    }

    return planWorldDeltas(ctx, roots, deltas);
}

const round = (n: number) => {
    const r = Math.round(n * 1e9) / 1e9;

    return r === 0 ? 0 : r;
};

/** The `update` commands of a geometry plan, leaving out the nodes whose saved geometry would not change. */
export function geometryCommands(model: DiagramReadonly<DiagramModel>, plan: Extract<GeometryPlan, { ok: true }>): DiagramCommand[] {
    const commands: DiagramCommand[] = [];

    for (const [id, change] of plan.changes) {
        const rec = model.nodes.find((n) => n.id === id);

        if (!rec) continue;

        const bounds = { x: round(change.bounds.x), y: round(change.bounds.y), width: change.resized ? round(change.bounds.width) : rec.bounds.width, height: change.resized ? round(change.bounds.height) : rec.bounds.height };
        const rotation = round(change.rotation);

        if (bounds.x === rec.bounds.x && bounds.y === rec.bounds.y && bounds.width === rec.bounds.width && bounds.height === rec.bounds.height && rotation === rec.rotation) continue;

        commands.push({ kind: 'update', collection: 'nodes', id, changes: { bounds, rotation } });
    }

    return commands;
}

/** The scene previews of a plan. */
export function geometryPreviews(plan: Extract<GeometryPlan, { ok: true }>): Map<string, DiagramNodePreview> {
    const out = new Map<string, DiagramNodePreview>();

    for (const [id, change] of plan.changes) out.set(id, { bounds: { ...change.bounds }, rotation: change.rotation });

    return out;
}

/**
 * Reorders the selected records inside each layer without moving them across layers. Nodes and connectors keep separate collections. The
 * layer's records keep their slots in the global order: only they are permuted among those slots.
 */
export function planOrder(model: DiagramReadonly<DiagramModel>, ids: readonly string[], direction: 'front' | 'back' | 'forward' | 'backward', orders: { nodes: readonly string[]; connectors: readonly string[] }): DiagramCommand[] {
    const wanted = new Set(ids);
    const commands: DiagramCommand[] = [];

    for (const collection of ['nodes', 'connectors'] as const) {
        const layerOf = new Map<string, string>((collection === 'nodes' ? model.nodes : model.connectors).map((r): [string, string] => [r.id, r.layerId]));
        const order = [...orders[collection]];
        let next = order;

        for (const layerId of new Set([...wanted].filter((id) => layerOf.has(id)).map((id) => layerOf.get(id)!))) {
            const slots: number[] = [];

            order.forEach((id, i) => {
                if (layerOf.get(id) === layerId) slots.push(i);
            });

            const sequence = slots.map((i) => next[i]);
            const selected = sequence.map((id) => wanted.has(id));
            let result = sequence;

            if (direction === 'front') result = [...sequence.filter((_, i) => !selected[i]), ...sequence.filter((_, i) => selected[i])];
            else if (direction === 'back') result = [...sequence.filter((_, i) => selected[i]), ...sequence.filter((_, i) => !selected[i])];
            else {
                const flags = [...selected];

                result = [...sequence];

                if (direction === 'forward') {
                    for (let i = result.length - 2; i >= 0; i--) {
                        if (flags[i] && !flags[i + 1]) {
                            [result[i], result[i + 1]] = [result[i + 1], result[i]];
                            [flags[i], flags[i + 1]] = [flags[i + 1], flags[i]];
                        }
                    }
                } else {
                    for (let i = 1; i < result.length; i++) {
                        if (flags[i] && !flags[i - 1]) {
                            [result[i], result[i - 1]] = [result[i - 1], result[i]];
                            [flags[i], flags[i - 1]] = [flags[i - 1], flags[i]];
                        }
                    }
                }
            }

            next = [...next];
            slots.forEach((slot, i) => (next[slot] = result[i]));
        }

        if (next.some((id, i) => id !== order[i])) commands.push({ kind: 'reorder', collection, ids: next });
    }

    return commands;
}

/** The commands that delete `ids` with everything the model needs removed along with them. */
export function planDelete(model: DiagramReadonly<DiagramModel>, ids: readonly string[]) {
    return planDiagramRemoval(model, ids);
}
