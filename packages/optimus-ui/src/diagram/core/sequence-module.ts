/**
 * The installable Sequence notation module (validation and semantic copy/paste), the capture of a self-contained fragment and the node
 * factory.
 *
 * @module diagram/core/sequence-module
 */
import type { DiagramClipboardFragment, DiagramModel, DiagramNodeRecord, DiagramNotationEnvelope, DiagramNotationModule, DiagramReadonly, DiagramSequenceNode } from '@openng/optimus-ui/types/diagram';
import { cloneNotationData, notationEnvelopeOf, ownsNotation } from './notation-support';
import { readDiagramSequence, SEQUENCE_MODULE_ID, sequenceEnvelope } from './sequence-model';
import { projectDiagramSequence, sequenceStructure } from './sequence-structure';
import { diagramSequenceWarnings, validateDiagramSequence } from './sequence-validate';

const ID_KEYS = ['interactionId', 'scopeId', 'lifelineId', 'participantId', 'portId', 'messageId', 'executionId', 'startId', 'finishId', 'fragmentId', 'sendId', 'receiveId', 'replyTo'];
const ID_LISTS = ['occurrences', 'covered', 'operands'];

/** A Sequence node of kind `data` as a portable record. The geometry is only a start: the editor projects the canonical one. */
export function createDiagramSequenceNode(id: string, pageId: string, layerId: string, data: DiagramSequenceNode, bounds: DiagramNodeRecord['bounds']): DiagramNodeRecord {
    return {
        id,
        pageId,
        layerId,
        type: `sequence-${data.kind}`,
        bounds: { ...bounds },
        rotation: 0,
        ports: [],
        labels: [],
        extensions: { primeuiNotation: sequenceEnvelope(data) as never }
    };
}

/** The module that validates Sequence records and keeps their identities consistent when they are pasted. */
export function createDiagramSequenceModule(): DiagramNotationModule {
    return {
        id: SEQUENCE_MODULE_ID,
        validate: (model) => validateDiagramSequence(model),
        remap(envelope, context) {
            const data = cloneNotationData(envelope.data) as Record<string, unknown>;
            const map = (value: unknown) => (typeof value === 'string' ? (context.ids.get(value) ?? value) : value);

            for (const key of ID_KEYS) if (key in data) data[key] = map(data[key]);

            for (const key of ID_LISTS) if (Array.isArray(data[key])) data[key] = (data[key] as unknown[]).map(map);

            // Positions are drawing coordinates: they travel with the translation of the paste.
            if (typeof data['position'] === 'number' && context.collection === 'nodes') data['position'] += context.target.offset?.y ?? 24;

            return { module: envelope.module, version: envelope.version, data: data as DiagramNotationEnvelope['data'] };
        },
        preparePaste(context) {
            const sequence = context.source.nodes.some((n) => ownsNotation(n, SEQUENCE_MODULE_ID)) || context.source.connectors.some((c) => ownsNotation(c, SEQUENCE_MODULE_ID));
            const page = context.model.pages.find((p) => p.id === context.target.pageId);

            if (!sequence || !page || (page.extensions && notationEnvelopeOf(page as never)?.module === SEQUENCE_MODULE_ID)) return {};

            return { page: { id: page.id, notation: sequenceEnvelope({ kind: 'page' }) as unknown as DiagramNotationEnvelope } };
        }
    };
}

/**
 * Captures a self-contained combined fragment as a new independent Interaction: the covered participants and lifelines, the fragment and
 * everything its operands own. It reads the source only, consults no destination, and throws when a reply, call or execution depends on
 * something outside the captured contents.
 */
