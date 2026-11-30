/**
 * The semantic half of the BPMN XML reader: root declarations, processes and their flow elements become drafts of canvas records. References are
 * resolved after every element is known; geometry comes later from the diagram interchange.
 *
 * @module diagram/core/bpmn-xml-read-elements
 */
import type { DiagramBounds, DiagramPoint } from '@openng/optimus-ui/types/diagram';
import { BPMN_LIMITS } from './bpmn-model';
import { NS_MODEL, type DiagnosticSink } from './bpmn-xml-common';
import { View, type ReadContext } from './bpmn-xml-view';
import { createDiagramId, isValidDiagramId } from './ids';

type Rec = Record<string, unknown>;

export interface PlaneDraft {
    /** XML ID of the process or subprocess the plane draws. */
    owner: string;
    view: View;
    local: boolean;
    offset: DiagramPoint;
}

export interface ShapeDraft {
    bounds: DiagramBounds;
    expanded?: boolean;
    plane: PlaneDraft;
}

export interface EdgeDraft {
    points: DiagramPoint[];
    plane: PlaneDraft;
}

export interface NodeDraft {
    xmlId: string;
    id: string;
    pageId: string;
    view: View;
    data: Rec;
    name: string;
    /** XML ID of the process or subprocess scope. */
    scopeXml: string;
    members: string[];
    shape?: ShapeDraft;
    omitted?: boolean;
    hostXml?: string;
    /** The category value XML ID a Group is bound to. */
    groupValueXml?: string;
}

export interface FlowDraft {
    xmlId: string;
    id: string;
    pageId: string;
    view: View;
    data: Rec;
    scopeXml: string;
    name?: string;
    members: string[];
    sourceXml: string;
    targetXml: string;
    source?: NodeDraft;
    target?: NodeDraft;
    edge?: EdgeDraft;
    omitted?: boolean;
}

export interface ItemDraft {
    xmlId: string;
    id: string;
    view: View;
    name?: string;
    structure?: string;
    isCollection?: boolean;
    page?: string;
}

export interface DefinitionDraft {
    xmlId: string;
    id: string;
    kind: 'object' | 'store';
    name?: string;
    itemXml?: string;
    isCollection?: boolean;
    capacity?: number;
    isUnlimited?: boolean;
    /** Native scope of an object definition. */
    scopeId?: string;
    page?: string;
    pageHint?: string;
    view: View;
}

export interface CategoryDraft {
    xmlId: string;
    id: string;
    name?: string;
    pageHint?: string;
    values: { xmlId: string; id: string; value?: string }[];
}

export interface PageDraft {
    id: string;
    xmlId: string;
    name: string;
    layer?: string;
    view: View;
    nodes: NodeDraft[];
    flows: FlowDraft[];
    items: Set<string>;
    stores: Set<string>;
    objects: DefinitionDraft[];
}

interface Scope {
    xml: string;
    native: string;
    sub?: NodeDraft;
}

const TASKS: Record<string, string> = { task: 'none', userTask: 'user', serviceTask: 'service', sendTask: 'send', receiveTask: 'receive', manualTask: 'manual', scriptTask: 'script', businessRuleTask: 'businessRule' };
const GATEWAYS: Record<string, string> = { exclusiveGateway: 'exclusive', inclusiveGateway: 'inclusive', parallelGateway: 'parallel', complexGateway: 'complex', eventBasedGateway: 'eventBased' };
const EVENTS: Record<string, string> = { startEvent: 'start', endEvent: 'end', intermediateCatchEvent: 'intermediateCatch', intermediateThrowEvent: 'intermediateThrow' };
const SUBPROCESSES: Record<string, string> = { subProcess: 'ordinary', transaction: 'transaction', adHocSubProcess: 'adHoc' };
const DEFINITIONS: Record<string, string> = {
    messageEventDefinition: 'message',
    signalEventDefinition: 'signal',
    errorEventDefinition: 'error',
    escalationEventDefinition: 'escalation',
    timerEventDefinition: 'timer',
    conditionalEventDefinition: 'conditional',
    terminateEventDefinition: 'terminate',
    cancelEventDefinition: 'cancel',
    compensateEventDefinition: 'compensation',
    linkEventDefinition: 'link'
};
const REFERENCE_ATTR: Record<string, string> = { message: 'messageRef', signal: 'signalRef', error: 'errorRef', escalation: 'escalationRef' };
const FLOW_ELEMENTS = [
    ...Object.keys(TASKS),
    ...Object.keys(GATEWAYS),
    ...Object.keys(EVENTS),
    ...Object.keys(SUBPROCESSES),
    'callActivity',
    'subProcess',
    'boundaryEvent',
    'sequenceFlow',
    'association',
    'textAnnotation',
    'group',
    'dataObject',
    'dataObjectReference',
    'dataStoreReference'
];
const ROOT_DECLARATIONS = ['message', 'signal', 'error', 'escalation'];
const SIDES = ['top', 'right', 'bottom', 'left'];

/** Names a record: a valid unused diagram ID, in order of preference the owned hint, the XML ID, a generated one. */
export class Natives {
    readonly used = new Set<string>();

    constructor(private readonly sink: DiagnosticSink) {}

