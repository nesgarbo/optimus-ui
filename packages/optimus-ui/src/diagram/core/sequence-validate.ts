/**
 * Validation of a Sequence model: shape, ownership, reciprocal identities, message and lifetime rules, fragment membership and the canonical
 * geometry. Errors reject an edit; completeness warnings are reported apart and never block one.
 *
 * @module diagram/core/sequence-validate
 */
import type { DiagramDiagnostic, DiagramModel, DiagramReadonly } from '@openng/optimus-ui/types/diagram';
import { issuesToDiagnostics, jsonEqual, NotationIssues, notationDiagnostic, notationEnvelopeOf, ownsNotation } from './notation-support';
import { SEQUENCE_LIMITS, SEQUENCE_MODULE_ID, sequenceDataIssues } from './sequence-model';
import { fragmentGeometry, participantGeometry, projectDiagramSequence, scopeChain, sequenceStructure, type SequenceStructure } from './sequence-structure';

const EXCLUSIVE = new Set(['alt']);

function rectsOverlap(a: { x: number; y: number; width: number; height: number }, b: { x: number; y: number; width: number; height: number }): boolean {
    return a.y < b.y + b.height - 0.001 && b.y < a.y + a.height - 0.001 && a.x < b.x + b.width && b.x < a.x + a.width;
}

/** Whether two scopes are in different operands of one `alt` fragment, so they never both happen. */
function exclusive(s: SequenceStructure, a: string, b: string): boolean {
    const chainA = scopeChain(s, a);
    const chainB = scopeChain(s, b);

    for (const x of chainA) {
        const sx = s.scopes.get(x);

        if (!sx?.fragmentId) continue;

        for (const y of chainB) {
            const sy = s.scopes.get(y);

            if (sy && sy.fragmentId === sx.fragmentId && y !== x) return EXCLUSIVE.has(s.fragments.get(sx.fragmentId)?.data.operator ?? '');
        }
    }

    return false;
}

