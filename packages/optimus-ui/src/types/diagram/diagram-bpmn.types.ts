/**
 * The BPMN notation of the diagram: descriptive BPMN 2.0.2 profiles stored in `extensions.primeuiNotation`, the page catalogs,
 * the XML interchange contract and the diagnostics they report. Everything here is inert data; nothing is executed.
 */
import type { DiagramModel, DiagramReadonly } from './diagram-model.types';
import type { DiagramTransactionResult } from './diagram-store.types';

/** The event triggers of the descriptive profile. IDs name model records, never a second graph. */
export type DiagramBpmnTrigger = 'none' | 'message' | 'timer' | 'signal' | 'terminate' | 'error' | 'escalation' | 'cancel' | 'conditional' | 'compensation' | 'link' | 'multiple' | 'parallelMultiple';

/** One constituent of an event. Local definition IDs are unique within one event; references and expressions are inert text. */
export type DiagramBpmnEventDefinition = { id: string } & ({ kind: 'message' | 'signal' | 'error' | 'escalation'; reference?: string } | { kind: 'timer' | 'conditional'; expression?: string });

export interface DiagramBpmnEventProperties {
    definitions?: readonly DiagramBpmnEventDefinition[];
    link?: { name: string; targetId?: string };
    compensation?: { activityId?: string; waitForCompletion?: boolean };
}

/** Omission means no loop; expressions are bounded inert modeling text. */
export type DiagramBpmnLoop = { kind: 'standard'; testBefore?: boolean; condition?: string; maximum?: number } | { kind: 'multiInstance'; sequential?: boolean; cardinality?: string; completionCondition?: string };

export interface DiagramBpmnAdHoc {
    ordering?: 'parallel' | 'sequential';
    completionCondition?: string;
    cancelRemainingInstances?: boolean;
}

/** Only a process page in this model is callable; never an external resolution hint. */
export interface DiagramBpmnCalledElement {
    documentId: string;
    processId: string;
}

/** IDs are local to an activity or event, unique across both IO directions. */
export interface DiagramBpmnIOItem {
    id: string;
    name?: string;
    itemDefinitionId?: string;
    isCollection?: boolean;
    state?: string;
}

export interface DiagramBpmnIO {
    inputs: readonly DiagramBpmnIOItem[];
    outputs: readonly DiagramBpmnIOItem[];
}

/** Portable page-local catalog. Definition IDs are independent of visual reference IDs. */
export interface DiagramBpmnItemDefinition {
    id: string;
    name?: string;
    structure?: string;
    isCollection?: boolean;
}

export type DiagramBpmnDataDefinition = { id: string; name?: string; itemDefinitionId?: string } & ({ kind: 'object'; processId: string; scopeId: string; isCollection?: boolean } | { kind: 'store'; capacity?: number; isUnlimited?: boolean });

export interface DiagramBpmnDataCatalog {
    version: 1;
    items: readonly DiagramBpmnItemDefinition[];
    definitions: readonly DiagramBpmnDataDefinition[];
}

/** Page-local root categories. Membership is logical, independent of canvas parentage and enclosure. */
export interface DiagramBpmnCategoryCatalog {
    version: 1;
    categories: readonly { id: string; name?: string; values: readonly { id: string; value?: string; memberIds: readonly string[] }[] }[];
}

export interface DiagramBpmnPage {
    kind: 'process' | 'collaboration';
    dataCatalog?: DiagramBpmnDataCatalog;
    categoryCatalog?: DiagramBpmnCategoryCatalog;
}

export type DiagramBpmnNode = { processId: string; scopeId: string; defaultFlowId?: string; io?: DiagramBpmnIO } & (
    | ({ kind: 'event'; position: 'start' | 'intermediateCatch' | 'intermediateThrow' | 'end'; trigger: DiagramBpmnTrigger; interrupting?: boolean } & DiagramBpmnEventProperties)
    | ({ kind: 'boundary'; trigger: Exclude<DiagramBpmnTrigger, 'none' | 'terminate' | 'link'>; attachedToId: string; interrupting: boolean } & DiagramBpmnEventProperties)
    | { kind: 'task'; task: 'none' | 'user' | 'service' | 'send' | 'receive' | 'manual' | 'script' | 'businessRule'; isForCompensation?: boolean; loop?: DiagramBpmnLoop; script?: string; scriptFormat?: string; implementation?: string }
    | { kind: 'call'; calledElement?: DiagramBpmnCalledElement; isForCompensation?: boolean; loop?: DiagramBpmnLoop }
    | { kind: 'subprocess'; subprocess: 'ordinary' | 'event' | 'transaction' | 'adHoc'; collapsed: boolean; isForCompensation?: boolean; loop?: DiagramBpmnLoop; adHoc?: DiagramBpmnAdHoc }
    | { kind: 'participant'; laneMode?: 'body' }
    | ({ kind: 'gateway' } & (
          | { gateway: 'exclusive' | 'inclusive' | 'parallel'; activationCondition?: never; instantiate?: never; eventGatewayType?: never }
          | { gateway: 'complex'; activationCondition?: string; instantiate?: never; eventGatewayType?: never }
          | { gateway: 'eventBased'; instantiate?: boolean; eventGatewayType?: 'exclusive' | 'parallel'; activationCondition?: never }
      ))
    | { kind: 'dataReference'; dataKind: 'object' | 'store'; definitionId?: string; state?: string }
    | ({ kind: 'dataInput' } & Omit<DiagramBpmnIOItem, 'id'>)
    | ({ kind: 'dataOutput' } & Omit<DiagramBpmnIOItem, 'id'>)
    | { kind: 'group'; categoryValueId?: string }
    | { kind: 'annotation' }
);