    private free(id: string): boolean {
        return isValidDiagramId(id) && !this.used.has(id) && SIDES.every((s) => !this.used.has(`${id}:${s}`)) && !this.used.has(`${id}:label`);
    }

    take(xmlId: string, hint: string | undefined, path: string, prefix = 'item'): string {
        let id: string | undefined;

        if (hint !== undefined) {
            if (this.free(hint)) id = hint;
            else this.sink.warn('extension-ignored', 'extension', path, 'An owned identity hint is not a valid, unused diagram ID and was ignored.');
        }

        id ??= this.free(xmlId) ? xmlId : undefined;
        id ??= createDiagramId(prefix, { has: (v: string) => !this.free(v) });

        this.used.add(id);

        return id;
    }
}

/** Reads declarations, processes and flow elements into drafts. */
export class ElementReader {
    readonly pages: PageDraft[] = [];
    readonly nodeByXml = new Map<string, NodeDraft>();
    readonly flowByXml = new Map<string, FlowDraft>();
    readonly pageByXml = new Map<string, PageDraft>();
    readonly items = new Map<string, ItemDraft>();
    readonly definitions = new Map<string, DefinitionDraft>();
    readonly categories: CategoryDraft[] = [];
    readonly valueXml = new Map<string, CategoryDraft>();
    readonly declared = new Map<string, string>();
    readonly ioByXml = new Map<string, { owner: NodeDraft; id: string; input: boolean }>();
    readonly linkByDef = new Map<string, NodeDraft>();
    readonly natives: Natives;
    /** Catalog declarations (items, definitions, categories) are page-local, so they name themselves apart from canvas records. */
    readonly catalogNatives: Natives;
    private readonly later: (() => void)[] = [];
    records = 0;

    constructor(
        private readonly ctx: ReadContext,
        private readonly maxRecords: number,
        private readonly modelId: string
    ) {
        this.natives = new Natives(ctx.sink);
        this.catalogNatives = new Natives(ctx.sink);
    }

    private get sink(): DiagnosticSink {
        return this.ctx.sink;
    }

    // ---- helpers -------------------------------------------------------------------------------------------------------

    private idOf(view: View): string | undefined {
        const id = view.attr('id');

        if (id === undefined || id === '') {
            this.sink.error('missing-id', view.path, `The element ${view.name} needs an id.`);

            return undefined;
        }

        return id;
    }

    private text(view: View, value: string | undefined, max: number, what: string): string | undefined {
        if (value === undefined) return undefined;

        if (value.length > max) {
            this.sink.error('limit-exceeded', view.path, `The ${what} is longer than ${max} characters.`);

            return undefined;
        }

        return value;
    }

    private expression(view: View | undefined, what: string, max: number = BPMN_LIMITS.expression): string | undefined {
        if (!view) return undefined;

        const type = view.xsiType();

        if (type !== undefined && type !== 'tFormalExpression' && type !== 'tExpression') this.sink.error('unsupported-expression', view.path, `The ${what} has an unsupported expression type.`);

        if (view.attr('language') !== undefined) view.unsupported(view.path, `The language of the ${what}`, 'unsupported-attribute');

        const text = view.text();

        view.done();

        if (!text) {
            this.sink.info('empty-expression', 'loss', view.path, `An empty ${what} was omitted.`);

            return undefined;
        }

        return this.text(view, text, max, what);
    }

    private count(view: View): boolean {
        if (++this.records > this.maxRecords) {
            if (this.records === this.maxRecords + 1) this.sink.error('record-limit', view.path, `The document has more than ${this.maxRecords} nodes and connectors.`, undefined, 'incomplete');

            return false;
        }

        return true;
    }

    private categoryRefs(view: View): string[] {
        return view
            .kids('categoryValueRef')
            .map((k) => {
                const id = view.ref(k.text(), false);

                k.done();

                return id;
            })
            .filter((v): v is string => v !== undefined);
    }

    private consumeFlowRefs(view: View): void {
        for (const k of [...view.kids('incoming'), ...view.kids('outgoing')]) {
            k.text();
            k.done();
        }
    }

    private makeNode(view: View, page: PageDraft, scope: Scope, data: Rec, name: string): NodeDraft | undefined {
        const xmlId = this.idOf(view);

        if (xmlId === undefined || !this.count(view)) return undefined;

        const node: NodeDraft = { xmlId, id: this.natives.take(xmlId, view.own('id'), view.path, 'node'), pageId: page.id, view, data: { processId: page.id, scopeId: scope.native, ...data }, name, scopeXml: scope.xml, members: [] };

        this.nodeByXml.set(xmlId, node);
        page.nodes.push(node);

        return node;
    }

    // ---- root declarations ---------------------------------------------------------------------------------------------

    private itemDefinition(view: View): void {
        const xmlId = this.idOf(view);

        if (xmlId === undefined) return;

        const kind = view.attr('itemKind');

        if (kind !== undefined && kind !== 'Information') view.unsupported(view.path, 'A physical item definition', 'unsupported-attribute');

        const structure = this.text(view, view.own('structure') ?? view.attr('structureRef'), BPMN_LIMITS.text, 'structure');
        const item: ItemDraft = { xmlId, id: this.catalogNatives.take(xmlId, view.own('id'), view.path, 'item'), view, ...(structure !== undefined ? { structure } : {}) };
        const collection = view.bool('isCollection');
        const page = view.own('page');
        const name = this.text(view, view.own('name'), BPMN_LIMITS.text, 'name');

        if (name) item.name = name;

        if (collection !== undefined) item.isCollection = collection;

        if (page !== undefined) item.page = page;

        this.items.set(xmlId, item);
        view.done();
    }

