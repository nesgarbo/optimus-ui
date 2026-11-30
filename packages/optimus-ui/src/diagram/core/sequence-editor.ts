/**
 * The typed editor of the Sequence profile. Each action changes the semantic data of a copy of the model, projects the canonical geometry,
 * and submits the difference as one atomic notation edit of the session: policy, approval and history apply, and a rejection leaves the
 * saved model unchanged.
 *
 * @module diagram/core/sequence-editor
 */
import type {
    DiagramCommand,
    DiagramConnectorRecord,
    DiagramModel,
    DiagramNodeRecord,
    DiagramSequenceMessage,
    DiagramSequenceMessageEndInput,
    DiagramSequenceMessageSort,
    DiagramSequenceOperator,
    DiagramSession,
    DiagramStore,
    DiagramTransactionResult
} from '@openng/optimus-ui/types/diagram';
import { cloneNotationData, DiagramNotationEditorBase, jsonEqual } from './notation-support';
import { SEQUENCE_MODULE_ID, sequenceEnvelope } from './sequence-model';
import { projectDiagramSequence, sequenceStructure, type SequenceStructure } from './sequence-structure';

/** The outcome of a Sequence edit: a transaction result. */
export type DiagramSequenceEditResult = DiagramTransactionResult;

/** Thrown inside a mutation to reject the edit with a message. */
class Reject extends Error {}

type Data = Record<string, any>;

const fail = (message: string): never => {
    throw new Reject(message);
};

/** A draft of the model the editor mutates: semantic data by record ID. */
class Draft {
    readonly model: DiagramModel;

    constructor(snapshot: DiagramModel) {
        this.model = cloneNotationData(snapshot);
    }

    node(id: string): DiagramNodeRecord | undefined {
        return this.model.nodes.find((n) => n.id === id);
    }

    connector(id: string): DiagramConnectorRecord | undefined {
        return this.model.connectors.find((c) => c.id === id);
    }

    data(id: string): Data | undefined {
        const record = this.node(id) ?? this.connector(id);
        const envelope = (record?.extensions as Data | undefined)?.['primeuiNotation'] as Data | undefined;

        return envelope?.['module'] === SEQUENCE_MODULE_ID ? (envelope['data'] as Data) : undefined;
    }

    require(id: string, kind: string): Data {
        const data = this.data(id);

        if (!data || data['kind'] !== kind) fail(`The ${kind} "${id}" does not exist.`);

        return data!;
    }

    addNode(id: string, near: DiagramNodeRecord, data: Data): void {
        this.model.nodes.push({
            id,
            pageId: near.pageId,
            layerId: near.layerId,
            type: 'sequence',
            bounds: { x: 0, y: 0, width: 10, height: 10 },
            rotation: 0,
            ports: [],
            labels: [],
            extensions: { primeuiNotation: sequenceEnvelope(data as never) as never }
        });
    }

    structure(): SequenceStructure {
        return sequenceStructure(this.model);
    }

    removeNode(id: string): void {
        this.model.nodes = this.model.nodes.filter((n) => n.id !== id);
    }

    /** Orders a lifeline's occurrence list by position. */
    sortLifeline(lifelineId: string): void {
        const lifeline = this.data(lifelineId);

        if (!lifeline) return;

        const position = (o: string) => (this.data(o)?.['position'] as number | undefined) ?? 0;

        lifeline['occurrences'] = [...new Set(lifeline['occurrences'] as string[])].sort((a, b) => position(a) - position(b));
    }

    attach(lifelineId: string, occurrenceId: string): void {
        const lifeline = this.require(lifelineId, 'lifeline');

        if (!(lifeline['occurrences'] as string[]).includes(occurrenceId)) (lifeline['occurrences'] as string[]).push(occurrenceId);

        this.sortLifeline(lifelineId);
    }

    detach(lifelineId: string, occurrenceId: string): void {
        const lifeline = this.data(lifelineId);

        if (lifeline) lifeline['occurrences'] = (lifeline['occurrences'] as string[]).filter((o) => o !== occurrenceId);
    }

