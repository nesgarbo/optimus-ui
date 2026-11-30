/**
 * The BPMN model: constants, the notation envelope, strict structural readers for nodes, flows and page catalogs, and the semantic
 * destination of a record. Pure functions over portable records; nothing here executes or resolves anything.
 *
 * @module diagram/core/bpmn-model
 */
import type { DiagramBpmnCategoryCatalog, DiagramBpmnDataCatalog, DiagramBpmnFlow, DiagramBpmnNode, DiagramBpmnPage, DiagramJsonValue, DiagramModel, DiagramNodeRecord, DiagramReadonly, DiagramRecord } from '@openng/optimus-ui/types/diagram';
import { isValidDiagramId } from './ids';

export const BPMN_MODULE_ID = 'bpmn';
export const BPMN_VERSION = 1;

export const BPMN_TASKS = ['none', 'user', 'service', 'send', 'receive', 'manual', 'script', 'businessRule'] as const;
export const BPMN_GATEWAYS = ['exclusive', 'inclusive', 'parallel', 'complex', 'eventBased'] as const;
export const BPMN_SUBPROCESSES = ['ordinary', 'event', 'transaction', 'adHoc'] as const;
export const BPMN_EVENT_TRIGGERS = {
    start: ['none', 'message', 'timer', 'signal', 'conditional', 'error', 'escalation', 'compensation', 'multiple', 'parallelMultiple'],
    intermediateCatch: ['message', 'timer', 'signal', 'conditional', 'link', 'multiple', 'parallelMultiple'],
    intermediateThrow: ['none', 'message', 'signal', 'escalation', 'compensation', 'link', 'multiple'],
    end: ['none', 'message', 'signal', 'terminate', 'error', 'escalation', 'cancel', 'compensation', 'multiple']
} as const;
export const BPMN_BOUNDARY_TRIGGERS = ['message', 'timer', 'signal', 'conditional', 'error', 'escalation', 'cancel', 'compensation', 'multiple', 'parallelMultiple'] as const;
export const BPMN_POSITIONS = ['start', 'intermediateCatch', 'intermediateThrow', 'end'] as const;
export const BPMN_SIDES = ['top', 'right', 'bottom', 'left'] as const;
export const BPMN_LIMITS = Object.freeze({
    text: 256,
    expression: 2048,
    script: 8192,
    scriptFormat: 128,
    implementation: 256,
    io: 16,
    definitions: 8,
    items: 64,
    dataDefinitions: 128,
    categories: 32,
    categoryValues: 32,
    members: 512,
    loopMaximum: 1_000_000,
    capacity: 1_000_000
});

type Rec = Record<string, unknown>;

export const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);
const has = (list: readonly string[], v: unknown): boolean => typeof v === 'string' && list.includes(v);
const str = (v: unknown, max: number): boolean => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const keysOk = (d: Rec, allowed: readonly string[]): boolean => Object.keys(d).every((k) => allowed.includes(k));
const optional = (d: Rec, key: string, test: (v: unknown) => boolean): boolean => d[key] === undefined || test(d[key]);
const bool = (v: unknown): boolean => typeof v === 'boolean';
const int = (v: unknown, min: number, max: number): boolean => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

/** Drops `undefined` members so a record stays portable JSON. */
export function bpmnClean<T>(value: T): T {
    if (Array.isArray(value)) return value.map(bpmnClean) as unknown as T;

    if (isRec(value)) {
        const out: Rec = {};

        for (const [k, v] of Object.entries(value)) if (v !== undefined) out[k] = bpmnClean(v);

        return out as T;
    }

    return value;
}

/** The version-1 BPMN envelope that goes into `extensions.primeuiNotation`. */
export function bpmnEnvelope(data: DiagramBpmnNode | DiagramBpmnFlow | DiagramBpmnPage): DiagramJsonValue {
    return { module: BPMN_MODULE_ID, version: BPMN_VERSION, data: bpmnClean(data) as unknown as { [key: string]: DiagramJsonValue } };
}

