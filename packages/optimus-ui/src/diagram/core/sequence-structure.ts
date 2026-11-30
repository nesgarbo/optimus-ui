/**
 * The explicit structure of a Sequence model (who owns what, scope ancestry, fragment layout) and the canonical geometry projected from it.
 * Nothing here infers or allocates a semantic identity: a missing reference stays missing and is reported by the validator.
 *
 * @module diagram/core/sequence-structure
 */
import type { DiagramBounds, DiagramConnectorRecord, DiagramLabelRecord, DiagramModel, DiagramNodeRecord, DiagramPortRecord, DiagramReadonly, DiagramSequenceData, DiagramSequenceMessage, DiagramSequenceNode } from '@openng/optimus-ui/types/diagram';
import { cloneNotationData } from './notation-support';
import { readDiagramSequence, sequenceEnvelope, sequenceMessageAppearance, sequenceMessageText } from './sequence-model';

/** Layout constants, in drawing units. */
export const SEQUENCE_LAYOUT = Object.freeze({
    headerOffset: 50,
    column: 180,
    objectWidth: 140,
    objectHeight: 56,
    actorWidth: 140,
    actorHeight: 66,
    lifelineWidth: 12,
    lifelineMargin: 50,
    marker: 8,
    destruction: 24,
    executionWidth: 12,
    executionStep: 8,
    inset: 14,
    tabWidth: 52
});

type Rec<T> = { id: string; record: DiagramReadonly<T>; data: DiagramReadonly<DiagramSequenceNode> };
type Kinded<K extends DiagramSequenceNode['kind']> = Rec<DiagramNodeRecord> & { data: Extract<DiagramSequenceNode, { kind: K }> };

/** The scope an owned record lives in: the Interaction itself or one operand of a fragment. */
export interface SequenceScope {
    id: string;
    interactionId: string;
    /** The fragment of an operand scope. */
    fragmentId?: string;
    /** The scope the fragment of an operand sits in. */
    parent?: string;
}

export interface SequenceStructure {
    interactions: Map<string, Kinded<'interaction'>>;
    participants: Map<string, Kinded<'participant'>>;
    lifelines: Map<string, Kinded<'lifeline'>>;
    occurrences: Map<string, Kinded<'occurrence'>>;
    executionOccurrences: Map<string, Kinded<'executionOccurrence'>>;
    executions: Map<string, Kinded<'execution'>>;
    fragments: Map<string, Kinded<'fragment'>>;
    operands: Map<string, Kinded<'operand'>>;
    messages: Map<string, { id: string; record: DiagramReadonly<DiagramConnectorRecord>; data: DiagramReadonly<DiagramSequenceMessage> }>;
    scopes: Map<string, SequenceScope>;
}

/** Reads every Sequence record of a model into maps by kind, and resolves the scopes that exist. */
export function sequenceStructure(doc: DiagramReadonly<DiagramModel>): SequenceStructure {
    const s: SequenceStructure = {
        interactions: new Map(),
        participants: new Map(),
        lifelines: new Map(),
        occurrences: new Map(),
        executionOccurrences: new Map(),
        executions: new Map(),
        fragments: new Map(),
        operands: new Map(),
        messages: new Map(),
        scopes: new Map()
    };
    const maps: Record<string, Map<string, any>> = {
        interaction: s.interactions,
        participant: s.participants,
        lifeline: s.lifelines,
        occurrence: s.occurrences,
        executionOccurrence: s.executionOccurrences,
        execution: s.executions,
        fragment: s.fragments,
        operand: s.operands
    };

    for (const record of doc.nodes) {
        const data = readDiagramSequence(record) as DiagramReadonly<DiagramSequenceData> | undefined;

        if (data && data.kind !== 'page' && data.kind !== 'message') maps[data.kind]?.set(record.id, { id: record.id, record, data });
    }

    for (const record of doc.connectors) {
        const data = readDiagramSequence(record);

        if (data?.kind === 'message') s.messages.set(record.id, { id: record.id, record, data });
    }

    for (const [id] of s.interactions) s.scopes.set(id, { id, interactionId: id });

    for (const [id, operand] of s.operands) {
        const fragment = s.fragments.get(operand.data.fragmentId);

        s.scopes.set(id, { id, interactionId: operand.data.interactionId, fragmentId: operand.data.fragmentId, ...(fragment ? { parent: fragment.data.scopeId } : {}) });
    }

    return s;
}

