/**
 * Semantic validation of BPMN records. Errors guard integrity and reject a transaction; warnings only describe valid unfinished work.
 * The rules follow the descriptive BPMN 2.0.2 profile: nothing is executed, evaluated or resolved outside the model.
 *
 * @module diagram/core/bpmn-validate
 */
import type {
    DiagramBpmnDataCatalog,
    DiagramBpmnFlow,
    DiagramBpmnNode,
    DiagramBpmnPage,
    DiagramBpmnWarning,
    DiagramConnectorRecord,
    DiagramDiagnostic,
    DiagramModel,
    DiagramNodeRecord,
    DiagramPatch,
    DiagramReadonly
} from '@openng/optimus-ui/types/diagram';
import {
    BPMN_EVENT_TRIGGERS,
    bpmnCategoryCatalogValid,
    bpmnDataCatalogValid,
    bpmnEnvelopeOf,
    bpmnFlowProblem,
    bpmnNodeProblem,
    bpmnPageProblem,
    diagramBpmnCategoryCatalog,
    diagramBpmnDataCatalog,
    diagramBpmnDestination,
    hasBpmnEnvelope,
    readBpmnNode
} from './bpmn-model';

type Node = DiagramReadonly<DiagramBpmnNode>;
type Flow = DiagramReadonly<DiagramBpmnFlow>;
type Model = DiagramReadonly<DiagramModel>;
type Event = Extract<DiagramBpmnNode, { kind: 'event' }>;
type Add = (path: string, rule: string, message: string) => void;

interface NodeEntry {
    rec: DiagramReadonly<DiagramNodeRecord>;
    d: Node;
    index: number;
}

interface FlowEntry {
    rec: DiagramReadonly<DiagramConnectorRecord>;
    d: Flow;
    index: number;
    source?: NodeEntry;
    target?: NodeEntry;
}

export interface BpmnAnalysis {
    errors: DiagramDiagnostic[];
    warnings: DiagramBpmnWarning[];
}

const isActivity = (d: Node): boolean => d.kind === 'task' || d.kind === 'call' || d.kind === 'subprocess';
const isEventSub = (d: Node): boolean => d.kind === 'subprocess' && d.subprocess === 'event';
const isFlowNode = (d: Node): boolean => d.kind === 'event' || d.kind === 'boundary' || isActivity(d) || d.kind === 'gateway';
const isDataNode = (d: Node): boolean => d.kind === 'dataReference' || d.kind === 'dataInput' || d.kind === 'dataOutput';
const isCompensationActivity = (d: Node): boolean => isActivity(d) && (d as { isForCompensation?: boolean }).isForCompensation === true;
const isThrowing = (d: Node): boolean => d.kind === 'event' && (d.position === 'intermediateThrow' || d.position === 'end');
const isCatching = (d: Node): boolean => (d.kind === 'event' && (d.position === 'start' || d.position === 'intermediateCatch')) || d.kind === 'boundary';
const isLinkCatch = (d: Node): boolean => d.kind === 'event' && d.position === 'intermediateCatch' && d.trigger === 'link';
const isLinkThrow = (d: Node): boolean => d.kind === 'event' && d.position === 'intermediateThrow' && d.trigger === 'link';
const compositeTrigger = (t: string): boolean => t === 'multiple' || t === 'parallelMultiple';

const TOP_START = ['none', 'message', 'timer', 'signal', 'conditional', 'multiple', 'parallelMultiple'];
const EVENT_SUB_START = ['message', 'timer', 'signal', 'conditional', 'error', 'escalation', 'compensation', 'multiple', 'parallelMultiple'];
const IO_EVENT_TRIGGERS = ['message', 'signal', 'error', 'escalation'];
const EVENT_GATEWAY_CATCH = ['message', 'signal', 'timer', 'conditional', 'multiple'];