    /** Moves everything an operand owns, nested fragments included, by `delta` drawing units. */
    shiftScope(operandId: string, delta: number): void {
        if (!delta) return;

        const s = this.structure();

        for (const [id, o] of [...s.occurrences, ...s.executionOccurrences]) if (o.data.scopeId === operandId) this.data(id)!['position'] += delta;

        for (const [id, f] of s.fragments) {
            if (f.data.scopeId !== operandId) continue;

            this.data(id)!['position'] += delta;

            for (const nested of f.data.operands) this.shiftScope(nested, delta);
        }
    }
}

const positionOk = (position: number): number => (Number.isFinite(position) ? position : fail('The position must be a finite number.'));

export class DiagramSequenceEditor extends DiagramNotationEditorBase {
    constructor(store: DiagramStore, session: DiagramSession) {
        super(store, session, SEQUENCE_MODULE_ID);
    }

    /** Runs one semantic mutation: project, diff and commit as one notation edit. */
    private run(mutate: (draft: Draft) => void): DiagramSequenceEditResult {
        const snapshot = this.store.getSnapshot() as unknown as DiagramModel;
        const draft = new Draft(snapshot);
        const empty = (status: DiagramTransactionResult['status'], message?: string): DiagramTransactionResult => ({
            status,
            transactionId: '',
            revision: this.store.revision,
            diagnostics: message ? [{ code: 'notation-error', path: '', message }] : []
        });

        try {
            mutate(draft);
        } catch (error) {
            if (error instanceof Reject) return empty('rejected', error.message);

            throw error;
        }

        for (const [id] of draft.structure().lifelines) draft.sortLifeline(id);

        const projected = projectDiagramSequence(draft.model);
        const commands = diff(snapshot, projected);

        if (!commands.length) return empty('noop');

        const state = this.apply(commands);

        if (state.status === 'pending-approval' || state.status === 'pending-store') return { ...empty('pending'), diagnostics: state.diagnostics };

        if (state.status === 'cancelled') return { ...empty('cancelled'), diagnostics: state.diagnostics };

        return (state.result as DiagramTransactionResult | null) ?? { ...empty('rejected'), diagnostics: state.diagnostics };
    }

    // ---- Interaction and participants ----------------------------------------------------------------------------

    createInteraction(id: string, name: string, placement: { pageId: string; layerId: string; bounds: { x: number; y: number; width: number; height: number } }): DiagramSequenceEditResult {
        return this.run((d) => {
            if (d.node(id) || d.connector(id)) fail('The ID is already in use.');

            d.model.nodes.push({
                id,
                pageId: placement.pageId,
                layerId: placement.layerId,
                type: 'sequence-interaction',
                bounds: { ...placement.bounds },
                rotation: 0,
                ports: [],
                labels: [],
                extensions: { primeuiNotation: sequenceEnvelope({ kind: 'interaction', name }) as never }
            });
        });
    }

    updateInteraction(id: string, name: string, width?: number, height?: number): DiagramSequenceEditResult {
        return this.run((d) => {
            d.require(id, 'interaction')['name'] = name;

            const node = d.node(id)!;

            if (width !== undefined) node.bounds.width = width;

            if (height !== undefined) node.bounds.height = height;
        });
    }

    createParticipant(id: string, interactionId: string, name: string, typeName: string, profile: 'object' | 'actor', x: number, lifelineId = `${id}:lifeline`): DiagramSequenceEditResult {
        return this.run((d) => {
            const frame = d.node(interactionId);

            d.require(interactionId, 'interaction');

            if (d.node(id) || d.node(lifelineId)) fail('The ID is already in use.');

            const own = { interactionId, scopeId: interactionId };

            d.addNode(id, frame!, { kind: 'participant', ...own, name, typeName, profile, lifelineId });
            d.addNode(lifelineId, frame!, { kind: 'lifeline', ...own, participantId: id, occurrences: [] });
            d.node(id)!.bounds = { x: positionOk(x) + 90 - 70, y: frame!.bounds.y + 50, width: 140, height: 56 };
        });
    }

    updateParticipant(id: string, name: string, typeName: string, profile: 'object' | 'actor', x?: number): DiagramSequenceEditResult {
        return this.run((d) => {
            const data = d.require(id, 'participant');
            const node = d.node(id)!;
            const column = node.bounds.x + node.bounds.width / 2 - 90;

            Object.assign(data, { name, typeName, profile });
            node.bounds.x = (x === undefined ? column : positionOk(x)) + 90 - node.bounds.width / 2;
        });
    }