// ---- structural readers ------------------------------------------------------------------------------------------------

const idOk = (v: unknown): boolean => isValidDiagramId(v);

export function bpmnIOItemValid(v: unknown): boolean {
    return (
        isRec(v) &&
        keysOk(v, ['id', 'name', 'itemDefinitionId', 'isCollection', 'state']) &&
        idOk(v['id']) &&
        optional(v, 'name', (x) => str(x, BPMN_LIMITS.text)) &&
        optional(v, 'itemDefinitionId', idOk) &&
        optional(v, 'isCollection', bool) &&
        optional(v, 'state', (x) => str(x, BPMN_LIMITS.text))
    );
}

/** Whether the `io` member of a node is a well-formed pair of local lists with distinct IDs. */
export function bpmnIOValid(d: Record<string, unknown>): boolean {
    const io = d['io'];

    if (io === undefined) return true;

    if (!isRec(io) || !keysOk(io, ['inputs', 'outputs']) || !Array.isArray(io['inputs']) || !Array.isArray(io['outputs'])) return false;

    const items = [...(io['inputs'] as unknown[]), ...(io['outputs'] as unknown[])];

    return items.length <= BPMN_LIMITS.io && items.every(bpmnIOItemValid) && new Set(items.map((i) => (i as Rec)['id'])).size === items.length;
}

/** Whether a data node (`dataReference`, `dataInput` or `dataOutput`) has well-formed own fields. */
export function bpmnDataNodeValid(d: Record<string, unknown>): boolean {
    if (d['kind'] === 'dataReference')
        return keysOk(d, COMMON.concat(['kind', 'dataKind', 'definitionId', 'state'])) && has(['object', 'store'], d['dataKind']) && optional(d, 'definitionId', idOk) && optional(d, 'state', (x) => str(x, BPMN_LIMITS.text));

    if (d['kind'] === 'dataInput' || d['kind'] === 'dataOutput')
        return (
            keysOk(d, COMMON.concat(['kind', 'name', 'itemDefinitionId', 'isCollection', 'state'])) &&
            optional(d, 'name', (x) => str(x, BPMN_LIMITS.text)) &&
            optional(d, 'itemDefinitionId', idOk) &&
            optional(d, 'isCollection', bool) &&
            optional(d, 'state', (x) => str(x, BPMN_LIMITS.text))
        );

    return false;
}

const COMMON = ['processId', 'scopeId', 'defaultFlowId', 'io'];

function loopValid(v: unknown): boolean {
    if (!isRec(v)) return false;

    if (v['kind'] === 'standard')
        return keysOk(v, ['kind', 'testBefore', 'condition', 'maximum']) && optional(v, 'testBefore', bool) && optional(v, 'condition', (x) => str(x, BPMN_LIMITS.expression)) && optional(v, 'maximum', (x) => int(x, 1, BPMN_LIMITS.loopMaximum));

    if (v['kind'] === 'multiInstance')
        return (
            keysOk(v, ['kind', 'sequential', 'cardinality', 'completionCondition']) &&
            optional(v, 'sequential', bool) &&
            optional(v, 'cardinality', (x) => str(x, BPMN_LIMITS.expression)) &&
            optional(v, 'completionCondition', (x) => str(x, BPMN_LIMITS.expression))
        );

    return false;
}

const DEFINITION_VALUE: Record<string, string> = { message: 'reference', signal: 'reference', error: 'reference', escalation: 'reference', timer: 'expression', conditional: 'expression' };

function definitionValid(v: unknown): boolean {
    if (!isRec(v) || !idOk(v['id']) || typeof v['kind'] !== 'string') return false;

    const field = DEFINITION_VALUE[v['kind']];

    if (!field) return false;

    return keysOk(v, ['id', 'kind', field]) && optional(v, field, (x) => str(x, field === 'reference' ? BPMN_LIMITS.text : BPMN_LIMITS.expression));
}