/** Derives the errors and the completeness warnings of every BPMN record of a model. */
export function analyzeDiagramBpmn(model: Model): BpmnAnalysis {
    const errors: DiagramDiagnostic[] = [];
    const warnings: DiagramBpmnWarning[] = [];
    const fail = (path: string, message: string) => errors.push({ code: 'notation-error', path, message });
    const warn = (code: string, id: string, message: string) => warnings.push({ code, id, message });
    const pages = new Map<string, { profile: DiagramReadonly<DiagramBpmnPage>; index: number }>();

    model.pages.forEach((page, index) => {
        if (!hasBpmnEnvelope(page)) return;

        const env = bpmnEnvelopeOf(page);

        if (!env) return;

        if (env.version !== 1) return fail(`/pages/${index}/extensions/primeuiNotation/version`, 'Only version 1 of the BPMN envelope is supported.');

        const problem = bpmnPageProblem(env.data);

        if (problem) return fail(`/pages/${index}/extensions/primeuiNotation/data`, problem);

        pages.set(page.id, { profile: env.data as unknown as DiagramReadonly<DiagramBpmnPage>, index });
    });

    // ---- nodes and flows ----
    const nodes = new Map<string, NodeEntry>();
    const flows = new Map<string, FlowEntry>();
    const nodeRecords = new Map(model.nodes.map((n) => [n.id, n]));

    model.nodes.forEach((rec, index) => {
        if (!hasBpmnEnvelope(rec)) return;

        const env = bpmnEnvelopeOf(rec);

        if (!env) return;

        const base = `/nodes/${index}/extensions/primeuiNotation`;

        if (env.version !== 1) return fail(`${base}/version`, 'Only version 1 of the BPMN envelope is supported.');

        const problem = bpmnNodeProblem(env.data);

        if (problem) return fail(`${base}/data`, problem);

        if (!pages.has(rec.pageId)) return fail(base, 'A BPMN node needs a page with a BPMN envelope.');

        nodes.set(rec.id, { rec, d: env.data as unknown as Node, index });
    });

    model.connectors.forEach((rec, index) => {
        if (!hasBpmnEnvelope(rec)) return;

        const env = bpmnEnvelopeOf(rec);

        if (!env) return;

        const base = `/connectors/${index}/extensions/primeuiNotation`;

        if (env.version !== 1) return fail(`${base}/version`, 'Only version 1 of the BPMN envelope is supported.');

        const problem = bpmnFlowProblem(env.data);

        if (problem) return fail(`${base}/data`, problem);

        if (!pages.has(rec.pageId)) return fail(base, 'A BPMN flow needs a page with a BPMN envelope.');

        flows.set(rec.id, { rec, d: env.data as unknown as Flow, index });
    });

    const at = (e: NodeEntry, sub = '') => `/nodes/${e.index}/extensions/primeuiNotation/data${sub}`;
    const flowAt = (e: FlowEntry, sub = '') => `/connectors/${e.index}/extensions/primeuiNotation/data${sub}`;
    const incoming = new Map<string, FlowEntry[]>();
    const outgoing = new Map<string, FlowEntry[]>();
    const attached = new Map<string, NodeEntry[]>();
    const children = new Map<string, NodeEntry[]>();

    for (const e of nodes.values()) {
        if (e.rec.parentId !== undefined) (children.get(e.rec.parentId) ?? children.set(e.rec.parentId, []).get(e.rec.parentId)!).push(e);

        if (e.d.kind === 'boundary') (attached.get(e.d.attachedToId) ?? attached.set(e.d.attachedToId, []).get(e.d.attachedToId)!).push(e);
    }

    const push = (map: Map<string, FlowEntry[]>, id: string, e: FlowEntry) => (map.get(id) ?? map.set(id, []).get(id)!).push(e);

    // Endpoints are resolved first, so every later rule can read both ends.
    for (const f of flows.values()) {
        const { source, target } = f.rec;

        if (source.kind !== 'node' || target.kind !== 'node') {
            fail(`/connectors/${f.index}/source`, 'A BPMN flow connects two nodes; free ends are not allowed.');
            continue;
        }

        f.source = nodes.get(source.nodeId);
        f.target = nodes.get(target.nodeId);

        if (!f.source || !f.target) {
            fail(`/connectors/${f.index}/source`, 'A BPMN flow connects two BPMN nodes.');
            f.source = f.target = undefined;
            continue;
        }

        if (f.source.rec.pageId !== f.rec.pageId || f.target.rec.pageId !== f.rec.pageId) {
            fail(`/connectors/${f.index}/source`, 'A BPMN flow stays on one page.');
            f.source = f.target = undefined;
            continue;
        }

        push(outgoing, f.source.rec.id, f);
        push(incoming, f.target.rec.id, f);
    }

    const scopeNode = (id: string): NodeEntry | undefined => nodes.get(id);
    const catalogs = new Map<string, DiagramReadonly<DiagramBpmnDataCatalog> | undefined>();
    const catalog = (pageId: string) => (catalogs.has(pageId) ? catalogs.get(pageId) : (catalogs.set(pageId, diagramBpmnDataCatalog(model, pageId)), catalogs.get(pageId)));
    const ancestors = (rec: DiagramReadonly<DiagramNodeRecord>): string[] => {
        const out: string[] = [rec.pageId];
        const seen = new Set<string>();

        for (let p = rec.parentId; p !== undefined && !seen.has(p); p = nodeRecords.get(p)?.parentId) {
            seen.add(p);

            const e = nodes.get(p);

            if (e && (e.d.kind === 'subprocess' || e.d.kind === 'participant')) out.push(e.rec.id);
        }

        return out;
    };

    // ---- nodes ----
    const linkCatches = new Map<string, NodeEntry>();
    const compensationBoundaries = new Map<string, NodeEntry[]>();

    for (const e of nodes.values()) {
        const { rec, d } = e;
        const page = pages.get(rec.pageId)!;
        const expected = d.kind === 'participant' || d.kind === 'group' ? undefined : diagramBpmnDestination(model, rec.pageId, rec.parentId);

        if (d.kind === 'group') {
            if (rec.parentId !== undefined) fail(at(e), 'A Group stays at the page root.');

            if (d.processId !== rec.pageId || d.scopeId !== rec.pageId) fail(at(e, '/scopeId'), 'A Group is owned by its page.');
        } else if (d.kind === 'participant') {
            if (rec.parentId !== undefined) fail(at(e), 'A participant stays at the page root.');

            if (d.processId !== rec.id || d.scopeId !== rec.id) fail(at(e, '/processId'), 'A participant is its own process and scope.');

            if (page.profile.kind !== 'collaboration') fail(at(e), 'A participant needs a collaboration page.');
        } else if (!expected || expected.processId !== d.processId || expected.scopeId !== d.scopeId) {
            fail(at(e, '/scopeId'), 'The process and scope do not agree with the actual ownership of the node.');
        }

        // The parent of a BPMN node is a scope, a lane or another generic container; an activity or event cannot own it.
        if (rec.parentId !== undefined && d.kind !== 'boundary') {
            const parent = nodes.get(rec.parentId);

            if (parent && parent.d.kind !== 'subprocess' && parent.d.kind !== 'participant') fail(at(e), 'Only a subprocess or a participant owns BPMN nodes.');
        }

        if (rec.frame && d.kind !== 'group') fail(at(e), 'Only a Group is a frame.');

        const scope = scopeNode(d.scopeId);
        const scopeSub = scope?.d.kind === 'subprocess' ? scope.d : undefined;
        const out = outgoing.get(rec.id) ?? [];
        const inn = incoming.get(rec.id) ?? [];
        const seqOut = out.filter((f) => f.d.kind === 'sequence');
        const seqIn = inn.filter((f) => f.d.kind === 'sequence');

        if (d.defaultFlowId !== undefined) {
            const eligible = d.kind === 'task' || d.kind === 'call' || (d.kind === 'subprocess' && d.subprocess !== 'event') || (d.kind === 'gateway' && (d.gateway === 'exclusive' || d.gateway === 'inclusive' || d.gateway === 'complex'));
            const flow = flows.get(d.defaultFlowId);

            if (!eligible || isCompensationActivity(d)) fail(at(e, '/defaultFlowId'), 'This node has no default flow.');
            else if (!flow || flow.d.kind !== 'sequence' || flow.rec.source.kind !== 'node' || flow.rec.source.nodeId !== rec.id) fail(at(e, '/defaultFlowId'), 'The default flow must be an outgoing sequence flow of the node.');
            else if (flow.d.condition !== undefined) fail(at(e, '/defaultFlowId'), 'The default flow carries no condition.');
        }

        if (d.io) {
            const io = d.io;
            const items = [...io.inputs, ...io.outputs];
            const cat = catalog(rec.pageId);

            for (const item of items) {
                if (item.itemDefinitionId !== undefined && !cat?.items.some((i) => i.id === item.itemDefinitionId)) fail(at(e, '/io'), 'An IO item names an item definition that is not in the page catalog.');

                if (item.itemDefinitionId !== undefined && item.isCollection !== undefined) fail(at(e, '/io'), 'An IO item with an item definition takes its collection status from it.');
            }

            if (d.kind === 'task') {
                if (d.task === 'send' && (io.inputs.length > 1 || io.outputs.length > 0)) fail(at(e, '/io'), 'A Send task has at most one input and no output.');
                else if (d.task === 'receive' && (io.outputs.length > 1 || io.inputs.length > 0)) fail(at(e, '/io'), 'A Receive task has at most one output and no input.');
            } else if (d.kind === 'event' || d.kind === 'boundary') {
                const standalone = IO_EVENT_TRIGGERS.includes(d.trigger) && !d.definitions;
                const catching = isCatching(d);

                if (!standalone) fail(at(e, '/io'), 'Only a standalone Message, Signal, Error or Escalation event has IO.');
                else if (catching && (io.inputs.length > 0 || io.outputs.length > 1)) fail(at(e, '/io'), 'A catching event has at most one output and no input.');
                else if (!catching && (io.outputs.length > 0 || io.inputs.length > 1)) fail(at(e, '/io'), 'A throwing event has at most one input and no output.');
            } else if (d.kind !== 'call') fail(at(e, '/io'), 'This node has no local IO.');
        }

        switch (d.kind) {
            case 'event':
            case 'boundary':
                validateEvent(e);
                break;

            case 'task':
            case 'call':
            case 'subprocess':
                validateActivity(e);
                break;

            case 'gateway':
                validateGateway(e, seqIn, seqOut);
                break;

            case 'dataReference':
            case 'dataInput':
            case 'dataOutput':
                validateData(e);
                break;

            case 'group':
                if (rec.rotation !== 0) fail(at(e), 'A Group cannot be rotated.');

                if (rec.frame !== true) fail(at(e), 'A Group is a frame.');

                if ((children.get(rec.id) ?? []).length || model.nodes.some((n) => n.parentId === rec.id)) fail(at(e), 'A Group owns no children.');

                if (out.length || inn.length) fail(at(e), 'A Group is not a connector endpoint.');

                break;

            case 'annotation':
            case 'participant':
                break;
        }

        void scopeSub;
    }

    function eventContext(e: NodeEntry): { kind: 'top' | 'ordinary' | 'event' | 'transaction' | 'adHoc' } {
        const scope = scopeNode(e.d.scopeId);

        return { kind: scope?.d.kind === 'subprocess' ? (scope.d.subprocess === 'ordinary' ? 'ordinary' : scope.d.subprocess) : 'top' };
    }

    function validateEvent(e: NodeEntry): void {
        const d = e.d as Extract<Node, { kind: 'event' | 'boundary' }>;
        const ctx = eventContext(e);
        const out = outgoing.get(e.rec.id) ?? [];
        const inn = incoming.get(e.rec.id) ?? [];

        if (d.kind === 'event') {
            const allowed = BPMN_EVENT_TRIGGERS[d.position] as readonly string[];

            if (!allowed.includes(d.trigger)) fail(at(e, '/trigger'), 'This trigger is not available at this event position.');

            if (d.interrupting !== undefined && d.position !== 'start') fail(at(e, '/interrupting'), 'Only a Start event has an interrupting flag.');

            if (d.position === 'start') {
                if (ctx.kind === 'top') {
                    if (!TOP_START.includes(d.trigger)) fail(at(e, '/trigger'), 'This Start trigger is only available in an event subprocess.');

                    if (d.interrupting !== undefined) fail(at(e, '/interrupting'), 'Only an event subprocess Start has an interrupting flag.');
                } else if (ctx.kind === 'ordinary' || ctx.kind === 'transaction') {
                    if (d.trigger !== 'none') fail(at(e, '/trigger'), 'A subprocess Start is a None Start.');

                    if (d.interrupting !== undefined) fail(at(e, '/interrupting'), 'Only an event subprocess Start has an interrupting flag.');
                } else if (ctx.kind === 'adHoc') fail(at(e), 'An ad-hoc scope has no Start event.');
                else {
                    if (!EVENT_SUB_START.includes(d.trigger)) fail(at(e, '/trigger'), 'This trigger is not available for an event subprocess Start.');

                    if (d.interrupting === undefined) fail(at(e, '/interrupting'), 'An event subprocess Start states whether it interrupts.');
                    else if (d.trigger === 'error' && !d.interrupting) fail(at(e, '/interrupting'), 'An Error Start always interrupts.');
                    else if (d.trigger === 'compensation' && d.interrupting) fail(at(e, '/interrupting'), 'A Compensation Start does not interrupt.');
                }
            }

            if (d.position === 'end') {
                if (ctx.kind === 'adHoc') fail(at(e), 'An ad-hoc scope has no End event.');

                if (d.trigger === 'cancel' && ctx.kind !== 'transaction') fail(at(e, '/trigger'), 'A Cancel End is only available directly inside a transaction subprocess.');
            }

            if (d.trigger === 'compensation' && d.position === 'start' && d.compensation !== undefined) fail(at(e, '/compensation'), 'A Compensation Start has no throw target properties.');

            if (isLinkThrow(d) || isLinkCatch(d)) {
                if (!d.link) warn('missing-link-name', e.rec.id, 'The Link event has no name.');
            } else if (d.link !== undefined) fail(at(e, '/link'), 'Only a Link event has a link.');

            if (d.compensation !== undefined && !(d.trigger === 'compensation' && isThrowing(d))) fail(at(e, '/compensation'), 'Only a Compensation throw has a target.');

            if (d.position === 'start' && inn.length) fail(at(e), 'A Start event receives no sequence flow.');

            if (d.position === 'end' && out.some((f) => f.d.kind === 'sequence')) fail(at(e), 'An End event originates no sequence flow.');

            if (isLinkThrow(d) && out.some((f) => f.d.kind === 'sequence')) fail(at(e), 'A Link throw originates no sequence flow.');

            if (isLinkCatch(d) && inn.some((f) => f.d.kind === 'sequence')) fail(at(e), 'A Link catch receives no sequence flow.');

            if (isLinkCatch(d) && d.link) {
                const key = `${d.scopeId}\u0000${d.link.name}`;

                if (linkCatches.has(key)) fail(at(e, '/link/name'), 'Only one Link catch per name and scope.');
                else linkCatches.set(key, e);
            }

            if (d.compensation?.activityId !== undefined) {
                const target = nodes.get(d.compensation.activityId);
                const parentScope = scopeNode(d.scopeId);
                const parentOfSub = parentScope?.d.kind === 'subprocess' && parentScope.d.subprocess === 'event' ? parentScope.d.scopeId : undefined;

                if (!target || !isActivity(target.d) || isEventSub(target.d) || isCompensationActivity(target.d) || (target.d.scopeId !== d.scopeId && target.d.scopeId !== parentOfSub))
                    fail(at(e, '/compensation/activityId'), 'The compensation target must be an ordinary activity of the same scope.');
            }
        } else {
            const host = nodes.get(d.attachedToId);

            if (!host || host.rec.pageId !== e.rec.pageId || !(host.d.kind === 'task' || host.d.kind === 'call' || (host.d.kind === 'subprocess' && host.d.subprocess !== 'event')))
                fail(at(e, '/attachedToId'), 'A boundary event attaches to a task, a call activity or a non-event subprocess.');
            else {
                if (e.rec.parentId !== host.rec.id || e.rec.attachment?.nodeId !== host.rec.id) fail(at(e, '/attachedToId'), 'The boundary parent and attachment must agree with its host.');

                if (d.scopeId !== host.d.scopeId) fail(at(e, '/scopeId'), 'A boundary event shares the scope of its host.');

                if (d.trigger === 'cancel' && !(host.d.kind === 'subprocess' && host.d.subprocess === 'transaction')) fail(at(e, '/trigger'), 'A Cancel boundary needs a transaction subprocess host.');

                if (d.trigger === 'compensation') {
                    if (isCompensationActivity(host.d)) fail(at(e, '/trigger'), 'A compensation activity has no compensation boundary.');

                    (compensationBoundaries.get(host.rec.id) ?? compensationBoundaries.set(host.rec.id, []).get(host.rec.id)!).push(e);
                }
            }

            if ((d.trigger === 'error' || d.trigger === 'cancel') && !d.interrupting) fail(at(e, '/interrupting'), 'Error and Cancel boundaries always interrupt.');

            if (d.trigger === 'compensation' && d.interrupting) fail(at(e, '/interrupting'), 'A Compensation boundary does not interrupt.');

            if (d.compensation !== undefined || d.link !== undefined) fail(at(e, '/compensation'), 'A boundary event has no throw target or link.');

            if (inn.length) fail(at(e), 'A boundary event receives no flow.');

            if (d.trigger === 'compensation' && out.some((f) => f.d.kind === 'sequence')) fail(at(e), 'A compensation boundary originates no sequence flow.');
        }

        // Composite definitions
        const trigger = d.trigger;
        const definitions = d.definitions;

        if (definitions !== undefined) {
            if (!compositeTrigger(trigger)) fail(at(e, '/definitions'), 'Only a Multiple or Parallel Multiple event has definitions.');
            else if (definitions.length < 2) fail(at(e, '/definitions'), 'A composite event has two to eight definitions.');
            else {
                const throwing = d.kind === 'event' && isThrowing(d);
                const eventStart = d.kind === 'event' && d.position === 'start' && ctx.kind === 'event';
                const rich = d.kind === 'boundary' || eventStart;
                const allowed = throwing ? ['message', 'signal', 'escalation'] : rich ? ['message', 'timer', 'signal', 'conditional', 'escalation', 'error'] : ['message', 'timer', 'signal', 'conditional'];
                const interrupts = d.interrupting === true;

                for (const def of definitions) {
                    const ok = allowed.includes(def.kind) && !(def.kind === 'error' && (trigger === 'parallelMultiple' || !interrupts));

                    if (!ok) fail(at(e, '/definitions'), 'This definition kind is not available for this composite event.');
                }

                if (trigger === 'parallelMultiple' && throwing) fail(at(e, '/trigger'), 'Parallel Multiple does not throw.');

                if (definitions.some((def) => def.kind !== 'error' && (def.kind === 'timer' || def.kind === 'conditional' ? def.expression === undefined : (def as { reference?: string }).reference === undefined)))
                    warn('missing-definition-detail', e.rec.id, 'A constituent has no reference or expression.');
            }
        } else if (compositeTrigger(trigger)) warn('incomplete-composite', e.rec.id, 'A composite event lists no constituents.');

        void out;
    }

    function validateActivity(e: NodeEntry): void {
        const d = e.d as Extract<Node, { kind: 'task' | 'call' | 'subprocess' }>;
        const out = outgoing.get(e.rec.id) ?? [];
        const inn = incoming.get(e.rec.id) ?? [];
        const seq = [...out, ...inn].filter((f) => f.d.kind === 'sequence');

        if (d.isForCompensation && seq.length) fail(at(e), 'A compensation activity has no sequence flow.');

        if (d.loop?.kind === 'multiInstance' && d.loop.cardinality === undefined) warn('missing-cardinality', e.rec.id, 'A multi-instance activity has no cardinality.');

        if (d.kind === 'call') {
            if (d.calledElement) {
                const target = pages.get(d.calledElement.processId);

                if (d.calledElement.documentId !== model.id || !target || target.profile.kind !== 'process') fail(at(e, '/calledElement'), 'A call activity references a process page of this model.');
            } else warn('missing-called-element', e.rec.id, 'The call activity has no called process.');
        }

        if (d.kind === 'subprocess') {
            const collapsed = e.rec.container?.collapsed === true;

            if (!e.rec.container) fail(at(e), 'A subprocess is a container.');
            else if (collapsed !== d.collapsed) fail(at(e, '/collapsed'), 'The collapsed state must agree with the container.');

            if (d.subprocess === 'event') {
                if (d.loop) fail(at(e, '/loop'), 'An event subprocess has no loop.');

                if (d.isForCompensation) fail(at(e, '/isForCompensation'), 'An event subprocess is not a compensation activity.');

                if (seq.length) fail(at(e), 'An event subprocess has no sequence flow.');

                const starts = (children.get(e.rec.id) ?? []).filter((c) => c.d.kind === 'event' && c.d.position === 'start');

                if (starts.length > 1) fail(at(e), 'An event subprocess has one Start event.');
                else if (!starts.length) warn('missing-start', e.rec.id, 'The event subprocess has no Start event.');
            }

            if (d.subprocess === 'adHoc') {
                const ad = d.adHoc;

                if (ad?.ordering === 'sequential' && ad.cancelRemainingInstances !== undefined) fail(at(e, '/adHoc/cancelRemainingInstances'), 'Sequential ad-hoc ordering has no cancel flag.');

                if (ad?.completionCondition === undefined) warn('missing-completion-condition', e.rec.id, 'The ad-hoc subprocess has no completion condition.');

                if (!(children.get(e.rec.id) ?? []).some((c) => isActivity(c.d))) warn('empty-ad-hoc', e.rec.id, 'The ad-hoc subprocess has no activity.');
            }
        }
    }

    function validateGateway(e: NodeEntry, seqIn: FlowEntry[], seqOut: FlowEntry[]): void {
        const d = e.d as Extract<Node, { kind: 'gateway' }>;

        if (d.gateway === 'complex' && d.activationCondition === undefined) warn('missing-activation', e.rec.id, 'The Complex gateway has no activation condition.');

        if (d.gateway === 'parallel' || d.gateway === 'eventBased') {
            for (const f of seqOut) if (f.d.kind === 'sequence' && f.d.condition !== undefined) fail(flowAt(f), 'This gateway has no conditional flows.');
        }

        if (d.gateway !== 'eventBased') return;

        if (d.eventGatewayType === 'parallel' && !d.instantiate) fail(at(e, '/eventGatewayType'), 'A parallel event-based gateway must instantiate.');

        if (d.instantiate) {
            if (scopeNode(d.scopeId)?.d.kind === 'subprocess') fail(at(e, '/instantiate'), 'An instantiating gateway is process-level.');

            if (seqIn.length) fail(at(e, '/instantiate'), 'An instantiating gateway receives no sequence flow.');
        }

        let receives = 0;
        let messages = 0;
        const targets = new Set<string>();

        for (const f of seqOut) {
            const t = f.target;

            if (!t) continue;

            if (targets.has(t.rec.id)) fail(flowAt(f), 'An event-based gateway has one branch per target.');

            targets.add(t.rec.id);

            const td = t.d;
            const receive = td.kind === 'task' && td.task === 'receive';
            const catchEvent = td.kind === 'event' && td.position === 'intermediateCatch' && EVENT_GATEWAY_CATCH.includes(td.trigger);

            if (!receive && !catchEvent) {
                fail(flowAt(f), 'An event-based gateway leads to a Receive task or a Message, Signal, Timer, Conditional or Multiple catch.');
                continue;
            }

            if ((incoming.get(t.rec.id) ?? []).filter((x) => x.d.kind === 'sequence').length !== 1) fail(flowAt(f), 'An event-based choice target has exactly one incoming branch.');

            if (receive) {
                receives++;

                if ((attached.get(t.rec.id) ?? []).length) fail(flowAt(f), 'A Receive task of an event choice has no boundary events.');
            }

            if (td.kind === 'event') {
                if (td.trigger === 'message' || (td.trigger === 'multiple' && td.definitions?.some((x) => x.kind === 'message'))) messages++;

                if (td.trigger === 'multiple' && td.definitions?.some((x) => !['message', 'signal', 'timer', 'conditional'].includes(x.kind)))
                    fail(flowAt(f), 'A Multiple catch of an event choice has only Message, Signal, Timer and Conditional constituents.');
            }
        }

        if (receives && messages) fail(at(e), 'An event-based gateway does not mix Receive tasks with Message catches.');

        if (targets.size < 2) warn('missing-choices', e.rec.id, 'An event-based gateway needs two distinct outgoing choices.');
    }

    function validateData(e: NodeEntry): void {
        const d = e.d as Extract<Node, { kind: 'dataReference' | 'dataInput' | 'dataOutput' }>;
        const cat = catalog(e.rec.pageId);

        if (d.kind === 'dataReference') {
            if (d.definitionId === undefined) {
                warn('unbound-data-reference', e.rec.id, 'The data reference is not bound to a definition.');

                return;
            }

            const def = cat?.definitions.find((x) => x.id === d.definitionId);

            if (!def || def.kind !== d.dataKind) {
                fail(at(e, '/definitionId'), 'The data reference names a definition of its kind from the page catalog.');

                return;
            }

            if (def.kind === 'object' && !ancestors(e.rec).includes(def.scopeId)) fail(at(e, '/definitionId'), 'The object definition is not visible in this scope.');

            return;
        }

        if (d.itemDefinitionId !== undefined && !cat?.items.some((i) => i.id === d.itemDefinitionId)) fail(at(e, '/itemDefinitionId'), 'The item definition is not in the page catalog.');

        if (d.itemDefinitionId !== undefined && d.isCollection !== undefined) fail(at(e, '/isCollection'), 'A process IO with an item definition takes its collection status from it.');

        if (scopeNode(d.scopeId)?.d.kind === 'subprocess') fail(at(e), 'Process data input and output live at the process or lane level.');
    }

    // Compensation boundary counts
    for (const [host, list] of compensationBoundaries) if (list.length > 1) fail(at(list[1]), `A host has at most one compensation boundary.${host ? '' : ''}`);

    // ---- flows ----
    const handlerOwners = new Map<string, number>();
    const boundaryHandlers = new Map<string, number>();

    for (const f of flows.values()) {
        const { d, source, target } = f;

        if (!source || !target) continue;

        const s = source.d;
        const t = target.d;

        if (d.kind === 'message') {
            const page = pages.get(f.rec.pageId)!;

            if (page.profile.kind !== 'collaboration') fail(flowAt(f), 'A message flow needs a collaboration page.');

            if (d.processId !== f.rec.pageId || d.scopeId !== f.rec.pageId) fail(flowAt(f, '/scopeId'), 'A message flow is owned by its collaboration page.');

            const owner = (n: NodeEntry) => (n.d.kind === 'participant' ? n.rec.id : n.d.processId);

            if (owner(source) === owner(target)) fail(flowAt(f), 'A message flow connects distinct participants.');

            const okSource = s.kind === 'participant' || (s.kind === 'task' && s.task !== 'receive') || s.kind === 'call' || s.kind === 'subprocess' || (s.kind === 'event' && isThrowing(s) && (s.trigger === 'message' || s.trigger === 'multiple'));
            const okTarget =
                t.kind === 'participant' ||
                (t.kind === 'task' && t.task !== 'send') ||
                t.kind === 'call' ||
                t.kind === 'subprocess' ||
                (t.kind === 'event' && (t.position === 'start' || t.position === 'intermediateCatch') && (t.trigger === 'message' || t.trigger === 'multiple')) ||
                (t.kind === 'boundary' && t.trigger === 'message');

            if (!okSource || !okTarget) fail(flowAt(f), 'The endpoints are not compatible with a message flow.');

            continue;
        }

        const sameScope = s.processId === d.processId && s.scopeId === d.scopeId && t.processId === d.processId && t.scopeId === d.scopeId;

        if (!sameScope) {
            fail(flowAt(f, '/scopeId'), 'A flow stays in one process and scope.');
            continue;
        }

        if (d.kind === 'sequence') {
            if (!isFlowNode(s) || !isFlowNode(t)) fail(flowAt(f), 'A sequence flow connects flow nodes.');

            if (s.kind === 'event' && s.position === 'end') fail(flowAt(f), 'No sequence flow leaves an End event.');

            if (isLinkThrow(s)) fail(flowAt(f), 'No sequence flow leaves a Link throw.');

            if (s.kind === 'boundary' && s.trigger === 'compensation') fail(flowAt(f), 'No sequence flow leaves a compensation boundary.');

            if ((t.kind === 'event' && t.position === 'start') || t.kind === 'boundary' || isLinkCatch(t)) fail(flowAt(f), 'No sequence flow enters a Start event, a boundary event or a Link catch.');

            if (isEventSub(s) || isEventSub(t)) fail(flowAt(f), 'An event subprocess has no sequence flow.');

            if (isCompensationActivity(s) || isCompensationActivity(t)) fail(flowAt(f), 'A compensation activity has no sequence flow.');

            if (d.condition !== undefined) {
                const ok = s.kind === 'task' || s.kind === 'call' || (s.kind === 'subprocess' && s.subprocess !== 'event') || (s.kind === 'gateway' && (s.gateway === 'exclusive' || s.gateway === 'inclusive' || s.gateway === 'complex'));

                if (!ok) fail(flowAt(f, '/condition'), 'A condition belongs on an outgoing flow of an activity or of an exclusive, inclusive or Complex gateway.');
            }
        } else if (d.kind === 'association') {
            const annotation = s.kind === 'annotation' || t.kind === 'annotation';
            const partner = s.kind === 'annotation' ? t : s;
            const compensation = s.kind === 'boundary' && s.trigger === 'compensation' && isCompensationActivity(t) && d.direction === 'one';

            if (compensation) {
                handlerOwners.set(target.rec.id, (handlerOwners.get(target.rec.id) ?? 0) + 1);
                boundaryHandlers.set(source.rec.id, (boundaryHandlers.get(source.rec.id) ?? 0) + 1);
            } else if (!(annotation && s.kind !== t.kind && (isFlowNode(partner) || partner.kind === 'dataReference'))) fail(flowAt(f), 'An association links an annotation to a flow node, or a compensation boundary to its handler.');
        } else {
            const dataEnd = isDataNode(s) ? source : isDataNode(t) ? target : undefined;
            const owner = dataEnd === source ? target : source;
            const direction = dataEnd === source ? 'input' : 'output';

            if (!dataEnd || (isDataNode(s) && isDataNode(t))) {
                fail(flowAt(f), 'A data association links a data node and an owner.');
                continue;
            }

            if (direction !== d.direction) fail(flowAt(f, '/direction'), 'The association direction does not match the data end.');

            if ((dataEnd.d.kind === 'dataInput' && direction === 'output') || (dataEnd.d.kind === 'dataOutput' && direction === 'input')) fail(flowAt(f), 'A process input only feeds and a process output only receives.');

            const ownerOk = owner.d.kind === 'task' || owner.d.kind === 'call' || owner.d.kind === 'event' || owner.d.kind === 'boundary';
            const list = direction === 'input' ? owner.d.io?.inputs : owner.d.io?.outputs;
            const item = list?.find((i) => i.id === d.ioId);

            if (!ownerOk || !item) fail(flowAt(f, '/ioId'), 'The data association names a local IO of the owner.');
            else if (!dataAssociationCompatible(model, f.rec.pageId, dataEnd.d, item)) fail(flowAt(f, '/ioId'), 'The item definition and collection status of both ends must match.');
        }
    }

    for (const [id, count] of handlerOwners) if (count > 1) fail(at(nodes.get(id)!), 'A compensation handler has one boundary owner.');

    for (const [id, count] of boundaryHandlers) if (count > 1) fail(at(nodes.get(id)!), 'A compensation boundary has one handler.');

    // Link throws name an actual catch of the same scope
    for (const e of nodes.values()) {
        const d = e.d;

        if (!isLinkThrow(d) || d.kind !== 'event') continue;

        if (d.link?.targetId === undefined) {
            if (d.link) warn('missing-link-target', e.rec.id, 'The Link throw has no target catch.');

            continue;
        }

        const target = nodes.get(d.link.targetId);

        if (!target || !isLinkCatch(target.d) || target.d.scopeId !== d.scopeId || (target.d as Event).link?.name !== d.link.name) fail(at(e, '/link/targetId'), 'The Link throw targets a Link catch of the same name and scope.');
    }

    for (const e of nodes.values()) {
        if (isLinkCatch(e.d)) {
            const name = (e.d as Event).link?.name;

            if (name !== undefined && ![...nodes.values()].some((x) => isLinkThrow(x.d) && (x.d as Event).link?.targetId === e.rec.id)) warn('unused-link-catch', e.rec.id, 'No Link throw targets this catch.');
        }
    }

    // Data catalogs, groups and completeness
    const dataCatalogAdd: Add = (path, _rule, message) => fail(path, message);

    validateBpmnData(model, new Map([...nodes].map(([id, e]) => [id, e.d])), dataCatalogAdd);
    validateBpmnGroups(model, new Map([...nodes].map(([id, e]) => [id, e.d])), dataCatalogAdd);

    for (const e of nodes.values()) {
        const d = e.d;
        const rec = e.rec;
        const seqIn = (incoming.get(rec.id) ?? []).filter((f) => f.d.kind === 'sequence').length;
        const seqOut = (outgoing.get(rec.id) ?? []).filter((f) => f.d.kind === 'sequence').length;
        const scope = scopeNode(d.scopeId);
        const free = scope?.d.kind === 'subprocess' && scope.d.subprocess === 'adHoc';

        if (d.kind === 'group' && d.categoryValueId === undefined) warn('unbound-group', rec.id, 'The Group is not bound to a category value.');

        if (!isFlowNode(d) || free || isEventSub(d) || isCompensationActivity(d)) continue;

        const needsIn = d.kind === 'event' ? d.position !== 'start' && !isLinkCatch(d) : d.kind !== 'boundary' && !(d.kind === 'gateway' && d.gateway === 'eventBased' && d.instantiate);
        const needsOut = d.kind === 'event' ? d.position !== 'end' && !isLinkThrow(d) : d.kind === 'boundary' ? d.trigger !== 'compensation' : true;

        if (needsIn && !seqIn) warn('missing-incoming', rec.id, 'The node has no incoming sequence flow.');

        if (needsOut && !seqOut) warn('missing-outgoing', rec.id, 'The node has no outgoing sequence flow.');
    }

    for (const e of nodes.values()) {
        if (e.d.kind === 'boundary' && e.d.trigger === 'compensation' && !boundaryHandlers.get(e.rec.id)) warn('unconnected-compensation-boundary', e.rec.id, 'The compensation boundary has no handler.');

        if (isCompensationActivity(e.d) && !handlerOwners.get(e.rec.id)) warn('unconnected-compensation-handler', e.rec.id, 'The compensation handler has no boundary owner.');
    }

    return { errors, warnings };
}

