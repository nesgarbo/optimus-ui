/**
 * The BPMN 2.0.2 XML writer. It exports every BPMN process page of a model as one definitions document with its diagram interchange (DI).
 * Read-only and DOM-free: nothing is mutated, measured, fetched or executed. Expressions and descriptors stay inert text.
 *
 * @module diagram/core/bpmn-xml-write
 */
import type {
    DiagramBpmnDataCatalog,
    DiagramBpmnEventDefinition,
    DiagramBpmnFlow,
    DiagramBpmnIOItem,
    DiagramBpmnLoop,
    DiagramBpmnNode,
    DiagramBpmnPage,
    DiagramBpmnXmlDiagnostic,
    DiagramBpmnXmlIdentity,
    DiagramBpmnXmlOptions,
    DiagramBpmnXmlResult,
    DiagramConnectorRecord,
    DiagramModel,
    DiagramNodeRecord,
    DiagramReadonly
} from '@openng/optimus-ui/types/diagram';
import { bpmnEnvelopeOf, readBpmnNode } from './bpmn-model';
import { analyzeDiagramBpmn } from './bpmn-validate';
import { DEFAULT_TARGET_NAMESPACE, DiagnosticSink, HARD, NS_DC, NS_DD_DI, NS_DI, NS_EXT, NS_MODEL, NS_XSI, diagramBpmnXmlId, limitOption } from './bpmn-xml-common';
import { createNodeGeometry, estimateLabel, polylineMiddle, routeEdge, type NodeGeometry } from './bpmn-xml-geometry';
import { utf8Length } from './bpmn-xml-parser';
import { validateDiagramModel } from './model';

type Node = DiagramReadonly<DiagramBpmnNode>;
type Flow = DiagramReadonly<DiagramBpmnFlow>;
type Rec = DiagramReadonly<DiagramNodeRecord>;
type Conn = DiagramReadonly<DiagramConnectorRecord>;
type Prim = string | number | boolean | undefined;

interface X {
    n: string;
    a: [string, string][];
    c: X[];
    t?: string;
}

const x = (n: string, attrs: Record<string, Prim> = {}, c: (X | undefined | false)[] = [], t?: string): X => ({
    n,
    a: Object.entries(attrs)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => [k, String(v)]),
    c: c.filter((e): e is X => !!e),
    ...(t !== undefined ? { t } : {})
});

const ESC_TEXT = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r/g, '&#13;');
const ESC_ATTR = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/\t/g, '&#9;').replace(/\n/g, '&#10;').replace(/\r/g, '&#13;');

function serialize(e: X, depth: number, out: string[]): void {
    const pad = '  '.repeat(depth);
    const attrs = e.a.map(([k, v]) => ` ${k}="${ESC_ATTR(v)}"`).join('');

    if (e.t !== undefined) out.push(`${pad}<${e.n}${attrs}>${ESC_TEXT(e.t)}</${e.n}>`);
    else if (!e.c.length) out.push(`${pad}<${e.n}${attrs}/>`);
    else {
        out.push(`${pad}<${e.n}${attrs}>`);

        for (const child of e.c) serialize(child, depth + 1, out);

        out.push(`${pad}</${e.n}>`);
    }
}

const TASK_ELEMENT = { none: 'task', user: 'userTask', service: 'serviceTask', send: 'sendTask', receive: 'receiveTask', manual: 'manualTask', script: 'scriptTask', businessRule: 'businessRuleTask' } as const;
const SUBPROCESS_ELEMENT = { ordinary: 'subProcess', event: 'subProcess', transaction: 'transaction', adHoc: 'adHocSubProcess' } as const;
const GATEWAY_ELEMENT = { exclusive: 'exclusiveGateway', inclusive: 'inclusiveGateway', parallel: 'parallelGateway', complex: 'complexGateway', eventBased: 'eventBasedGateway' } as const;
const DEFINITION_ELEMENT = {
    message: 'bpmn:messageEventDefinition',
    signal: 'bpmn:signalEventDefinition',
    error: 'bpmn:errorEventDefinition',
    escalation: 'bpmn:escalationEventDefinition',
    timer: 'bpmn:timerEventDefinition',
    conditional: 'bpmn:conditionalEventDefinition'
} as const;
// eslint-disable-next-line no-control-regex
const INVALID_CHAR = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
const ABSOLUTE_URI = /^[A-Za-z][A-Za-z0-9+.-]*:[^\s]+$/;

interface Info {
    rec: Rec;
    d: Node;
    page: string;
    xml: string;
}

interface Settings {
    targetNamespace: string;
    extensions: boolean;
    descriptors: 'preserve' | 'reject';
    curves: 'flatten' | 'reject';
    curveError: number;
    maxBytes: number;
    maxRecords: number;
    maxWaypoints: number;
}