function eventPropertiesValid(d: Rec): boolean {
    const defs = d['definitions'];

    if (defs !== undefined && (!Array.isArray(defs) || defs.length < 1 || defs.length > BPMN_LIMITS.definitions || !defs.every(definitionValid) || new Set(defs.map((x) => (x as Rec)['id'])).size !== defs.length)) return false;

    const link = d['link'];

    if (link !== undefined && !(isRec(link) && keysOk(link, ['name', 'targetId']) && str(link['name'], BPMN_LIMITS.text) && optional(link, 'targetId', idOk))) return false;

    const comp = d['compensation'];

    return comp === undefined || (isRec(comp) && keysOk(comp, ['activityId', 'waitForCompletion']) && optional(comp, 'activityId', idOk) && optional(comp, 'waitForCompletion', bool));
}

const ALL_TRIGGERS = ['none', 'message', 'timer', 'signal', 'terminate', 'error', 'escalation', 'cancel', 'conditional', 'compensation', 'link', 'multiple', 'parallelMultiple'];
const EVENT_KEYS = ['definitions', 'link', 'compensation'];

/** The first structural problem of a node profile, or null. It never looks at other records. */
export function bpmnNodeProblem(d: unknown): string | null {
    if (!isRec(d)) return 'The BPMN node profile must be an object.';

    if (!idOk(d['processId']) || !idOk(d['scopeId'])) return 'processId and scopeId must be valid IDs.';

    if (!optional(d, 'defaultFlowId', idOk)) return 'defaultFlowId must be a valid ID.';

    if (!bpmnIOValid(d)) return 'The local IO is not valid.';

    const kind = d['kind'];
    const ok = (cond: boolean, message: string) => (cond ? null : message);

    switch (kind) {
        case 'event':
            return (
                ok(keysOk(d, COMMON.concat(['kind', 'position', 'trigger', 'interrupting'], EVENT_KEYS)), 'The event has unknown properties.') ??
                ok(has(BPMN_POSITIONS, d['position']) && has(ALL_TRIGGERS, d['trigger']), 'The event position or trigger is unknown.') ??
                ok(optional(d, 'interrupting', bool) && eventPropertiesValid(d), 'The event properties are not valid.')
            );

        case 'boundary':
            return (
                ok(keysOk(d, COMMON.concat(['kind', 'trigger', 'attachedToId', 'interrupting'], EVENT_KEYS)), 'The boundary event has unknown properties.') ??
                ok(has(BPMN_BOUNDARY_TRIGGERS, d['trigger']) && idOk(d['attachedToId']) && bool(d['interrupting']), 'The boundary event needs a trigger, a host and an interrupting flag.') ??
                ok(eventPropertiesValid(d), 'The event properties are not valid.')
            );

        case 'task': {
            const task = d['task'];

            return (
                ok(keysOk(d, COMMON.concat(['kind', 'task', 'isForCompensation', 'loop', 'script', 'scriptFormat', 'implementation'])), 'The task has unknown properties.') ??
                ok(has(BPMN_TASKS, task), 'The task type is unknown.') ??
                ok(optional(d, 'isForCompensation', bool) && optional(d, 'loop', loopValid), 'The task loop or compensation flag is not valid.') ??
                ok((d['script'] === undefined && d['scriptFormat'] === undefined) || task === 'script', 'Only a script task has a script.') ??
                ok(optional(d, 'script', (x) => str(x, BPMN_LIMITS.script)) && optional(d, 'scriptFormat', (x) => str(x, BPMN_LIMITS.scriptFormat)), 'The script or its format is not valid.') ??
                ok(d['implementation'] === undefined || (task === 'businessRule' && implementationValid(d['implementation'])), 'The rule implementation is not valid.')
            );
        }

        case 'call': {
            const target = d['calledElement'];

            return (
                ok(keysOk(d, COMMON.concat(['kind', 'calledElement', 'isForCompensation', 'loop'])), 'The call activity has unknown properties.') ??
                ok(target === undefined || (isRec(target) && keysOk(target, ['documentId', 'processId']) && idOk(target['documentId']) && idOk(target['processId'])), 'The called element is not valid.') ??
                ok(optional(d, 'isForCompensation', bool) && optional(d, 'loop', loopValid), 'The loop or compensation flag is not valid.')
            );
        }

        case 'subprocess': {
            const ad = d['adHoc'];

            return (
                ok(keysOk(d, COMMON.concat(['kind', 'subprocess', 'collapsed', 'isForCompensation', 'loop', 'adHoc'])), 'The subprocess has unknown properties.') ??
                ok(has(BPMN_SUBPROCESSES, d['subprocess']) && bool(d['collapsed']), 'The subprocess needs a type and a collapsed flag.') ??
                ok(optional(d, 'isForCompensation', bool) && optional(d, 'loop', loopValid), 'The loop or compensation flag is not valid.') ??
                ok(
                    ad === undefined ||
                        (d['subprocess'] === 'adHoc' &&
                            isRec(ad) &&
                            keysOk(ad, ['ordering', 'completionCondition', 'cancelRemainingInstances']) &&
                            optional(ad, 'ordering', (x) => has(['parallel', 'sequential'], x)) &&
                            optional(ad, 'completionCondition', (x) => str(x, BPMN_LIMITS.expression)) &&
                            optional(ad, 'cancelRemainingInstances', bool)),
                    'The ad-hoc properties are not valid.'
                )
            );
        }

        case 'participant':
            return ok(keysOk(d, COMMON.concat(['kind', 'laneMode'])) && optional(d, 'laneMode', (x) => x === 'body'), 'The participant is not valid.');

        case 'gateway': {
            const gateway = d['gateway'];

            return (
                ok(keysOk(d, COMMON.concat(['kind', 'gateway', 'activationCondition', 'instantiate', 'eventGatewayType'])), 'The gateway has unknown properties.') ??
                ok(has(BPMN_GATEWAYS, gateway), 'The gateway type is unknown.') ??
                ok(d['activationCondition'] === undefined || (gateway === 'complex' && str(d['activationCondition'], BPMN_LIMITS.expression)), 'Only a Complex gateway has an activation condition.') ??
                ok(
                    (d['instantiate'] === undefined && d['eventGatewayType'] === undefined) || (gateway === 'eventBased' && optional(d, 'instantiate', bool) && optional(d, 'eventGatewayType', (x) => has(['exclusive', 'parallel'], x))),
                    'Only an event-based gateway has instantiate and a mode.'
                )
            );
        }

        case 'dataReference':
        case 'dataInput':
        case 'dataOutput':
            return bpmnDataNodeValid(d) ? null : 'The data node is not valid.';

        case 'group':
            return ok(keysOk(d, COMMON.concat(['kind', 'categoryValueId'])) && optional(d, 'categoryValueId', idOk), 'The group is not valid.');

        case 'annotation':
            return ok(keysOk(d, COMMON.concat(['kind'])), 'The annotation has unknown properties.');

        default:
            return 'The BPMN node kind is unknown.';
    }
}