/** Whether a data end and an owner's IO item agree on item definition and collection status. Two omitted item definitions mean unspecified types. */
function dataAssociationCompatible(model: Model, pageId: string, data: Node, item: { itemDefinitionId?: string; isCollection?: boolean }): boolean {
    const cat = diagramBpmnDataCatalog(model, pageId);
    let itemId: string | undefined;
    let collection = false;

    if (data.kind === 'dataReference') {
        const def = data.definitionId === undefined ? undefined : cat?.definitions.find((x) => x.id === data.definitionId);

        if (!def) return true;

        itemId = def.itemDefinitionId;
        collection = def.kind === 'object' && def.isCollection === true;
    } else if (data.kind === 'dataInput' || data.kind === 'dataOutput') {
        itemId = data.itemDefinitionId;
        collection = data.isCollection === true;
    }

    const own = item.itemDefinitionId === undefined ? undefined : cat?.items.find((i) => i.id === item.itemDefinitionId);
    const theirs = itemId === undefined ? undefined : cat?.items.find((i) => i.id === itemId);

    if (itemId !== item.itemDefinitionId) return false;

    return (own ? own.isCollection === true : item.isCollection === true) === (theirs ? theirs.isCollection === true : collection);
}

/** Whether a data association agrees with the item definitions and collection status of its two ends. */
export function bpmnDataAssociationValid(model: Model, pageId: string, flow: DiagramReadonly<Extract<DiagramBpmnFlow, { kind: 'dataAssociation' }>>, source: Node, target: Node): boolean {
    const dataIsSource = isDataNode(source);
    const data = dataIsSource ? source : target;
    const owner = dataIsSource ? target : source;
    const list = flow.direction === 'input' ? owner.io?.inputs : owner.io?.outputs;
    const item = list?.find((i) => i.id === flow.ioId);

    return !!item && dataAssociationCompatible(model, pageId, data, item);
}