function structural(model: DiagramReadonly<DiagramModel>, s: SequenceStructure, issues: Map<string, NotationIssues>): void {
    const at = (kind: 'nodes' | 'connectors', id: string): NotationIssues => {
        const list = kind === 'nodes' ? model.nodes : model.connectors;
        const index = list.findIndex((r) => r.id === id);
        const key = `/${kind}/${index}`;

        if (!issues.has(key)) issues.set(key, new NotationIssues());

        return issues.get(key)!;
    };
    const node = (id: string, path: string, message: string) => at('nodes', id).add(path, message);
    const scopeOf = (interactionId: string, scopeId: string) => s.scopes.get(scopeId)?.interactionId === interactionId;
    // Ownership and reciprocal identities
    for (const [id, { data }] of [...s.participants, ...s.lifelines, ...s.occurrences, ...s.executionOccurrences, ...s.executions, ...s.fragments, ...s.operands] as [string, { data: { interactionId: string; scopeId: string; kind: string } }][]) {
        if (!s.interactions.has(data.interactionId)) node(id, '/extensions/primeuiNotation/data/interactionId', 'The Interaction does not exist.');
        else if (!scopeOf(data.interactionId, data.scopeId)) node(id, '/extensions/primeuiNotation/data/scopeId', 'The scope is not part of that Interaction.');
    }

    for (const [id, { data }] of s.participants) {
        const lifeline = s.lifelines.get(data.lifelineId);

        if (!lifeline || lifeline.data.participantId !== id) node(id, '/extensions/primeuiNotation/data/lifelineId', 'The lifeline does not exist or does not name this participant.');

        if (data.scopeId !== data.interactionId) node(id, '/extensions/primeuiNotation/data/scopeId', 'A participant belongs to the Interaction scope.');

        if (!data.name.trim() && !data.typeName.trim()) node(id, '/extensions/primeuiNotation/data/name', 'A participant needs a name or a type.');

        const interaction = s.interactions.get(data.interactionId);

        if (interaction) {
            const b = interaction.record.bounds;
            const columnX = s.participants.get(id)!.record.bounds.x + s.participants.get(id)!.record.bounds.width / 2 - 90;

            if (columnX < b.x || columnX + 180 > b.x + b.width) node(id, '/bounds', 'The participant column must fit inside its Interaction.');
        }
    }

    const occurrenceIds = new Map<string, string[]>();

    for (const [id, { data }] of [...s.occurrences, ...s.executionOccurrences]) {
        const lifeline = s.lifelines.get(data.lifelineId);

        if (!lifeline) {
            node(id, '/extensions/primeuiNotation/data/lifelineId', 'The lifeline does not exist.');

            continue;
        }

        if (lifeline.data.interactionId !== data.interactionId) node(id, '/extensions/primeuiNotation/data/lifelineId', 'The lifeline belongs to another Interaction.');

        occurrenceIds.set(lifeline.id, [...(occurrenceIds.get(lifeline.id) ?? []), id]);
    }

    for (const [id, { data }] of s.lifelines) {
        const participant = s.participants.get(data.participantId);

        if (!participant || participant.data.lifelineId !== id) node(id, '/extensions/primeuiNotation/data/participantId', 'The participant does not exist or does not name this lifeline.');

        const owned = occurrenceIds.get(id) ?? [];
        const position = (o: string) => s.occurrences.get(o)?.data.position ?? s.executionOccurrences.get(o)?.data.position ?? 0;
        const sorted = [...owned].sort((a, b) => position(a) - position(b));

        if (owned.length !== data.occurrences.length || owned.some((o) => !data.occurrences.includes(o))) node(id, '/extensions/primeuiNotation/data/occurrences', 'The lifeline must list exactly the occurrences placed on it.');
        else if (data.occurrences.some((o, i) => position(o) !== position(sorted[i]!))) node(id, '/extensions/primeuiNotation/data/occurrences', 'The occurrences must follow the order of their positions.');
    }

    // Messages and their occurrences
    for (const [id, { data }] of s.occurrences) {
        const message = s.messages.get(data.messageId);

        if (!message) node(id, '/extensions/primeuiNotation/data/messageId', 'The message does not exist.');
        else if ((data.role === 'send' ? message.data.sendId : message.data.receiveId) !== id) node(id, '/extensions/primeuiNotation/data/messageId', 'The message does not name this occurrence.');
        else if (message.data.scopeId !== data.scopeId) node(id, '/extensions/primeuiNotation/data/scopeId', 'An occurrence has the scope of its message.');

        const record = s.occurrences.get(id)!.record;

        if (!record.ports.some((p) => p.id === data.portId)) node(id, '/ports', 'The occurrence port does not exist.');
    }

    for (const [id, { data }] of s.messages) {
        const m = at('connectors', id);
        const send = s.occurrences.get(data.sendId);
        const receive = s.occurrences.get(data.receiveId);

        if (!send || send.data.role !== 'send' || send.data.messageId !== id) m.add('/extensions/primeuiNotation/data/sendId', 'The send occurrence does not exist or belongs to another message.');

        if (!receive || receive.data.role !== 'receive' || receive.data.messageId !== id) m.add('/extensions/primeuiNotation/data/receiveId', 'The receive occurrence does not exist or belongs to another message.');

        if (!s.interactions.has(data.interactionId) || !scopeOf(data.interactionId, data.scopeId)) m.add('/extensions/primeuiNotation/data/scopeId', 'The scope is not part of the Interaction.');

        if (!send || !receive) continue;

        if (send.data.interactionId !== data.interactionId || receive.data.interactionId !== data.interactionId) m.add('/extensions/primeuiNotation/data/interactionId', 'A message stays inside one Interaction.');

        if (send.data.lifelineId === receive.data.lifelineId && data.sort !== 'asynchSignal' && data.sort !== 'asynchCall' && data.sort !== 'synchCall') m.add('/extensions/primeuiNotation/data/receiveId', 'This message sort needs two lifelines.');

        if (data.replyTo !== undefined) {
            const call = s.messages.get(data.replyTo);

            if (data.sort !== 'reply') m.add('/extensions/primeuiNotation/data/replyTo', 'Only a reply binds to a call.');
            else if (!call || call.data.sort !== 'synchCall') m.add('/extensions/primeuiNotation/data/replyTo', 'A reply binds to an existing synchronous call.');
            else {
                const callSend = s.occurrences.get(call.data.sendId);
                const callReceive = s.occurrences.get(call.data.receiveId);

                if (callSend && callReceive) {
                    if (send.data.lifelineId !== callReceive.data.lifelineId || receive.data.lifelineId !== callSend.data.lifelineId) m.add('/extensions/primeuiNotation/data/replyTo', 'A reply travels back along the lifelines of its call.');
                    else if (send.data.position <= callReceive.data.position || receive.data.position <= callSend.data.position) m.add('/extensions/primeuiNotation/data/replyTo', 'A reply must come after its call.');
                }

                const all = [...s.messages.values()];
                const others = all
                    .slice(
                        0,
                        all.findIndex((o) => o.id === id)
                    )
                    .filter((o) => o.data.replyTo === data.replyTo);

                if (others.length) m.add('/extensions/primeuiNotation/data/replyTo', 'A call has at most one reply.');
            }
        }
    }

    // Lifetime
    for (const lifelineId of s.lifelines.keys()) {
        const events = (occurrenceIds.get(lifelineId) ?? []).map((o) => s.occurrences.get(o)).filter((o): o is NonNullable<typeof o> => !!o);
        const creates = events.filter((o) => o.data.role === 'receive' && s.messages.get(o.data.messageId)?.data.sort === 'create');
        const deletes = events.filter((o) => o.data.role === 'receive' && s.messages.get(o.data.messageId)?.data.sort === 'delete');

        if (creates.length > 1) node(creates[1]!.id, '/extensions/primeuiNotation/data/messageId', 'A lifeline is created at most once.');

        if (deletes.length > 1) node(deletes[1]!.id, '/extensions/primeuiNotation/data/messageId', 'A lifeline is destroyed at most once.');

        for (const c of creates) {
            for (const other of [...s.occurrences.values(), ...s.executionOccurrences.values()]) {
                if (other.id !== c.id && other.data.lifelineId === lifelineId && other.data.position <= c.data.position && !exclusive(s, other.data.scopeId, c.data.scopeId)) {
                    node(other.id, '/extensions/primeuiNotation/data/position', 'Nothing can happen on a lifeline before its creation.');
                }
            }
        }

        for (const d of deletes) {
            for (const other of [...s.occurrences.values(), ...s.executionOccurrences.values()]) {
                if (other.id !== d.id && other.data.lifelineId === lifelineId && other.data.position >= d.data.position && !exclusive(s, other.data.scopeId, d.data.scopeId)) {
                    node(other.id, '/extensions/primeuiNotation/data/position', 'Nothing can happen on a lifeline after its destruction.');
                }
            }
        }
    }

    // Executions
    for (const [id, { data }] of s.executionOccurrences) {
        const execution = s.executions.get(data.executionId);

        if (!execution) node(id, '/extensions/primeuiNotation/data/executionId', 'The execution does not exist.');
        else if (execution.data.startId !== id && execution.data.finishId !== id) node(id, '/extensions/primeuiNotation/data/executionId', 'The execution does not name this boundary.');
    }

    for (const [id, { data }] of s.executions) {
        const start = s.occurrences.get(data.startId) ?? s.executionOccurrences.get(data.startId);
        const finish = s.occurrences.get(data.finishId) ?? s.executionOccurrences.get(data.finishId);

        if (!start) node(id, '/extensions/primeuiNotation/data/startId', 'The start occurrence does not exist.');

        if (!finish) node(id, '/extensions/primeuiNotation/data/finishId', 'The finish occurrence does not exist.');

        if (!start || !finish) continue;

        if (start.data.lifelineId !== data.lifelineId || finish.data.lifelineId !== data.lifelineId) node(id, '/extensions/primeuiNotation/data/lifelineId', 'The boundaries are on the lifeline of the execution.');

        if (start.data.scopeId !== data.scopeId || finish.data.scopeId !== data.scopeId) node(id, '/extensions/primeuiNotation/data/scopeId', 'The boundaries are in the scope of the execution.');

        if (finish.data.position < start.data.position) node(id, '/extensions/primeuiNotation/data/finishId', 'The execution must finish after it starts.');
    }

    // Fragments
    const coverageOf = (scopeId: string): Set<string> | undefined => {
        const scope = s.scopes.get(scopeId);
        const fragment = scope?.fragmentId ? s.fragments.get(scope.fragmentId) : undefined;

        return fragment ? new Set(fragment.data.covered) : undefined;
    };

    for (const [id, { data }] of s.fragments) {
        for (const lifelineId of data.covered) {
            const lifeline = s.lifelines.get(lifelineId);

            if (!lifeline || lifeline.data.interactionId !== data.interactionId) node(id, '/extensions/primeuiNotation/data/covered', 'A covered lifeline must exist in the same Interaction.');
        }

        const enclosing = coverageOf(data.scopeId);

        if (enclosing && data.covered.some((c) => !enclosing.has(c))) node(id, '/extensions/primeuiNotation/data/covered', 'Coverage must stay inside the coverage of the enclosing fragment.');

        const operands = data.operands.map((o) => s.operands.get(o));

        data.operands.forEach((o, i) => {
            if (!operands[i] || operands[i]!.data.fragmentId !== id) node(id, '/extensions/primeuiNotation/data/operands', 'Every operand must exist and name this fragment.');
        });

        for (const operand of s.operands.values()) {
            if (operand.data.fragmentId === id && !data.operands.includes(operand.id)) node(operand.id, '/extensions/primeuiNotation/data/fragmentId', 'The fragment does not list this operand.');
        }

        const count = data.operands.length;

        if (['opt', 'loop', 'break', 'neg', 'assert'].includes(data.operator) && count !== 1) node(id, '/extensions/primeuiNotation/data/operands', `A ${data.operator} fragment has exactly one operand.`);

        if (data.operator === 'alt') {
            const elses = operands.filter((o) => o?.data.guard.trim() === 'else').length;

            if (elses > 1) node(id, '/extensions/primeuiNotation/data/operands', 'At most one alt operand can use the else guard.');
        }

        if (data.operator === 'break') {
            const all = [...s.lifelines.values()].filter((l) => l.data.interactionId === data.interactionId && (enclosing ? enclosing.has(l.id) : true));

            if (all.some((l) => !data.covered.includes(l.id))) node(id, '/extensions/primeuiNotation/data/covered', 'A break fragment covers every lifeline of its enclosing scope.');
        }

        const chain = scopeChain(s, data.scopeId);

        if (chain.length > SEQUENCE_LIMITS.depth) node(id, '/extensions/primeuiNotation/data/scopeId', `Fragments nest at most ${SEQUENCE_LIMITS.depth} levels.`);
    }

    for (const [id, { data }] of s.operands) {
        const fragment = s.fragments.get(data.fragmentId);

        if (!fragment || !fragment.data.operands.includes(id)) node(id, '/extensions/primeuiNotation/data/fragmentId', 'The fragment does not exist or does not list this operand.');
        else if (fragment.data.scopeId !== data.scopeId) node(id, '/extensions/primeuiNotation/data/scopeId', 'An operand has the scope that encloses its fragment.');
    }

    // Cycles in scopes
    for (const [id, scope] of s.scopes) {
        if (scopeChain(s, id).length !== 1 + (scope.parent ? scopeChain(s, scope.parent).length : 0) && scope.parent) {
            if (s.operands.has(id)) node(id, '/extensions/primeuiNotation/data/scopeId', 'Fragments cannot contain themselves.');
        }
    }
}