export function implementationValid(v: unknown): boolean {
    return typeof v === 'string' && v.length <= BPMN_LIMITS.implementation && (v === '##unspecified' || v === '##WebService' || /^[A-Za-z][A-Za-z0-9+.-]*:[^\s]+$/.test(v));
}

/** The first structural problem of a flow profile, or null. */
export function bpmnFlowProblem(d: unknown): string | null {
    if (!isRec(d)) return 'The BPMN flow profile must be an object.';

    if (!idOk(d['processId']) || !idOk(d['scopeId'])) return 'processId and scopeId must be valid IDs.';

    switch (d['kind']) {
        case 'sequence':
            return keysOk(d, ['processId', 'scopeId', 'kind', 'condition']) && optional(d, 'condition', (x) => str(x, BPMN_LIMITS.expression)) ? null : 'The sequence flow is not valid.';

        case 'association':
            return keysOk(d, ['processId', 'scopeId', 'kind', 'direction']) && has(['none', 'one', 'both'], d['direction']) ? null : 'The association needs a direction.';

        case 'message':
            return keysOk(d, ['processId', 'scopeId', 'kind', 'messageVisibleKind']) && optional(d, 'messageVisibleKind', (x) => has(['initiating', 'non_initiating'], x)) ? null : 'The message flow is not valid.';

        case 'dataAssociation':
            return keysOk(d, ['processId', 'scopeId', 'kind', 'direction', 'ioId']) && has(['input', 'output'], d['direction']) && idOk(d['ioId']) ? null : 'The data association needs a direction and a local IO ID.';

        default:
            return 'The BPMN flow kind is unknown.';
    }
}

