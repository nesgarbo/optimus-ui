/**
 * The typed editor of the UML Class profile. Every edit is one atomic, policy-aware transaction of the session: it commits as a whole or is
 * rejected as a whole and leaves the saved model unchanged.
 *
 * @module diagram/core/uml-editor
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
    DiagramUmlClassifier,
    DiagramUmlRelationship
} from '@openng/optimus-ui/types/diagram';
import { DiagramNotationEditorBase } from './notation-support';
import { UML_MODULE_ID, createDiagramUmlNode, createDiagramUmlRelationship, umlCompartments, umlEnvelope, umlLineCount, umlPorts, umlRelationshipAppearance, umlRelationshipLabels } from './uml-model';

const rejected = (revision: number, message: string): DiagramTransactionResult => ({ status: 'rejected', transactionId: '', revision, diagnostics: [{ code: 'invalid-command', path: '', message } as DiagramStoreDiagnostic] });

export class DiagramUmlEditor extends DiagramNotationEditorBase {
    constructor(store: ConstructorParameters<typeof DiagramNotationEditorBase>[0], session: ConstructorParameters<typeof DiagramNotationEditorBase>[1]) {
        super(store, session, UML_MODULE_ID);
    }

    /** Adds a classifier node. */
    create(data: DiagramReadonly<DiagramUmlClassifier>, placement: { id: string; pageId: string; layerId: string; bounds: DiagramBounds; parentId?: string }): DiagramTransactionResult {
        return this.transact([{ kind: 'add', collection: 'nodes', record: createDiagramUmlNode(data, placement) }]);
    }

    /**
     * Replaces the classifier of a node with the complete desired profile. Row and port identities are kept for the rows that stay, the node
     * grows or shrinks with its rows, and removing a row whose port is connected is rejected.
     */
    update(nodeId: string, data: DiagramReadonly<DiagramUmlClassifier>): DiagramTransactionResult {
        const node = this.store.getRecord('nodes', nodeId) as DiagramReadonly<DiagramNodeRecord> | undefined;

        if (!node) return rejected(this.store.revision, 'The classifier does not exist.');

        const compartments = umlCompartments(data);
        const wanted = umlPorts(compartments, node.bounds.width, node.bounds.height);
        const keep = new Set(wanted.map((p) => p.id));
        const previous = (node.compartments ?? []).flatMap((c) => c.rows).flatMap((r) => [r.leftPortId, r.rightPortId]);
        const dropped = previous.filter((id): id is string => !!id && !keep.has(id));
        const model = this.store.getSnapshot();
        const connected = model.connectors.some((c) => [c.source, c.target].some((e) => e.kind === 'node' && e.nodeId === nodeId && e.portId !== undefined && dropped.includes(e.portId)));

        if (connected) return rejected(this.store.revision, 'A connector ends on a row that would be removed; reconnect or remove the relationship first.');

        const before = umlLineCount(node.compartments ?? []);
        const after = umlLineCount(compartments);
        const height = before > 0 && after > 0 ? (node.bounds.height * after) / before : node.bounds.height;
        const existing = new Map(node.ports.map((p) => [p.id, p]));
        const ports = [...node.ports.filter((p) => !dropped.includes(p.id) && !keep.has(p.id)), ...umlPorts(compartments, node.bounds.width, height).map((p) => ({ ...(existing.get(p.id) ?? {}), ...p }))];
        const record = {
            ...structuredClone(node),
            bounds: { ...node.bounds, height },
            ports,
            compartments,
            data: { ...(node.data ?? {}), title: data.name || data.kind },
            extensions: { ...(node.extensions ?? {}), primeuiNotation: umlEnvelope(data) }
        } as unknown as DiagramNodeRecord;

        return this.transact([{ kind: 'replace', collection: 'nodes', record }]);
    }

    /** Draws a relationship between two classifiers, through the approval path of the connection editor. */
    connect(id: string, pageId: string, layerId: string, source: DiagramEndpoint, target: DiagramEndpoint, data: DiagramReadonly<DiagramUmlRelationship>): DiagramReadonly<DiagramConnectionState> {
        return this.session.connections.execute({ kind: 'create', connector: createDiagramUmlRelationship(id, pageId, layerId, source, target, data) });
    }

    /** Replaces the relationship data (and so its markers and end labels); `endpoints` can rebind both ends. Endpoints, route and other labels stay. */
    updateRelationship(id: string, data: DiagramReadonly<DiagramUmlRelationship>, endpoints?: { source: DiagramEndpoint; target: DiagramEndpoint }): DiagramReadonly<DiagramConnectionState> | DiagramTransactionResult {
        const connector = this.store.getRecord('connectors', id);

        if (!connector) return rejected(this.store.revision, 'The relationship does not exist.');

        const owned = new Set(['source', 'target'].map((end) => `${id}:${end}-end`));
        const labels = [...connector.labels.filter((l) => !owned.has(l.id)), ...umlRelationshipLabels(id, data)];
        const appearance = umlRelationshipAppearance(data);

        return this.session.connections.execute({
            kind: 'describe',
            id,
            ...(endpoints ? { endpoints } : {}),
            notation: umlEnvelope(data) as unknown as DiagramNotationEnvelope,
            labels: structuredClone(labels) as never,
            appearance: { sourceDecorator: appearance.sourceDecorator, targetDecorator: appearance.targetDecorator, strokeDash: appearance.strokeDash }
        });
    }
}
