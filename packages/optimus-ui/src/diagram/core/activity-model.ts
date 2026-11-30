/**
 * The UML Activity profile: saved data (`extensions.primeuiNotation` of the `activity` module), strict reading, and the derived facts the
 * factories, validators and editors share. Descriptive only: nothing here moves tokens or evaluates text.
 *
 * @module diagram/core/activity-model
 */
import type {
    DiagramActivityAnnotation,
    DiagramActivityData,
    DiagramActivityExceptionHandler,
    DiagramActivityFlow,
    DiagramActivityNode,
    DiagramActivityRelation,
    DiagramActivityTrigger,
    DiagramJsonValue,
    DiagramModel,
    DiagramReadonly,
    DiagramRecord
} from '@openng/optimus-ui/types/diagram';
import { NotationIssues, createNotationEnvelope, isRecordObject, readNotationData } from './notation-support';

export const ACTIVITY_MODULE_ID = 'activity';
export const ACTIVITY_VERSION = 1;

/** Every kind of Activity node, in presentation order. */
export const DIAGRAM_ACTIVITY_NODE_KINDS = ['action', 'object', 'pin', 'initial', 'activityFinal', 'flowFinal', 'decision', 'merge', 'fork', 'join', 'sendSignal', 'acceptEvent', 'structured', 'partition', 'note'] as const;

export const ACTIVITY_LIMITS = Object.freeze({ name: 128, text: 256, pins: 64, exceptionTypes: 16, members: 512 });

export const ACTIVITY_CONTROL_KINDS = ['initial', 'activityFinal', 'flowFinal', 'decision', 'merge', 'fork', 'join'] as const;

type Data = DiagramReadonly<DiagramActivityData>;
type Node = DiagramReadonly<DiagramActivityNode>;

const FLOW_KINDS = ['controlFlow', 'objectFlow'] as const;
const RELATION_KINDS = ['controlFlow', 'objectFlow', 'exceptionHandler', 'annotation'] as const;

/** The saved envelope of Activity data. */
export function activityEnvelope(data: Data): DiagramJsonValue {
    return createNotationEnvelope(ACTIVITY_MODULE_ID, ACTIVITY_VERSION, data);
}

export function isActivityRelation(data: Data): data is DiagramReadonly<DiagramActivityRelation> {
    return (RELATION_KINDS as readonly string[]).includes(data.kind);
}

export const isActivityControl = (data: Data): boolean => (ACTIVITY_CONTROL_KINDS as readonly string[]).includes(data.kind);

/** Nodes that own ordered pins. */
export function activityHasPins(data: Data | undefined): data is DiagramReadonly<Extract<DiagramActivityNode, { pins: string[] }>> {
    return !!data && (data.kind === 'action' || data.kind === 'sendSignal' || data.kind === 'acceptEvent' || data.kind === 'structured');
}

/** Whether the node writes its text inside its shape: the others put it outside, above or in a header. */
export function activityInterior(data: Node): boolean {
    return data.kind === 'action' || data.kind === 'object' || data.kind === 'sendSignal' || data.kind === 'note' || (data.kind === 'acceptEvent' && data.trigger.kind !== 'time');
}

/** A trigger described in words. */
export function activityTriggerText(trigger: DiagramReadonly<DiagramActivityTrigger>): string {
    return trigger.kind === 'signal' ? trigger.signal : trigger.kind === 'time' ? (trigger.relative ? trigger.expression : `at ${trigger.expression}`) : trigger.expression;
}

/** The text drawn for a node. */
export function activityNodeText(d: Node): string {
    switch (d.kind) {
        case 'object':
            return d.name + (d.datatype ? `: ${d.datatype}` : '') + (d.state ? ` [${d.state}]` : '');

        case 'sendSignal':
            return d.signal || d.name;

        case 'acceptEvent': {
            const trigger = activityTriggerText(d.trigger);

            return d.name && trigger ? `${d.name}: ${trigger}` : d.name || trigger;
        }

        case 'structured':
            return `«structured» ${d.name}`.trim();

        case 'note':
            return d.text;

        default:
            return d.name;
    }
}

