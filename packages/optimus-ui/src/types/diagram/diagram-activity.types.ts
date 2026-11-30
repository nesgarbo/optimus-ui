/**
 * The UML Activity profile: a descriptive model of actions and their relationships. Diagram draws and validates it; it does not move
 * tokens or evaluate action, guard or datatype text.
 */

/** The page that is the identity of an Activity. */
export interface DiagramActivityPage {
    kind: 'activity';
    name: string;
}

/** Which Activity owns a node or relation (`activityId`, the actual owning page) and which scope it sits in (`scopeId`: that page or a StructuredActivityNode). */
export interface DiagramActivityOwnership {
    activityId: string;
    scopeId: string;
}

export type DiagramActivityControlKind = 'initial' | 'activityFinal' | 'flowFinal' | 'decision' | 'merge' | 'fork' | 'join';

export type DiagramActivityTrigger = { kind: 'signal'; signal: string } | { kind: 'time'; expression: string; relative: boolean } | { kind: 'change'; expression: string };

export type DiagramActivityNode = DiagramActivityOwnership &
    (
        | { kind: 'action'; name: string; pins: string[] }
        | { kind: 'sendSignal'; name: string; pins: string[]; signal: string; target: string }
        | { kind: 'acceptEvent'; name: string; pins: string[]; trigger: DiagramActivityTrigger; unmarshall: false }
        | { kind: 'structured'; name: string; pins: string[] }
        | { kind: 'partition'; name: string; members: string[]; orientation: 'horizontal' | 'vertical'; isDimension: boolean; parentPartitionId?: string }
        | { kind: 'note'; name: string; text: string }
        | { kind: 'object'; name: string; datatype?: string; state?: string }
        | { kind: DiagramActivityControlKind; name: string }
        | {
              kind: 'pin';
              name: string;
              ownerActionId: string;
              direction: 'input' | 'output';
              portId: string;
              /** Only StructuredActivity pins: independent inner endpoint with reversed direction. */
              innerPortId?: string;
              datatype?: string;
              state?: string;
              /** Optional exact-match connection tag, not datatype/subtyping inference. */
              connectionType?: string;
              /** Number of graphical links, not UML token multiplicity. */
              capacity?: number;
          }
    );

export interface DiagramActivityFlow extends DiagramActivityOwnership {
    kind: 'controlFlow' | 'objectFlow';
    name?: string;
    guard?: string;
    /** Only on a supplemental ObjectFlow into a Decision. */
    decisionInput?: true;
}

export interface DiagramActivityExceptionHandler extends DiagramActivityOwnership {
    kind: 'exceptionHandler';
    protectedNodeId: string;
    handlerBodyId: string;
    exceptionInputId: string;
    exceptionTypes: string[];
    name?: string;
}

export interface DiagramActivityAnnotation extends DiagramActivityOwnership {
    kind: 'annotation';
    name?: string;
}

export type DiagramActivityRelation = DiagramActivityFlow | DiagramActivityExceptionHandler | DiagramActivityAnnotation;

export type DiagramActivityData = DiagramActivityPage | DiagramActivityNode | DiagramActivityRelation;