/** The scope itself, then each enclosing scope up to the Interaction. A scope that is not part of the model yields the part that resolves. */
export function sequenceScopeAncestors(doc: DiagramReadonly<DiagramModel>, scopeId: string): string[] {
    return scopeChain(sequenceStructure(doc), scopeId);
}

export function scopeChain(s: SequenceStructure, scopeId: string): string[] {
    const out: string[] = [];
    let current: string | undefined = scopeId;

    while (current !== undefined && !out.includes(current)) {
        const scope = s.scopes.get(current);

        if (!scope) break;

        out.push(current);
        current = scope.parent;
    }

    return out;
}

const round = (n: number) => Math.round(n * 1000) / 1000;

export interface ParticipantGeometry {
    columnX: number;
    centerX: number;
    header: DiagramBounds;
    lifeline: DiagramBounds;
    created: boolean;
    destroyedAt?: number;
}

function sizeOf(profile: 'object' | 'actor') {
    return profile === 'actor' ? { width: SEQUENCE_LAYOUT.actorWidth, height: SEQUENCE_LAYOUT.actorHeight } : { width: SEQUENCE_LAYOUT.objectWidth, height: SEQUENCE_LAYOUT.objectHeight };
}

/** The geometry of every participant column: header, lifeline, and whether a create/delete message shapes them. */
export function participantGeometry(s: SequenceStructure): Map<string, ParticipantGeometry> {
    const out = new Map<string, ParticipantGeometry>();

    for (const [id, participant] of s.participants) {
        const interaction = s.interactions.get(participant.data.interactionId);
        const lifeline = s.lifelines.get(participant.data.lifelineId);

        if (!interaction) continue;

        const size = sizeOf(participant.data.profile);
        const header = participant.record.bounds;
        const columnX = header.x + header.width / 2 - SEQUENCE_LAYOUT.column / 2;
        const centerX = columnX + SEQUENCE_LAYOUT.column / 2;
        const frame = interaction.record.bounds;
        let created = false;
        let top = frame.y + SEQUENCE_LAYOUT.headerOffset;
        let bottom = frame.y + frame.height - SEQUENCE_LAYOUT.lifelineMargin;
        let destroyedAt: number | undefined;

        for (const occurrence of s.occurrences.values()) {
            if (occurrence.data.lifelineId !== lifeline?.id || occurrence.data.role !== 'receive') continue;

            const sort = s.messages.get(occurrence.data.messageId)?.data.sort;

            if (sort === 'create') {
                created = true;
                top = occurrence.data.position - size.height / 2;
            } else if (sort === 'delete') {
                destroyedAt = occurrence.data.position;
                bottom = occurrence.data.position;
            }
        }

        const headerBounds = { x: round(centerX - size.width / 2), y: round(top), width: size.width, height: size.height };
        const lifeTop = headerBounds.y + headerBounds.height;

        out.set(id, {
            columnX,
            centerX,
            header: headerBounds,
            lifeline: { x: round(centerX - SEQUENCE_LAYOUT.lifelineWidth / 2), y: round(lifeTop), width: SEQUENCE_LAYOUT.lifelineWidth, height: round(Math.max(20, bottom - lifeTop)) },
            created,
            ...(destroyedAt !== undefined ? { destroyedAt } : {})
        });
    }

    return out;
}

export interface FragmentGeometry {
    fragment: DiagramBounds;
    operands: Map<string, DiagramBounds>;
    depth: number;
}

/** The drawing rectangle of every fragment and operand, from the coverage, position and operand heights. */
export function fragmentGeometry(s: SequenceStructure, participants: Map<string, ParticipantGeometry>): Map<string, FragmentGeometry> {
    const out = new Map<string, FragmentGeometry>();
    const depthOf = (id: string): number => {
        let depth = 0;
        let current = s.fragments.get(id);

        for (let guard = 0; current && guard < 64; guard++) {
            const scope = s.scopes.get(current.data.scopeId);

            if (!scope?.fragmentId) break;

            depth++;
            current = s.fragments.get(scope.fragmentId);
        }

        return depth;
    };

    for (const [id, fragment] of s.fragments) {
        const columns = fragment.data.covered
            .map((lifelineId) => s.lifelines.get(lifelineId))
            .map((l) => (l ? participants.get(l.data.participantId) : undefined))
            .filter((p): p is ParticipantGeometry => !!p);

        if (!columns.length) continue;

        const depth = depthOf(id);
        const left = Math.min(...columns.map((c) => c.columnX)) + depth * SEQUENCE_LAYOUT.inset;
        const right = Math.max(...columns.map((c) => c.columnX + SEQUENCE_LAYOUT.column)) - depth * SEQUENCE_LAYOUT.inset;
        const operands = new Map<string, DiagramBounds>();
        let y = fragment.data.position;

        for (const operandId of fragment.data.operands) {
            const operand = s.operands.get(operandId);

            if (!operand) continue;

            operands.set(operandId, { x: round(left), y: round(y), width: round(Math.max(40, right - left)), height: operand.data.height });
            y += operand.data.height;
        }

        out.set(id, { fragment: { x: round(left), y: round(fragment.data.position), width: round(Math.max(40, right - left)), height: round(y - fragment.data.position) }, operands, depth });
    }

    return out;
}