/** The text drawn on a flow: its name and guard. */
export function activityFlowText(d: DiagramReadonly<DiagramActivityFlow>): string {
    const guard = d.guard ? `[${d.guard}]` : '';

    return [d.name, guard].filter(Boolean).join(' ');
}

/** The text drawn on a handler or annotation relation. */
export function activityRelationText(data: DiagramReadonly<DiagramActivityExceptionHandler | DiagramActivityAnnotation>): string {
    return data.kind === 'exceptionHandler' ? [data.name, data.exceptionTypes.join(', ')].filter(Boolean).join(' · ') : (data.name ?? '');
}

/** The ID of the symbol that draws a node. */
export function activitySymbolId(data: Node): string {
    if (data.kind === 'acceptEvent' && data.trigger.kind === 'time') return 'activity.acceptTime';

    if (data.kind === 'partition') return data.orientation === 'vertical' ? 'activity.partitionVertical' : 'activity.partitionHorizontal';

    return `activity.${data.kind}`;
}

/** The ports of a pin node: the outer one, and for a structured owner the inner one with the reverse direction. */
export const ACTIVITY_PIN_SIZE = 16;

export const activityPortId = (pinId: string): string => `${pinId}:port`;

export const activityInnerPortId = (pinId: string): string => `${pinId}:inner`;

export const activityResultPinId = (nodeId: string): string => `${nodeId}:result`;

// ---- reading -------------------------------------------------------------------------------------------------------------

const PIN_KEYS = ['kind', 'name', 'ownerActionId', 'direction', 'portId', 'innerPortId', 'datatype', 'state', 'connectionType', 'capacity', 'activityId', 'scopeId'];

function checkTrigger(issues: NotationIssues, value: unknown, path: string): void {
    if (!issues.shape(value, path, ['kind', 'signal', 'expression', 'relative'], ['kind'])) return;

    if (!issues.oneOf(value['kind'], `${path}/kind`, ['signal', 'time', 'change'] as const)) return;

    const allowed = value['kind'] === 'signal' ? ['kind', 'signal'] : value['kind'] === 'time' ? ['kind', 'expression', 'relative'] : ['kind', 'expression'];

    issues.shape(value, path, allowed, allowed);

    if (value['kind'] === 'signal') issues.text(value['signal'], `${path}/signal`, ACTIVITY_LIMITS.text);
    else issues.text(value['expression'], `${path}/expression`, ACTIVITY_LIMITS.text);

    if (value['kind'] === 'time') issues.bool(value['relative'], `${path}/relative`);
}

function checkIds(issues: NotationIssues, value: unknown, path: string, max: number): void {
    if (!issues.array(value, path, max)) return;

    const seen = new Set<string>();

    value.forEach((id, i) => {
        if (issues.id(id, `${path}/${i}`)) issues.unique(seen, id, `${path}/${i}`);
    });
}