    private dataStore(view: View): void {
        const xmlId = this.idOf(view);

        if (xmlId === undefined) return;

        const capacity = view.int('capacity', 0, BPMN_LIMITS.capacity);
        const unlimited = view.bool('isUnlimited');
        const name = this.text(view, view.attr('name'), BPMN_LIMITS.text, 'name');
        const item = view.attr('itemSubjectRef');
        const itemXml = item === undefined ? undefined : view.ref(item, false);
        const hint = view.own('page');
        const def: DefinitionDraft = {
            xmlId,
            id: this.catalogNatives.take(xmlId, view.own('id'), view.path, 'store'),
            kind: 'store',
            view,
            ...(name ? { name } : {}),
            ...(itemXml ? { itemXml } : {}),
            ...(capacity !== undefined ? { capacity } : {}),
            ...(unlimited !== undefined ? { isUnlimited: unlimited } : {}),
            ...(hint ? { pageHint: hint } : {})
        };

        this.definitions.set(xmlId, def);
        view.done();
    }

    private category(view: View): void {
        const xmlId = this.idOf(view);

        if (xmlId === undefined) return;

        const name = this.text(view, view.attr('name'), BPMN_LIMITS.text, 'name');
        const hint = view.own('page');
        const cat: CategoryDraft = { xmlId, id: this.catalogNatives.take(xmlId, view.own('id'), view.path, 'category'), values: [], ...(name ? { name } : {}), ...(hint ? { pageHint: hint } : {}) };

        for (const v of view.kids('categoryValue')) {
            const valueXml = this.idOf(v);

            if (valueXml === undefined) continue;

            const value = this.text(v, v.attr('value'), BPMN_LIMITS.text, 'value');

            cat.values.push({ xmlId: valueXml, id: this.catalogNatives.take(valueXml, v.own('id'), v.path, 'value'), ...(value ? { value } : {}) });
            this.valueXml.set(valueXml, cat);
            v.done();
        }

        this.categories.push(cat);
        view.done();
    }

    private declaration(view: View): void {
        const xmlId = this.idOf(view);

        if (xmlId === undefined) return;

        const name = view.attr('name');
        const code = view.attr('errorCode') ?? view.attr('escalationCode');

        void code;
        view.attr('structureRef');
        view.done();
        this.declared.set(xmlId, name || xmlId);
        this.sink.info('declaration-inlined', 'approximation', view.path, `The ${view.name} declaration is kept only as inert reference text on the events that use it.`);
    }

    readRoot(root: View): void {
        for (const k of root.kidsOf(NS_MODEL, ['itemDefinition'])) this.itemDefinition(k);

        for (const k of root.kidsOf(NS_MODEL, ['dataStore'])) this.dataStore(k);

        for (const k of root.kidsOf(NS_MODEL, ['category'])) this.category(k);

        for (const k of root.kidsOf(NS_MODEL, ROOT_DECLARATIONS)) this.declaration(k);

        for (const k of root.kidsOf(NS_MODEL, ['collaboration', 'participant'])) this.sink.error('unsupported-collaboration', k.path, 'Collaborations, participants and message flows are outside this interchange profile.', undefined, 'loss');

        for (const k of root.kidsOf(NS_MODEL, ['process'])) this.process(k);
    }

    /** Runs the reference resolution that needs every element to exist. */
    finish(): void {
        for (const run of this.later) run();
    }

    // ---- processes -----------------------------------------------------------------------------------------------------

    private process(view: View): void {
        const xmlId = this.idOf(view);

        if (xmlId === undefined) return;

        const id = this.natives.take(xmlId, view.own('id'), view.path, 'process');
        const name = view.attr('name') ?? id;
        const layer = this.text(view, view.own('layer'), BPMN_LIMITS.text, 'layer name');

        if (view.bool('isExecutable') === true) this.sink.info('executable-dropped', 'loss', view.path, 'The executable flag is not kept; the model is descriptive and never executed.');

        for (const a of ['processType', 'isClosed']) if (view.attr(a) !== undefined && view.attr(a) !== 'None' && view.attr(a) !== 'false') this.sink.info('process-attribute-dropped', 'loss', view.path, `The process attribute ${a} is not kept.`);

        const page: PageDraft = { id, xmlId, name, ...(layer ? { layer } : {}), view, nodes: [], flows: [], items: new Set(), stores: new Set(), objects: [] };

        this.pages.push(page);
        this.pageByXml.set(xmlId, page);

        for (const l of view.kids('laneSet')) this.sink.error('unsupported-lanes', l.path, 'Lanes belong to participant pools, which are outside this interchange profile.', undefined, 'loss');

        this.processIO(view, page);
        this.scope(view, page, { xml: xmlId, native: id });
        view.done();
    }