/** Whether a page data catalog is structurally valid, with every internal reference resolved. */
export function bpmnDataCatalogValid(v: unknown): boolean {
    if (!isRec(v) || !keysOk(v, ['version', 'items', 'definitions']) || v['version'] !== 1 || !Array.isArray(v['items']) || !Array.isArray(v['definitions'])) return false;

    const items = v['items'] as unknown[];
    const defs = v['definitions'] as unknown[];

    if (items.length > BPMN_LIMITS.items || defs.length > BPMN_LIMITS.dataDefinitions) return false;

    const ids = new Set<string>();
    const itemMap = new Map<string, Rec>();

    for (const item of items) {
        if (!isRec(item) || !keysOk(item, ['id', 'name', 'structure', 'isCollection']) || !idOk(item['id']) || ids.has(item['id'] as string)) return false;

        if (!optional(item, 'name', (x) => str(x, BPMN_LIMITS.text)) || !optional(item, 'structure', (x) => str(x, BPMN_LIMITS.text)) || !optional(item, 'isCollection', bool)) return false;

        ids.add(item['id'] as string);
        itemMap.set(item['id'] as string, item);
    }

    for (const def of defs) {
        if (!isRec(def) || !idOk(def['id']) || ids.has(def['id'] as string)) return false;

        ids.add(def['id'] as string);

        if (!optional(def, 'name', (x) => str(x, BPMN_LIMITS.text)) || !optional(def, 'itemDefinitionId', idOk)) return false;

        if (def['itemDefinitionId'] !== undefined && !itemMap.has(def['itemDefinitionId'] as string)) return false;

        if (def['kind'] === 'object') {
            if (!keysOk(def, ['id', 'name', 'itemDefinitionId', 'kind', 'processId', 'scopeId', 'isCollection']) || !idOk(def['processId']) || !idOk(def['scopeId']) || !optional(def, 'isCollection', bool)) return false;

            if (def['itemDefinitionId'] !== undefined && def['isCollection'] !== undefined) return false;
        } else if (def['kind'] === 'store') {
            if (!keysOk(def, ['id', 'name', 'itemDefinitionId', 'kind', 'capacity', 'isUnlimited']) || !optional(def, 'capacity', (x) => int(x, 0, BPMN_LIMITS.capacity)) || !optional(def, 'isUnlimited', bool)) return false;
        } else return false;
    }

    return true;
}