/** Strict structure check of one Activity record's data. */
export function checkActivityData(data: unknown, path: string, issues: NotationIssues): void {
    if (!isRecordObject(data)) {
        issues.add(path, 'Must be an object.');

        return;
    }

    const kind = data['kind'];

    if (kind === 'activity') {
        issues.shape(data, path, ['kind', 'name'], ['kind', 'name']);
        issues.text(data['name'], `${path}/name`, ACTIVITY_LIMITS.name);

        return;
    }

    const common = ['kind', 'activityId', 'scopeId'];
    const withOwner = (extra: readonly string[], required: readonly string[]) => issues.shape(data, path, [...common, ...extra], [...common, ...required]);

    if (typeof kind === 'string' && (FLOW_KINDS as readonly string[]).includes(kind)) {
        withOwner(['name', 'guard', 'decisionInput'], []);

        if (data['name'] !== undefined) issues.text(data['name'], `${path}/name`, ACTIVITY_LIMITS.name);

        if (data['guard'] !== undefined) issues.text(data['guard'], `${path}/guard`, ACTIVITY_LIMITS.text);

        if (data['decisionInput'] !== undefined && data['decisionInput'] !== true) issues.add(`${path}/decisionInput`, 'Must be true when present.');
    } else if (kind === 'exceptionHandler') {
        withOwner(['protectedNodeId', 'handlerBodyId', 'exceptionInputId', 'exceptionTypes', 'name'], ['protectedNodeId', 'handlerBodyId', 'exceptionInputId', 'exceptionTypes']);
        issues.id(data['protectedNodeId'], `${path}/protectedNodeId`);
        issues.id(data['handlerBodyId'], `${path}/handlerBodyId`);
        issues.id(data['exceptionInputId'], `${path}/exceptionInputId`);

        if (issues.array(data['exceptionTypes'], `${path}/exceptionTypes`, ACTIVITY_LIMITS.exceptionTypes)) data['exceptionTypes'].forEach((t, i) => issues.text(t, `${path}/exceptionTypes/${i}`, ACTIVITY_LIMITS.name, true));

        if (data['name'] !== undefined) issues.text(data['name'], `${path}/name`, ACTIVITY_LIMITS.name);
    } else if (kind === 'annotation') {
        withOwner(['name'], []);

        if (data['name'] !== undefined) issues.text(data['name'], `${path}/name`, ACTIVITY_LIMITS.name);
    } else if (typeof kind === 'string' && (DIAGRAM_ACTIVITY_NODE_KINDS as readonly string[]).includes(kind)) {
        switch (kind) {
            case 'action':
            case 'structured':
                withOwner(['name', 'pins'], ['name', 'pins']);
                break;

            case 'sendSignal':
                withOwner(['name', 'pins', 'signal', 'target'], ['name', 'pins', 'signal', 'target']);
                issues.text(data['signal'], `${path}/signal`, ACTIVITY_LIMITS.text);
                issues.text(data['target'], `${path}/target`, ACTIVITY_LIMITS.text);
                break;

            case 'acceptEvent':
                withOwner(['name', 'pins', 'trigger', 'unmarshall'], ['name', 'pins', 'trigger', 'unmarshall']);
                checkTrigger(issues, data['trigger'], `${path}/trigger`);

                if (data['unmarshall'] !== false) issues.add(`${path}/unmarshall`, 'Unmarshalling is not modeled; it must be false.');

                break;

            case 'partition':
                withOwner(['name', 'members', 'orientation', 'isDimension', 'parentPartitionId'], ['name', 'members', 'orientation', 'isDimension']);
                checkIds(issues, data['members'], `${path}/members`, ACTIVITY_LIMITS.members);
                issues.oneOf(data['orientation'], `${path}/orientation`, ['horizontal', 'vertical'] as const);
                issues.bool(data['isDimension'], `${path}/isDimension`);

                if (data['parentPartitionId'] !== undefined) issues.id(data['parentPartitionId'], `${path}/parentPartitionId`);

                break;

            case 'note':
                withOwner(['name', 'text'], ['name', 'text']);
                issues.text(data['text'], `${path}/text`, ACTIVITY_LIMITS.text);
                break;

            case 'object':
                withOwner(['name', 'datatype', 'state'], ['name']);

                if (data['datatype'] !== undefined) issues.text(data['datatype'], `${path}/datatype`, ACTIVITY_LIMITS.text);

                if (data['state'] !== undefined) issues.text(data['state'], `${path}/state`, ACTIVITY_LIMITS.text);

                break;

            case 'pin':
                issues.shape(data, path, PIN_KEYS, [...common, 'name', 'ownerActionId', 'direction', 'portId']);
                issues.id(data['ownerActionId'], `${path}/ownerActionId`);
                issues.oneOf(data['direction'], `${path}/direction`, ['input', 'output'] as const);
                issues.id(data['portId'], `${path}/portId`);

                if (data['innerPortId'] !== undefined) issues.id(data['innerPortId'], `${path}/innerPortId`);

                for (const key of ['datatype', 'state'] as const) if (data[key] !== undefined) issues.text(data[key], `${path}/${key}`, ACTIVITY_LIMITS.text);

                if (data['connectionType'] !== undefined) issues.text(data['connectionType'], `${path}/connectionType`, ACTIVITY_LIMITS.name, true);

                if (data['capacity'] !== undefined && !(typeof data['capacity'] === 'number' && Number.isInteger(data['capacity']) && data['capacity'] >= 1 && data['capacity'] <= 1024))
                    issues.add(`${path}/capacity`, 'Must be a whole number from 1 to 1024.');

                break;

            default:
                withOwner(['name'], ['name']);
        }

        if (kind !== 'pin' && kind !== 'object') {
            if ('name' in data) issues.text(data['name'], `${path}/name`, ACTIVITY_LIMITS.name);
        } else {
            issues.text(data['name'], `${path}/name`, ACTIVITY_LIMITS.name);
        }

        if (Array.isArray(data['pins'])) checkIds(issues, data['pins'], `${path}/pins`, ACTIVITY_LIMITS.pins);
    } else {
        issues.add(`${path}/kind`, 'The kind is not part of this profile.');

        return;
    }

    if (kind !== 'activity') {
        issues.id(data['activityId'], `${path}/activityId`);
        issues.id(data['scopeId'], `${path}/scopeId`);
    }
}

