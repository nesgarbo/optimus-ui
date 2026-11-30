import type { DiagramCommand, DiagramModel, DiagramPoint, DiagramReadonly } from '@openng/optimus-ui/types/diagram';

/** What deleting a set of records has to delete with them so that the model stays valid. */
export interface DiagramRemovalPlan {
    nodeIds: string[];
    connectorIds: string[];
    /** Connectors first, then nodes: one transaction that validates as a whole. */
    commands: DiagramCommand[];
}

/**
 * Expands `ids` (nodes and connectors) with the content a delete must take along: descendants of removed nodes, the connectors owned by them or
 * ending on any of them, and the nodes attached to a removed host. The store itself never cascades, because a raw `remove` must say what it removes.
 */
export function planDiagramRemoval(model: DiagramReadonly<DiagramModel>, ids: Iterable<string>): DiagramRemovalPlan {
    const nodeIds = new Set<string>();
    const connectorIds = new Set<string>();
    const nodes = new Set(model.nodes.map((n) => n.id));
    const connectors = new Set(model.connectors.map((c) => c.id));

    for (const id of ids) {
        if (nodes.has(id)) nodeIds.add(id);
        else if (connectors.has(id)) connectorIds.add(id);
    }

    // Removing a node can pull in more nodes, so the closure runs until nothing is added.
    let grew = true;

    while (grew) {
        grew = false;

        for (const node of model.nodes) {
            if (nodeIds.has(node.id)) continue;

            if ((node.parentId !== undefined && nodeIds.has(node.parentId)) || (node.attachment && nodeIds.has(node.attachment.nodeId))) {
                nodeIds.add(node.id);
                grew = true;
            }
        }
    }

    for (const connector of model.connectors) {
        if (connectorIds.has(connector.id)) continue;

        const touches = (end: DiagramReadonly<DiagramModel>['connectors'][number]['source']) => end.kind === 'node' && nodeIds.has(end.nodeId);

        if (touches(connector.source) || touches(connector.target) || (connector.parentId !== undefined && nodeIds.has(connector.parentId))) connectorIds.add(connector.id);
    }

    const commands: DiagramCommand[] = [];

    for (const id of connectorIds) commands.push({ kind: 'remove', collection: 'connectors', id });
    for (const id of nodeIds) commands.push({ kind: 'remove', collection: 'nodes', id });

    return { nodeIds: [...nodeIds], connectorIds: [...connectorIds], commands };
}

/**
 * The page-world origin of a node's local space: the sum of the bounds of its ancestors. Rotation is ignored, which matches how bounds are authored
 * and is exact for unrotated containers.
 */
export function diagramNodeOrigin(model: DiagramReadonly<DiagramModel>, nodeId: string | undefined): DiagramPoint {
    const byId = new Map(model.nodes.map((n) => [n.id, n]));
    const origin = { x: 0, y: 0 };
    const seen = new Set<string>();
    let current = nodeId;

    while (current !== undefined && !seen.has(current)) {
        seen.add(current);

        const node = byId.get(current);

        if (!node) break;

        origin.x += node.bounds.x;
        origin.y += node.bounds.y;
        current = node.parentId;
    }

    return origin;
}