/** Whether a page category catalog is structurally valid: unique IDs across categories and values, bounded members. */
export function bpmnCategoryCatalogValid(v: unknown): boolean {
    if (!isRec(v) || !keysOk(v, ['version', 'categories']) || v['version'] !== 1 || !Array.isArray(v['categories']) || v['categories'].length > BPMN_LIMITS.categories) return false;

    const ids = new Set<string>();

    for (const category of v['categories'] as unknown[]) {
        if (!isRec(category) || !keysOk(category, ['id', 'name', 'values']) || !idOk(category['id']) || ids.has(category['id'] as string) || !optional(category, 'name', (x) => str(x, BPMN_LIMITS.text))) return false;

        ids.add(category['id'] as string);

        if (!Array.isArray(category['values']) || category['values'].length > BPMN_LIMITS.categoryValues) return false;

        for (const value of category['values'] as unknown[]) {
            if (!isRec(value) || !keysOk(value, ['id', 'value', 'memberIds']) || !idOk(value['id']) || ids.has(value['id'] as string) || !optional(value, 'value', (x) => str(x, BPMN_LIMITS.text))) return false;

            ids.add(value['id'] as string);

            const members = value['memberIds'];

            if (!Array.isArray(members) || members.length > BPMN_LIMITS.members || !members.every(idOk) || new Set(members).size !== members.length) return false;
        }
    }

    return true;
}

export function bpmnPageProblem(d: unknown): string | null {
    if (!isRec(d) || !keysOk(d, ['kind', 'dataCatalog', 'categoryCatalog']) || !has(['process', 'collaboration'], d['kind'])) return 'The BPMN page profile needs a kind of process or collaboration.';

    if (d['dataCatalog'] !== undefined && !bpmnDataCatalogValid(d['dataCatalog'])) return 'The data catalog is not valid.';

    if (d['categoryCatalog'] !== undefined && !bpmnCategoryCatalogValid(d['categoryCatalog'])) return 'The category catalog is not valid.';

    return null;
}

// ---- reading -----------------------------------------------------------------------------------------------------------

/** The BPMN envelope of a record when it belongs to this module and is resolved, whatever its payload. */
export function bpmnEnvelopeOf(record: { extensions?: unknown }): { version: number; data: Rec } | undefined {
    const ext = record.extensions;

    if (!isRec(ext)) return undefined;

    const env = ext['primeuiNotation'];

    return isRec(env) && env['module'] === BPMN_MODULE_ID && env['unresolved'] !== true && isRec(env['data']) && typeof env['version'] === 'number' ? { version: env['version'] as number, data: env['data'] as Rec } : undefined;
}

/** Whether the record carries a BPMN envelope of any state, resolved or not. */
export function hasBpmnEnvelope(record: { extensions?: unknown }): boolean {
    const ext = record.extensions;

    return isRec(ext) && isRec(ext['primeuiNotation']) && (ext['primeuiNotation'] as Rec)['module'] === BPMN_MODULE_ID;
}

/** Reads the supported resolved BPMN semantics of a page, node or connector. Anything unsupported or malformed reads as `undefined`. */
export function readDiagramBpmn(record: DiagramReadonly<DiagramRecord>): DiagramReadonly<DiagramBpmnNode | DiagramBpmnFlow | DiagramBpmnPage> | undefined {
    const env = bpmnEnvelopeOf(record);

    if (!env || env.version !== BPMN_VERSION) return undefined;

    const r = record as { source?: unknown; ports?: unknown; waypoints?: unknown; layerId?: unknown; bounds?: unknown };
    const kind = env.data['kind'];
    const problem = r.source !== undefined ? bpmnFlowProblem(env.data) : r.bounds !== undefined || r.ports !== undefined ? bpmnNodeProblem(env.data) : bpmnPageProblem(env.data);

    void kind;

    return problem ? undefined : (env.data as unknown as DiagramReadonly<DiagramBpmnNode | DiagramBpmnFlow | DiagramBpmnPage>);
}

export const readBpmnNode = (node: DiagramReadonly<DiagramNodeRecord>): DiagramReadonly<DiagramBpmnNode> | undefined => {
    const d = readDiagramBpmn(node);

    return d && 'processId' in d ? (d as DiagramReadonly<DiagramBpmnNode>) : undefined;
};

export const diagramBpmnDataCatalog = (model: DiagramReadonly<DiagramModel>, pageId: string): DiagramReadonly<DiagramBpmnDataCatalog> | undefined => {
    const page = model.pages.find((p) => p.id === pageId);
    const d = page ? readDiagramBpmn(page) : undefined;

    return d && 'kind' in d && (d.kind === 'process' || d.kind === 'collaboration') ? (d as DiagramReadonly<DiagramBpmnPage>).dataCatalog : undefined;
};