    private processIO(view: View, page: PageDraft): void {
        const spec = view.kid('ioSpecification');

        if (!spec) return;

        for (const kind of ['dataInput', 'dataOutput'] as const) {
            for (const k of spec.kids(kind)) {
                const node = this.makeNode(k, page, { xml: page.xmlId, native: page.id }, { kind }, '');

                if (node) this.ioFields(k, page, node.data);
                else this.ioFields(k, page, {});

                k.done();
            }
        }

        spec.ignore('inputSet');
        spec.ignore('outputSet');
        spec.done();
    }

    /** Reads the item-aware fields of an IO element into `out`. References resolve later, so `out` must be the final object. */
    private ioFields(view: View, page: PageDraft, out: Rec): void {
        const name = this.text(view, view.attr('name'), BPMN_LIMITS.text, 'name');
        const item = view.attr('itemSubjectRef');
        const collection = view.bool('isCollection');
        const state = view.kid('dataState');

        if (name) out['name'] = name;

        if (item !== undefined) {
            const ref = view.ref(item, false);

            if (ref !== undefined) {
                page.items.add(ref);
                this.later.push(() => {
                    const found = this.items.get(ref);

                    if (!found) this.sink.error('invalid-reference', view.path, 'The item subject names no item definition.');
                    else out['itemDefinitionId'] = found.id;
                });
            }
        }

        if (collection !== undefined) out['isCollection'] = collection;

        if (state) {
            const value = this.text(state, state.attr('name'), BPMN_LIMITS.text, 'state');

            state.done();

            if (value) out['state'] = value;
        }
    }

    private scope(view: View, page: PageDraft, scope: Scope): void {
        for (const k of view.kidsOf(NS_MODEL, FLOW_ELEMENTS)) {
            const tag = k.name;

            if (tag in TASKS) this.task(k, page, scope);
            else if (tag in GATEWAYS) this.gateway(k, page, scope);
            else if (tag in EVENTS) this.event(k, page, scope);
            else if (tag === 'boundaryEvent') this.event(k, page, scope);
            else if (tag in SUBPROCESSES) this.subprocess(k, page, scope);
            else if (tag === 'callActivity') this.call(k, page, scope);
            else if (tag === 'sequenceFlow') this.sequence(k, page, scope);
            else if (tag === 'association') this.association(k, page, scope);
            else if (tag === 'textAnnotation') this.annotation(k, page, scope);
            else if (tag === 'group') this.group(k, page, scope);
            else if (tag === 'dataObject') this.dataObject(k, page, scope);
            else if (tag === 'dataObjectReference' || tag === 'dataStoreReference') this.dataReference(k, page, scope);
        }

        for (const l of view.kids('laneSet')) this.sink.error('unsupported-lanes', l.path, 'Lanes belong to participant pools, which are outside this interchange profile.', undefined, 'loss');
    }

    // ---- activities ----------------------------------------------------------------------------------------------------

    private loop(view: View, data: Rec): void {
        const standard = view.kid('standardLoopCharacteristics');
        const multi = view.kid('multiInstanceLoopCharacteristics');

        for (const other of view.kids('loopCharacteristics')) other.done();

        if (standard) {
            const loop: Rec = { kind: 'standard' };
            const before = standard.bool('testBefore');
            const max = standard.int('loopMaximum', 1, BPMN_LIMITS.loopMaximum);
            const condition = this.expression(standard.kid('loopCondition'), 'loop condition');

            if (before !== undefined) loop['testBefore'] = before;

            if (condition !== undefined) loop['condition'] = condition;

            if (max !== undefined) loop['maximum'] = max;

            standard.done();
            data['loop'] = loop;
        } else if (multi) {
            const loop: Rec = { kind: 'multiInstance' };
            const sequential = multi.bool('isSequential');
            const cardinality = this.expression(multi.kid('loopCardinality'), 'loop cardinality');
            const completion = this.expression(multi.kid('completionCondition'), 'completion condition');
            const behavior = multi.attr('behavior');

            if (behavior !== undefined && behavior !== 'All') multi.unsupported(multi.path, 'A multi-instance behavior other than All', 'unsupported-attribute');

            if (sequential !== undefined) loop['sequential'] = sequential;

            if (cardinality !== undefined) loop['cardinality'] = cardinality;

            if (completion !== undefined) loop['completionCondition'] = completion;

            multi.done();
            data['loop'] = loop;
        }
    }

    private ioSpec(view: View, node: NodeDraft): void {
        const spec = view.kid('ioSpecification');

        if (!spec) return;

        const inputs: Rec[] = [];
        const outputs: Rec[] = [];

        for (const [tag, list, input] of [['dataInput', inputs, true] as const, ['dataOutput', outputs, false] as const]) {
            for (const k of spec.kids(tag)) {
                const xmlId = this.idOf(k);

                if (xmlId === undefined) continue;

                const id = this.localId(k, xmlId, [...inputs, ...outputs]);
                const entry: Rec = { id };

                this.ioFields(k, this.pageOf(node), entry);
                list.push(entry);
                this.ioByXml.set(xmlId, { owner: node, id, input });
                k.done();
            }
        }

        spec.ignore('inputSet');
        spec.ignore('outputSet');
        spec.done();

        if (inputs.length || outputs.length) node.data['io'] = { inputs, outputs };
    }