/** Catalog checks of one model: limits, references, ownership of object definitions and the item and definition usage of nodes. */
export function validateBpmnData(model: Model, nodes: ReadonlyMap<string, Node>, add: Add): void {
    model.pages.forEach((page, index) => {
        const env = bpmnEnvelopeOf(page);
        const catalog = env?.data['dataCatalog'];

        if (catalog === undefined) return;

        const base = `/pages/${index}/extensions/primeuiNotation/data/dataCatalog`;

        if (!bpmnDataCatalogValid(catalog)) return add(base, 'data-catalog', 'The data catalog is not valid.');

        const cat = catalog as unknown as DiagramReadonly<DiagramBpmnDataCatalog>;

        for (const def of cat.definitions) {
            if (def.kind !== 'object') continue;

            const owner = def.scopeId === page.id ? undefined : model.nodes.find((n) => n.id === def.scopeId);
            const ownerData = owner ? nodes.get(owner.id) : undefined;

            if (def.scopeId !== page.id && !(ownerData && (ownerData.kind === 'subprocess' || ownerData.kind === 'participant') && owner?.pageId === page.id))
                add(base, 'data-owner', 'An object definition is owned by a process page, participant or subprocess of its page.');
        }
    });

    for (const [id, d] of nodes) {
        if (d.kind !== 'dataReference') continue;

        const rec = model.nodes.find((n) => n.id === id);
        const cat = rec ? diagramBpmnDataCatalog(model, rec.pageId) : undefined;

        if (d.definitionId !== undefined && !cat?.definitions.some((x) => x.id === d.definitionId))
            add(`/nodes/${model.nodes.findIndex((n) => n.id === id)}`, 'data-definition', 'The data reference names a definition that is not in the page catalog.');
    }
}

