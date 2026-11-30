/**
 * The connection rules: what may be attached to what. Port direction and compatibility tags, port and node capacities, free endpoints,
 * self-loops, directed cycles and node-type pairs. Pure over a model snapshot, so a preview can ask it on every pointer move.
 *
 * @module diagram/core/connection-editor-rules
 */
import type { DiagramConnectionOptions, DiagramEndpoint, DiagramModel, DiagramReadonly, DiagramStoreDiagnostic } from '@openng/optimus-ui/types/diagram';
import { portAllows } from './ports';
import { diag } from './session-support';

type Model = DiagramReadonly<DiagramModel>;

export interface ConnectionCheckContext {
    /** A connector that is being replaced: its attachments do not count against capacity, cycles or loops. */
    excludeConnectorId?: string;
    pageId?: string;
}

const portKey = (nodeId: string, portId: string) => `${nodeId}\u0000${portId}`;

/**
 * Checks a candidate source and target against the model and the runtime connection options. An empty list means the connection is
 * allowed. Endpoint identity (existing node, port, page, frames) is checked here too, so diagnostics explain the first problem a drop has.
 */
export function checkConnection(model: Model, options: DiagramConnectionOptions, source: DiagramEndpoint, target: DiagramEndpoint, context: ConnectionCheckContext = {}): DiagramStoreDiagnostic[] {
    const out: DiagramStoreDiagnostic[] = [];
    const nodes = new Map(model.nodes.map((n) => [n.id, n]));
    const ends = [
        { role: 'source' as const, endpoint: source },
        { role: 'target' as const, endpoint: target }
    ];

    for (const { role, endpoint } of ends) {
        const path = `/${role}`;

        if (endpoint.kind === 'point') {
            if (!options.allowDangling) out.push(diag('invalid-command', path, 'Free endpoints are not allowed: connect to a node or a port.'));

            continue;
        }

        const node = nodes.get(endpoint.nodeId);

        if (!node) {
            out.push(diag('invalid-reference', path, 'The node does not exist.'));
            continue;
        }

        if (context.pageId !== undefined && node.pageId !== context.pageId) out.push(diag('invalid-reference', path, 'The node is on another page.'));

        if (node.frame) out.push(diag('invalid-command', path, 'A visual frame cannot be connected.'));

        if (endpoint.portId !== undefined) {
            const port = node.ports.find((p) => p.id === endpoint.portId);

            if (!port) out.push(diag('invalid-reference', `${path}/portId`, 'The port does not exist on that node.'));
            else if (!portAllows(port, role)) out.push(diag('invalid-command', `${path}/portId`, role === 'source' ? 'An input port cannot start a connection.' : 'An output port cannot receive a connection.'));
        }
    }

    if (out.length) return out;

    const srcNode = source.kind === 'node' ? nodes.get(source.nodeId) : undefined;
    const dstNode = target.kind === 'node' ? nodes.get(target.nodeId) : undefined;
    const srcPort = srcNode && source.kind === 'node' && source.portId !== undefined ? srcNode.ports.find((p) => p.id === source.portId) : undefined;
    const dstPort = dstNode && target.kind === 'node' && target.portId !== undefined ? dstNode.ports.find((p) => p.id === target.portId) : undefined;

    // Tags must match only when both ports declare one.
    if (srcPort?.connectionType !== undefined && dstPort?.connectionType !== undefined && srcPort.connectionType !== dstPort.connectionType) out.push(diag('invalid-command', '/target/portId', 'The ports have incompatible connection types.'));

    if (srcNode && dstNode && srcNode.id === dstNode.id && options.allowSelfLoops === false) out.push(diag('invalid-command', '/target', 'A node cannot be connected to itself.'));

    if (srcNode && dstNode) {
        const permitted = options.nodeTypes?.get(srcNode.type);

        if (permitted && !permitted.includes(dstNode.type)) out.push(diag('invalid-command', '/target', `A ${srcNode.type} node cannot connect to a ${dstNode.type} node.`));
    }

    // Capacity counts the incident endpoint attachments of every other connector, then the ones this connection adds.
    const nodeCount = new Map<string, number>();
    const portCount = new Map<string, number>();
    const bump = (e: DiagramEndpoint) => {
        if (e.kind !== 'node') return;

        nodeCount.set(e.nodeId, (nodeCount.get(e.nodeId) ?? 0) + 1);

        if (e.portId !== undefined) portCount.set(portKey(e.nodeId, e.portId), (portCount.get(portKey(e.nodeId, e.portId)) ?? 0) + 1);
    };

    for (const c of model.connectors) {
        if (c.id === context.excludeConnectorId) continue;

        bump(c.source);
        bump(c.target);
    }

    bump(source);
    bump(target);

    for (const { role, endpoint } of ends) {
        if (endpoint.kind !== 'node') continue;

        const node = nodes.get(endpoint.nodeId)!;
        const cap = options.nodeCapacities?.get(endpoint.nodeId);

        if (cap !== undefined && (nodeCount.get(endpoint.nodeId) ?? 0) > cap) out.push(diag('invalid-command', `/${role}`, 'The node has no capacity left for another connection.'));

        const port = endpoint.portId !== undefined ? node.ports.find((p) => p.id === endpoint.portId) : undefined;

        if (port?.capacity !== undefined && (portCount.get(portKey(endpoint.nodeId, port.id)) ?? 0) > port.capacity) out.push(diag('invalid-command', `/${role}/portId`, 'The port has no capacity left for another connection.'));
    }

    if (options.allowCycles === false && srcNode && dstNode && srcNode.id !== dstNode.id) {
        const outgoing = new Map<string, string[]>();

        for (const c of model.connectors) {
            if (c.id === context.excludeConnectorId || c.source.kind !== 'node' || c.target.kind !== 'node') continue;

            (outgoing.get(c.source.nodeId) ?? outgoing.set(c.source.nodeId, []).get(c.source.nodeId)!).push(c.target.nodeId);
        }

        // A cycle exists when the source can already be reached from the candidate target.
        const seen = new Set<string>([dstNode.id]);
        const queue = [dstNode.id];

        while (queue.length) {
            const next = queue.shift()!;

            if (next === srcNode.id) {
                out.push(diag('invalid-command', '/target', 'This connection would close a cycle.'));
                break;
            }

            for (const n of outgoing.get(next) ?? []) {
                if (!seen.has(n)) {
                    seen.add(n);
                    queue.push(n);
                }
            }
        }
    }

    return out;
}