    private pageOf(node: NodeDraft): PageDraft {
        return this.pages.find((p) => p.id === node.pageId)!;
    }

    private localId(view: View, xmlId: string, taken: Rec[], prefix = 'io'): string {
        const hint = view.own('id');
        const used = new Set(taken.map((t) => t['id']));
        const pick = [hint, xmlId].find((c) => c !== undefined && isValidDiagramId(c) && !used.has(c));

        return pick ?? createDiagramId(prefix, used);
    }

    private dataAssociations(view: View, node: NodeDraft, page: PageDraft): void {
        for (const [tag, input] of [['dataInputAssociation', true] as const, ['dataOutputAssociation', false] as const]) {
            for (const k of view.kids(tag)) {
                const xmlId = k.attr('id') ?? `${node.xmlId}.${tag}.${k.el.index}`;
                const sources = k.kids('sourceRef').map((s) => {
                    const v = k.ref(s.text(), true);

                    s.done();

                    return v;
                });
                const targets = k.kids('targetRef').map((s) => {
                    const v = k.ref(s.text(), true);

                    s.done();

                    return v;
                });

                if (sources.length !== 1 || targets.length !== 1 || sources[0] === undefined || targets[0] === undefined) {
                    this.sink.error('invalid-data-association', k.path, 'A data association needs exactly one source and one target.');
                    k.done();
                    continue;
                }

                if (!this.count(k)) continue;

                const flow: FlowDraft = {
                    xmlId,
                    id: this.natives.take(xmlId, k.own('id'), k.path, 'association'),
                    pageId: page.id,
                    view: k,
                    data: { processId: page.id, scopeId: node.data['scopeId'], kind: 'dataAssociation', direction: input ? 'input' : 'output' },
                    scopeXml: node.scopeXml,
                    members: [],
                    sourceXml: sources[0],
                    targetXml: targets[0]
                };

                this.flowByXml.set(xmlId, flow);
                page.flows.push(flow);
                k.done();
                this.later.push(() => {
                    const io = this.ioByXml.get(input ? flow.targetXml : flow.sourceXml);

                    if (!io || io.owner !== node || io.input !== input) {
                        this.sink.error('invalid-reference', k.path, 'The data association names no local input or output of its owner.');

                        return;
                    }

                    flow.data['ioId'] = io.id;
                    flow.sourceXml = input ? flow.sourceXml : node.xmlId;
                    flow.targetXml = input ? node.xmlId : flow.targetXml;
                });
            }
        }
    }

    private activity(view: View, page: PageDraft, scope: Scope, data: Rec, name: string): NodeDraft | undefined {
        const compensation = view.bool('isForCompensation');

        if (compensation) data['isForCompensation'] = true;

        const node = this.makeNode(view, page, scope, data, name);

        if (!node) return undefined;

        node.members = this.categoryRefs(view);
        this.consumeFlowRefs(view);
        this.defaultFlow(view, node);
        this.ioSpec(view, node);
        this.dataAssociations(view, node, page);
        this.loop(view, node.data);

        return node;
    }

    private defaultFlow(view: View, node: NodeDraft): void {
        const value = view.ref(view.attr('default'), true);

        if (value === undefined) return;

        this.later.push(() => {
            const flow = this.flowByXml.get(value);

            if (!flow) this.sink.error('invalid-reference', view.path, 'The default flow names no sequence flow.');
            else node.data['defaultFlowId'] = flow.id;
        });
    }

    private task(view: View, page: PageDraft, scope: Scope): void {
        const task = TASKS[view.name];
        const data: Rec = { kind: 'task', task };
        const implementation = view.attr('implementation');
        const format = view.attr('scriptFormat');
        const scriptView = view.kid('script');

        if (implementation !== undefined) {
            if (task === 'businessRule') data['implementation'] = implementation;
            else if (implementation !== '##WebService' && implementation !== '##unspecified') view.unsupported(view.path, 'A task implementation', 'unsupported-attribute');
        }

        if (task === 'script') {
            if (format !== undefined) data['scriptFormat'] = this.text(view, format, BPMN_LIMITS.scriptFormat, 'script format');

            if (scriptView) {
                data['script'] = this.text(scriptView, scriptView.text(), BPMN_LIMITS.script, 'script') || undefined;
                scriptView.done();
            }
        } else if (format !== undefined || scriptView) this.sink.error('invalid-script', view.path, 'Only a script task has a script.');

        this.activity(view, page, scope, data, view.attr('name') ?? '');
        view.done();
    }

    private call(view: View, page: PageDraft, scope: Scope): void {
        const called = view.attr('calledElement');
        const node = this.activity(view, page, scope, { kind: 'call' }, view.attr('name') ?? '');

        if (node && called !== undefined) {
            const xml = view.ref(called, false);

            this.later.push(() => {
                const target = xml === undefined ? undefined : this.pageByXml.get(xml);

                if (target) node.data['calledElement'] = { documentId: this.modelId, processId: target.id };
                else view.unsupported(view.path, 'A called element that is not a process of this document', 'unresolved-called-element');
            });
        }

        view.done();
    }