const port = (id: string): DiagramPortRecord => ({ id, position: { x: 0.5, y: 0.5 }, mode: 'dynamic', direction: 'both' });

const label = (id: string, text: string, x: number, y: number, extra: Partial<DiagramLabelRecord> = {}): DiagramLabelRecord => ({ id, text, position: { x, y }, align: 'start', verticalAlign: 'top', font: { size: 12 }, ...extra });

const SYMBOL = (kind: string, config?: Record<string, string>) => ({ id: `sequence.${kind}`, ...(config ? { config } : {}) });

/** The text of a participant header: `name : type`, with whichever part exists. */
export function sequenceParticipantText(data: { name: string; typeName: string }): string {
    return data.typeName ? (data.name ? `${data.name} : ${data.typeName}` : `: ${data.typeName}`) : data.name;
}

function loopText(data: DiagramReadonly<Extract<DiagramSequenceNode, { kind: 'fragment' }>>): string {
    const bounds = data.loop ? `(${data.loop.min},${data.loop.max === 'unbounded' ? '*' : data.loop.max})` : '';

    return [data.name, bounds].filter(Boolean).join(' ');
}

/**
 * Canonical portable records: the bounds, ports, labels, markers and symbol references derived from the semantic data. Record order, IDs,
 * parentage, pages, layers and everything that is not a Sequence record are kept exactly. The input is not modified.
 */