function placement(model: DiagramReadonly<DiagramModel>, s: SequenceStructure, issues: Map<string, NotationIssues>): void {
    const at = (id: string): NotationIssues => {
        const index = model.nodes.findIndex((r) => r.id === id);
        const key = `/nodes/${index}`;

        if (!issues.has(key)) issues.set(key, new NotationIssues());

        return issues.get(key)!;
    };
    const participants = participantGeometry(s);
    const fragments = fragmentGeometry(s, participants);
    const spanOf = (lifelineId: string) => {
        const lifeline = s.lifelines.get(lifelineId);
        const geometry = lifeline ? participants.get(lifeline.data.participantId) : undefined;

        return geometry ? { from: geometry.lifeline.y, to: geometry.lifeline.y + geometry.lifeline.height, created: geometry.created, destroyedAt: geometry.destroyedAt } : undefined;
    };

    const content: { id: string; lifelineId: string; position: number; scopeId: string }[] = [];

    for (const [id, o] of [...s.occurrences, ...s.executionOccurrences]) content.push({ id, lifelineId: o.data.lifelineId, position: o.data.position, scopeId: o.data.scopeId });

    for (const c of content) {
        const span = spanOf(c.lifelineId);

        if (!span) continue;

        const created = s.occurrences.get(c.id) && s.messages.get(s.occurrences.get(c.id)!.data.messageId)?.data.sort === 'create' && s.occurrences.get(c.id)!.data.role === 'receive';
        const destroyed = s.occurrences.get(c.id) && s.messages.get(s.occurrences.get(c.id)!.data.messageId)?.data.sort === 'delete' && s.occurrences.get(c.id)!.data.role === 'receive';

        if (!created && c.position < span.from + 4) at(c.id).add('/extensions/primeuiNotation/data/position', 'The position is above the start of the lifeline.');

        if (!destroyed && c.position > span.to - 4) at(c.id).add('/extensions/primeuiNotation/data/position', 'The position is below the end of the lifeline.');

        // The scope decides which frames contain the occurrence: a frame that only covers it visually is not membership.
        const chain = new Set(scopeChain(s, c.scopeId));

        for (const [fragmentId, geometry] of fragments) {
            const fragment = s.fragments.get(fragmentId)!;

            if (!fragment.data.covered.includes(c.lifelineId)) continue;

            const inside = c.position >= geometry.fragment.y && c.position <= geometry.fragment.y + geometry.fragment.height;
            const member = fragment.data.operands.some((o) => chain.has(o));

            if (inside && !member) at(c.id).add('/extensions/primeuiNotation/data/position', 'The position is drawn inside a fragment the occurrence does not belong to.');

            if (member) {
                const operandId = fragment.data.operands.find((o) => chain.has(o))!;
                const box = geometry.operands.get(operandId);

                if (box && (c.position < box.y + 4 || c.position > box.y + box.height - 4)) at(c.id).add('/extensions/primeuiNotation/data/position', 'The position is outside its operand.');
            }
        }
    }

    // Frames: inside the Interaction, inside their operand, clear of siblings
    for (const [id, fragment] of s.fragments) {
        const geometry = fragments.get(id);
        const interaction = s.interactions.get(fragment.data.interactionId);

        if (!geometry || !interaction) continue;

        const frame = interaction.record.bounds;

        if (geometry.fragment.y < frame.y + SEQUENCE_LAYOUT_TOP(frame) || geometry.fragment.y + geometry.fragment.height > frame.y + frame.height - 8)
            at(id).add('/extensions/primeuiNotation/data/position', 'The fragment must fit inside its Interaction.');

        const scope = s.scopes.get(fragment.data.scopeId);

        if (scope?.fragmentId) {
            const box = fragments.get(scope.fragmentId)?.operands.get(fragment.data.scopeId);

            if (box && (geometry.fragment.y < box.y + 24 || geometry.fragment.y + geometry.fragment.height > box.y + box.height - 4)) at(id).add('/extensions/primeuiNotation/data/position', 'The fragment must fit inside its operand.');
        }

        for (const [otherId, other] of fragments) {
            if (otherId <= id || s.fragments.get(otherId)!.data.scopeId !== fragment.data.scopeId) continue;

            if (rectsOverlap(geometry.fragment, other.fragment) && fragment.data.covered.some((c) => s.fragments.get(otherId)!.data.covered.includes(c))) at(id).add('/extensions/primeuiNotation/data/position', 'Sibling fragments cannot overlap.');
        }
    }

    // Executions are drawn inside their scope too
    for (const [id, execution] of s.executions) {
        const start = s.occurrences.get(execution.data.startId)?.data.position ?? s.executionOccurrences.get(execution.data.startId)?.data.position;
        const finish = s.occurrences.get(execution.data.finishId)?.data.position ?? s.executionOccurrences.get(execution.data.finishId)?.data.position;

        if (start === undefined || finish === undefined) continue;

        if (finish - start < 8 && finish !== start) at(id).add('/extensions/primeuiNotation/data/finishId', 'The execution needs drawing space.');
    }
}

