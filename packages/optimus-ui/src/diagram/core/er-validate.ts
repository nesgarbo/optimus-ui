/**
 * Semantic validation of the ER profile (errors) and its completeness warnings.
 *
 * @module diagram/core/er-validate
 */
import type { DiagramDiagnostic, DiagramErEntity, DiagramErRelationship, DiagramModel, DiagramReadonly } from '@openng/optimus-ui/types/diagram';
import { ER_MODULE_ID, ER_NODE_TYPE, ER_VERSION, checkErEntity, checkErRelationship, erCompartments, erRelationshipAppearance, erRelationshipLabels } from './er-model';
import { NotationIssues, issuesToDiagnostics, jsonEqual, notationEnvelopeOf, notationRecords } from './notation-support';

type Model = DiagramReadonly<DiagramModel>;

function entities(model: Model): Map<string, DiagramReadonly<DiagramErEntity>> {
    const out = new Map<string, DiagramReadonly<DiagramErEntity>>();

    for (const { kind, record } of notationRecords(model)) {
        const envelope = notationEnvelopeOf(record);

        if (kind !== 'node' || envelope?.module !== ER_MODULE_ID || envelope.version !== ER_VERSION || envelope.unresolved === true || (envelope.data as { kind?: string }).kind === 'relationship') continue;

        const issues = new NotationIssues();

        checkErEntity(envelope.data, issues);

        if (!issues.list.length) out.set(record.id, envelope.data as unknown as DiagramReadonly<DiagramErEntity>);
    }

    return out;
}

function checkRelationshipConnector(issues: NotationIssues, connector: Model['connectors'][number], data: DiagramReadonly<DiagramErRelationship>, nodes: Map<string, DiagramReadonly<DiagramErEntity>>): void {
    for (const side of ['source', 'target'] as const) {
        const endpoint = connector[side];

        if (endpoint.kind !== 'node') {
            issues.add(`/connector/${side}`, 'An ER relationship connects two entities.');

            continue;
        }

        const entity = nodes.get(endpoint.nodeId);

        if (!entity) {
            issues.add(`/connector/${side}/nodeId`, 'The endpoint must be an ER entity.');

            continue;
        }

        if (endpoint.portId !== undefined && !entity.fields.some((f) => f.leftPortId === endpoint.portId || f.rightPortId === endpoint.portId)) issues.add(`/connector/${side}/portId`, 'The port must be a field row port.');
    }

    if (!jsonEqual(connector.labels, erRelationshipLabels(connector.id, data))) issues.add('/connector/labels', 'The labels do not match the relationship.');

    const appearance = erRelationshipAppearance(data);

    if (!jsonEqual(connector.sourceDecorator, appearance.sourceDecorator) || !jsonEqual(connector.targetDecorator, appearance.targetDecorator) || !jsonEqual(connector.strokeDash, appearance.strokeDash))
        issues.add('/connector/appearance', 'The markers do not match the relationship.');
}

function checkEntityNode(issues: NotationIssues, node: Model['nodes'][number], data: DiagramReadonly<DiagramErEntity>): void {
    if (issues.list.length) return;

    if (node.type !== ER_NODE_TYPE) issues.add('/node/type', `An entity node has type ${ER_NODE_TYPE}.`);

    if (!jsonEqual(node.compartments ?? [], erCompartments(data))) issues.add('/node/compartments', 'The compartments do not match the entity.');

    const ports = new Set(node.ports.map((p) => p.id));

    if (data.fields.some((f) => !ports.has(f.leftPortId) || !ports.has(f.rightPortId))) issues.add('/node/ports', 'Every field row needs its left and right port.');

    if (node.rotation !== 0) issues.add('/node/rotation', 'An entity does not rotate.');
}

/** The validation errors of every ER record of the model. */
export function validateDiagramEr(model: Model): DiagramDiagnostic[] {
    const out: DiagramDiagnostic[] = [];
    const nodes = entities(model);

    for (const { kind, record, pointer } of notationRecords(model)) {
        const envelope = notationEnvelopeOf(record);

        if (!envelope || envelope.module !== ER_MODULE_ID) continue;

        const issues = new NotationIssues();

        if (envelope.version !== ER_VERSION) issues.add('', 'The ER version is not supported.');
        else if (envelope.unresolved === true) issues.add('', 'The ER envelope is unresolved: repair it before use.');
        else {
            const data = envelope.data as Record<string, unknown>;
            const relationship = data?.['kind'] === 'relationship';

            if (kind === 'node') {
                if (relationship) issues.add('/data/kind', 'A node holds an entity.');
                else {
                    checkErEntity(data, issues, '/data');
                    checkEntityNode(
                        issues,
                        model.nodes.find((n) => n.id === record.id)!,
                        data as unknown as DiagramReadonly<DiagramErEntity>
                    );
                }
            } else if (!relationship) issues.add('/data/kind', 'A connector holds a relationship.');
            else {
                checkErRelationship(data, issues, '/data');

                if (!issues.list.length)
                    checkRelationshipConnector(
                        issues,
                        model.connectors.find((c) => c.id === record.id)!,
                        data as unknown as DiagramReadonly<DiagramErRelationship>,
                        nodes
                    );
            }
        }

        out.push(...issuesToDiagnostics(pointer + '/extensions/primeuiNotation', issues.list));
    }

    return out;
}

/** Unfinished authoring: empty names and an entity without a marked primary key. Valid, so it never blocks an edit. */
export function diagramErWarnings(model: Model): { id: string; message: string }[] {
    const out: { id: string; message: string }[] = [];

    for (const [id, data] of entities(model)) {
        if (!data.name) out.push({ id, message: 'The entity has no name.' });

        if (!data.fields.some((f) => f.primary)) out.push({ id, message: `${data.name || id} has no primary key field.` });

        for (const field of data.fields) if (!field.name) out.push({ id: field.id, message: `A field of ${data.name || id} has no name.` });
    }

    return out;
}