export function projectDiagramSequence(model: DiagramReadonly<DiagramModel>): DiagramModel {
    const out = cloneNotationData(model) as DiagramModel;
    const s = sequenceStructure(out);
    const participants = participantGeometry(s);
    const fragments = fragmentGeometry(s, participants);
    const positionOf = (id: string): number | undefined => s.occurrences.get(id)?.data.position ?? s.executionOccurrences.get(id)?.data.position;
    const lifeX = (lifelineId: string): number | undefined => {
        const l = s.lifelines.get(lifelineId);

        return l ? participants.get(l.data.participantId)?.centerX : undefined;
    };

    const apply = (node: DiagramNodeRecord, kind: string, type: string, bounds: DiagramBounds, labels: DiagramLabelRecord[], ports: DiagramPortRecord[], frame = false, config?: Record<string, string>) => {
        // IDs a paste allocated stay: a label or port is identified by its place on the node, not by a derived name.
        labels = labels.map((l, i) => (node.labels[i] ? { ...l, id: node.labels[i]!.id } : l));
        ports = ports.map((p, i) => (node.ports[i] && kind !== 'occurrence' ? { ...p, id: node.ports[i]!.id } : p));
        node.type = type;
        node.bounds = { x: round(bounds.x), y: round(bounds.y), width: round(bounds.width), height: round(bounds.height) };
        node.rotation = 0;
        node.ports = ports;
        node.labels = labels;

        if (frame) node.frame = true;
        else delete node.frame;

        node.extensions = { ...(node.extensions ?? {}), primeuiSymbol: SYMBOL(kind, config) as never };
    };

    for (const node of out.nodes) {
        const data = readDiagramSequence(node);

        if (!data || data.kind === 'page' || data.kind === 'message') continue;

        const id = node.id;

        switch (data.kind) {
            case 'interaction':
                apply(node, 'interaction', 'sequence-interaction', node.bounds, [label(`${id}:title`, data.name ? `sd ${data.name}` : 'sd', 8, 4)], [], true);
                break;
            case 'participant': {
                const geometry = participants.get(id);

                if (!geometry) break;

                const text = sequenceParticipantText(data);
                const labels =
                    data.profile === 'actor'
                        ? [label(`${id}:title`, text, geometry.header.width / 2, geometry.header.height - 2, { align: 'center', verticalAlign: 'bottom' })]
                        : [label(`${id}:title`, text, 0, 0, { layout: 'centered-inside', align: 'center' })];

                apply(node, data.profile, `sequence-${data.profile}`, geometry.header, text ? labels : [], []);
                break;
            }
            case 'lifeline': {
                const geometry = participants.get(data.participantId);

                if (geometry) apply(node, 'lifeline', 'sequence-lifeline', geometry.lifeline, [], []);

                break;
            }
            case 'occurrence': {
                const x = lifeX(data.lifelineId);
                const message = s.messages.get(data.messageId);
                const lifeline = s.lifelines.get(data.lifelineId);
                const geometry = lifeline ? participants.get(lifeline.data.participantId) : undefined;

                if (x === undefined) break;

                const createdHere = data.role === 'receive' && message?.data.sort === 'create' && geometry;
                const destroyedHere = data.role === 'receive' && message?.data.sort === 'delete';
                const cx = createdHere ? geometry.header.x : x;
                const size = destroyedHere ? SEQUENCE_LAYOUT.destruction : SEQUENCE_LAYOUT.marker;

                apply(node, destroyedHere ? 'destruction' : 'occurrence', destroyedHere ? 'sequence-destruction' : 'sequence-occurrence', { x: cx - size / 2, y: data.position - size / 2, width: size, height: size }, [], [port(data.portId)]);
                break;
            }
            case 'executionOccurrence': {
                const x = lifeX(data.lifelineId);
                const size = SEQUENCE_LAYOUT.marker;

                if (x !== undefined) apply(node, 'atomic', 'sequence-atomic', { x: x - size / 2, y: data.position - size / 2, width: size, height: size }, [], [port(`${id}:port`)]);

                break;
            }
            case 'execution': {
                const x = lifeX(data.lifelineId);
                const start = positionOf(data.startId);
                const finish = positionOf(data.finishId);

                if (x === undefined || start === undefined || finish === undefined) break;

                const top = Math.min(start, finish);

                apply(
                    node,
                    'execution',
                    'sequence-execution',
                    { x: x - SEQUENCE_LAYOUT.executionWidth / 2 + data.offset * SEQUENCE_LAYOUT.executionStep, y: top, width: SEQUENCE_LAYOUT.executionWidth, height: Math.max(SEQUENCE_LAYOUT.marker, Math.abs(finish - start)) },
                    data.name ? [label(`${id}:title`, data.name, SEQUENCE_LAYOUT.executionWidth + 4, 2)] : [],
                    []
                );
                break;
            }
            case 'fragment': {
                const geometry = fragments.get(id);

                if (!geometry) break;

                const title = loopText(data);

                apply(node, 'fragment', 'sequence-fragment', geometry.fragment, [label(`${id}:operator`, data.operator, 8, 4), ...(title ? [label(`${id}:title`, title, SEQUENCE_LAYOUT.tabWidth + 12, 4)] : [])], [], true);
                break;
            }
            case 'operand': {
                const fragment = s.fragments.get(data.fragmentId);
                const bounds = fragment ? fragments.get(fragment.id)?.operands.get(id) : undefined;

                if (!fragment || !bounds) break;

                const first = fragment.data.operands[0] === id;

                apply(node, 'operand', 'sequence-operand', bounds, data.guard ? [label(`${id}:guard`, `[${data.guard}]`, 10, first ? 30 : 6)] : [], [], true, first ? { stroke: '#00000000' } : undefined);
                break;
            }
        }
    }

    for (const connector of out.connectors) {
        const data = readDiagramSequence(connector);

        if (data?.kind !== 'message') continue;

        const send = s.occurrences.get(data.sendId);
        const receive = s.occurrences.get(data.receiveId);

        if (!send || !receive) continue;

        const text = sequenceMessageText(data);
        const appearance = sequenceMessageAppearance(data.sort);

        connector.type = 'straight';
        connector.source = { kind: 'node', nodeId: send.id, portId: send.data.portId };
        connector.target = { kind: 'node', nodeId: receive.id, portId: receive.data.portId };
        connector.waypoints = [];
        delete connector.controls;
        delete connector.sourceDecorator;
        delete connector.targetDecorator;
        delete connector.strokeDash;

        if (appearance.targetDecorator) connector.targetDecorator = appearance.targetDecorator;

        if (appearance.strokeDash) connector.strokeDash = [...appearance.strokeDash];

        connector.labels = text ? [{ id: connector.labels[0]?.id ?? `${connector.id}:label`, text, position: { x: 0, y: 0 }, path: { fraction: 0.5, offset: -9, rotate: 'none' }, font: { size: 12 } }] : [];
    }

    return out;
}

export { sequenceEnvelope };
