/**
 * Validation of the Activity profile. `validateDiagramActivity` checks the saved structure and ownership of every record against the complete
 * candidate model; `validateActivityProfiles` checks the flow, event, partition, handler and annotation rules. Findings are errors; unfinished
 * authoring that is still valid is reported separately by `diagramActivityWarnings`.
 *
 * @module diagram/core/activity-validate
 */
import type { DiagramActivityData, DiagramDiagnostic, DiagramModel, DiagramReadonly } from '@openng/optimus-ui/types/diagram';
import { activityPinPorts } from './activity-factory';
import { ACTIVITY_MODULE_ID, ACTIVITY_PIN_SIZE, ACTIVITY_VERSION, activityEndpointOutputs, activityEndpointScope, activityGraph, activityHasPins, activitySymbolId, checkActivityData, isActivityRelation, type ActivityGraph } from './activity-model';
import { NotationIssues, issuesToDiagnostics, jsonEqual, notationDiagnostic, notationEnvelopeOf, notationRecords } from './notation-support';

type Model = DiagramReadonly<DiagramModel>;

/** Spacing the ordered anchors of one side need, in node units, from each other and from the corners. */
const ANCHOR_GAP = 18;

function recordsOfModule(model: Model) {
    return [...model.pages.map((record, i) => ({ kind: 'page' as const, record, pointer: `/pages/${i}` })), ...notationRecords(model).map((r) => ({ kind: r.kind, record: r.record, pointer: r.pointer }))].filter(
        (r) => notationEnvelopeOf(r.record as never)?.module === ACTIVITY_MODULE_ID
    );
}