    private subprocess(view: View, page: PageDraft, scope: Scope): void {
        const tag = view.name;
        const triggered = view.bool('triggeredByEvent');
        let kind = SUBPROCESSES[tag];

        if (triggered) {
            if (tag !== 'subProcess') this.sink.error('invalid-subprocess', view.path, 'Only a plain subprocess can be triggered by an event.');
            else kind = 'event';
        }

        const data: Rec = { kind: 'subprocess', subprocess: kind, collapsed: false };

        if (kind === 'adHoc') {
            const ordering = view.attr('ordering');
            const cancel = view.bool('cancelRemainingInstances');
            const completion = this.expression(view.kid('completionCondition'), 'completion condition');
            const adHoc: Rec = {};

            if (ordering !== undefined) {
                if (ordering !== 'Parallel' && ordering !== 'Sequential') this.sink.error('invalid-attribute', view.path, 'The ordering must be Parallel or Sequential.');
                else adHoc['ordering'] = ordering.toLowerCase();
            }

            if (cancel !== undefined && ordering !== 'Sequential') adHoc['cancelRemainingInstances'] = cancel;

            if (completion !== undefined) adHoc['completionCondition'] = completion;

            if (Object.keys(adHoc).length) data['adHoc'] = adHoc;
        }

        const node = this.activity(view, page, scope, data, view.attr('name') ?? '');

        if (node) this.scope(view, page, { xml: node.xmlId, native: node.id, sub: node });

        view.done();
    }

    // ---- events --------------------------------------------------------------------------------------------------------

    private definitionId(view: View, xmlId: string | undefined, taken: Rec[]): string {
        return this.localId(view, xmlId ?? '', taken, 'definition');
    }

    private composite(views: View[]): { definitions: Rec[] } {
        const definitions: Rec[] = [];

        if (views.length > BPMN_LIMITS.definitions) this.sink.error('limit-exceeded', views[0].path, `An event has at most ${BPMN_LIMITS.definitions} event definitions.`);

        for (const d of views) {
            const kind = DEFINITIONS[d.name];

            if (!['message', 'signal', 'error', 'escalation', 'timer', 'conditional'].includes(kind)) {
                this.sink.error('unsupported-composite-definition', d.path, `A ${kind} definition cannot be a constituent of a multiple event.`, undefined, 'loss');
                continue;
            }

            const entry: Rec = { id: this.definitionId(d, d.attr('id'), definitions), kind };

            if (kind === 'timer') {
                const own = d.own('expression');
                const standard = ['timeDate', 'timeDuration', 'timeCycle'].flatMap((n) => d.kids(n))[0];
                const text = own ?? (standard ? this.expression(standard, 'timer expression') : undefined);

                if (text !== undefined) entry['expression'] = this.text(d, text, BPMN_LIMITS.expression, 'timer expression');
            } else if (kind === 'conditional') {
                const text = this.expression(d.kid('condition'), 'condition');

                if (text !== undefined) entry['expression'] = text;
            } else {
                const own = d.own('reference');
                const ref = d.attr(REFERENCE_ATTR[kind]);
                const resolved = own ?? (ref === undefined ? undefined : this.declared.get(d.ref(ref, false) ?? ''));

                if (ref !== undefined && resolved === undefined && own === undefined) this.sink.error('invalid-reference', d.path, `The ${kind} reference names no declaration.`);

                if (resolved !== undefined) entry['reference'] = this.text(d, resolved, BPMN_LIMITS.text, 'reference');
            }

            d.attr('id');
            d.done();
            definitions.push(entry);
        }

        return { definitions };
    }

    private single(view: View, kind: string, d: View, node: NodeDraft): void {
        const data = node.data;

        if (kind === 'link') {
            const name = this.text(d, d.attr('name'), BPMN_LIMITS.text, 'link name');
            const target = d.kid('target');

            for (const s of d.kids('source')) {
                s.text();
                s.done();
            }

            if (name) data['link'] = { name };

            const defXml = d.attr('id');

            if (defXml !== undefined) this.linkByDef.set(defXml, node);

            if (target) {
                const ref = d.ref(target.text(), false);

                target.done();
                this.later.push(() => {
                    const catchNode = ref === undefined ? undefined : this.linkByDef.get(ref);

                    if (!catchNode) this.sink.error('invalid-reference', d.path, 'The link target names no link event definition.');
                    else if (data['link']) (data['link'] as Rec)['targetId'] = catchNode.id;
                });
            }
        } else if (kind === 'compensation') {
            const wait = d.bool('waitForCompletion');
            const activity = d.attr('activityRef');
            const comp: Rec = {};

            if (wait !== undefined) comp['waitForCompletion'] = wait;

            if (activity !== undefined) {
                const ref = d.ref(activity, false);

                this.later.push(() => {
                    const target = ref === undefined ? undefined : this.nodeByXml.get(ref);

                    if (!target) this.sink.error('invalid-reference', d.path, 'The compensation target names no activity.');
                    else comp['activityId'] = target.id;
                });
            }

            const throwing = data['kind'] === 'event' && (data['position'] === 'end' || data['position'] === 'intermediateThrow');

            if (throwing && (wait !== undefined || activity !== undefined)) data['compensation'] = comp;
        } else if (kind in REFERENCE_ATTR || kind === 'timer' || kind === 'conditional') {
            const ref = d.attr(REFERENCE_ATTR[kind] ?? '');

            if (ref !== undefined || d.el.children.length) this.sink.info('descriptor-dropped', 'loss', d.path, `The ${kind} reference or expression of a single event has no native field and was not kept.`);

            for (const c of d.el.children) d.ignore(c.local);
        }

        d.attr('id');
        d.done();
        void view;
    }