function settings(options: DiagramBpmnXmlOptions, sink: DiagnosticSink): Settings | undefined {
    const bad = (name: string, why: string) => sink.error('invalid-option', `/options/${name}`, `The option ${name} ${why}.`, undefined, 'incomplete');
    const o = options as Record<string, unknown>;
    const maxBytes = limitOption(o['maxBytes'], HARD.bytes, HARD.bytes);
    const maxRecords = limitOption(o['maxRecords'], HARD.records, HARD.records);
    const maxWaypoints = limitOption(o['maxWaypoints'], HARD.waypoints, HARD.waypoints);
    const ns = o['targetNamespace'] ?? DEFAULT_TARGET_NAMESPACE;
    const curveError = o['curveError'] ?? 0.25;

    if (maxBytes === undefined) bad('maxBytes', 'must be a positive integer');

    if (maxRecords === undefined) bad('maxRecords', 'must be a positive integer');

    if (maxWaypoints === undefined) bad('maxWaypoints', 'must be a positive integer');

    if (typeof ns !== 'string' || ns.length > 2048 || !ABSOLUTE_URI.test(ns)) bad('targetNamespace', 'must be an absolute URI');

    if (typeof curveError !== 'number' || !(curveError >= 0.01 && curveError <= 10)) bad('curveError', 'must be between 0.01 and 10');

    if (o['extensions'] !== undefined && typeof o['extensions'] !== 'boolean') bad('extensions', 'must be a boolean');

    if (o['descriptors'] !== undefined && o['descriptors'] !== 'preserve' && o['descriptors'] !== 'reject') bad('descriptors', 'must be preserve or reject');

    if (o['curves'] !== undefined && o['curves'] !== 'flatten' && o['curves'] !== 'reject') bad('curves', 'must be flatten or reject');

    if (sink.errors) return undefined;

    return {
        targetNamespace: ns as string,
        extensions: o['extensions'] !== false,
        descriptors: o['descriptors'] === 'reject' ? 'reject' : 'preserve',
        curves: o['curves'] === 'reject' ? 'reject' : 'flatten',
        curveError: curveError as number,
        maxBytes: maxBytes!,
        maxRecords: maxRecords!,
        maxWaypoints: maxWaypoints!
    };
}

class Writer {
    readonly identities = new Map<string, DiagramBpmnXmlIdentity>();
    readonly nodes = new Map<string, Rec>();
    readonly data = new Map<string, Node>();
    readonly infos = new Map<string, Info>();
    readonly flowData = new Map<string, Flow>();
    readonly conns = new Map<string, Conn>();
    readonly byOwner = new Map<string, Conn[]>();
    readonly members = new Map<string, string[]>();
    geometry!: NodeGeometry;

    constructor(
        readonly model: DiagramReadonly<DiagramModel>,
        readonly cfg: Settings,
        readonly sink: DiagnosticSink
    ) {}

    id(domain: string, pageId: string, ownerId: string, nativeId: string): string {
        const xmlId = diagramBpmnXmlId(domain, pageId, ownerId, nativeId);

        if (!this.identities.has(xmlId)) this.identities.set(xmlId, { domain, pageId, ownerId, nativeId, xmlId });

        return xmlId;
    }

    /** The owned identity attribute of a record, when extensions are on. */
    ext(native: string, extra: Record<string, Prim> = {}): Record<string, Prim> {
        return this.cfg.extensions ? { 'pui:id': native, ...extra } : {};
    }

    /** A descriptor with no standard representation: preserved in an owned attribute, or an error. */
    descriptor(path: string, what: string, attr: string, value: string | undefined): Record<string, Prim> {
        if (value === undefined) return {};

        if (this.cfg.descriptors === 'reject' || !this.cfg.extensions) {
            this.sink.error('descriptor-rejected', path, `The ${what} has no standard representation; ${this.cfg.extensions ? 'descriptors are set to reject' : 'owned metadata is off'}.`, undefined, 'loss');

            return {};
        }

        this.sink.info('descriptor-preserved', 'extension', path, `The ${what} is kept as inert text in the owned namespace.`);

        return { [attr]: value };
    }

    text(value: string, path: string): string {
        if (INVALID_CHAR.test(value)) {
            this.sink.error('invalid-xml-character', path, 'The text contains a character that XML 1.0 cannot represent.');

            return '';
        }

        return value;
    }
}

const labelText = (rec: Rec): string => (rec.labels.find((l) => l.id === `${rec.id}:label`) ?? rec.labels[0])?.text ?? '';

/** The authored title of a node. Titles that the factory wrapped to the width of a body come back as one line. */
function nameOf(rec: Rec, d: Node): string {
    const text = labelText(rec);

    if (d.kind === 'task' || d.kind === 'call' || (d.kind === 'subprocess' && d.collapsed)) return text.replace(/\s*\n\s*/g, ' ');

    return text;
}

const expression = (name: string, text: string | undefined) => (text === undefined ? undefined : x(`bpmn:${name}`, { 'xsi:type': 'bpmn:tFormalExpression' }, [], text));

function loopX(loop: DiagramReadonly<DiagramBpmnLoop> | undefined): X | undefined {
    if (!loop) return undefined;

    if (loop.kind === 'standard') return x('bpmn:standardLoopCharacteristics', { testBefore: loop.testBefore, loopMaximum: loop.maximum }, [expression('loopCondition', loop.condition)]);

    return x('bpmn:multiInstanceLoopCharacteristics', { isSequential: loop.sequential }, [expression('loopCardinality', loop.cardinality), expression('completionCondition', loop.completionCondition)]);
}

class ProcessWriter {
    constructor(
        private readonly w: Writer,
        private readonly pageId: string,
        private readonly profile: DiagramReadonly<DiagramBpmnPage>
    ) {}

    private id(domain: string, owner: string, native: string): string {
        return this.w.id(domain, this.pageId, owner, native);
    }

    private nodeId(nodeId: string): string {
        return this.id('node', '', nodeId);
    }

    private flowId(flowId: string): string {
        return this.id('flow', '', flowId);
    }