/** The structure, identity, ownership and presentation of every Activity record. */
export function validateDiagramActivity(model: Model): DiagramDiagnostic[] {
    const out: DiagramDiagnostic[] = [];
    const graph = activityGraph(model);

    for (const { kind, record, pointer } of recordsOfModule(model)) {
        const envelope = notationEnvelopeOf(record as never)!;
        const base = `${pointer}/extensions/primeuiNotation`;

        if (envelope.version !== ACTIVITY_VERSION) {
            out.push(notationDiagnostic(`${base}/version`, 'The Activity version is not supported.'));

            continue;
        }

        if (envelope.unresolved === true) {
            out.push(notationDiagnostic(`${base}/unresolved`, 'An unresolved Activity payload cannot be active; repair or clear it first.'));

            continue;
        }

        const issues = new NotationIssues();

        checkActivityData(envelope.data, '', issues);
        out.push(...issuesToDiagnostics(`${base}/data`, issues.list));

        if (issues.list.length) continue;

        const data = envelope.data as unknown as DiagramReadonly<DiagramActivityData>;
        const here = (path: string, message: string) => out.push(notationDiagnostic(`${base}/data${path}`, message));

        if (kind === 'page') {
            if (data.kind !== 'activity') here('/kind', 'A page carries the activity profile.');

            continue;
        }

        if (data.kind === 'activity') {
            here('/kind', 'Only a page can be the Activity.');

            continue;
        }

        const rec = record as DiagramReadonly<DiagramModel>['nodes'][number] & DiagramReadonly<DiagramModel>['connectors'][number];
        const owner = data as { activityId: string; scopeId: string };

        if (owner.activityId !== rec.pageId || !graph.pages.has(owner.activityId)) here('/activityId', 'The Activity must be the page that holds the record.');

        const scope = graph.nodes.get(owner.scopeId);

        const expectedParent = owner.scopeId === owner.activityId ? undefined : owner.scopeId;

        if (owner.scopeId !== owner.activityId && (!scope || scope.data.kind !== 'structured' || scope.record.pageId !== rec.pageId)) here('/scopeId', 'The scope must be the Activity or a structured activity node of it.');
        else if (kind === 'node' && data.kind !== 'pin' && rec.parentId !== expectedParent) here('/scopeId', expectedParent ? 'A node of a structured scope is a child of that scope.' : 'A node of the Activity itself has no parent.');
        else if (kind === 'connector' && rec.parentId !== expectedParent) here('/scopeId', 'A relation is owned by the scope it belongs to.');

        if (kind === 'node' && !isActivityRelation(data)) {
            const node = rec;

            if ((node.extensions as Record<string, { id?: string }> | undefined)?.['primeuiSymbol']?.id !== activitySymbolId(data)) here('/kind', 'The symbol does not match the node.');

            if (data.kind === 'pin') {
                const owned = graph.nodes.get(data.ownerActionId);

                if (!owned || !activityHasPins(owned.data)) {
                    here('/ownerActionId', 'A pin belongs to an action, a send, an accept or a structured node.');
                } else {
                    if (!owned.data.pins.includes(node.id)) here('/ownerActionId', 'The owner does not list this pin.');

                    if (node.parentId !== data.ownerActionId || node.attachment?.nodeId !== data.ownerActionId) here('/ownerActionId', 'A pin is attached to its owner.');

                    if (data.scopeId !== owned.data.scopeId) here('/scopeId', 'A pin sits in the scope of its owner.');

                    if (owned.data.kind === 'sendSignal' && data.direction !== 'input') here('/direction', 'A send action has input pins only.');

                    if (owned.data.kind === 'acceptEvent' && data.direction !== 'output') here('/direction', 'An accept action owns one result output pin.');

                    if ((owned.data.kind === 'structured') !== (data.innerPortId !== undefined)) here('/innerPortId', 'Only a structured owner has an inner port.');
                }

                if (!jsonEqual(node.ports, activityPinPorts(data))) here('/portId', 'The ports of the node do not match the pin.');

                if (node.bounds.width !== ACTIVITY_PIN_SIZE || node.bounds.height !== ACTIVITY_PIN_SIZE) here('/ownerActionId', 'A pin is a 16-unit square.');
            } else if (node.ports.length) {
                here('/kind', 'Only pins have ports.');
            }

            if (activityHasPins(data)) {
                const listed = new Set(data.pins);

                for (const id of data.pins) {
                    const pin = graph.nodes.get(id);

                    if (!pin || pin.data.kind !== 'pin' || pin.data.ownerActionId !== node.id) here('/pins', 'Every listed pin must be a pin node owned by this node.');
                }

                for (const entry of graph.nodes.values()) if (entry.data.kind === 'pin' && entry.data.ownerActionId === node.id && !listed.has(entry.record.id)) here('/pins', 'A pin owned by this node is missing from its ordered pins.');

                if (data.kind === 'acceptEvent') {
                    if (data.pins.length !== (data.trigger.kind === 'change' ? 0 : 1)) here('/pins', data.trigger.kind === 'change' ? 'A change trigger has no result pin.' : 'A signal or time trigger owns exactly one result pin.');
                }

                for (const direction of ['input', 'output'] as const) {
                    const count = data.pins.filter((id) => graph.nodes.get(id)?.data.kind === 'pin' && (graph.nodes.get(id)!.data as { direction: string }).direction === direction).length;

                    if (count && node.bounds.height / (count + 1) < ANCHOR_GAP) here('/pins', 'The pins of one side need at least 18 units between anchors and corners; enlarge the owner.');
                }
            }

            if (data.kind === 'partition') {
                const id = node.id;

                for (const member of data.members) {
                    const found = graph.nodes.get(member) ?? graph.relations.get(member);

                    if (member === id || !found || found.record.pageId !== node.pageId) here('/members', 'Every member must be another record of the same Activity.');
                }

                if (data.parentPartitionId !== undefined) {
                    let current: string | undefined = data.parentPartitionId;
                    const seen = new Set([id]);

                    while (current !== undefined) {
                        const next = graph.nodes.get(current);

                        if (!next || next.data.kind !== 'partition' || seen.has(current)) {
                            here('/parentPartitionId', 'The parent must be another partition without a cycle.');

                            break;
                        }

                        seen.add(current);
                        current = next.data.parentPartitionId;
                    }
                }
            }
        }
    }

    return out;
}

