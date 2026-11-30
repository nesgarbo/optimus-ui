/**
 * Semantic validation of the UML Class profile (errors) and its completeness warnings (unfinished authoring that is still valid).
 *
 * @module diagram/core/uml-validate
 */
import type { DiagramDiagnostic, DiagramModel, DiagramReadonly, DiagramUmlClassifier, DiagramUmlRelationship } from '@openng/optimus-ui/types/diagram';
import { NotationIssues, issuesToDiagnostics, jsonEqual, notationEnvelopeOf, notationRecords } from './notation-support';
import { UML_MODULE_ID, UML_NODE_TYPE, UML_ROW_TEXT_LIMIT, UML_VERSION, checkUmlClassifier, checkUmlRelationship, formatDiagramUmlRow, umlCompartments, umlRelationshipAppearance, umlRelationshipLabels } from './uml-model';

type Model = DiagramReadonly<DiagramModel>;

/** Classifier data by node ID, for the nodes that carry a usable UML envelope. */
function classifiers(model: Model): Map<string, DiagramReadonly<DiagramUmlClassifier>> {
    const out = new Map<string, DiagramReadonly<DiagramUmlClassifier>>();

    for (const { kind, record } of notationRecords(model)) {
        const envelope = notationEnvelopeOf(record);

        if (kind === 'node' && envelope?.module === UML_MODULE_ID && envelope.version === UML_VERSION && envelope.unresolved !== true && (envelope.data as { kind?: string }).kind !== 'relationship') {
            const issues = new NotationIssues();

            checkUmlClassifier(envelope.data, issues);

            if (!issues.list.length) out.set(record.id, envelope.data as unknown as DiagramReadonly<DiagramUmlClassifier>);
        }
    }

    return out;
}

function endpointRules(issues: NotationIssues, model: Model, connector: Model['connectors'][number], data: DiagramReadonly<DiagramUmlRelationship>, nodes: Map<string, DiagramReadonly<DiagramUmlClassifier>>): void {
    const ends = {} as Record<'source' | 'target', DiagramReadonly<DiagramUmlClassifier> | undefined>;

    for (const side of ['source', 'target'] as const) {
        const endpoint = connector[side];

        if (endpoint.kind !== 'node') {
            issues.add(`/${side}`, 'A UML relationship connects two classifiers.');

            continue;
        }

        const classifier = nodes.get(endpoint.nodeId);

        ends[side] = classifier;

        if (!classifier) {
            issues.add(`/${side}/nodeId`, 'The endpoint must be a UML classifier.');

            continue;
        }

        const node = model.nodes.find((n) => n.id === endpoint.nodeId);

        if (endpoint.portId !== undefined) {
            const rows = classifier.compartments.flatMap((c) => c.rows);

            if (!rows.some((r) => r.leftPortId === endpoint.portId || r.rightPortId === endpoint.portId) || !node?.ports.some((p) => p.id === endpoint.portId)) issues.add(`/${side}/portId`, 'The port must be a member row port.');
        }
    }

    const { source, target } = ends;

    if (!source || !target) return;

    if (data.relationship === 'generalization') {
        if (source.kind === 'enumeration' || source.kind !== target.kind) issues.add('', 'A generalization joins two classes or two interfaces.');

        if (connector.source.kind === 'node' && connector.target.kind === 'node' && connector.source.nodeId === connector.target.nodeId) issues.add('', 'A classifier cannot generalize itself.');
    }

    if (data.relationship === 'realization' && (source.kind !== 'class' || target.kind !== 'interface')) issues.add('', 'A realization goes from a class to an interface.');
}

/** The validation errors of every UML record of the model. */
export function validateDiagramUml(model: Model): DiagramDiagnostic[] {
    const out: DiagramDiagnostic[] = [];
    const nodes = classifiers(model);

    for (const { kind, record, pointer } of notationRecords(model)) {
        const envelope = notationEnvelopeOf(record);

        if (!envelope || envelope.module !== UML_MODULE_ID) continue;

        const issues = new NotationIssues();

        if (envelope.version !== UML_VERSION) issues.add('', 'The UML version is not supported.');
        else if (envelope.unresolved === true) issues.add('', 'The UML envelope is unresolved: repair it before use.');
        else {
            const data = envelope.data as Record<string, unknown>;
            const relationship = data?.['kind'] === 'relationship';

            if (kind === 'node') {
                if (relationship) issues.add('/data/kind', 'A node holds a classifier.');
                else {
                    checkUmlClassifier(data, issues, '/data');
                    checkClassifierNode(
                        issues,
                        model.nodes.find((n) => n.id === record.id)!,
                        data as unknown as DiagramReadonly<DiagramUmlClassifier>
                    );
                }
            } else if (!relationship) issues.add('/data/kind', 'A connector holds a relationship.');
            else {
                checkUmlRelationship(data, issues, '/data');

                if (!issues.list.length)
                    checkRelationshipConnector(
                        issues,
                        model,
                        model.connectors.find((c) => c.id === record.id)!,
                        data as unknown as DiagramReadonly<DiagramUmlRelationship>,
                        nodes
                    );
            }
        }

        out.push(...issuesToDiagnostics(pointer + '/extensions/primeuiNotation', issues.list));
    }

    return out;
}

function checkRelationshipConnector(issues: NotationIssues, model: Model, connector: Model['connectors'][number], data: DiagramReadonly<DiagramUmlRelationship>, nodes: Map<string, DiagramReadonly<DiagramUmlClassifier>>): void {
    endpointRules(issues, model, connector, data, nodes);

    if (!jsonEqual(connector.labels, umlRelationshipLabels(connector.id, data))) issues.add('/connector/labels', 'The end labels do not match the relationship ends.');

    const appearance = umlRelationshipAppearance(data);

    if (!jsonEqual(connector.sourceDecorator, appearance.sourceDecorator) || !jsonEqual(connector.targetDecorator, appearance.targetDecorator) || !jsonEqual(connector.strokeDash, appearance.strokeDash))
        issues.add('/connector/appearance', 'The markers do not match the relationship.');
}

function checkClassifierNode(issues: NotationIssues, node: Model['nodes'][number], data: DiagramReadonly<DiagramUmlClassifier>): void {
    if (issues.list.length) return;

    if (node.type !== UML_NODE_TYPE) issues.add('/node/type', `A classifier node has type ${UML_NODE_TYPE}.`);

    if (!jsonEqual(node.compartments ?? [], umlCompartments(data))) issues.add('/node/compartments', 'The compartments do not match the classifier.');

    const ports = new Set(node.ports.map((p) => p.id));

    for (const row of data.compartments.flatMap((c) => c.rows)) {
        if (!ports.has(row.leftPortId) || !ports.has(row.rightPortId)) issues.add('/node/ports', 'Every member row needs its left and right port.');

        if (formatDiagramUmlRow(row).length > UML_ROW_TEXT_LIMIT) issues.add('/node/compartments', 'A formatted row is too long.');
    }

    if (node.rotation !== 0) issues.add('/node/rotation', 'A classifier does not rotate.');
}

/** Unfinished authoring: empty names. Valid, so it never blocks an edit. */
export function diagramUmlWarnings(model: Model): { id: string; message: string }[] {
    const out: { id: string; message: string }[] = [];

    for (const [id, data] of classifiers(model)) {
        if (!data.name) out.push({ id, message: 'The classifier has no name.' });

        for (const row of data.compartments.flatMap((c) => c.rows)) if (!row.name) out.push({ id: row.id, message: `A member of ${data.name || id} has no name.` });
    }

    return out;
}