    // ---- Messages and occurrences --------------------------------------------------------------------------------

    createMessage(
        id: string,
        data: { interactionId: string; scopeId: string; sort: DiagramSequenceMessageSort; name: string; arguments: string; replyTo?: string },
        send: DiagramSequenceMessageEndInput,
        receive: DiagramSequenceMessageEndInput
    ): DiagramSequenceEditResult {
        return this.run((d) => {
            if (d.node(id) || d.connector(id)) fail('The ID is already in use.');

            const frame = d.node(data.interactionId) ?? fail('The Interaction does not exist.');
            const sendId = `${id}:send`;
            const receiveId = `${id}:receive`;

            d.require(data.interactionId, 'interaction');

            if (d.node(sendId) || d.node(receiveId)) fail('The occurrence IDs are already in use.');

            const message: Data = { kind: 'message', sort: data.sort, name: data.name, arguments: data.arguments, sendId, receiveId, interactionId: data.interactionId, scopeId: data.scopeId };

            if (data.replyTo !== undefined) message['replyTo'] = data.replyTo;

            for (const [occurrence, role, end] of [
                [sendId, 'send', send],
                [receiveId, 'receive', receive]
            ] as const) {
                d.require(end.lifelineId, 'lifeline');
                d.addNode(occurrence, frame!, { kind: 'occurrence', interactionId: data.interactionId, scopeId: data.scopeId, lifelineId: end.lifelineId, position: positionOk(end.position), portId: `${occurrence}:port`, role, messageId: id });
                d.attach(end.lifelineId, occurrence);
            }

            d.model.connectors.push({
                id,
                pageId: frame!.pageId,
                layerId: frame!.layerId,
                type: 'straight',
                source: { kind: 'node', nodeId: sendId, portId: `${sendId}:port` },
                target: { kind: 'node', nodeId: receiveId, portId: `${receiveId}:port` },
                waypoints: [],
                labels: [],
                extensions: { primeuiNotation: sequenceEnvelope(message as never) as never }
            });
        });
    }

    updateMessage(
        id: string,
        values: { sort: DiagramSequenceMessageSort; name: string; arguments: string; replyTo?: string },
        ends?: { send?: Partial<DiagramSequenceMessageEndInput>; receive?: Partial<DiagramSequenceMessageEndInput> }
    ): DiagramSequenceEditResult {
        return this.run((d) => {
            const data = d.require(id, 'message');

            Object.assign(data, { sort: values.sort, name: values.name, arguments: values.arguments });

            if (values.replyTo) data['replyTo'] = values.replyTo;
            else delete data['replyTo'];

            for (const [key, occurrenceId] of [
                ['send', data['sendId']],
                ['receive', data['receiveId']]
            ] as const) {
                const end = ends?.[key];

                if (!end) continue;

                const occurrence = d.require(occurrenceId, 'occurrence');

                if (end.lifelineId !== undefined && end.lifelineId !== occurrence['lifelineId']) {
                    d.require(end.lifelineId, 'lifeline');
                    d.detach(occurrence['lifelineId'], occurrenceId);
                    occurrence['lifelineId'] = end.lifelineId;
                    d.attach(end.lifelineId, occurrenceId);
                }

                if (end.position !== undefined) occurrence['position'] = positionOk(end.position);

                d.sortLifeline(occurrence['lifelineId']);
            }
        });
    }

    updateOccurrence(id: string, position: number): DiagramSequenceEditResult {
        return this.run((d) => {
            const data = d.data(id);

            if (!data || (data['kind'] !== 'occurrence' && data['kind'] !== 'executionOccurrence')) fail(`The occurrence "${id}" does not exist.`);

            data!['position'] = positionOk(position);
            d.sortLifeline(data!['lifelineId']);
        });
    }

    // ---- Executions ------------------------------------------------------------------------------------------------

    createExecution(id: string, lifelineId: string, startId: string, finishId: string, name: string, offset = 0): DiagramSequenceEditResult {
        return this.run((d) => {
            if (d.node(id)) fail('The ID is already in use.');

            const lifeline = d.require(lifelineId, 'lifeline');
            const start = d.data(startId) ?? fail('The start occurrence does not exist.');

            d.addNode(id, d.node(lifelineId)!, { kind: 'execution', interactionId: lifeline['interactionId'], scopeId: start!['scopeId'], name, lifelineId, startId, finishId, offset });
        });
    }