    private ioId(owner: string, ioId: string): string {
        return this.id('io', owner, ioId);
    }

    private refs(id: string): X[] {
        return (this.w.members.get(id) ?? []).map((v) => x('bpmn:categoryValueRef', {}, [], v));
    }

    private ioItem(tag: 'dataInput' | 'dataOutput', owner: string, item: DiagramReadonly<DiagramBpmnIOItem>): X {
        const state = item.state === undefined ? undefined : x('bpmn:dataState', { name: this.w.text(item.state, '/io') });

        return x(
            `bpmn:${tag}`,
            {
                id: this.ioId(owner, item.id),
                name: item.name === undefined ? undefined : this.w.text(item.name, '/io'),
                itemSubjectRef: item.itemDefinitionId === undefined ? undefined : this.id('item', '', item.itemDefinitionId),
                isCollection: item.isCollection,
                ...this.w.ext(item.id)
            },
            [state]
        );
    }

    private ioSpecification(info: Info, owner: string): X | undefined {
        const io = (info.d as { io?: { inputs: readonly DiagramBpmnIOItem[]; outputs: readonly DiagramBpmnIOItem[] } }).io;

        if (!io || info.d.kind === 'event' || info.d.kind === 'boundary') return undefined;

        const inputs = io.inputs.map((i) => this.ioItem('dataInput', owner, i));
        const outputs = io.outputs.map((i) => this.ioItem('dataOutput', owner, i));
        const refs = (tag: string, list: readonly DiagramBpmnIOItem[], ref: string) =>
            x(
                `bpmn:${tag}`,
                {},
                list.map((i) => x(`bpmn:${ref}`, {}, [], this.ioId(owner, i.id)))
            );

        return x('bpmn:ioSpecification', {}, [...inputs, ...outputs, refs('inputSet', io.inputs, 'dataInputRefs'), refs('outputSet', io.outputs, 'dataOutputRefs')]);
    }

    private associations(info: Info): X[] {
        const out: X[] = [];

        for (const f of this.w.byOwner.get(info.rec.id) ?? []) {
            const d = this.w.flowData.get(f.id) as Extract<Flow, { kind: 'dataAssociation' }>;
            const source = f.source.kind === 'node' ? f.source.nodeId : '';
            const target = f.target.kind === 'node' ? f.target.nodeId : '';
            const input = d.direction === 'input';
            const sourceRef = input ? this.nodeId(source) : this.ioId(info.rec.id, d.ioId);
            const targetRef = input ? this.ioId(info.rec.id, d.ioId) : this.nodeId(target);

            out.push(x(input ? 'bpmn:dataInputAssociation' : 'bpmn:dataOutputAssociation', { id: this.flowId(f.id), ...this.w.ext(f.id) }, [x('bpmn:sourceRef', {}, [], sourceRef), x('bpmn:targetRef', {}, [], targetRef)]));
        }

        return out;
    }

    private flows(info: Info): X[] {
        const incoming: X[] = [];
        const outgoing: X[] = [];

        for (const f of this.w.conns.values()) {
            const d = this.w.flowData.get(f.id);

            if (d?.kind !== 'sequence' || f.pageId !== this.pageId) continue;

            if (f.target.kind === 'node' && f.target.nodeId === info.rec.id) incoming.push(x('bpmn:incoming', {}, [], this.flowId(f.id)));

            if (f.source.kind === 'node' && f.source.nodeId === info.rec.id) outgoing.push(x('bpmn:outgoing', {}, [], this.flowId(f.id)));
        }

        return [...incoming, ...outgoing];
    }

    private defaultFlow(d: Node): string | undefined {
        return d.defaultFlowId === undefined ? undefined : this.flowId(d.defaultFlowId);
    }

    private definition(info: Info, def: DiagramReadonly<DiagramBpmnEventDefinition>, path: string): X {
        const id = this.id('eventDefinition', info.rec.id, def.id);
        const ext = this.w.ext(def.id);

        if (def.kind === 'timer') return x(DEFINITION_ELEMENT.timer, { id, ...ext, ...this.w.descriptor(path, 'timer expression', 'pui:expression', def.expression) });

        if (def.kind === 'conditional') return x(DEFINITION_ELEMENT.conditional, { id, ...ext }, [expression('condition', def.expression === undefined ? '' : this.w.text(def.expression, path))]);

        const reference = (def as { reference?: string }).reference;

        return x(DEFINITION_ELEMENT[def.kind], { id, ...ext, ...this.w.descriptor(path, `${def.kind} reference`, 'pui:reference', reference) });
    }