/** Category catalogs, memberships and Group bindings of one model. */
export function validateBpmnGroups(model: Model, nodes: ReadonlyMap<string, Node>, add: Add): void {
    const members = new Set<string>();

    model.pages.forEach((page, index) => {
        const env = bpmnEnvelopeOf(page);
        const catalog = env?.data['categoryCatalog'];

        if (catalog === undefined) return;

        const base = `/pages/${index}/extensions/primeuiNotation/data/categoryCatalog`;

        if (!bpmnCategoryCatalogValid(catalog)) return add(base, 'category-catalog', 'The category catalog is not valid.');

        const cat = diagramBpmnCategoryCatalog(model, page.id)!;

        for (const category of cat.categories) {
            for (const value of category.values) {
                for (const memberId of value.memberIds) {
                    const node = model.nodes.find((n) => n.id === memberId);
                    const conn = node ? undefined : model.connectors.find((c) => c.id === memberId);
                    const d = node ? nodes.get(node.id) : undefined;
                    const ok =
                        (node && node.pageId === page.id && d && (d.kind === 'event' || d.kind === 'boundary' || d.kind === 'task' || d.kind === 'call' || d.kind === 'subprocess' || d.kind === 'gateway' || d.kind === 'dataReference')) ||
                        (conn && conn.pageId === page.id && bpmnEnvelopeOf(conn)?.data['kind'] === 'sequence');

                    if (!ok) add(base, 'category-member', 'A category member is a flow element or sequence flow of the same page.');

                    members.add(`${page.id}\u0000${value.id}`);
                }

                members.add(`${page.id}\u0000${value.id}`);
            }
        }
    });

    for (const [id, d] of nodes) {
        if (d.kind !== 'group' || d.categoryValueId === undefined) continue;

        const rec = model.nodes.find((n) => n.id === id)!;

        if (!members.has(`${rec.pageId}\u0000${d.categoryValueId}`)) add(`/nodes/${model.nodes.findIndex((n) => n.id === id)}`, 'group-binding', 'The Group is bound to a category value that is not in the page catalog.');
    }
}

