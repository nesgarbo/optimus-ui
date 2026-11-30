/**
 * The Activity notation module: semantic validation, cut cleanup and the clipboard preparation and remapping of ownership and relation
 * identities. Hooks are pure and synchronous; nothing here touches a store.
 *
 * @module diagram/core/activity-module
 */
import type { DiagramJsonValue, DiagramModel, DiagramNotationEnvelope, DiagramNotationModule, DiagramNotationPasteContext, DiagramNotationPastePreparation, DiagramNotationRemapContext, DiagramReadonly } from '@openng/optimus-ui/types/diagram';
import { ACTIVITY_MODULE_ID, ACTIVITY_VERSION, activityEnvelope, activityGraph, activityHasPins, isActivityRelation, type ActivityGraph } from './activity-model';
import { validateActivityProfiles, validateDiagramActivity } from './activity-validate';
import { isRecordObject, notationEnvelopeOf } from './notation-support';
import { planDiagramRemoval } from './references';

type Model = DiagramReadonly<DiagramModel>;
type Prepared = { activityId: string; scopeId: string };

/** The envelopes of the partitions that lose members when `ids` are cut. */
function prepareCut(model: Model, ids: readonly string[]): { id: string; notation: DiagramNotationEnvelope }[] {
    const plan = planDiagramRemoval(model, ids);
    const removed = new Set([...plan.nodeIds, ...plan.connectorIds]);
    const graph = activityGraph(model);
    const out: { id: string; notation: DiagramNotationEnvelope }[] = [];

    for (const { data, record } of graph.nodes.values()) {
        if (data.kind !== 'partition' || removed.has(record.id)) continue;

        const members = data.members.filter((m) => !removed.has(m));

        if (members.length !== data.members.length) out.push({ id: record.id, notation: activityEnvelope({ ...data, members }) as unknown as DiagramNotationEnvelope });
    }

    return out;
}

function preparePaste(context: DiagramNotationPasteContext): DiagramNotationPastePreparation {
    const mapped = new Map(context.ids);
    const source: ActivityGraph = activityGraph(context.source);
    const destination = activityGraph(context.model);
    const pageId = context.target.pageId;

    if (!destination.pages.has(pageId)) throw new Error('The destination page is not an Activity.');

    const parent = context.target.parentId === undefined ? undefined : destination.nodes.get(context.target.parentId);

    if (context.target.parentId !== undefined && parent?.data.kind !== 'structured') throw new Error('Activity content can only be pasted into the Activity or a structured activity node.');

    const need = (id: string, what: string) => {
        if (!mapped.has(id)) throw new Error(`The copy is missing ${what}; repair the selection first.`);
    };

    for (const { data, record } of source.nodes.values()) {
        if (!mapped.has(record.id)) continue;

        if (data.kind === 'pin') need(data.ownerActionId, 'the owner of a pin');

        if (activityHasPins(data)) for (const pin of data.pins) need(pin, 'a pin of an action');

        if (data.scopeId !== data.activityId) need(data.scopeId, 'the structured scope of a node');

        if (data.kind === 'partition' && data.parentPartitionId !== undefined && !mapped.has(data.parentPartitionId)) throw new Error('The copy is missing the parent partition.');
    }

    for (const { data } of source.relations.values()) {
        if (data.kind === 'exceptionHandler') {
            need(data.protectedNodeId, 'the protected node of a handler');
            need(data.handlerBodyId, 'the handler body');
            need(data.exceptionInputId, 'the exception input of a handler');
        }
    }

    const prepared: Prepared = { activityId: pageId, scopeId: parent ? parent.record.id : pageId };

    return { data: prepared as unknown as DiagramJsonValue };
}

function remap(envelope: DiagramReadonly<DiagramNotationEnvelope>, context: DiagramNotationRemapContext): DiagramNotationEnvelope {
    const prep = context.preparation as unknown as Prepared | undefined;

    if (!prep || envelope.version !== ACTIVITY_VERSION || !isRecordObject(envelope.data)) return envelope as DiagramNotationEnvelope;

    const data = JSON.parse(JSON.stringify(envelope.data)) as Record<string, unknown>;
    const map = (id: unknown): string | undefined => (typeof id === 'string' ? context.ids.get(id) : undefined);

    if (data['kind'] === 'activity') return envelope as DiagramNotationEnvelope;

    const oldActivity = data['activityId'];
    const oldScope = data['scopeId'];

    data['activityId'] = prep.activityId;
    data['scopeId'] = oldScope === oldActivity ? prep.scopeId : (map(oldScope) ?? prep.scopeId);

    for (const key of ['ownerActionId', 'portId', 'innerPortId', 'protectedNodeId', 'handlerBodyId', 'exceptionInputId', 'parentPartitionId'] as const) if (typeof data[key] === 'string') data[key] = map(data[key]) ?? data[key];

    if (Array.isArray(data['pins'])) data['pins'] = (data['pins'] as unknown[]).map((id) => map(id) ?? id);

    if (Array.isArray(data['members'])) data['members'] = (data['members'] as unknown[]).flatMap((id) => (map(id) ? [map(id)] : []));

    return { ...(envelope as DiagramNotationEnvelope), data: data as unknown as DiagramNotationEnvelope['data'] };
}

/** The Activity notation module. Install it with `createDiagramStore(model, { notationModules: [createDiagramActivityModule()] })`. */
export function createDiagramActivityModule(): DiagramNotationModule {
    return {
        id: ACTIVITY_MODULE_ID,
        validate: (model) => [...validateDiagramActivity(model), ...validateActivityProfiles(model)],
        prepareCut,
        preparePaste,
        remap
    };
}

export { isActivityRelation, notationEnvelopeOf };