export const diagramBpmnCategoryCatalog = (model: DiagramReadonly<DiagramModel>, pageId: string): DiagramReadonly<DiagramBpmnCategoryCatalog> | undefined => {
    const page = model.pages.find((p) => p.id === pageId);
    const d = page ? readDiagramBpmn(page) : undefined;

    return d && 'kind' in d && (d.kind === 'process' || d.kind === 'collaboration') ? (d as DiagramReadonly<DiagramBpmnPage>).categoryCatalog : undefined;
};

/** The page profile of a BPMN page, or undefined for a page that has none. */
export const bpmnPageProfile = (model: DiagramReadonly<DiagramModel>, pageId: string): DiagramReadonly<DiagramBpmnPage> | undefined => {
    const page = model.pages.find((p) => p.id === pageId);
    const d = page ? readDiagramBpmn(page) : undefined;

    return d && 'kind' in d && (d.kind === 'process' || d.kind === 'collaboration') && !('processId' in d) ? (d as DiagramReadonly<DiagramBpmnPage>) : undefined;
};

/** The category value of a Group and its category, or undefined. */
export function diagramBpmnCategoryValue(model: DiagramReadonly<DiagramModel>, pageId: string, valueId?: string) {
    if (valueId === undefined) return undefined;

    for (const category of diagramBpmnCategoryCatalog(model, pageId)?.categories ?? []) {
        const value = category.values.find((v) => v.id === valueId);

        if (value) return { category, value };
    }

    return undefined;
}

/** The text a bound Group shows: `Category: Value`, falling back to the IDs. */
export function bpmnGroupLabel(model: DiagramReadonly<DiagramModel> | undefined, pageId: string, valueId?: string): string {
    if (!model || valueId === undefined) return '';

    const found = diagramBpmnCategoryValue(model, pageId, valueId);

    return found ? `${found.category.name ?? found.category.id}: ${found.value.value ?? found.value.id}` : '';
}

/** Whether a node kind can be a logical category member: events, boundaries, activities, gateways and data references. */
export function bpmnCategoryMember(kind: string): boolean {
    return kind === 'event' || kind === 'boundary' || kind === 'task' || kind === 'call' || kind === 'subprocess' || kind === 'gateway' || kind === 'dataReference' || kind === 'sequence';
}

/** The sorted `[categoryId, [[valueId, [members]]]]` summary of a catalog, for comparing memberships independent of order. */
export function bpmnCategoryMembership(catalog: DiagramReadonly<DiagramBpmnCategoryCatalog> | undefined): (string | (string | readonly string[])[][])[][] | undefined {
    if (!catalog) return undefined;

    return catalog.categories.map((c) => [c.id, c.values.map((v) => [v.id, [...v.memberIds].sort()])]);
}

/** Collision-free portable identity of an ItemAware activity or event IO element. */
export function diagramBpmnIOIdentity(ownerId: string, ioId: string): string {
    return `${ownerId.length}:${ownerId}|${ioId}`;
}

/** What a data node shows: the name derived from its catalog definition (or its own fields) and the collection marker. */
export function bpmnDataPresentation(data: DiagramReadonly<DiagramBpmnNode>, catalog?: DiagramReadonly<DiagramBpmnDataCatalog>): { name: string; collection: boolean } | undefined {
    if (data.kind === 'dataReference') {
        const definition = data.definitionId === undefined ? undefined : catalog?.definitions.find((d) => d.id === data.definitionId);

        if (!definition) return { name: '', collection: false };

        const item = definition.itemDefinitionId === undefined ? undefined : catalog?.items.find((i) => i.id === definition.itemDefinitionId);
        const collection = item ? item.isCollection === true : definition.kind === 'object' && definition.isCollection === true;
        const base = definition.name ?? item?.name ?? definition.id;

        return { name: data.state ? `${base}\n[${data.state}]` : base, collection };
    }

    if (data.kind === 'dataInput' || data.kind === 'dataOutput') {
        const item = data.itemDefinitionId === undefined ? undefined : catalog?.items.find((i) => i.id === data.itemDefinitionId);
        const collection = item ? item.isCollection === true : data.isCollection === true;
        const base = data.name ?? item?.name ?? '';

        return { name: data.state && base ? `${base}\n[${data.state}]` : base, collection };
    }

    return undefined;
}