/** Whether `value` is valid Activity data. */
export function validDiagramActivity(value: unknown): boolean {
    const issues = new NotationIssues();

    checkActivityData(value, '', issues);

    return issues.list.length === 0;
}

/** The Activity data of a record: undefined when it has none, or the envelope or data is not supported and valid. */
export function readDiagramActivity(record: DiagramReadonly<DiagramRecord> | undefined): Data | undefined {
    if (!record) return undefined;

    const data = readNotationData(record, ACTIVITY_MODULE_ID, ACTIVITY_VERSION);

    return data && validDiagramActivity(data) ? (data as unknown as Data) : undefined;
}

// ---- graph ---------------------------------------------------------------------------------------------------------------

type NodeRecord = DiagramReadonly<DiagramModel>['nodes'][number];
type ConnectorRecord = DiagramReadonly<DiagramModel>['connectors'][number];

export interface ActivityNodeEntry {
    record: NodeRecord;
    data: Node;
    index: number;
}

export interface ActivityRelationEntry {
    record: ConnectorRecord;
    data: DiagramReadonly<DiagramActivityRelation>;
    index: number;
}

/** The Activity records of a model, indexed. Records without usable Activity data are left out. */
export interface ActivityGraph {
    nodes: Map<string, ActivityNodeEntry>;
    relations: Map<string, ActivityRelationEntry>;
    /** Page ID to name, for the pages that carry the Activity envelope. */
    pages: Map<string, string>;
}

export function activityGraph(model: DiagramReadonly<DiagramModel>): ActivityGraph {
    const graph: ActivityGraph = { nodes: new Map(), relations: new Map(), pages: new Map() };

    for (const page of model.pages) {
        const data = readDiagramActivity(page as DiagramReadonly<DiagramRecord>);

        if (data?.kind === 'activity') graph.pages.set(page.id, data.name);
    }

    model.nodes.forEach((record, index) => {
        const data = readDiagramActivity(record as DiagramReadonly<DiagramRecord>);

        if (data && !isActivityRelation(data) && data.kind !== 'activity') graph.nodes.set(record.id, { record, data: data as Node, index });
    });

    model.connectors.forEach((record, index) => {
        const data = readDiagramActivity(record as DiagramReadonly<DiagramRecord>);

        if (data && isActivityRelation(data)) graph.relations.set(record.id, { record, data, index });
    });

    return graph;
}

/** The scope a flow endpoint sits in: for the inner port of a structured pin it is the structured node itself. */
export function activityEndpointScope(graph: ActivityGraph, nodeId: string, portId: string | undefined): string | undefined {
    const entry = graph.nodes.get(nodeId);

    if (!entry) return undefined;

    if (entry.data.kind === 'pin' && portId !== undefined && portId === entry.data.innerPortId) return entry.data.ownerActionId;

    return entry.data.scopeId;
}

/** Whether a flow endpoint leaves its node (acts as a source): output pins, and the inner side of an input boundary pin. */
export function activityEndpointOutputs(graph: ActivityGraph, nodeId: string, portId: string | undefined): boolean | undefined {
    const entry = graph.nodes.get(nodeId);

    if (entry?.data.kind !== 'pin') return undefined;

    const inner = portId !== undefined && portId === entry.data.innerPortId;

    return (entry.data.direction === 'output') !== inner;
}