    private eventDefinitions(info: Info): X[] {
        const d = info.d as Extract<Node, { kind: 'event' | 'boundary' }>;
        const path = `/nodes/${info.rec.id}`;
        const single = (kind: string, id: string, attrs: Record<string, Prim> = {}, children: (X | undefined)[] = []) => [x(`bpmn:${kind}EventDefinition`, { id: this.id('eventDefinition', info.rec.id, id), ...attrs }, children)];

        switch (d.trigger) {
            case 'none':
                return [];

            case 'multiple':
            case 'parallelMultiple':
                if (!d.definitions) {
                    this.w.sink.warn('composite-without-constituents', 'incomplete', path, 'A composite event without constituents is written without event definitions.', info.rec.id);

                    return [];
                }

                return d.definitions.map((def) => this.definition(info, def, path));

            case 'terminate':
            case 'cancel':
                return single(d.trigger, d.trigger);

            case 'compensation': {
                const c = d.kind === 'event' ? d.compensation : undefined;

                return single('compensate', 'compensation', { waitForCompletion: c?.waitForCompletion, activityRef: c?.activityId === undefined ? undefined : this.nodeId(c.activityId) });
            }

            case 'link': {
                const link = d.kind === 'event' ? d.link : undefined;
                const throwing = d.kind === 'event' && (d.position === 'intermediateThrow' || d.position === 'end');
                const target = throwing && link?.targetId !== undefined ? x('bpmn:target', {}, [], this.id('eventDefinition', link.targetId, 'link')) : undefined;
                const sources: X[] = [];

                if (!throwing) {
                    for (const other of this.w.infos.values()) {
                        if (other.d.kind === 'event' && other.d.link?.targetId === info.rec.id && other.page === info.page) sources.push(x('bpmn:source', {}, [], this.id('eventDefinition', other.rec.id, 'link')));
                    }
                }

                return single('link', 'link', { name: link === undefined ? undefined : this.w.text(link.name, path) }, [...sources, target]);
            }

            case 'timer':
            case 'conditional':
            case 'message':
            case 'signal':
            case 'error':
            case 'escalation':
                return single(d.trigger, d.trigger, {}, d.trigger === 'conditional' ? [expression('condition', '')] : []);
        }
    }

    private eventIO(info: Info): X[] {
        const d = info.d as Extract<Node, { kind: 'event' | 'boundary' }>;

        if (!d.io) return [];

        const catching = d.kind === 'boundary' || d.position === 'start' || d.position === 'intermediateCatch';
        const list = catching ? d.io.outputs : d.io.inputs;
        const tag = catching ? 'dataOutput' : 'dataInput';
        const set = x(
            catching ? 'bpmn:outputSet' : 'bpmn:inputSet',
            {},
            list.map((i) => x(catching ? 'bpmn:dataOutputRefs' : 'bpmn:dataInputRefs', {}, [], this.ioId(info.rec.id, i.id)))
        );

        return [...list.map((i) => this.ioItem(tag, info.rec.id, i)), ...this.associations(info), set];
    }

    private event(info: Info, name: string | undefined): X {
        const d = info.d as Extract<Node, { kind: 'event' | 'boundary' }>;
        const common = { id: info.xml, name, ...this.w.ext(info.rec.id) };
        const children = [...this.refs(info.rec.id), ...this.flows(info), ...this.eventIO(info), ...(d.io ? [] : this.associations(info)), ...this.eventDefinitions(info)];
        const catching = d.kind === 'boundary' || d.position === 'start' || d.position === 'intermediateCatch';
        const parallel = catching && d.trigger === 'parallelMultiple' ? true : undefined;

        if (d.kind === 'boundary') return x('bpmn:boundaryEvent', { ...common, attachedToRef: this.nodeId(d.attachedToId), cancelActivity: d.interrupting ? undefined : false, parallelMultiple: parallel }, children);

        const tag = d.position === 'start' ? 'startEvent' : d.position === 'end' ? 'endEvent' : d.position === 'intermediateCatch' ? 'intermediateCatchEvent' : 'intermediateThrowEvent';

        return x(`bpmn:${tag}`, { ...common, isInterrupting: d.position === 'start' ? d.interrupting : undefined, parallelMultiple: parallel }, children);
    }

    private activityBase(info: Info, name: string | undefined, extra: Record<string, Prim>, specific: (X | undefined)[], path: string): X {
        const d = info.d as Extract<Node, { kind: 'task' | 'call' | 'subprocess' }>;
        const tag = d.kind === 'task' ? TASK_ELEMENT[d.task] : d.kind === 'call' ? 'callActivity' : SUBPROCESS_ELEMENT[d.subprocess];
        const attrs = { id: info.xml, name, isForCompensation: d.isForCompensation ? true : undefined, default: this.defaultFlow(d), ...extra, ...this.w.ext(info.rec.id) };

        void path;

        return x(`bpmn:${tag}`, attrs, [...this.refs(info.rec.id), ...this.flows(info), this.ioSpecification(info, info.rec.id), ...this.associations(info), loopX(d.loop), ...specific]);
    }

    private task(info: Info, name: string | undefined, d: Extract<Node, { kind: 'task' }>): X {
        const script = d.task === 'script' && d.script !== undefined ? x('bpmn:script', {}, [], this.w.text(d.script, `/nodes/${info.rec.id}`)) : undefined;
        const extra = { scriptFormat: d.task === 'script' ? d.scriptFormat : undefined, implementation: d.task === 'businessRule' ? d.implementation : undefined };

        return this.activityBase(info, name, extra, [script], `/nodes/${info.rec.id}`);
    }

    private call(info: Info, name: string | undefined, d: Extract<Node, { kind: 'call' }>): X {
        return this.activityBase(info, name, { calledElement: d.calledElement === undefined ? undefined : this.w.id('process', d.calledElement.processId, '', d.calledElement.processId) }, [], `/nodes/${info.rec.id}`);
    }

    private subprocess(info: Info, name: string | undefined, d: Extract<Node, { kind: 'subprocess' }>): X {
        const ad = d.adHoc;
        const extra = {
            triggeredByEvent: d.subprocess === 'event' ? true : undefined,
            ordering: ad?.ordering === undefined ? undefined : ad.ordering === 'parallel' ? 'Parallel' : 'Sequential',
            cancelRemainingInstances: ad?.cancelRemainingInstances
        };
        const content = this.scope(info.rec.id);

        return this.activityBase(info, name, extra, [...content, d.subprocess === 'adHoc' ? expression('completionCondition', ad?.completionCondition) : undefined], `/nodes/${info.rec.id}`);
    }

