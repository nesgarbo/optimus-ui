/**
 * Model rules of containers and pools that need more than one record: inside containment, pool structure and lane layout ownership.
 *
 * @module diagram/core/organization-validate
 */
import type { DiagramBounds, DiagramModel, DiagramNodeRecord, DiagramReadonly } from '@openng/optimus-ui/types/diagram';
import type { DiagramValidationContext } from './model';
import { layoutDiagramPool, minimumSize } from './swimlane-layout';

type Node = DiagramReadonly<DiagramNodeRecord>;

const EPS = 1e-6;
const close = (a: number, b: number) => Math.abs(a - b) <= EPS;

/** The axis-aligned extent, in the parent's space, of a node body that may be rotated around its center. */
export function rotatedExtent(bounds: DiagramReadonly<DiagramBounds>, rotation: number): DiagramBounds {
    if (!rotation) return { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height };

    const rad = (rotation * Math.PI) / 180;
    const cos = Math.abs(Math.cos(rad));
    const sin = Math.abs(Math.sin(rad));
    const width = bounds.width * cos + bounds.height * sin;
    const height = bounds.width * sin + bounds.height * cos;
    const cx = bounds.x + bounds.width / 2;
    const cy = bounds.y + bounds.height / 2;

    return { x: cx - width / 2, y: cy - height / 2, width, height };
}

export function validateDiagramOrganization(model: DiagramReadonly<DiagramModel>, ctx: DiagramValidationContext): void {
    const nodes = new Map<string, { node: Node; index: number }>();

    model.nodes.forEach((node, index) => nodes.set(node.id, { node, index }));

    const used = new Set<string>([model.id, ...model.pages.map((p) => p.id), ...model.layers.map((l) => l.id), ...model.nodes.map((n) => n.id), ...model.connectors.map((c) => c.id)]);

    // Inside containment keeps authored child bodies within the padded boundary.
    for (const { node, index } of nodes.values()) {
        const container = node.container;

        if (container?.containment !== 'inside') continue;

        const pad = container.padding ?? 0;

        for (const child of model.nodes) {
            if (child.parentId !== node.id || child.attachment) continue;

            const body = rotatedExtent(child.bounds, child.rotation);

            if (body.x < pad - EPS || body.y < pad - EPS || body.x + body.width > node.bounds.width - pad + EPS || body.y + body.height > node.bounds.height - pad + EPS) {
                ctx.add('invalid-geometry', `/nodes/${nodes.get(child.id)!.index}/bounds`, `The container ${node.id} keeps its children inside; the body lies outside its boundary.`);
            }
        }

        void index;
    }

    const laneOwners = new Map<string, string>();

    for (const { node, index } of nodes.values()) {
        const pool = node.pool;

        if (!pool) continue;

        const base = `/nodes/${index}`;

        if (node.frame) ctx.add('invalid-schema', `${base}/pool`, 'A frame cannot be a pool.');

        if (!pool.lanes.length) {
            ctx.add('invalid-schema', `${base}/pool/lanes`, 'A pool needs at least one lane.');
            continue;
        }

        const phaseIds = new Set<string>();

        pool.phases.forEach((phase, i) => {
            if (phaseIds.has(phase.id) || used.has(phase.id)) ctx.add('duplicate-id', `${base}/pool/phases/${i}/id`, 'The phase ID is already used.');

            phaseIds.add(phase.id);
        });

        const seenLanes = new Set<string>();

        pool.lanes.forEach((lane, i) => {
            if (seenLanes.has(lane.id)) ctx.add('duplicate-id', `${base}/pool/lanes/${i}/id`, 'The lane is listed twice.');

            seenLanes.add(lane.id);
        });

        for (const [kind, list] of [
            ['lanes', pool.lanes],
            ['phases', pool.phases]
        ] as const) {
            list.forEach((item, i) => {
                if (item.size < minimumSize(item)) ctx.add('invalid-geometry', `${base}/pool/${kind}/${i}/size`, `The size must be at least ${minimumSize(item)}.`);
            });
        }

        if (node.pool && node.parentId !== undefined && nodes.get(node.parentId)?.node.laneOf !== undefined) ctx.add('invalid-schema', `${base}/pool`, 'A pool cannot be placed inside a lane record.');

        const layout = layoutDiagramPool(pool);

        if (!close(node.bounds.width, layout.bounds.width) || !close(node.bounds.height, layout.bounds.height)) ctx.add('invalid-geometry', `${base}/bounds`, 'The pool size must match its layout.');

        pool.lanes.forEach((lane, i) => {
            const entry = nodes.get(lane.id);

            if (!entry) {
                ctx.add('invalid-reference', `${base}/pool/lanes/${i}/id`, 'The lane has no container node.');

                return;
            }

            const laneNode = entry.node;
            const at = `/nodes/${entry.index}`;

            laneOwners.set(lane.id, node.id);

            if (laneNode.laneOf !== node.id || laneNode.parentId !== node.id) ctx.add('invalid-reference', `${at}/laneOf`, 'A lane node must be parented by its pool and name it in `laneOf`.');

            if (!laneNode.container) ctx.add('invalid-schema', `${at}/container`, 'A lane node is a container.');
            else if ((laneNode.container.collapsed === true) !== (lane.collapsed === true)) ctx.add('invalid-schema', `${at}/container/collapsed`, 'The lane collapse must agree with its container.');

            const expected = layout.lanes[i].bounds;

            if (!close(laneNode.bounds.x, expected.x) || !close(laneNode.bounds.y, expected.y) || !close(laneNode.bounds.width, expected.width) || !close(laneNode.bounds.height, expected.height)) {
                ctx.add('invalid-geometry', `${at}/bounds`, 'The lane bounds must match the pool layout.');
            }

            if (laneNode.rotation !== 0) ctx.add('invalid-geometry', `${at}/rotation`, 'A lane cannot be rotated on its own.');
        });
    }

    for (const { node, index } of nodes.values()) {
        const base = `/nodes/${index}`;

        if (node.laneOf !== undefined) {
            const pool = nodes.get(node.laneOf)?.node;

            if (!pool?.pool || laneOwners.get(node.id) !== pool.id) ctx.add('invalid-reference', `${base}/laneOf`, 'The pool does not list this lane.');
        }

        if (node.phaseId !== undefined) {
            const parent = node.parentId !== undefined ? nodes.get(node.parentId)?.node : undefined;
            const pool = parent?.laneOf !== undefined ? nodes.get(parent.laneOf)?.node.pool : undefined;

            if (!pool) ctx.add('invalid-reference', `${base}/phaseId`, 'A phase membership needs a lane as direct owner.');
            else if (!pool.phases.some((p) => p.id === node.phaseId)) ctx.add('invalid-reference', `${base}/phaseId`, 'The phase does not exist in the pool.');
        }
    }
}