    createStandaloneExecution(id: string, lifelineId: string, startPosition: number, finishPosition: number, name: string, offset = 0, scopeId?: string): DiagramSequenceEditResult {
        return this.run((d) => {
            if (d.node(id)) fail('The ID is already in use.');

            const lifeline = d.require(lifelineId, 'lifeline');
            const near = d.node(lifelineId)!;
            const own = { interactionId: lifeline['interactionId'], scopeId: scopeId ?? lifeline['scopeId'] };
            const startId = `${id}:start`;
            const finishId = `${id}:finish`;

            d.addNode(id, near, { kind: 'execution', ...own, name, lifelineId, startId, finishId, offset });
            d.addNode(startId, near, { kind: 'executionOccurrence', ...own, lifelineId, position: positionOk(startPosition), executionId: id });
            d.addNode(finishId, near, { kind: 'executionOccurrence', ...own, lifelineId, position: positionOk(finishPosition), executionId: id });
            d.attach(lifelineId, startId);
            d.attach(lifelineId, finishId);
        });
    }

    updateExecution(id: string, values: { name: string; offset?: number; startId?: string; finishId?: string }): DiagramSequenceEditResult {
        return this.run((d) => {
            const data = d.require(id, 'execution');

            data['name'] = values.name;

            if (values.offset !== undefined) data['offset'] = values.offset;

            if (values.startId !== undefined) data['startId'] = values.startId;

            if (values.finishId !== undefined) data['finishId'] = values.finishId;
        });
    }

    // ---- Fragments -------------------------------------------------------------------------------------------------

    createFragment(
        id: string,
        scopeId: string,
        operator: DiagramSequenceOperator,
        covered: string[],
        position: number,
        operands: { id: string; guard: string; height: number }[],
        name = '',
        loop?: { min: number; max: number | 'unbounded' }
    ): DiagramSequenceEditResult {
        return this.run((d) => {
            if (d.node(id)) fail('The ID is already in use.');

            const scope = d.structure().scopes.get(scopeId) ?? fail('The scope does not exist.');
            const near = d.node(scope!.interactionId)!;
            const own = { interactionId: scope!.interactionId, scopeId };
            const data: Data = { kind: 'fragment', ...own, operator, name, covered: [...covered], operands: operands.map((o) => o.id), position: positionOk(position) };

            if (operator === 'loop') data['loop'] = loop ?? { min: 0, max: 'unbounded' };
            else if (loop) data['loop'] = loop;

            d.addNode(id, near, data);

            for (const o of operands) {
                if (d.node(o.id)) fail('The operand ID is already in use.');

                d.addNode(o.id, near, { kind: 'operand', ...own, fragmentId: id, guard: o.guard, height: o.height });
            }
        });
    }

    updateFragment(id: string, values: { operator: DiagramSequenceOperator; name: string; covered: string[]; position: number; loop?: { min: number; max: number | 'unbounded' } }): DiagramSequenceEditResult {
        return this.run((d) => {
            const data = d.require(id, 'fragment');
            const delta = positionOk(values.position) - data['position'];

            data['operator'] = values.operator;
            data['name'] = values.name;
            data['covered'] = [...values.covered];

            if (values.operator === 'loop') data['loop'] = values.loop ?? data['loop'] ?? { min: 0, max: 'unbounded' };
            else delete data['loop'];

            data['position'] = values.position;

            for (const operand of data['operands'] as string[]) d.shiftScope(operand, delta);
        });
    }

    addOperand(fragmentId: string, id: string, guard: string, height = 160): DiagramSequenceEditResult {
        return this.run((d) => {
            const fragment = d.require(fragmentId, 'fragment');

            if (d.node(id)) fail('The ID is already in use.');

            d.addNode(id, d.node(fragmentId)!, { kind: 'operand', interactionId: fragment['interactionId'], scopeId: fragment['scopeId'], fragmentId, guard, height });
            (fragment['operands'] as string[]).push(id);
        });
    }