    private gateway(info: Info, name: string | undefined, d: Extract<Node, { kind: 'gateway' }>): X {
        const attrs: Record<string, Prim> = { id: info.xml, name, default: this.defaultFlow(d), ...this.w.ext(info.rec.id) };

        if (d.gateway === 'eventBased') {
            attrs['instantiate'] = d.instantiate;
            attrs['eventGatewayType'] = d.eventGatewayType === undefined ? undefined : d.eventGatewayType === 'parallel' ? 'Parallel' : 'Exclusive';
        }

        return x(`bpmn:${GATEWAY_ELEMENT[d.gateway]}`, attrs, [...this.refs(info.rec.id), ...this.flows(info), d.gateway === 'complex' ? expression('activationCondition', d.activationCondition) : undefined]);
    }

    private dataReference(info: Info, d: Extract<Node, { kind: 'dataReference' }>): X {
        const def = d.definitionId === undefined ? undefined : this.id(d.dataKind === 'store' ? 'dataStore' : 'dataObject', '', d.definitionId);
        const state = d.state === undefined ? undefined : x('bpmn:dataState', { name: this.w.text(d.state, `/nodes/${info.rec.id}`) });

        return x(d.dataKind === 'store' ? 'bpmn:dataStoreReference' : 'bpmn:dataObjectReference', { id: info.xml, [d.dataKind === 'store' ? 'dataStoreRef' : 'dataObjectRef']: def, ...this.w.ext(info.rec.id) }, [...this.refs(info.rec.id), state]);
    }

    private flowElement(info: Info): X | undefined {
        const d = info.d;
        const name = this.w.text(nameOf(info.rec, d), `/nodes/${info.rec.id}`) || undefined;

        switch (d.kind) {
            case 'event':
            case 'boundary':
                return this.event(info, name);

            case 'task':
                return this.task(info, name, d);

            case 'call':
                return this.call(info, name, d);

            case 'subprocess':
                return this.subprocess(info, name, d);

            case 'gateway':
                return this.gateway(info, name, d);

            case 'dataReference':
                return this.dataReference(info, d);

            default:
                return undefined;
        }
    }

    private artifact(info: Info): X | undefined {
        const d = info.d;

        if (d.kind === 'annotation') return x('bpmn:textAnnotation', { id: info.xml, ...this.w.ext(info.rec.id) }, [x('bpmn:text', {}, [], this.w.text(labelText(info.rec), `/nodes/${info.rec.id}`))]);

        if (d.kind === 'group') return x('bpmn:group', { id: info.xml, categoryValueRef: d.categoryValueId === undefined ? undefined : this.id('categoryValue', '', d.categoryValueId), ...this.w.ext(info.rec.id) });

        return undefined;
    }

    private sequence(f: Conn, d: Extract<Flow, { kind: 'sequence' }>): X {
        const label = f.labels[0]?.text;
        const name = label === undefined || label === '' ? undefined : this.w.text(label, `/connectors/${f.id}`);

        return x('bpmn:sequenceFlow', { id: this.flowId(f.id), name, sourceRef: this.nodeId((f.source as { nodeId: string }).nodeId), targetRef: this.nodeId((f.target as { nodeId: string }).nodeId), ...this.w.ext(f.id) }, [
            ...this.refs(f.id),
            d.condition === undefined ? undefined : expression('conditionExpression', this.w.text(d.condition, `/connectors/${f.id}`))
        ]);
    }

    private association(f: Conn, d: Extract<Flow, { kind: 'association' }>): X {
        return x('bpmn:association', {
            id: this.flowId(f.id),
            sourceRef: this.nodeId((f.source as { nodeId: string }).nodeId),
            targetRef: this.nodeId((f.target as { nodeId: string }).nodeId),
            associationDirection: d.direction === 'none' ? 'None' : d.direction === 'one' ? 'One' : 'Both',
            ...this.w.ext(f.id)
        });
    }

    /** The flow elements, then the artifacts, of one scope. */
    scope(scopeId: string): X[] {
        const infos = [...this.w.infos.values()].filter((i) => i.page === this.pageId && i.d.scopeId === scopeId);
        const catalog = this.profile.dataCatalog;
        const objects = (catalog?.definitions ?? [])
            .filter((def) => def.kind === 'object' && def.scopeId === scopeId)
            .map((def) =>
                x('bpmn:dataObject', {
                    id: this.id('dataObject', '', def.id),
                    name: def.name === undefined ? undefined : this.w.text(def.name, '/catalog'),
                    itemSubjectRef: def.itemDefinitionId === undefined ? undefined : this.id('item', '', def.itemDefinitionId),
                    isCollection: def.kind === 'object' ? def.isCollection : undefined,
                    ...this.w.ext(def.id)
                })
            );
        const elements = infos.filter((i) => i.d.kind !== 'dataInput' && i.d.kind !== 'dataOutput').map((i) => this.flowElement(i));
        const flows: X[] = [];
        const artifacts: (X | undefined)[] = infos.map((i) => this.artifact(i));

        for (const f of this.w.conns.values()) {
            const d = this.w.flowData.get(f.id);

            if (f.pageId !== this.pageId || d?.scopeId !== scopeId) continue;

            if (d.kind === 'sequence') flows.push(this.sequence(f, d));
            else if (d.kind === 'association') artifacts.push(this.association(f, d));
        }

        return [...objects, ...elements.filter((e): e is X => !!e), ...flows, ...artifacts.filter((e): e is X => !!e)];
    }

