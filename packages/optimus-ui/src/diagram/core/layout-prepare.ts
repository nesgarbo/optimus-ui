/**
 * Preparation of a layout job: captures the measured scope (visible direct units, their conservative footprints, fixed status, mapped
 * edges and containment) into an immutable, structured-cloneable input. It validates prerequisites and may throw a `LayoutFailure`.
 */
import type { DiagramBounds, DiagramLayoutInput, DiagramLayoutOptions, DiagramMatrix, DiagramNodeRecord, DiagramPoint, DiagramReadonly, DiagramSession, DiagramStore } from '@openng/optimus-ui/types/diagram';
import { applyMatrix, invertMatrix, transformBounds, unionAllBounds } from './geometry';
import { fail, frameOf, LAYOUT_LIMITS } from './layout-common';

type NodeRecord = DiagramReadonly<DiagramNodeRecord>;

const zero = (p: DiagramPoint): DiagramBounds => ({ x: p.x, y: p.y, width: 0, height: 0 });

/** Captures measured scope input and validates preparation prerequisites; may throw. Does not commit positions. */
export function prepareDiagramLayout(store: DiagramStore, session: DiagramSession, options: DiagramLayoutOptions, requestId: string): DiagramLayoutInput {
    if (!options || typeof options !== 'object') fail('invalid-input', 'The layout options must be an object.');

    const model = store.getSnapshot();
    const pageId = session.pageId;
    const nodes = new Map<string, NodeRecord>(model.nodes.map((n) => [n.id, n]));
    const scene = session.geometry;

    if (!model.pages.some((p) => p.id === pageId)) fail('invalid-input', 'The layout page does not exist.');

    // Scope: the page, or one visible expanded container.
    const parentId = options.parentId;
    let parent: NodeRecord | undefined;

    if (parentId !== undefined) {
        parent = typeof parentId === 'string' ? nodes.get(parentId) : undefined;

        if (!parent || parent.pageId !== pageId) fail('invalid-input', 'parentId must name a container on the active page.', [String(parentId)]);

        const container = parent.container as (NonNullable<NodeRecord['container']> & { collapsed?: boolean }) | undefined;
        const parentScene = scene.nodes.get(parent.id);

        if (!container || !parentScene || parentScene.hidden) fail('invalid-input', 'parentId must name a visible container.', [parent.id]);

        if (container.collapsed) fail('invalid-input', 'A collapsed container cannot be arranged.', [parent.id]);

        const record = parent as NodeRecord & { pool?: unknown; laneOf?: string };
        const owner = parent.parentId ? (nodes.get(parent.parentId) as (NodeRecord & { pool?: unknown }) | undefined) : undefined;

        if (record.pool || record.laneOf || owner?.pool) fail('unsupported', 'Pool and lane contents are positioned by the swimlane layout, not by a generic layout scope.', [parent.id]);
    }

    const toScope: DiagramMatrix | null = parent ? invertMatrix(scene.nodes.get(parent.id)!.transform) : null;
    const scopeBounds = (b: DiagramBounds): DiagramBounds => (toScope ? transformBounds(toScope, b) : b);
    const scopePoint = (p: DiagramPoint): DiagramPoint => (toScope ? applyMatrix(toScope, p) : p);

    if (parent && !toScope) fail('invalid-input', 'The container has a degenerate transform.', [parent.id]);

    const unitRecords = model.nodes.filter((n) => {
        const extra = n as NodeRecord & { laneOf?: string };

        return n.pageId === pageId && n.parentId === parent?.id && !n.attachment && !n.frame && !extra.laneOf && scene.nodes.has(n.id) && !scene.nodes.get(n.id)!.hidden;
    });

    if (unitRecords.length > LAYOUT_LIMITS.preparedUnits) fail('budget', `A layout scope accepts at most ${LAYOUT_LIMITS.preparedUnits} units.`);

    const unitIds = new Set(unitRecords.map((n) => n.id));
    const frame = frameOf(options.direction);
    const readOnly = session.editor.readOnly;
    const wantsVenn = options.venn !== undefined;
    const outNodes: DiagramLayoutInput['nodes'][number][] = [];

    for (const rec of unitRecords) {
        const s = scene.nodes.get(rec.id)!;
        const parts: DiagramBounds[] = [s.visualBounds, ...s.ports.map((p) => zero(p.position))];

        for (const id of scene.descendantIds(rec.id)) {
            const d = scene.nodes.get(id);

            if (!d || d.hidden) continue;

            parts.push(d.visualBounds, ...d.ports.map((p) => zero(p.position)));
        }

        const footprint = scopeBounds(unionAllBounds(parts)!);
        const unit: DiagramLayoutInput['nodes'][number] = {
            id: rec.id,
            position: { x: rec.bounds.x, y: rec.bounds.y },
            footprint: { x: footprint.x, y: footprint.y, width: footprint.width, height: footprint.height },
            fixed: !readOnly && !session.editor.permission([rec.id], 'move').available
        };

        if (wantsVenn) {
            const plain = rec.rotation === 0 && !rec.ports.length && !rec.labels.length && !rec.container && scene.descendantIds(rec.id).length === 0;
            const shape = rec.type === 'ellipse' ? 'circle' : rec.type === 'rectangle' ? 'rectangle' : undefined;

            if (plain && shape) unit.vennBody = { shape, bounds: { x: rec.bounds.x, y: rec.bounds.y, width: rec.bounds.width, height: rec.bounds.height } };
        }

        outNodes.push(unit);
    }

    const unitOf = (nodeId: string): string | undefined => {
        for (let id: string | undefined = nodeId; id; id = nodes.get(id)?.parentId) if (unitIds.has(id)) return id;

        return undefined;
    };
    const footprints = new Map(outNodes.map((u) => [u.id, u.footprint]));
    const outEdges: DiagramLayoutInput['edges'][number][] = [];

    for (const c of model.connectors) {
        if (c.pageId !== pageId || c.source.kind !== 'node' || c.target.kind !== 'node') continue;

        const cs = scene.connectors.get(c.id);

        if (!cs || cs.hidden) continue;

        const source = unitOf(c.source.nodeId);
        const target = unitOf(c.target.nodeId);

        if (!source || !target || source === target) continue;

        const order = (endpoint: { nodeId: string; portId?: string }, unit: string): number => {
            if (!endpoint.portId) return 0.5;

            const port = scene.nodes.get(endpoint.nodeId)?.ports.find((p) => p.id === endpoint.portId);

            if (!port) return 0.5;

            const p = scopePoint(port.position);
            const f = footprints.get(unit)!;
            const along = frame.mainIsX ? (p.y - f.y) / (f.height || 1) : (p.x - f.x) / (f.width || 1);

            return Math.min(1, Math.max(0, along));
        };
        let labelMain = 0;
        let labelCross = 0;

        for (const l of cs.labels) {
            const b = l.worldBounds;

            labelMain = Math.max(labelMain, frame.mainIsX ? b.width : b.height);
            labelCross = Math.max(labelCross, frame.mainIsX ? b.height : b.width);
        }

        outEdges.push({ id: c.id, source, target, sourcePortOrder: order(c.source, source), targetPortOrder: order(c.target, target), labelMainSize: labelMain, labelCrossSize: labelCross });
    }

    if (outEdges.length > LAYOUT_LIMITS.preparedEdges) fail('budget', `A layout scope accepts at most ${LAYOUT_LIMITS.preparedEdges} edges.`);

    // Pins name units or their descendants.
    const pinned: string[] = [];

    for (const id of options.pinnedIds ?? []) {
        const unit = typeof id === 'string' ? unitOf(id) : undefined;

        if (!unit) fail('invalid-input', 'A pinned ID does not name a visible unit of the layout scope or one of its descendants.', [String(id)]);

        if (!pinned.includes(unit)) pinned.push(unit);
    }

    const captured: DiagramLayoutOptions = JSON.parse(JSON.stringify(options));

    if (options.pinnedIds !== undefined) captured.pinnedIds = pinned;

    const input: DiagramLayoutInput = { version: 1, requestId, modelRevision: store.revision, geometryRevision: scene.revision, pageId, options: captured, nodes: outNodes, edges: outEdges };

    if (parent) {
        const container = parent.container as NonNullable<NodeRecord['container']> & { containment?: string };

        if (container.containment === 'inside' && container.sizing !== 'children') {
            const local = scene.nodes.get(parent.id)!.localBounds;
            const padding = container.padding ?? 0;

            input.containment = { x: padding, y: padding, width: Math.max(0, local.width - 2 * padding), height: Math.max(0, local.height - 2 * padding) };
        }
    }

    return input;
}
