/**
 * The typed editor of the ER profile. Every edit is one atomic, policy-aware transaction of the session: it commits as a whole or is
 * rejected as a whole and leaves the saved model unchanged.
 *
 * @module diagram/core/er-editor
 */
import type {
    DiagramBounds,
    DiagramConnectionState,
    DiagramEndpoint,
    DiagramNodeRecord,
    DiagramNotationEnvelope,
    DiagramReadonly,
    DiagramStoreDiagnostic,
    DiagramTransactionResult,
    DiagramErEntity,
    DiagramErRelationship
} from '@openng/optimus-ui/types/diagram';
import { DiagramNotationEditorBase } from './notation-support';
import { ER_MODULE_ID, createDiagramErNode, createDiagramErRelationship, erCompartments, erEnvelope, erLineCount, erPorts, erRelationshipAppearance, erRelationshipLabels } from './er-model';

const rejected = (revision: number, message: string): DiagramTransactionResult => ({ status: 'rejected', transactionId: '', revision, diagnostics: [{ code: 'invalid-command', path: '', message } as DiagramStoreDiagnostic] });

export class DiagramErEditor extends DiagramNotationEditorBase {
    constructor(store: ConstructorParameters<typeof DiagramNotationEditorBase>[0], session: ConstructorParameters<typeof DiagramNotationEditorBase>[1]) {
        super(store, session, ER_MODULE_ID);
    }

    /** Adds an entity node. */
    create(data: DiagramReadonly<DiagramErEntity>, placement: { id: string; pageId: string; layerId: string; bounds: DiagramBounds; parentId?: string }): DiagramTransactionResult {
        return this.transact([{ kind: 'add', collection: 'nodes', record: createDiagramErNode(data, placement) }]);
    }

    /**
     * Replaces the entity of a node with the complete desired profile. Field and port identities are kept for the fields that stay, the node
     * grows or shrinks with its rows, and removing a field whose port is connected is rejected.
     */
    update(nodeId: string, data: DiagramReadonly<DiagramErEntity>): DiagramTransactionResult {
        const node = this.store.getRecord('nodes', nodeId) as DiagramReadonly<DiagramNodeRecord> | undefined;

        if (!node) return rejected(this.store.revision, 'The entity does not exist.');

        const compartments = erCompartments(data);
        const wanted = erPorts(compartments, node.bounds.width, node.bounds.height);
        const keep = new Set(wanted.map((p) => p.id));
        const previous = (node.compartments ?? []).flatMap((c) => c.rows).flatMap((r) => [r.leftPortId, r.rightPortId]);
        const dropped = previous.filter((id): id is string => !!id && !keep.has(id));
        const model = this.store.getSnapshot();
        const connected = model.connectors.some((c) => [c.source, c.target].some((e) => e.kind === 'node' && e.nodeId === nodeId && e.portId !== undefined && dropped.includes(e.portId)));

        if (connected) return rejected(this.store.revision, 'A connector ends on a field that would be removed; reconnect or remove the relationship first.');

        const before = erLineCount(node.compartments ?? []);
        const after = erLineCount(compartments);
        const height = before > 0 && after > 0 ? (node.bounds.height * after) / before : node.bounds.height;
        const existing = new Map(node.ports.map((p) => [p.id, p]));
        const ports = [...node.ports.filter((p) => !dropped.includes(p.id) && !keep.has(p.id)), ...erPorts(compartments, node.bounds.width, height).map((p) => ({ ...(existing.get(p.id) ?? {}), ...p }))];
        const record = {
            ...structuredClone(node),
            bounds: { ...node.bounds, height },
            ports,
            compartments,
            data: { ...(node.data ?? {}), title: data.name || 'Entity' },
            extensions: { ...(node.extensions ?? {}), primeuiNotation: erEnvelope(data) }
        } as unknown as DiagramNodeRecord;

        return this.transact([{ kind: 'replace', collection: 'nodes', record }]);
    }

    /** Draws a relationship between two entities, through the approval path of the connection editor. */
    connect(id: string, pageId: string, layerId: string, source: DiagramEndpoint, target: DiagramEndpoint, data: DiagramReadonly<DiagramErRelationship>): DiagramReadonly<DiagramConnectionState> {
        return this.session.connections.execute({ kind: 'create', connector: createDiagramErRelationship(id, pageId, layerId, source, target, data) });
    }

    /** Replaces the relationship data (and so its markers and end labels); `endpoints` can rebind both ends. Endpoints, route and other labels stay. */
    updateRelationship(id: string, data: DiagramReadonly<DiagramErRelationship>, endpoints?: { source: DiagramEndpoint; target: DiagramEndpoint }): DiagramReadonly<DiagramConnectionState> | DiagramTransactionResult {
        const connector = this.store.getRecord('connectors', id);

        if (!connector) return rejected(this.store.revision, 'The relationship does not exist.');

        const owned = new Set([`${id}:name`, `${id}:source-role`, `${id}:target-role`]);
        const labels = [...connector.labels.filter((l) => !owned.has(l.id)), ...erRelationshipLabels(id, data)];
        const appearance = erRelationshipAppearance(data);

        return this.session.connections.execute({
            kind: 'describe',
            id,
            ...(endpoints ? { endpoints } : {}),
            notation: erEnvelope(data) as unknown as DiagramNotationEnvelope,
            labels: structuredClone(labels) as never,
            appearance: { sourceDecorator: appearance.sourceDecorator, targetDecorator: appearance.targetDecorator, strokeDash: appearance.strokeDash }
        });
    }
}