// ---- semantic destination ----------------------------------------------------------------------------------------------

/** The scope kinds a record can be nested in. */
export type BpmnScope = { processId: string; scopeId: string };

/**
 * Finds the semantic destination of a record placed under `parentId`: a participant or subprocess ancestor owns the scope, any other
 * ancestor (lane, host activity, generic container) is transparent, and the page root is the process itself.
 */
export function diagramBpmnDestination(model: DiagramReadonly<DiagramModel>, pageId: string, parentId?: string): { processId: string; scopeId: string } | undefined {
    if (!model.pages.some((p) => p.id === pageId)) return undefined;

    const nodes = new Map(model.nodes.map((n) => [n.id, n]));
    const seen = new Set<string>();

    for (let id = parentId; id !== undefined;) {
        if (seen.has(id)) return undefined;

        seen.add(id);

        const node = nodes.get(id);

        if (!node || node.pageId !== pageId) return undefined;

        const d = readBpmnNode(node);

        if (d?.kind === 'participant') return { processId: node.id, scopeId: node.id };

        if (d?.kind === 'subprocess') return { processId: d.processId, scopeId: node.id };

        id = node.parentId;
    }

    return { processId: pageId, scopeId: pageId };
}

/** The standard descriptive profiles a palette offers for one process. */
export function diagramBpmnProfiles(processId: string): DiagramBpmnNode[] {
    const scope = { processId, scopeId: processId };
    const out: DiagramBpmnNode[] = [];

    for (const trigger of ['none', 'message', 'timer', 'signal'] as const) out.push({ ...scope, kind: 'event', position: 'start', trigger });

    for (const trigger of ['message', 'timer', 'signal', 'conditional'] as const) out.push({ ...scope, kind: 'event', position: 'intermediateCatch', trigger });

    for (const trigger of ['none', 'message', 'signal'] as const) out.push({ ...scope, kind: 'event', position: 'intermediateThrow', trigger });

    for (const trigger of ['none', 'message', 'terminate', 'error'] as const) out.push({ ...scope, kind: 'event', position: 'end', trigger });

    for (const task of BPMN_TASKS) out.push({ ...scope, kind: 'task', task });

    out.push({ ...scope, kind: 'call' });
    out.push({ ...scope, kind: 'subprocess', subprocess: 'ordinary', collapsed: false });
    out.push({ ...scope, kind: 'subprocess', subprocess: 'ordinary', collapsed: true });
    out.push({ ...scope, kind: 'subprocess', subprocess: 'transaction', collapsed: false });
    out.push({ ...scope, kind: 'subprocess', subprocess: 'adHoc', collapsed: false });
    out.push({ ...scope, kind: 'subprocess', subprocess: 'event', collapsed: false });

    for (const gateway of ['exclusive', 'inclusive', 'parallel', 'complex'] as const) out.push({ ...scope, kind: 'gateway', gateway } as DiagramBpmnNode);

    out.push({ ...scope, kind: 'gateway', gateway: 'eventBased' });
    out.push({ ...scope, kind: 'dataReference', dataKind: 'object' });
    out.push({ ...scope, kind: 'dataReference', dataKind: 'store' });
    out.push({ ...scope, kind: 'dataInput' });
    out.push({ ...scope, kind: 'dataOutput' });
    out.push({ ...scope, kind: 'group' });
    out.push({ ...scope, kind: 'annotation' });

    return out;
}