    private event(view: View, page: PageDraft, scope: Scope): void {
        const boundary = view.name === 'boundaryEvent';
        const position = boundary ? undefined : EVENTS[view.name];
        const defs = view.kidsOf(NS_MODEL, Object.keys(DEFINITIONS));
        const parallel = view.bool('parallelMultiple') === true;
        const catching = boundary || position === 'start' || position === 'intermediateCatch';
        const data: Rec = boundary ? { kind: 'boundary', interrupting: view.bool('cancelActivity') ?? true } : { kind: 'event', position };

        if (position === 'start') {
            const interrupting = view.bool('isInterrupting');

            if (scope.sub?.data['subprocess'] === 'event') data['interrupting'] = interrupting ?? true;
            else if (interrupting === false) data['interrupting'] = false;
        } else if (!boundary) view.attr('isInterrupting');

        let trigger = 'none';
        let composite: { definitions: Rec[] } | undefined;

        if (defs.length === 1) trigger = DEFINITIONS[defs[0].name];
        else if (defs.length > 1) {
            trigger = parallel && catching ? 'parallelMultiple' : 'multiple';
            composite = this.composite(defs);

            if (parallel && !catching) this.sink.error('invalid-attribute', view.path, 'Only a catching event can be parallel multiple.');
        }

        data['trigger'] = trigger;

        if (composite) data['definitions'] = composite.definitions;

        const node = this.makeNode(view, page, scope, data, view.attr('name') ?? '');

        if (!node) {
            view.done();

            return;
        }

        node.members = this.categoryRefs(view);
        this.consumeFlowRefs(view);

        if (boundary) {
            const host = view.ref(view.attr('attachedToRef'), false);

            if (host === undefined) this.sink.error('missing-reference', view.path, 'A boundary event needs a host.');
            else {
                node.hostXml = host;
                this.later.push(() => {
                    const h = this.nodeByXml.get(host);

                    if (!h) this.sink.error('invalid-reference', view.path, 'The boundary event names no host activity.');
                    else node.data['attachedToId'] = h.id;
                });
            }
        }

        if (defs.length === 1) this.single(view, trigger, defs[0], node);

        this.eventIO(view, node, page, catching);
        this.dataAssociations(view, node, page);
        view.done();
    }

    private eventIO(view: View, node: NodeDraft, page: PageDraft, catching: boolean): void {
        const inputs: Rec[] = [];
        const outputs: Rec[] = [];

        for (const [tag, list, input] of [['dataInput', inputs, true] as const, ['dataOutput', outputs, false] as const]) {
            for (const k of view.kids(tag)) {
                const xmlId = this.idOf(k);

                if (xmlId === undefined) continue;

                const id = this.localId(k, xmlId, [...inputs, ...outputs]);

                const entry: Rec = { id };

                this.ioFields(k, page, entry);
                list.push(entry);
                this.ioByXml.set(xmlId, { owner: node, id, input });
                k.done();
            }
        }

        view.ignore('inputSet');
        view.ignore('outputSet');
        void catching;

        if (inputs.length || outputs.length) node.data['io'] = { inputs, outputs };
    }

    // ---- gateways, data, artifacts -------------------------------------------------------------------------------------

    private gateway(view: View, page: PageDraft, scope: Scope): void {
        const gateway = GATEWAYS[view.name];
        const data: Rec = { kind: 'gateway', gateway };

        if (gateway === 'eventBased') {
            const instantiate = view.bool('instantiate');
            const type = view.attr('eventGatewayType');

            if (instantiate !== undefined) data['instantiate'] = instantiate;

            if (type !== undefined) {
                if (type !== 'Exclusive' && type !== 'Parallel') this.sink.error('invalid-attribute', view.path, 'The event gateway type must be Exclusive or Parallel.');
                else data['eventGatewayType'] = type.toLowerCase();
            }
        }

        if (gateway === 'complex') {
            const condition = this.expression(view.kid('activationCondition'), 'activation condition');

            if (condition !== undefined) data['activationCondition'] = condition;
        }

        const direction = view.attr('gatewayDirection');

        if (direction !== undefined && direction !== 'Unspecified') this.sink.info('gateway-direction-dropped', 'loss', view.path, 'The gateway direction is derived from the flows and was not kept.');

        const node = this.makeNode(view, page, scope, data, view.attr('name') ?? '');

        if (node) {
            node.members = this.categoryRefs(view);
            this.consumeFlowRefs(view);

            if (gateway === 'exclusive' || gateway === 'inclusive' || gateway === 'complex') this.defaultFlow(view, node);
            else if (view.attr('default') !== undefined) this.sink.error('invalid-attribute', view.path, 'This gateway has no default flow.');
        }

        view.done();
    }

