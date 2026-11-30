/**
 * The UML Sequence profile: saved data, the envelope that carries it, strict shape checks and the derived presentation of messages.
 *
 * @module diagram/core/sequence-model
 */
import type { DiagramConnectorRecord, DiagramJsonValue, DiagramNodeRecord, DiagramPage, DiagramReadonly, DiagramRecord, DiagramSequenceData, DiagramSequenceMessage, DiagramSequenceMessageSort } from '@openng/optimus-ui/types/diagram';
import { createNotationEnvelope, isRecordObject, NotationIssues, readNotationData, type NotationIssue } from './notation-support';

/** The module ID the Sequence envelopes carry. */
export const SEQUENCE_MODULE_ID = 'sequence';

export const DIAGRAM_SEQUENCE_MESSAGE_SORTS = ['synchCall', 'asynchCall', 'asynchSignal', 'reply', 'create', 'delete'] as const;

export const DIAGRAM_SEQUENCE_OPERATORS = ['alt', 'opt', 'loop', 'par', 'seq', 'strict', 'break', 'critical', 'neg', 'assert'] as const;

/** The artwork kinds of the Sequence symbols. */
export const sequenceKinds = ['interaction', 'object', 'actor', 'lifeline', 'occurrence', 'destruction', 'execution', 'atomic', 'fragment', 'operand'] as const;

/** Limits of the profile. */
export const SEQUENCE_LIMITS = Object.freeze({ name: 128, arguments: 512, guard: 256, occurrences: 1000, covered: 100, operands: 32, depth: 16, position: 100000, minOperandHeight: 72, minInteractionWidth: 240, minInteractionHeight: 220, offset: 8 });

const NODE_KINDS = ['interaction', 'fragment', 'operand', 'participant', 'lifeline', 'occurrence', 'executionOccurrence', 'execution'] as const;

/** The envelope of a Sequence record: version 1. */
export function sequenceEnvelope(data: DiagramReadonly<DiagramSequenceData>): DiagramJsonValue {
    return createNotationEnvelope(SEQUENCE_MODULE_ID, 1, data);
}

const OWNERSHIP = ['interactionId', 'scopeId'];

/** Collects every shape finding of `value` as a Sequence record of `kind`. */
export function sequenceShapeIssues(value: unknown, issues: NotationIssues, base = ''): void {
    const kind = (value as { kind?: unknown } | null)?.kind;

    if (!isRecordObject(value)) {
        issues.add(base, 'Must be an object.');

        return;
    }

    const own = (extra: string[], required: string[] = extra) => issues.shape(value, base, ['kind', ...OWNERSHIP, ...extra], ['kind', ...OWNERSHIP, ...required]);
    const v = value as Record<string, unknown>;
    const id = (key: string) => key in v && issues.id(v[key], `${base}/${key}`);
    const text = (key: string, max: number, nonEmpty = false) => key in v && issues.text(v[key], `${base}/${key}`, max, nonEmpty);
    const all = (...checks: unknown[]) => checks.length;
    const position = () => {
        const p = v['position'];

        if (typeof p !== 'number' || !Number.isFinite(p) || p < 0 || p > SEQUENCE_LIMITS.position) issues.add(`${base}/position`, `Must be a finite number from 0 to ${SEQUENCE_LIMITS.position}.`);
    };

    switch (kind) {
        case 'page':
            issues.shape(value, base, ['kind'], ['kind']);

            return;
        case 'interaction':
            if (issues.shape(value, base, ['kind', 'name'], ['kind', 'name'])) text('name', SEQUENCE_LIMITS.name);

            return;
        case 'participant':
            if (!own(['name', 'typeName', 'profile', 'lifelineId'])) return;

            all(id('interactionId'), id('scopeId'), id('lifelineId'), text('name', SEQUENCE_LIMITS.name), text('typeName', SEQUENCE_LIMITS.name));
            issues.oneOf(v['profile'], `${base}/profile`, ['object', 'actor'] as const);

            return;
        case 'lifeline':
            if (!own(['participantId', 'occurrences'])) return;

            all(id('interactionId'), id('scopeId'), id('participantId'));
            if (issues.array(v['occurrences'], `${base}/occurrences`, SEQUENCE_LIMITS.occurrences)) {
                const seen = new Set<string>();

                (v['occurrences'] as unknown[]).forEach((o, i) => issues.id(o, `${base}/occurrences/${i}`) && issues.unique(seen, o as string, `${base}/occurrences/${i}`));
            }

            return;
        case 'occurrence':
            if (!own(['lifelineId', 'position', 'portId', 'role', 'messageId'])) return;

            all(id('interactionId'), id('scopeId'), id('lifelineId'), id('portId'), id('messageId'), position());
            issues.oneOf(v['role'], `${base}/role`, ['send', 'receive'] as const);

            return;
        case 'executionOccurrence':
            if (!own(['lifelineId', 'position', 'executionId'])) return;

            all(id('interactionId'), id('scopeId'), id('lifelineId'), id('executionId'), position());
            return;
        case 'execution':
            if (!own(['name', 'lifelineId', 'startId', 'finishId', 'offset'])) return;

            all(id('interactionId'), id('scopeId'), id('lifelineId'), id('startId'), id('finishId'), text('name', SEQUENCE_LIMITS.name));
            if (!Number.isInteger(v['offset']) || (v['offset'] as number) < 0 || (v['offset'] as number) > SEQUENCE_LIMITS.offset) issues.add(`${base}/offset`, `Must be an integer from 0 to ${SEQUENCE_LIMITS.offset}.`);

            return;
        case 'fragment': {
            if (!own(['operator', 'name', 'covered', 'operands', 'position', 'loop'], ['operator', 'name', 'covered', 'operands', 'position'])) return;

            all(id('interactionId'), id('scopeId'), text('name', SEQUENCE_LIMITS.name), position());
            issues.oneOf(v['operator'], `${base}/operator`, DIAGRAM_SEQUENCE_OPERATORS);

            for (const [key, max] of [
                ['covered', SEQUENCE_LIMITS.covered],
                ['operands', SEQUENCE_LIMITS.operands]
            ] as const) {
                if (!issues.array(v[key], `${base}/${key}`, max)) continue;

                const seen = new Set<string>();
                const list = v[key] as unknown[];

                if (!list.length) issues.add(`${base}/${key}`, 'Needs at least one item.');

                list.forEach((o, i) => issues.id(o, `${base}/${key}/${i}`) && issues.unique(seen, o as string, `${base}/${key}/${i}`));
            }

            if ('loop' in v) {
                if (issues.shape(v['loop'], `${base}/loop`, ['min', 'max'], ['min', 'max'])) {
                    const { min, max } = v['loop'] as Record<string, unknown>;

                    if (!Number.isSafeInteger(min) || (min as number) < 0) issues.add(`${base}/loop/min`, 'Must be a nonnegative safe integer.');

                    if (max !== 'unbounded' && !Number.isSafeInteger(max)) issues.add(`${base}/loop/max`, 'Must be a safe integer or "unbounded".');
                    else if (typeof max === 'number' && typeof min === 'number' && max < min) issues.add(`${base}/loop/max`, 'Must be at least the minimum.');
                }

                if (v['operator'] !== 'loop') issues.add(`${base}/loop`, 'Only a loop fragment has loop bounds.');
            } else if (v['operator'] === 'loop') issues.add(`${base}/loop`, 'A loop fragment needs loop bounds.');

            return;
        }
        case 'operand':
            if (!own(['fragmentId', 'guard', 'height'])) return;

            all(id('interactionId'), id('scopeId'), id('fragmentId'), text('guard', SEQUENCE_LIMITS.guard));
            if (typeof v['height'] !== 'number' || !Number.isFinite(v['height']) || v['height'] < SEQUENCE_LIMITS.minOperandHeight || v['height'] > SEQUENCE_LIMITS.position) {
                issues.add(`${base}/height`, `Must be a finite number from ${SEQUENCE_LIMITS.minOperandHeight} to ${SEQUENCE_LIMITS.position}.`);
            }

            return;
        case 'message':
            if (!issues.shape(value, base, ['kind', 'sort', 'name', 'arguments', 'sendId', 'receiveId', 'replyTo', 'interactionId', 'scopeId'], ['kind', 'sort', 'name', 'arguments', 'sendId', 'receiveId', 'interactionId', 'scopeId'])) return;

            issues.oneOf(v['sort'], `${base}/sort`, DIAGRAM_SEQUENCE_MESSAGE_SORTS);
            all(id('interactionId'), id('scopeId'), id('sendId'), id('receiveId'), text('name', SEQUENCE_LIMITS.name), text('arguments', SEQUENCE_LIMITS.arguments));
            if ('replyTo' in v) id('replyTo');

            return;
        default:
            issues.add(`${base}/kind`, `Must be one of: page, ${NODE_KINDS.join(', ')}, message.`);
    }
}