    private processIO(): X | undefined {
        const infos = [...this.w.infos.values()].filter((i) => i.page === this.pageId && (i.d.kind === 'dataInput' || i.d.kind === 'dataOutput'));

        if (!infos.length) return undefined;

        const make = (i: Info) => {
            const d = i.d as Extract<Node, { kind: 'dataInput' | 'dataOutput' }>;
            const state = d.state === undefined ? undefined : x('bpmn:dataState', { name: this.w.text(d.state, `/nodes/${i.rec.id}`) });

            return x(
                `bpmn:${d.kind}`,
                {
                    id: i.xml,
                    name: d.name === undefined ? undefined : this.w.text(d.name, `/nodes/${i.rec.id}`),
                    itemSubjectRef: d.itemDefinitionId === undefined ? undefined : this.id('item', '', d.itemDefinitionId),
                    isCollection: d.isCollection,
                    ...this.w.ext(i.rec.id)
                },
                [state]
            );
        };
        const inputs = infos.filter((i) => i.d.kind === 'dataInput');
        const outputs = infos.filter((i) => i.d.kind === 'dataOutput');

        return x('bpmn:ioSpecification', {}, [
            ...inputs.map(make),
            ...outputs.map(make),
            x(
                'bpmn:inputSet',
                {},
                inputs.map((i) => x('bpmn:dataInputRefs', {}, [], i.xml))
            ),
            x(
                'bpmn:outputSet',
                {},
                outputs.map((i) => x('bpmn:dataOutputRefs', {}, [], i.xml))
            )
        ]);
    }

    process(name: string, layerName: string | undefined): X {
        return x(
            'bpmn:process',
            {
                id: this.id('process', '', this.pageId),
                name: this.w.text(name, `/pages/${this.pageId}`) || undefined,
                isExecutable: false,
                ...this.w.ext(this.pageId, { 'pui:layer': layerName === undefined ? undefined : this.w.text(layerName, `/pages/${this.pageId}`) })
            },
            [this.processIO(), ...this.scope(this.pageId)]
        );
    }
}

function declarations(w: Writer, pageId: string, catalog: DiagramReadonly<DiagramBpmnDataCatalog> | undefined, categories: DiagramReadonly<DiagramBpmnPage>['categoryCatalog']): X[] {
    const out: X[] = [];
    const id = (domain: string, native: string) => w.id(domain, pageId, '', native);
    const page = (native: string) => w.ext(native, { 'pui:page': pageId });

    for (const item of catalog?.items ?? []) {
        if (item.name !== undefined && !w.cfg.extensions) w.sink.info('item-name-dropped', 'loss', `/pages/${pageId}/catalog`, 'An item definition name has no standard element and is kept only in owned metadata.');

        out.push(
            x('bpmn:itemDefinition', {
                id: id('item', item.id),
                isCollection: item.isCollection,
                ...page(item.id),
                ...(w.cfg.extensions && item.name !== undefined ? { 'pui:name': w.text(item.name, `/pages/${pageId}/catalog`) } : {}),
                ...w.descriptor(`/pages/${pageId}/catalog`, 'item structure', 'pui:structure', item.structure)
            })
        );
    }

    for (const def of catalog?.definitions ?? []) {
        if (def.kind === 'store')
            out.push(
                x('bpmn:dataStore', {
                    id: id('dataStore', def.id),
                    name: def.name === undefined ? undefined : w.text(def.name, `/pages/${pageId}/catalog`),
                    capacity: def.capacity,
                    isUnlimited: def.isUnlimited,
                    itemSubjectRef: def.itemDefinitionId === undefined ? undefined : id('item', def.itemDefinitionId),
                    ...page(def.id)
                })
            );
    }

    for (const cat of categories?.categories ?? []) {
        out.push(
            x('bpmn:category', { id: id('category', cat.id), name: cat.name === undefined ? undefined : w.text(cat.name, `/pages/${pageId}/categories`), ...page(cat.id) }, [
                ...cat.values.map((v) => x('bpmn:categoryValue', { id: id('categoryValue', v.id), value: v.value === undefined ? undefined : w.text(v.value, `/pages/${pageId}/categories`), ...page(v.id) }))
            ])
        );
    }

    return out;
}