    private dataObject(view: View, page: PageDraft, scope: Scope): void {
        const xmlId = this.idOf(view);

        if (xmlId === undefined) return;

        const name = this.text(view, view.attr('name'), BPMN_LIMITS.text, 'name');
        const item = view.attr('itemSubjectRef');
        const collection = view.bool('isCollection');
        const itemXml = item === undefined ? undefined : view.ref(item, false);
        const def: DefinitionDraft = { xmlId, id: this.catalogNatives.take(xmlId, view.own('id'), view.path, 'object'), kind: 'object', scopeId: scope.native, page: page.id, view, ...(name ? { name } : {}), ...(itemXml ? { itemXml } : {}) };

        if (collection !== undefined) {
            if (itemXml) this.sink.info('collection-dropped', 'approximation', view.path, 'A data object with an item definition takes its collection status from it.');
            else def.isCollection = collection;
        }

        const state = view.kid('dataState');

        if (state) {
            state.attr('name');
            state.done();
        }

        if (itemXml) page.items.add(itemXml);

        this.definitions.set(xmlId, def);
        page.objects.push(def);
        view.done();
    }

    private dataReference(view: View, page: PageDraft, scope: Scope): void {
        const store = view.name === 'dataStoreReference';
        const ref = view.ref(view.attr(store ? 'dataStoreRef' : 'dataObjectRef'), true);
        const stateView = view.kid('dataState');
        const state = stateView ? this.text(stateView, stateView.attr('name'), BPMN_LIMITS.text, 'state') : undefined;
        const data: Rec = { kind: 'dataReference', dataKind: store ? 'store' : 'object' };

        if (state) data['state'] = state;

        stateView?.done();
        view.attr('name');

        const node = this.makeNode(view, page, scope, data, '');

        if (node) {
            node.members = this.categoryRefs(view);

            if (ref !== undefined) {
                if (store) page.stores.add(ref);

                this.later.push(() => {
                    const def = this.definitions.get(ref);

                    if (!def || def.kind !== (store ? 'store' : 'object')) this.sink.error('invalid-reference', view.path, 'The data reference names no declaration of its kind.');
                    else node.data['definitionId'] = def.id;
                });
            }
        }

        view.done();
    }

    private annotation(view: View, page: PageDraft, scope: Scope): void {
        const format = view.attr('textFormat');
        const text = view.kid('text');

        if (format !== undefined && format !== 'text/plain') view.unsupported(view.path, 'A text annotation format other than text/plain', 'unsupported-attribute');

        const body = text ? text.text() : '';

        text?.done();
        this.makeNode(view, page, scope, { kind: 'annotation' }, body);
        view.done();
    }

    private group(view: View, page: PageDraft, scope: Scope): void {
        const ref = view.attr('categoryValueRef');

        view.attr('name');

        if (scope.xml !== page.xmlId) {
            view.unsupported(view.path, 'A group inside a subprocess', 'unsupported-group-scope');
            view.done();

            return;
        }

        const node = this.makeNode(view, page, scope, { kind: 'group' }, '');

        if (node && ref !== undefined) {
            const xml = view.ref(ref, false);

            if (xml !== undefined) {
                node.groupValueXml = xml;
                this.later.push(() => {
                    const cat = this.valueXml.get(xml);
                    const value = cat?.values.find((v) => v.xmlId === xml);

                    if (!value) this.sink.error('invalid-reference', view.path, 'The group names no category value.');
                    else node.data['categoryValueId'] = value.id;
                });
            }
        }

        view.done();
    }

    // ---- flows ---------------------------------------------------------------------------------------------------------

    private flowDraft(view: View, page: PageDraft, scope: Scope, data: Rec): FlowDraft | undefined {
        const xmlId = this.idOf(view);
        const source = view.ref(view.attr('sourceRef'), true);
        const target = view.ref(view.attr('targetRef'), true);

        if (xmlId === undefined) return undefined;

        if (source === undefined || target === undefined) {
            this.sink.error('missing-reference', view.path, `The ${view.name} needs a source and a target.`);

            return undefined;
        }

        if (!this.count(view)) return undefined;

        const flow: FlowDraft = {
            xmlId,
            id: this.natives.take(xmlId, view.own('id'), view.path, 'flow'),
            pageId: page.id,
            view,
            data: { processId: page.id, scopeId: scope.native, ...data },
            scopeXml: scope.xml,
            members: [],
            sourceXml: source,
            targetXml: target
        };

        this.flowByXml.set(xmlId, flow);
        page.flows.push(flow);

        return flow;
    }

    private sequence(view: View, page: PageDraft, scope: Scope): void {
        const name = view.attr('name');
        const condition = this.expression(view.kid('conditionExpression'), 'condition');
        const data: Rec = { kind: 'sequence' };

        if (condition !== undefined) data['condition'] = condition;

        const flow = this.flowDraft(view, page, scope, data);

        if (flow) {
            flow.members = this.categoryRefs(view);

            if (name) flow.name = name;
        }

        view.done();
    }

    private association(view: View, page: PageDraft, scope: Scope): void {
        const direction = view.attr('associationDirection') ?? 'None';
        const map: Record<string, string> = { None: 'none', One: 'one', Both: 'both' };

        if (!(direction in map)) this.sink.error('invalid-attribute', view.path, 'The association direction must be None, One or Both.');

        this.flowDraft(view, page, scope, { kind: 'association', direction: map[direction] ?? 'none' });
        view.done();
    }
}