/** Whether `value` is a well formed Sequence data record. */
export function validDiagramSequence(value: unknown): value is DiagramSequenceData {
    const issues = new NotationIssues();

    sequenceShapeIssues(value, issues);

    return issues.list.length === 0;
}

/** The shape findings of one record's data. */
export function sequenceDataIssues(data: unknown): NotationIssue[] {
    const issues = new NotationIssues();

    sequenceShapeIssues(data, issues);

    return issues.list;
}

/** The supported, resolved Sequence data of a record, or `undefined` when it has none or it is not usable. */
export function readDiagramSequence(record: DiagramReadonly<DiagramRecord> | undefined): DiagramReadonly<DiagramSequenceData> | undefined {
    if (!record) return undefined;

    const data = readNotationData(record, SEQUENCE_MODULE_ID);

    return data && validDiagramSequence(data) ? (data as DiagramReadonly<DiagramSequenceData>) : undefined;
}

/** A page that holds a Sequence model. Its marker never becomes an Interaction ID. */
export function createDiagramSequencePage(id: string, name: string): DiagramPage {
    return { id, name, extensions: { primeuiNotation: sequenceEnvelope({ kind: 'page' }) as { [key: string]: DiagramJsonValue } } };
}

/** The text of a message: its name with the arguments in parentheses; a create or delete call carries its stereotype. */
export function sequenceMessageText(d: DiagramReadonly<DiagramSequenceMessage>): string {
    const call = d.arguments ? `${d.name}(${d.arguments})` : d.name;

    return d.sort === 'create' ? `«create» ${call}`.trim() : d.sort === 'delete' ? `«destroy» ${call}`.trim() : call;
}

/** The markers and dash a message sort is drawn with. */
export function sequenceMessageAppearance(sort: DiagramSequenceMessageSort): Pick<DiagramConnectorRecord, 'sourceDecorator' | 'targetDecorator' | 'strokeDash'> {
    switch (sort) {
        case 'synchCall':
        case 'delete':
            return { targetDecorator: { kind: 'arrow', size: 10 } };
        case 'reply':
        case 'create':
            return { targetDecorator: { kind: 'open-arrow', size: 10 }, strokeDash: [6, 4] };
        default:
            return { targetDecorator: { kind: 'open-arrow', size: 10 } };
    }
}

export type SequenceNodeRecord = DiagramReadonly<DiagramNodeRecord>;