export function captureDiagramSequenceFragment(model: DiagramReadonly<DiagramModel>, fragmentId: string): DiagramClipboardFragment {
    const s = sequenceStructure(model);
    const fragment = s.fragments.get(fragmentId);

    if (!fragment) throw new Error(`The fragment "${fragmentId}" does not exist.`);

    const interaction = s.interactions.get(fragment.data.interactionId)!;
    const scopes = new Set<string>();
    const fragments = new Set<string>();
    const collect = (id: string) => {
        fragments.add(id);

        for (const o of s.fragments.get(id)!.data.operands) {
            scopes.add(o);

            for (const [fid, f] of s.fragments) if (f.data.scopeId === o) collect(fid);
        }
    };

    collect(fragmentId);

    const inside = (scopeId: string) => scopes.has(scopeId);
    const messages = [...s.messages.values()].filter((m) => inside(m.data.scopeId));
    const occurrences = [...s.occurrences.values()].filter((o) => inside(o.data.scopeId));
    const boundaries = [...s.executionOccurrences.values()].filter((o) => inside(o.data.scopeId));
    const executions = [...s.executions.values()].filter((e) => inside(e.data.scopeId));
    const messageIds = new Set(messages.map((m) => m.id));
    const occurrenceIds = new Set([...occurrences, ...boundaries].map((o) => o.id));

    for (const m of messages) {
        if (m.data.replyTo && !messageIds.has(m.data.replyTo)) throw new Error(`The reply "${m.id}" depends on the call "${m.data.replyTo}" outside the captured fragment. Capture the whole Interaction or repair the reference first.`);
    }

    for (const e of s.executions.values()) {
        const owns = inside(e.data.scopeId);
        const touches = occurrenceIds.has(e.data.startId) || occurrenceIds.has(e.data.finishId);

        if (owns && (!occurrenceIds.has(e.data.startId) || !occurrenceIds.has(e.data.finishId))) throw new Error(`The execution "${e.id}" depends on an occurrence outside the captured fragment.`);

        if (!owns && touches) throw new Error(`The execution "${e.id}" outside the fragment depends on a captured occurrence.`);
    }

    const covered = new Set(fragment.data.covered);
    const lifelines = [...s.lifelines.values()].filter((l) => covered.has(l.id));
    const participants = lifelines.map((l) => s.participants.get(l.data.participantId)!).filter(Boolean);
    const columns = participants.map((p) => p.record.bounds.x + p.record.bounds.width / 2 - 90);
    const source = projectDiagramSequence(model);
    const geometry = new Map(source.nodes.map((n) => [n.id, n]));
    const bottom = Math.max(...[...fragments].map((id) => geometry.get(id)!.bounds.y + geometry.get(id)!.bounds.height));
    const frame = interaction.record.bounds;
    const left = Math.min(...columns) - 20;
    const id = `${fragmentId}:capture`;
    const own = { interactionId: id, scopeId: id };
    const nodes: DiagramNodeRecord[] = [];
    const keep = new Set<string>([...participants.map((p) => p.id), ...lifelines.map((l) => l.id), ...fragments, ...scopes, ...occurrenceIds, ...executions.map((e) => e.id)]);
    const document: DiagramModel = {
        schemaVersion: 1,
        id: `${fragmentId}-capture`,
        pages: model.pages.filter((p) => p.id === interaction.record.pageId).map((p) => cloneNotationData(p) as DiagramModel['pages'][number]),
        layers: model.layers.filter((l) => l.id === interaction.record.layerId).map((l) => cloneNotationData(l) as DiagramModel['layers'][number]),
        nodes,
        connectors: []
    };

    nodes.push({
        ...createDiagramSequenceNode(
            id,
            interaction.record.pageId,
            interaction.record.layerId,
            { kind: 'interaction', name: fragment.data.name || fragment.data.operator },
            { x: left, y: frame.y, width: Math.max(240, Math.max(...columns) + 180 + 20 - left), height: Math.max(220, bottom + 60 - frame.y) }
        )
    });

    for (const node of model.nodes) {
        if (!keep.has(node.id)) continue;

        const copy = cloneNotationData(node) as DiagramNodeRecord;
        const data = (copy.extensions as any).primeuiNotation.data as Record<string, unknown>;

        data['interactionId'] = id;

        if (data['scopeId'] !== undefined && !scopes.has(data['scopeId'] as string)) data['scopeId'] = id;

        if (data['kind'] === 'fragment' && fragmentId !== node.id && !fragments.has(node.id)) continue;

        if (data['kind'] === 'lifeline') data['occurrences'] = (data['occurrences'] as string[]).filter((o) => occurrenceIds.has(o));

        nodes.push(copy);
    }

    for (const m of messages) {
        const copy = cloneNotationData(m.record) as DiagramModel['connectors'][number];

        (copy.extensions as any).primeuiNotation.data.interactionId = id;
        document.connectors.push(copy);
    }

    const projected = projectDiagramSequence(document);
    const problems = validateDiagramSequence(projected);

    if (problems.length) throw new Error(`The fragment cannot be captured as an Interaction: ${problems[0]!.message}`);

    void own;

    return { format: 'primeui.diagram.fragment', version: 1, document: projected, selectedIds: [id] };
}

export { diagramSequenceWarnings, readDiagramSequence };