function diagrams(w: Writer, pageId: string, infos: Info[], conns: Conn[]): X[] {
    const frames = new Map<string | undefined, { shapes: X[]; edges: X[] }>([[undefined, { shapes: [], edges: [] }]]);
    const frameOf = (key: string | undefined) => frames.get(key) ?? frames.set(key, { shapes: [], edges: [] }).get(key)!;
    const bounds = (b: { x: number; y: number; width: number; height: number }) => x('dc:Bounds', { x: round(b.x), y: round(b.y), width: round(b.width), height: round(b.height) });
    const round = (n: number) => Math.round(n * 1000) / 1000;
    const idOf = (domain: string, native: string) => w.id(domain, pageId, '', native);

    for (const info of infos) {
        const f = w.geometry.frame(info.rec.id);
        const abs = w.geometry.bounds(info.rec.id);
        const local = f === undefined ? abs : { ...abs, ...w.geometry.toFrame({ x: abs.x, y: abs.y }, f) };
        const d = info.d;
        const named = d.kind === 'event' || d.kind === 'boundary' || d.kind === 'gateway' || d.kind === 'dataReference' || d.kind === 'dataInput' || d.kind === 'dataOutput';
        const text = d.kind === 'dataInput' || d.kind === 'dataOutput' ? (d.name ?? '') : d.kind === 'dataReference' || d.kind === 'group' ? '' : nameOf(info.rec, d);

        if (info.rec.rotation !== 0) w.sink.warn('rotation-dropped', 'loss', `/nodes/${info.rec.id}`, 'A rotated node is written with its unrotated bounds.', info.rec.id);

        frameOf(f).shapes.push(
            x('bpmndi:BPMNShape', { id: idOf('shape', info.rec.id), bpmnElement: info.xml, isExpanded: d.kind === 'subprocess' ? !d.collapsed : undefined }, [
                bounds(local),
                named && text ? x('bpmndi:BPMNLabel', {}, [bounds(estimateLabel(text, { x: 0, y: 0 }, local))]) : undefined
            ])
        );
    }

    for (const c of conns) {
        const d = w.flowData.get(c.id)!;
        const s = c.source.kind === 'node' ? w.infos.get(c.source.nodeId) : undefined;
        const t = c.target.kind === 'node' ? w.infos.get(c.target.nodeId) : undefined;

        if (!s || !t) continue;

        const scopeData = w.data.get(d.scopeId);
        const scopeFrame = d.scopeId === pageId ? undefined : scopeData?.kind === 'subprocess' && scopeData.collapsed ? d.scopeId : w.geometry.frame(d.scopeId);
        const origin = c.parentId === undefined ? { x: 0, y: 0 } : w.geometry.bounds(c.parentId);
        const route = routeEdge({ connector: c, source: { bounds: w.geometry.bounds(s.rec.id), data: s.d }, target: { bounds: w.geometry.bounds(t.rec.id), data: t.d }, origin, curveError: w.cfg.curveError, maxWaypoints: w.cfg.maxWaypoints });

        if (route.curved) {
            if (w.cfg.curves === 'reject') w.sink.error('curve-rejected', `/connectors/${c.id}`, 'An authored curve is rejected by the curve policy.', c.id, 'approximation');
            else w.sink.warn('curve-flattened', 'approximation', `/connectors/${c.id}`, `A curve is flattened to a polyline within ${w.cfg.curveError} drawing units.`, c.id);
        }

        if (route.overflow || route.points.length > w.cfg.maxWaypoints) {
            w.sink.error('waypoint-limit', `/connectors/${c.id}`, 'The edge needs more waypoints than the ceiling allows.', c.id, 'incomplete');
            continue;
        }

        const points = route.points.map((p) => w.geometry.toFrame(p, scopeFrame));
        const label = c.labels[0]?.text;
        const mid = polylineMiddle(points);

        frameOf(scopeFrame).edges.push(
            x('bpmndi:BPMNEdge', { id: idOf('edge', c.id), bpmnElement: w.id('flow', pageId, '', c.id) }, [
                ...points.map((p) => x('di:waypoint', { x: round(p.x), y: round(p.y) })),
                label === undefined || label === '' ? undefined : x('bpmndi:BPMNLabel', {}, [bounds(estimateLabel(label, mid))])
            ])
        );
    }

    const out: X[] = [];
    const ext = (key: string | undefined) => (w.cfg.extensions && key !== undefined ? { 'pui:frame': 'local' } : {});

    for (const [key, content] of frames) {
        if (key !== undefined && !content.shapes.length && !content.edges.length) continue;

        const owner = key === undefined ? pageId : key;
        const planeElement = key === undefined ? w.id('process', pageId, '', pageId) : w.id('node', pageId, '', key);

        out.push(x('bpmndi:BPMNDiagram', { id: idOf('diagram', owner) }, [x('bpmndi:BPMNPlane', { id: idOf('plane', owner), bpmnElement: planeElement, ...ext(key) }, [...content.shapes, ...content.edges])]));
    }

    return out;
}

/**
 * Writes every BPMN process page of a model (or store snapshot) as one BPMN 2.0.2 XML document. Pages that are not BPMN, and nodes that do not
 * belong to the notation, are reported and left out. A page that is a collaboration is rejected: pools and message flows are outside this profile.
 */