/** The flow, event, partition, handler and annotation rules of the profile. */
export function validateActivityProfiles(model: Model): DiagramDiagnostic[] {
    const out: DiagramDiagnostic[] = [];
    const graph = activityGraph(model);
    const flows = [...graph.relations.values()].filter((r) => r.data.kind === 'controlFlow' || r.data.kind === 'objectFlow');
    const bodies = new Set([...graph.relations.values()].flatMap((r) => (r.data.kind === 'exceptionHandler' ? [r.data.handlerBodyId] : [])));
    const at = (index: number, path: string, message: string) => out.push(notationDiagnostic(`/connectors/${index}${path}`, message));

    for (const entry of graph.relations.values()) {
        const { record, data, index } = entry;
        const source = record.source;
        const target = record.target;

        if (source.kind !== 'node' || target.kind !== 'node') {
            at(index, '/source', 'A relation connects two nodes.');

            continue;
        }

        const from = graph.nodes.get(source.nodeId);
        const to = graph.nodes.get(target.nodeId);

        if (!from || !to) {
            at(index, '/source', 'A relation connects Activity nodes.');

            continue;
        }

        if (data.kind === 'annotation') {
            if (from.data.kind !== 'note') at(index, '/source', 'An annotation starts at a note.');

            if (to.data.kind === 'partition' || to.data.kind === 'note') at(index, '/target', 'An annotation cannot aim at a partition or a note.');

            continue;
        }

        if (data.kind === 'exceptionHandler') {
            const protectedNode = graph.nodes.get(data.protectedNodeId);
            const body = graph.nodes.get(data.handlerBodyId);
            const input = graph.nodes.get(data.exceptionInputId);

            if (source.nodeId !== data.protectedNodeId || target.nodeId !== data.exceptionInputId || target.portId !== (input?.data.kind === 'pin' ? input.data.portId : undefined))
                at(index, '/target', 'A handler runs from the protected node to the exception input pin.');

            if (!protectedNode || !activityHasPins(protectedNode.data) || !body || !activityHasPins(body.data) || protectedNode === body) at(index, '/handlerBodyId', 'A handler relates two different actions.');

            if (!input || input.data.kind !== 'pin' || input.data.ownerActionId !== data.handlerBodyId || input.data.direction !== 'input' || input.data.datatype !== undefined || input.data.state !== undefined)
                at(index, '/exceptionInputId', 'The exception input is an untyped input pin of the handler body.');

            if (protectedNode && body && protectedNode.data.scopeId !== body.data.scopeId) at(index, '/scopeId', 'A handler and its protected node share a scope.');

            continue;
        }

        const kind = data.kind;
        const ends = [
            { name: 'source' as const, end: source, entry: from },
            { name: 'target' as const, end: target, entry: to }
        ];

        for (const { name, end, entry: node } of ends) {
            const nodeData = node.data;

            if (nodeData.kind === 'partition' || nodeData.kind === 'note') {
                at(index, `/${name}`, 'A flow cannot end on a partition or a note.');

                continue;
            }

            if (activityEndpointScope(graph, end.nodeId, end.portId) !== data.scopeId) at(index, `/${name}`, 'A flow connects nodes of its own scope.');

            if (nodeData.kind === 'pin') {
                if (kind !== 'objectFlow') at(index, `/${name}`, 'A pin takes an object flow.');

                const outputs = activityEndpointOutputs(graph, end.nodeId, end.portId);
                const known = end.portId === nodeData.portId || (nodeData.innerPortId !== undefined && end.portId === nodeData.innerPortId);

                if (!known) at(index, `/${name}/portId`, 'A flow ends on a pin through one of its ports.');
                else if (outputs !== (name === 'source')) at(index, `/${name}`, name === 'source' ? 'A flow leaves an output pin.' : 'A flow enters an input pin.');
            } else if (activityHasPins(nodeData) && kind !== 'controlFlow') {
                at(index, `/${name}`, 'An object flow reaches an action through its pins.');
            } else if (nodeData.kind === 'object' && kind !== 'objectFlow') {
                at(index, `/${name}`, 'An object node takes an object flow.');
            } else if (nodeData.kind === 'initial' && (name === 'target' || kind !== 'controlFlow')) {
                at(index, `/${name}`, 'An initial node only starts a control flow.');
            } else if ((nodeData.kind === 'activityFinal' || nodeData.kind === 'flowFinal') && name === 'source') {
                at(index, `/${name}`, 'A final node has no outgoing flow.');
            }
        }

        if (kind === 'controlFlow' && bodies.has(target.nodeId)) at(index, '/target', 'A handler body starts from its exception; no ordinary control flow enters it.');

        if (data.guard !== undefined && data.guard.trim().toLowerCase() === 'else' && data.guard.trim() !== 'else') at(index, '/guard', 'The reserved guard is exactly "else".');

        if (data.guard?.trim() === 'else' && from.data.kind !== 'decision') at(index, '/guard', 'Only a decision has an else branch.');

        if (data.decisionInput && (kind !== 'objectFlow' || to.data.kind !== 'decision')) at(index, '/decisionInput', 'A decision input is an object flow into a decision.');
    }

    // Aggregates per control node.
    for (const entry of graph.nodes.values()) {
        const { data, record, index } = entry;
        const incoming = flows.filter((f) => f.record.target.kind === 'node' && f.record.target.nodeId === record.id).map((f) => f.data as { kind: string; guard?: string; decisionInput?: true });
        const outgoing = flows.filter((f) => f.record.source.kind === 'node' && f.record.source.nodeId === record.id).map((f) => f.data as { kind: string; guard?: string; decisionInput?: true });
        const same = (list: { kind: string }[]) => list.every((f) => f.kind === list[0].kind);
        const bad = (message: string) => out.push(notationDiagnostic(`/nodes/${index}`, message));

        if (data.kind === 'initial' && incoming.length) bad('An initial node has no incoming flow.');

        if ((data.kind === 'activityFinal' || data.kind === 'flowFinal') && outgoing.length) bad('A final node has no outgoing flow.');

        if (data.kind === 'decision') {
            const primary = incoming.filter((f) => !f.decisionInput);

            if (primary.length > 1) bad('A decision has one primary incoming flow.');

            if (incoming.filter((f) => f.decisionInput).length > 1) bad('A decision has at most one decision input.');

            if (!same(outgoing) || (primary[0] && outgoing[0] && primary[0].kind !== outgoing[0].kind)) bad('The outgoing flows of a decision match its incoming kind.');

            if (outgoing.filter((f) => f.guard?.trim() === 'else').length > 1) bad('A decision has at most one else branch.');
        }

        if (data.kind === 'merge' && (outgoing.length > 1 || !same([...incoming, ...outgoing]))) bad('A merge has one outgoing flow and all its flows agree in kind.');

        if (data.kind === 'fork' && (incoming.length > 1 || !same([...incoming, ...outgoing]))) bad('A fork has one incoming flow and outgoing flows of its kind.');

        if (data.kind === 'join') {
            const wanted = incoming.some((f) => f.kind === 'objectFlow') ? 'objectFlow' : 'controlFlow';

            if (outgoing.length > 1 || outgoing.some((f) => f.kind !== wanted)) bad('A join has one outgoing flow: an object flow when any incoming flow is one.');
        }
    }

    return out;
}