    updateOperand(id: string, guard: string, height?: number): DiagramSequenceEditResult {
        return this.run((d) => {
            const operand = d.require(id, 'operand');
            const fragment = d.require(operand['fragmentId'], 'fragment');
            const delta = height === undefined ? 0 : height - operand['height'];

            operand['guard'] = guard;

            if (height !== undefined) operand['height'] = height;

            const later = (fragment['operands'] as string[]).slice((fragment['operands'] as string[]).indexOf(id) + 1);

            for (const next of later) d.shiftScope(next, delta);
        });
    }

    reorderOperands(fragmentId: string, ids: string[]): DiagramSequenceEditResult {
        return this.run((d) => {
            const fragment = d.require(fragmentId, 'fragment');
            const current = fragment['operands'] as string[];

            if (ids.length !== current.length || new Set(ids).size !== ids.length || ids.some((o) => !current.includes(o))) fail('Reordering keeps every current operand exactly once.');

            const tops = (order: string[]) => {
                const out = new Map<string, number>();
                let y = fragment['position'] as number;

                for (const o of order) {
                    out.set(o, y);
                    y += d.data(o)!['height'];
                }

                return out;
            };
            const before = tops(current);
            const after = tops(ids);

            for (const o of current) d.shiftScope(o, after.get(o)! - before.get(o)!);

            fragment['operands'] = [...ids];
        });
    }

    // ---- Ownership transfer and removal ------------------------------------------------------------------------------

    transfer(ids: string[], scopeId: string, delta = 0): DiagramSequenceEditResult {
        return this.run((d) => {
            const s = d.structure();
            const target = s.scopes.get(scopeId) ?? fail('The target scope does not exist.');
            const moving = new Set<string>();
            const queue = [...ids];

            while (queue.length) {
                const id = queue.pop()!;

                if (moving.has(id)) continue;

                const data = d.data(id) ?? fail(`"${id}" does not exist.`);

                if (data!['interactionId'] !== target!.interactionId) fail('A transfer stays inside one Interaction.');

                moving.add(id);

                switch (data!['kind']) {
                    case 'message':
                        queue.push(data!['sendId'], data!['receiveId']);
                        break;
                    case 'occurrence':
                        queue.push(data!['messageId']);

                        for (const [eid, e] of s.executions) if (e.data.startId === id || e.data.finishId === id) queue.push(eid);

                        break;
                    case 'execution':
                        queue.push(data!['startId'], data!['finishId']);
                        break;
                    case 'executionOccurrence':
                        queue.push(data!['executionId']);
                        break;
                    case 'fragment':
                        break;
                    default:
                        fail('Only messages, occurrences, executions and fragments transfer.');
                }
            }

            // A fragment cannot move into itself.
            for (const id of moving) {
                if (d.data(id)!['kind'] === 'fragment') {
                    const descendants = new Set(d.data(id)!['operands'] as string[]);
                    let grew = true;

                    while (grew) {
                        grew = false;

                        for (const [fid, f] of s.fragments) {
                            if (!descendants.has(f.data.scopeId) || descendants.has(fid)) continue;

                            for (const o of f.data.operands) {
                                if (!descendants.has(o)) {
                                    descendants.add(o);
                                    grew = true;
                                }
                            }
                        }
                    }

                    if (descendants.has(scopeId)) fail('A fragment cannot transfer into its own descendant.');
                }
            }

            const moveScope = new Set(moving);

            for (const id of moving) {
                const data = d.data(id)!;

                if (['message', 'occurrence', 'execution', 'executionOccurrence', 'fragment'].includes(data['kind'])) data['scopeId'] = scopeId;

                if (data['kind'] === 'fragment') for (const o of data['operands'] as string[]) d.data(o)!['scopeId'] = scopeId;

                if (delta && (data['kind'] === 'occurrence' || data['kind'] === 'executionOccurrence' || data['kind'] === 'fragment')) data['position'] += delta;

                if (data['kind'] === 'fragment') for (const o of data['operands'] as string[]) this.shiftContents(d, o, delta, moveScope);
            }
        });
    }

    private shiftContents(d: Draft, operandId: string, delta: number, skip: Set<string>): void {
        const s = d.structure();

        for (const [id, o] of [...s.occurrences, ...s.executionOccurrences]) if (o.data.scopeId === operandId && !skip.has(id)) d.data(id)!['position'] += delta;

        for (const [id, f] of s.fragments) {
            if (f.data.scopeId !== operandId || skip.has(id)) continue;

            d.data(id)!['position'] += delta;

            for (const nested of f.data.operands) this.shiftContents(d, nested, delta, skip);
        }
    }