/** Errors only: they guard integrity. Missing authoring connectivity is reported by `inspectDiagramBpmn`. */
export function validateDiagramBpmn(model: Model): readonly DiagramDiagnostic[] {
    return analyzeDiagramBpmn(model).errors;
}

/** The errors of a model and the completeness warnings of valid unfinished work. */
export function inspectDiagramBpmn(model: Model): { errors: readonly DiagramDiagnostic[]; warnings: DiagramBpmnWarning[] } {
    return analyzeDiagramBpmn(model);
}

// ---- policy helpers ----------------------------------------------------------------------------------------------------

/** Conservative page-wide policy: every BPMN node and connector of the page, with the records history would restore. */
export function bpmnCategoryPermissionIds(model: Model, pageId: string, patches: readonly DiagramPatch[] = []): string[] {
    const ids = new Set<string>();

    for (const n of model.nodes) if (n.pageId === pageId && hasBpmnEnvelope(n)) ids.add(n.id);

    for (const c of model.connectors) if (c.pageId === pageId && hasBpmnEnvelope(c)) ids.add(c.id);

    for (const patch of patches) {
        if (patch.kind !== 'record' || (patch.collection !== 'nodes' && patch.collection !== 'connectors')) continue;

        const record = (patch.after ?? patch.before) as { pageId?: string; extensions?: unknown } | null;

        if (record && record.pageId === pageId && hasBpmnEnvelope(record)) ids.add(patch.id);
    }

    return [...ids];
}