const SEQUENCE_LAYOUT_TOP = (frame: { height: number }) => Math.min(60, frame.height / 4);

function geometry(model: DiagramReadonly<DiagramModel>, issues: Map<string, NotationIssues>): void {
    const projected = projectDiagramSequence(model);
    const byId = new Map(projected.nodes.map((n) => [n.id, n]));
    const byConnector = new Map(projected.connectors.map((c) => [c.id, c]));

    model.nodes.forEach((record, i) => {
        if (!ownsNotation(record, SEQUENCE_MODULE_ID)) return;

        const canonical = byId.get(record.id);

        if (!canonical) return;

        const add = (path: string, message: string) => {
            const key = `/nodes/${i}`;

            if (!issues.has(key)) issues.set(key, new NotationIssues());

            issues.get(key)!.add(path, message);
        };

        if (record.rotation !== 0) add('/rotation', 'The Sequence profile does not allow rotation.');

        if (!jsonEqual(record.bounds, canonical.bounds)) add('/bounds', 'The geometry must follow the semantic data; edit it through the Sequence editor.');

        if (!jsonEqual(record.labels, canonical.labels)) add('/labels', 'The labels must show the semantic data.');

        if (!jsonEqual(record.ports, canonical.ports)) add('/ports', 'The ports must match the occurrences.');
    });

    model.connectors.forEach((record, i) => {
        if (!ownsNotation(record, SEQUENCE_MODULE_ID)) return;

        const canonical = byConnector.get(record.id);

        if (!canonical) return;

        const key = `/connectors/${i}`;

        if (
            !jsonEqual(
                { s: record.source, t: record.target, d: record.targetDecorator, dash: record.strokeDash, l: record.labels },
                { s: canonical.source, t: canonical.target, d: canonical.targetDecorator, dash: canonical.strokeDash, l: canonical.labels }
            )
        ) {
            if (!issues.has(key)) issues.set(key, new NotationIssues());

            issues.get(key)!.add('', 'The message must connect its occurrences and show its description.');
        }
    });
}