export type DiagramBpmnFlow = { processId: string; scopeId: string } & (
    | { kind: 'sequence'; condition?: string }
    | { kind: 'association'; direction: 'none' | 'one' | 'both' }
    | { kind: 'message'; messageVisibleKind?: 'initiating' | 'non_initiating' }
    | { kind: 'dataAssociation'; direction: 'input' | 'output'; ioId: string }
);

/** A completeness notice about valid unfinished work. Warnings never reject a transaction. */
export interface DiagramBpmnWarning {
    code: string;
    id: string;
    message: string;
}

// XML interchange

export interface DiagramBpmnXmlOptions {
    /** Absolute namespace URI; never fetched. Default urn:primeui:diagram:bpmn. */
    targetNamespace?: string;
    /** Per-element identities and presentation, never an opaque model. Default true. */
    extensions?: boolean;
    /** Inert QName and timer descriptors: preserve in owned extensions or reject. Default preserve. */
    descriptors?: 'preserve' | 'reject';
    /** Authored cubic paths: reject or flatten with a reported absolute drawing-unit error. Default flatten. */
    curves?: 'flatten' | 'reject';
    /** Between 0.01 and 10 drawing units, default 0.25. */
    curveError?: number;
    /** UTF-8 output ceiling, default and maximum 8 MiB. */
    maxBytes?: number;
    /** Model node plus connector ceiling, default and maximum 5000. */
    maxRecords?: number;
    /** Per-edge flattened waypoint ceiling, default and maximum 4096. */
    maxWaypoints?: number;
}

export interface DiagramBpmnXmlReadOptions {
    /** Unknown elements and attributes: reject by default, or omit with explicit loss diagnostics. */
    unsupported?: 'reject' | 'omit';
    /** Restore only validated ancillary owned metadata. Standard graph and DI always win. Default true. */
    extensions?: boolean;
    /** Input UTF-8 byte ceiling; default and hard maximum 8 MiB. */
    maxBytes?: number;
    /** XML nesting ceiling; default and hard maximum 64. */
    maxDepth?: number;
    /** Markup, attribute and entity token ceiling; default and hard maximum 200000. */
    maxTokens?: number;
    /** Decoded text and attribute UTF-16 unit ceiling; default and hard maximum 8000000. */
    maxText?: number;
    /** Canvas record ceiling, enforced during parse and mapping; default and hard maximum 5000. */
    maxRecords?: number;
    /** Distinct diagnostic ceiling; default and hard maximum 1000. Identical notices aggregate; saturation rejects. */
    maxDiagnostics?: number;
}

export interface DiagramBpmnXmlDiagnostic {
    severity: 'info' | 'warning' | 'error';
    code: string;
    path: string;
    id?: string;
    /** Repeated identical compatibility notices share the first location and an occurrence count. */
    occurrences?: number;
    message: string;
    representation: 'standard' | 'extension' | 'approximation' | 'loss' | 'incomplete';
}

/** XML identity domains are distinct even when native strings coincide. */
export interface DiagramBpmnXmlIdentity {
    domain: string;
    pageId: string;
    ownerId: string;
    nativeId: string;
    xmlId: string;
}

export type DiagramBpmnXmlResult = { ok: true; xml: string; bytes: number; identities: readonly DiagramBpmnXmlIdentity[]; diagnostics: readonly DiagramBpmnXmlDiagnostic[] } | { ok: false; diagnostics: readonly DiagramBpmnXmlDiagnostic[] };

export type DiagramBpmnXmlReadResult =
    { ok: true; model: DiagramReadonly<DiagramModel>; identities: readonly DiagramBpmnXmlIdentity[]; diagnostics: readonly DiagramBpmnXmlDiagnostic[] } | { ok: false; diagnostics: readonly DiagramBpmnXmlDiagnostic[] };

/** Detached import preparation. Acceptance uses the Session connection approval lane and one Store replacement. */
export interface DiagramBpmnXmlImportState {
    status: 'idle' | 'loading' | 'preview' | 'pending-approval' | 'pending-store' | 'committed' | 'error' | 'cancelled' | 'stale' | 'disposed';
    candidate?: Extract<DiagramBpmnXmlReadResult, { ok: true }>;
    revision?: number;
    requestId?: string;
    diagnostics: readonly DiagramBpmnXmlDiagnostic[];
    transaction?: DiagramTransactionResult;
}