const catalogOf = (page: { extensions?: unknown } | null, key: string): unknown => bpmnEnvelopeOf(page ?? {})?.data[key];

/** The extra permissions a history replay needs for page catalogs and Group bindings. */
export function bpmnGroupHistoryPermissions(model: Model, patches: readonly DiagramPatch[]): ({ ids: string[]; permission: 'content' } | { ids: string[]; permission: 'structure' })[] {
    const content = new Set<string>();
    const structure = new Set<string>();

    for (const patch of patches) {
        if (patch.kind !== 'record') continue;

        if (patch.collection === 'pages') {
            const before = JSON.stringify([catalogOf(patch.before, 'categoryCatalog'), catalogOf(patch.before, 'dataCatalog')]);
            const after = JSON.stringify([catalogOf(patch.after, 'categoryCatalog'), catalogOf(patch.after, 'dataCatalog')]);

            if (before === after) continue;

            for (const id of bpmnCategoryPermissionIds(model, patch.id, patches)) content.add(id);

            const identity = (v: unknown) => JSON.stringify(((v as { categories?: { id: string; values: { id: string; memberIds: string[] }[] }[] } | undefined)?.categories ?? []).map((c) => [c.id, c.values.map((x) => [x.id, x.memberIds])]));
            const dataIdentity = (v: unknown) => JSON.stringify((v as { definitions?: { id: string }[]; items?: { id: string }[] } | undefined) ?? {});

            if (identity(catalogOf(patch.before, 'categoryCatalog')) !== identity(catalogOf(patch.after, 'categoryCatalog')) || dataIdentity(catalogOf(patch.before, 'dataCatalog')) !== dataIdentity(catalogOf(patch.after, 'dataCatalog'))) {
                for (const id of bpmnCategoryPermissionIds(model, patch.id, patches)) structure.add(id);
            }
        } else if (patch.collection === 'nodes') {
            const before = patch.before && readBpmnNode(patch.before);
            const after = patch.after && readBpmnNode(patch.after);
            const binding = (d: typeof before) => (d && d.kind === 'group' ? (d.categoryValueId ?? '') : undefined);

            if (binding(before) !== binding(after)) structure.add(patch.id);
        }
    }

    return [...(content.size ? [{ ids: [...content], permission: 'content' as const }] : []), ...(structure.size ? [{ ids: [...structure], permission: 'structure' as const }] : [])];
}