export function writeDiagramBpmnXml(input: unknown, options?: DiagramBpmnXmlOptions): DiagramBpmnXmlResult {
    const sink = new DiagnosticSink(HARD.diagnostics);
    const fail = (): DiagramBpmnXmlResult => ({ ok: false, diagnostics: sink.failure() });
    const cfg = settings(options && typeof options === 'object' ? options : {}, sink);

    if (!cfg) return fail();

    const source = input && typeof (input as { getSnapshot?: unknown }).getSnapshot === 'function' ? (input as { getSnapshot(): unknown }).getSnapshot() : input;
    const checked = validateDiagramModel(source);

    if (checked.ok === false) {
        for (const d of checked.diagnostics) sink.error(`model-${d.code}`, d.path, d.message, undefined, 'incomplete');

        return fail();
    }

    const model = checked.value as DiagramReadonly<DiagramModel>;

    if (model.nodes.length + model.connectors.length > cfg.maxRecords) {
        sink.error('record-limit', '', `The model has more than ${cfg.maxRecords} nodes and connectors.`, undefined, 'incomplete');

        return fail();
    }

    const analysis = analyzeDiagramBpmn(model);

    for (const e of analysis.errors) sink.error('bpmn-invalid', e.path, e.message, undefined, 'incomplete');

    for (const warning of analysis.warnings) sink.warn(`bpmn-${warning.code}`, 'incomplete', `/${warning.id}`, warning.message, warning.id);

    const w = new Writer(model, cfg, sink);
    const pages: { id: string; name: string; profile: DiagramReadonly<DiagramBpmnPage>; layer?: string }[] = [];

    for (const page of model.pages) {
        const env = bpmnEnvelopeOf(page);

        if (!env) {
            sink.warn('page-skipped', 'loss', `/pages/${page.id}`, 'A page without a BPMN profile is not exported.', page.id);
            continue;
        }

        const profile = env.data as unknown as DiagramReadonly<DiagramBpmnPage>;

        if (profile.kind === 'collaboration') sink.error('unsupported-collaboration', `/pages/${page.id}`, 'Collaboration pages (participants, lanes and message flows) are outside this interchange profile.', page.id, 'loss');
        else pages.push({ id: page.id, name: page.name, profile, layer: model.layers.find((l) => l.pageId === page.id)?.name });
    }

    if (!pages.length && !sink.errors) sink.error('no-process', '', 'The model has no BPMN process page to export.', undefined, 'incomplete');

    if (sink.errors) return fail();

    const pageIds = new Set(pages.map((p) => p.id));

    for (const rec of model.nodes) {
        const d = readBpmnNode(rec);

        if (!d || !pageIds.has(rec.pageId)) {
            if (pageIds.has(rec.pageId)) sink.warn('record-skipped', 'loss', `/nodes/${rec.id}`, 'A node without a BPMN profile is not exported.', rec.id);

            continue;
        }

        w.nodes.set(rec.id, rec);
        w.data.set(rec.id, d);
        w.infos.set(rec.id, { rec, d, page: rec.pageId, xml: w.id(d.kind === 'dataInput' || d.kind === 'dataOutput' || d.kind === 'dataReference' ? 'node' : 'node', rec.pageId, '', rec.id) });
    }

    for (const c of model.connectors) {
        const env = bpmnEnvelopeOf(c);

        if (!env || !pageIds.has(c.pageId)) {
            if (pageIds.has(c.pageId)) sink.warn('record-skipped', 'loss', `/connectors/${c.id}`, 'A connector without a BPMN profile is not exported.', c.id);

            continue;
        }

        const d = env.data as unknown as Flow;

        if (d.kind === 'message') {
            sink.error('unsupported-message-flow', `/connectors/${c.id}`, 'Message flows need participants, which are outside this interchange profile.', c.id, 'loss');
            continue;
        }

        w.conns.set(c.id, c);
        w.flowData.set(c.id, d);

        if (d.kind === 'dataAssociation') {
            const owner = d.direction === 'input' ? c.target : c.source;

            if (owner.kind === 'node') (w.byOwner.get(owner.nodeId) ?? w.byOwner.set(owner.nodeId, []).get(owner.nodeId)!).push(c);
        }
    }

    w.geometry = createNodeGeometry(w.nodes, w.data);

    for (const page of pages) {
        for (const cat of page.profile.categoryCatalog?.categories ?? []) {
            for (const value of cat.values) for (const member of value.memberIds) (w.members.get(member) ?? w.members.set(member, []).get(member)!).push(w.id('categoryValue', page.id, '', value.id));
        }
    }

    const roots: X[] = [];
    const processes: X[] = [];
    const diagramNodes: X[] = [];

    for (const page of pages) {
        roots.push(...declarations(w, page.id, page.profile.dataCatalog, page.profile.categoryCatalog));
        processes.push(new ProcessWriter(w, page.id, page.profile).process(page.name, page.layer));
        diagramNodes.push(
            ...diagrams(
                w,
                page.id,
                [...w.infos.values()].filter((i) => i.page === page.id),
                [...w.conns.values()].filter((c) => c.pageId === page.id && c.source.kind === 'node' && c.target.kind === 'node')
            )
        );
    }

    if (sink.errors) return fail();

    const definitions = x(
        'bpmn:definitions',
        {
            'xmlns:bpmn': NS_MODEL,
            'xmlns:bpmndi': NS_DI,
            'xmlns:dc': NS_DC,
            'xmlns:di': NS_DD_DI,
            'xmlns:xsi': NS_XSI,
            ...(cfg.extensions ? { 'xmlns:pui': NS_EXT } : {}),
            id: w.id('definitions', '', '', model.id),
            targetNamespace: cfg.targetNamespace,
            exporter: 'PrimeUI Diagram',
            exporterVersion: '1',
            ...w.ext(model.id)
        },
        [...roots, ...processes, ...diagramNodes]
    );
    const lines: string[] = ['<?xml version="1.0" encoding="UTF-8"?>'];

    serialize(definitions, 0, lines);

    const xml = `${lines.join('\n')}\n`;
    const bytes = utf8Length(xml);

    if (sink.errors) return fail();

    if (bytes > cfg.maxBytes) {
        sink.error('byte-limit', '', `The document needs ${bytes} bytes, above the ${cfg.maxBytes} byte ceiling.`, undefined, 'incomplete');

        return fail();
    }

    if (sink.saturated) return fail();

    return { ok: true, xml, bytes, identities: [...w.identities.values()], diagnostics: sink.list as DiagramBpmnXmlDiagnostic[] };
}
