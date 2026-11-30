/**
 * The saved data of the UML Sequence profile: an explicit Interaction (the `sd` frame) with participants, lifelines, ordered occurrences,
 * executions, messages and combined fragments. Positions and heights are drawing coordinates, not elapsed time.
 */

export type DiagramSequenceMessageSort = 'synchCall' | 'asynchCall' | 'asynchSignal' | 'reply' | 'create' | 'delete';

export type DiagramSequenceOperator = 'alt' | 'opt' | 'loop' | 'par' | 'seq' | 'strict' | 'break' | 'critical' | 'neg' | 'assert';

/** Descriptive Sequence profile; no execution, literal time scale or trace evaluation. */
export interface DiagramSequenceOwnership {
    /** The sd frame is the sole Interaction authority, independent of the page ID. */
    interactionId: string;
    /** Enclosing Interaction or InteractionOperand identity. */
    scopeId: string;
}

export interface DiagramSequenceMessage {
    kind: 'message';
    sort: DiagramSequenceMessageSort;
    name: string;
    /** Inert display text; no Operation/Signal signature resolution. */
    arguments: string;
    sendId: string;
    receiveId: string;
    /** Optional explicit synchronous-call binding; an absent reply binding warns while authoring. */
    replyTo?: string;
    interactionId: string;
    scopeId: string;
}

export type DiagramSequenceNode =
    | { kind: 'interaction'; name: string }
    | (DiagramSequenceOwnership &
          (
              | { kind: 'fragment'; operator: DiagramSequenceOperator; name: string; covered: string[]; operands: string[]; position: number; loop?: { min: number; max: number | 'unbounded' } }
              | { kind: 'operand'; fragmentId: string; guard: string; height: number }
              | { kind: 'participant'; name: string; typeName: string; profile: 'object' | 'actor'; lifelineId: string }
              | { kind: 'lifeline'; participantId: string; occurrences: string[] }
              | { kind: 'occurrence'; lifelineId: string; position: number; portId: string; role: 'send' | 'receive'; messageId: string }
              | { kind: 'executionOccurrence'; lifelineId: string; position: number; executionId: string }
              | { kind: 'execution'; name: string; lifelineId: string; startId: string; finishId: string; offset: number }
          ));

export type DiagramSequenceData = DiagramSequenceNode | DiagramSequenceMessage | { kind: 'page' };

/** One end of a message: the lifeline it touches and the drawing position of its occurrence. */
export interface DiagramSequenceMessageEndInput {
    lifelineId: string;
    position: number;
}