    remove(id: string): DiagramSequenceEditResult {
        return this.run((d) => {
            const data = d.data(id) ?? fail(`"${id}" does not exist.`);
            const s = d.structure();
            const gone = new Set<string>();
            const connectors = new Set<string>();
            const collectFragment = (fragmentId: string) => {
                gone.add(fragmentId);

                for (const operand of s.fragments.get(fragmentId)?.data.operands ?? []) {
                    gone.add(operand);

                    for (const [oid, o] of [...s.occurrences, ...s.executionOccurrences, ...s.executions]) if (o.data.scopeId === operand) gone.add(oid);

                    for (const [mid, m] of s.messages) if (m.data.scopeId === operand) connectors.add(mid);

                    for (const [fid, f] of s.fragments) if (f.data.scopeId === operand) collectFragment(fid);
                }
            };

            switch (data!['kind']) {
                case 'message':
                    connectors.add(id);
                    break;
                case 'execution':
                    gone.add(id);

                    for (const [bid, b] of s.executionOccurrences) if (b.data.executionId === id) gone.add(bid);

                    break;
                case 'fragment':
                    collectFragment(id);
                    break;
                case 'operand': {
                    gone.add(id);

                    const fragment = d.data(data!['fragmentId']);

                    if (fragment) fragment['operands'] = (fragment['operands'] as string[]).filter((o) => o !== id);

                    break;
                }
                case 'participant':
                    gone.add(id);
                    gone.add(data!['lifelineId']);
                    break;
                case 'interaction':
                    for (const [nid, n] of d.model.nodes.map((n) => [n.id, d.data(n.id)] as const)) if (n && (n['interactionId'] === id || nid === id)) gone.add(nid);

                    for (const [mid, m] of s.messages) if (m.data.interactionId === id) connectors.add(mid);

                    break;
                default:
                    fail('Remove the owning message, execution or fragment instead.');
            }

            for (const [mid, m] of s.messages) {
                if (connectors.has(mid)) {
                    gone.add(m.data.sendId);
                    gone.add(m.data.receiveId);
                }
            }

            for (const goneId of gone) {
                const occurrence = d.data(goneId);

                if (occurrence && (occurrence['kind'] === 'occurrence' || occurrence['kind'] === 'executionOccurrence')) d.detach(occurrence['lifelineId'], goneId);
            }

            d.model.connectors = d.model.connectors.filter((c) => !connectors.has(c.id));

            for (const goneId of gone) d.removeNode(goneId);
        });
    }
}

/** The store commands that turn `from` into `to`: removals first, then additions, then replacements, keeping the order of the rest. */
function diff(from: DiagramModel, to: DiagramModel): DiagramCommand[] {
    const out: DiagramCommand[] = [];
    const known = {
        nodes: new Map(from.nodes.map((n) => [n.id, n])),
        connectors: new Map(from.connectors.map((c) => [c.id, c]))
    };
    const next = {
        nodes: new Map(to.nodes.map((n) => [n.id, n])),
        connectors: new Map(to.connectors.map((c) => [c.id, c]))
    };

    for (const c of from.connectors) if (!next.connectors.has(c.id)) out.push({ kind: 'remove', collection: 'connectors', id: c.id });

    for (const n of from.nodes) if (!next.nodes.has(n.id)) out.push({ kind: 'remove', collection: 'nodes', id: n.id });

    for (const n of to.nodes) if (!known.nodes.has(n.id)) out.push({ kind: 'add', collection: 'nodes', record: n });

    for (const c of to.connectors) if (!known.connectors.has(c.id)) out.push({ kind: 'add', collection: 'connectors', record: c });

    for (const n of to.nodes) {
        const before = known.nodes.get(n.id);

        if (before && !jsonEqual(before, n)) out.push({ kind: 'replace', collection: 'nodes', record: n });
    }

    for (const c of to.connectors) {
        const before = known.connectors.get(c.id);

        if (before && !jsonEqual(before, c)) out.push({ kind: 'replace', collection: 'connectors', record: c });
    }

    return out;
}

export type { DiagramSequenceMessage };