/** Completeness warnings: valid but unfinished authoring, kept apart from errors. */
export function diagramActivityWarnings(model: Model): { id: string; message: string }[] {
    const graph: ActivityGraph = activityGraph(model);
    const flows = [...graph.relations.values()].filter((r) => r.data.kind === 'controlFlow' || r.data.kind === 'objectFlow');
    const out: { id: string; message: string }[] = [];

    for (const { data, record } of graph.nodes.values()) {
        const incoming = flows.filter((f) => f.record.target.kind === 'node' && f.record.target.nodeId === record.id).length;
        const outgoing = flows.filter((f) => f.record.source.kind === 'node' && f.record.source.nodeId === record.id).length;
        const warn = (message: string) => out.push({ id: record.id, message });

        if ((data.kind === 'action' || data.kind === 'object' || data.kind === 'pin') && !data.name.trim()) warn(`The ${data.kind} has no name.`);

        switch (data.kind) {
            case 'initial':
                if (!outgoing) warn('The initial node has no outgoing flow.');

                break;

            case 'activityFinal':
            case 'flowFinal':
                if (!incoming) warn('The final node has no incoming flow.');

                break;

            case 'decision':
                if (!incoming) warn('The decision has no incoming flow.');

                if (outgoing < 2) warn('The decision needs at least two outgoing flows.');

                break;

            case 'fork':
                if (!incoming) warn('The fork has no incoming flow.');

                if (outgoing < 2) warn('The fork needs at least two outgoing flows.');

                break;

            case 'merge':
            case 'join':
                if (incoming < 2) warn(`The ${data.kind} needs at least two incoming flows.`);

                if (!outgoing) warn(`The ${data.kind} has no outgoing flow.`);

                break;

            default:
                break;
        }
    }

    return out;
}