/** The errors of a Sequence model. Records without a Sequence envelope are not looked at. */
export function validateDiagramSequence(model: DiagramReadonly<DiagramModel>): DiagramDiagnostic[] {
    const issues = new Map<string, NotationIssues>();
    const out: DiagramDiagnostic[] = [];
    const shape = (key: string, record: { extensions?: unknown }, label: string) => {
        const envelope = notationEnvelopeOf(record as never);

        if (!envelope || envelope.module !== SEQUENCE_MODULE_ID) return false;

        if (envelope.unresolved === true) out.push(notationDiagnostic(`${key}/extensions/primeuiNotation`, 'An unresolved Sequence payload needs repair before it is active.'));
        else if (envelope.version !== 1) out.push(notationDiagnostic(`${key}/extensions/primeuiNotation/version`, 'Unsupported Sequence version.'));
        else {
            const found = sequenceDataIssues(envelope.data);

            out.push(...issuesToDiagnostics(`${key}/extensions/primeuiNotation/data`, found));

            if (!found.length) return true;
        }

        void label;

        return false;
    };

    let sound = true;

    model.pages.forEach((page, i) => {
        if (!shape(`/pages/${i}`, page, 'page')) sound = sound && !ownsNotation(page as never, SEQUENCE_MODULE_ID);
    });
    model.nodes.forEach((n, i) => {
        if (!shape(`/nodes/${i}`, n, 'node')) sound = sound && !ownsNotation(n, SEQUENCE_MODULE_ID);
    });
    model.connectors.forEach((c, i) => {
        if (!shape(`/connectors/${i}`, c, 'connector')) sound = sound && !ownsNotation(c, SEQUENCE_MODULE_ID);
    });

    if (!sound || out.length) return out;

    const s = sequenceStructure(model);

    structural(model, s, issues);

    const found = () => [...issues.values()].reduce((n, i) => n + i.list.length, 0);

    if (!found()) {
        placement(model, s, issues);
        geometry(model, issues);
    }

    for (const [base, found] of issues) out.push(...issuesToDiagnostics(base, found.list));

    return out;
}

/** Completeness warnings: valid but unfinished authoring. */
export function diagramSequenceWarnings(doc: DiagramReadonly<DiagramModel>): { id: string; message: string }[] {
    const s = sequenceStructure(doc);
    const out: { id: string; message: string }[] = [];

    for (const [id, { data }] of s.messages) {
        if (data.sort === 'reply' && !data.replyTo) out.push({ id, message: 'The reply is not bound to a call.' });

        if (!data.name.trim()) out.push({ id, message: 'The message has no name.' });
    }

    for (const [id, { data }] of s.executions) if (!data.name.trim()) out.push({ id, message: 'The execution has no name.' });

    for (const id of s.operands.keys()) {
        const owned = [...s.occurrences.values(), ...s.executionOccurrences.values()].some((o) => o.data.scopeId === id) || [...s.fragments.values()].some((f) => f.data.scopeId === id);

        if (!owned) out.push({ id, message: 'The operand has no content yet.' });
    }

    return out;
}
