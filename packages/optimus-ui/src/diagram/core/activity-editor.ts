/**
 * The typed editor of the Activity profile. Every method builds the complete desired records, so metadata and presentation change together,
 * and commits them as one atomic `notation` edit of the session: current permissions, approval and history apply, and a rejection leaves the
 * saved model unchanged.
 *
 * @module diagram/core/activity-editor
 */
import type {
    DiagramActivityAnnotation,
    DiagramActivityExceptionHandler,
    DiagramActivityFlow,
    DiagramActivityNode,
    DiagramActivityTrigger,
    DiagramBounds,
    DiagramCommand,
    DiagramConnectionState,
    DiagramConnectorRecord,
    DiagramEndpoint,
    DiagramNodeRecord,
    DiagramReadonly,
    DiagramSession,
    DiagramStore,
    DiagramStoreDiagnostic,
    DiagramTransactionResult
} from '@openng/optimus-ui/types/diagram';
import { activityDefaultSize } from './activity-art';
import { activityFlowAppearance, activityNodeLabels, activityPinPorts, activityRelationAppearance, activityRelationLabels, createDiagramActivityFlow, createDiagramActivityNode, createDiagramActivityRelation } from './activity-factory';
import { ACTIVITY_CONTROL_KINDS, ACTIVITY_MODULE_ID, activityEndpointScope, activityEnvelope, activityGraph, activityHasPins, activityInnerPortId, activityPortId, activityResultPinId, activitySymbolId, type ActivityGraph } from './activity-model';
import { DiagramNotationEditorBase } from './notation-support';
import { diagramNodeOrigin } from './references';

type Node = DiagramReadonly<DiagramActivityNode>;
type Pin = Extract<DiagramActivityNode, { kind: 'pin' }>;
type Placement = Pick<DiagramNodeRecord, 'id' | 'pageId' | 'layerId' | 'bounds' | 'parentId'>;
type Outcome = DiagramReadonly<DiagramConnectionState>;
type PinOptions = Partial<Pick<Pin, 'datatype' | 'state' | 'connectionType' | 'capacity'>>;

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

/** Where the ordered pins sit: inputs on the left edge, outputs on the right, evenly spread in their order. */
export function activityPinSlots(pins: readonly { id: string; direction: 'input' | 'output' }[]): Map<string, { side: 'left' | 'right'; offset: number }> {
    const slots = new Map<string, { side: 'left' | 'right'; offset: number }>();

    for (const direction of ['input', 'output'] as const) {
        const group = pins.filter((p) => p.direction === direction);

        group.forEach((pin, i) => slots.set(pin.id, { side: direction === 'input' ? 'left' : 'right', offset: (i + 1) / (group.length + 1) }));
    }

    return slots;
}

export class DiagramActivityEditor extends DiagramNotationEditorBase {
    constructor(store: DiagramStore, session: DiagramSession) {
        super(store, session, ACTIVITY_MODULE_ID);

        if (!store.hasNotationModule(ACTIVITY_MODULE_ID)) throw new Error('The Activity notation module is not installed in this store.');
    }

    private get model() {
        return this.store.getSnapshot();
    }

    private reject(path: string, message: string): DiagramTransactionResult {
        const diagnostic: DiagramStoreDiagnostic = { code: 'invalid-command', path, message };

        return { status: 'rejected', transactionId: '', revision: this.store.revision, diagnostics: [diagnostic] };
    }

    private rejectedState(path: string, message: string): Outcome {
        const diagnostic: DiagramStoreDiagnostic = { code: 'invalid-command', path, message };

        return { status: 'rejected', request: null, preview: null, diagnostics: [diagnostic], result: null } as Outcome;
    }

    /** Whether a connector ends on the node. */
    private connected(nodeId: string): boolean {
        return this.model.connectors.some((c) => (c.source.kind === 'node' && c.source.nodeId === nodeId) || (c.target.kind === 'node' && c.target.nodeId === nodeId));
    }

    private node(id: string, graph: ActivityGraph = activityGraph(this.model)) {
        return graph.nodes.get(id);
    }

    /** The pin nodes of an owner in their saved order, with their directions. */
    private pinList(graph: ActivityGraph, order: readonly string[], extra: ReadonlyMap<string, 'input' | 'output'> = new Map()) {
        return order.map((id) => ({ id, direction: extra.get(id) ?? (graph.nodes.get(id)?.data as Pin | undefined)?.direction ?? 'input' }));
    }

    /** Update commands that put the attachments of the pins of one owner in their slots. `skip` are pins created in the same edit. */
    private relayout(graph: ActivityGraph, ownerId: string, order: readonly string[], directions: ReadonlyMap<string, 'input' | 'output'> = new Map(), skip: ReadonlySet<string> = new Set()): DiagramCommand[] {
        const slots = activityPinSlots(this.pinList(graph, order, directions));
        const commands: DiagramCommand[] = [];

        for (const id of order) {
            const slot = slots.get(id);
            const rec = graph.nodes.get(id)?.record;

            if (!slot || !rec || skip.has(id)) continue;

            if (rec.attachment?.side !== slot.side || rec.attachment?.offset !== slot.offset) commands.push({ kind: 'update', collection: 'nodes', id, changes: { attachment: { nodeId: ownerId, side: slot.side, offset: slot.offset } } });
        }

        return commands;
    }

    private envelopeUpdate(record: DiagramReadonly<DiagramNodeRecord>, data: Node): DiagramCommand {
        return { kind: 'update', collection: 'nodes', id: record.id, changes: { extensions: { ...clone(record.extensions ?? {}), primeuiNotation: activityEnvelope(data) as never } } };
    }

    /** Creates a node: the record, its symbol, its label and, for a signal or time acceptance, its result pin. */
    create(data: Node, placement: Placement | DiagramReadonly<Placement>): DiagramTransactionResult {
        if (data.kind === 'pin') return this.reject('/kind', 'Add pins to their owner with addPin.');

        const parentId = placement.parentId ?? (data.scopeId !== data.activityId ? data.scopeId : undefined);
        const commands: DiagramCommand[] = [];
        let desired: Node = data;

        if (data.kind === 'acceptEvent' && data.trigger.kind !== 'change' && !data.pins.length) {
            const pinId = activityResultPinId(placement.id);

            desired = { ...data, pins: [pinId] };
            commands.push({ kind: 'add', collection: 'nodes', record: this.pinRecord(placement.id, placement.pageId, placement.layerId, data, pinId, 'result', 'output', {}, 0.5) });
        }

        const record = createDiagramActivityNode(desired, { ...clone(placement), ...(parentId !== undefined ? { parentId } : {}) } as Placement);

        return this.transact([{ kind: 'add', collection: 'nodes', record }, ...commands]);
    }

    private pinRecord(ownerId: string, pageId: string, layerId: string, owner: Node, id: string, name: string, direction: 'input' | 'output', options: PinOptions, offset: number): DiagramNodeRecord {
        const structured = owner.kind === 'structured';
        const data: Node = {
            kind: 'pin',
            name,
            ownerActionId: ownerId,
            direction,
            portId: activityPortId(id),
            ...(structured ? { innerPortId: activityInnerPortId(id) } : {}),
            ...options,
            activityId: owner.activityId,
            scopeId: owner.scopeId
        };
        const record = createDiagramActivityNode(data, { id, pageId, layerId, bounds: { x: 0, y: 0, width: 16, height: 16 }, parentId: ownerId });

        record.attachment = { nodeId: ownerId, side: direction === 'input' ? 'left' : 'right', offset };

        return record;
    }

    /** Replaces a node with the complete desired profile. Pins are only added and removed by `addPin` and `removePin`. */
    update(id: string, data: Node): DiagramTransactionResult {
        const graph = activityGraph(this.model);
        const entry = this.node(id, graph);

        if (!entry) return this.reject('/id', 'The node is not an Activity node.');

        const control = (kind: string) => (ACTIVITY_CONTROL_KINDS as readonly string[]).includes(kind);

        if (data.kind !== entry.data.kind && !(control(data.kind) && control(entry.data.kind))) return this.reject('/kind', 'The kind of a node can only change between control nodes.');

        const rec = entry.record;
        const symbolChanged = activitySymbolId(data) !== activitySymbolId(entry.data);
        let bounds: DiagramBounds = { ...rec.bounds };

        if (symbolChanged) {
            const size = activityDefaultSize(
                data.kind === 'acceptEvent' ? (data.trigger.kind === 'time' ? 'acceptTime' : 'acceptEvent') : data.kind === 'partition' ? (data.orientation === 'vertical' ? 'partitionVertical' : 'partitionHorizontal') : data.kind
            );

            if (data.kind !== 'partition') bounds = { x: rec.bounds.x + rec.bounds.width / 2 - size.width / 2, y: rec.bounds.y + rec.bounds.height / 2 - size.height / 2, ...size };
        }

        const next: DiagramNodeRecord = clone(rec) as DiagramNodeRecord;
        const fresh = createDiagramActivityNode(data, { id, pageId: rec.pageId, layerId: rec.layerId, bounds, ...(rec.parentId !== undefined ? { parentId: rec.parentId } : {}) });

        next.bounds = bounds;
        next.labels = fresh.labels;
        next.ports = fresh.ports;
        next.extensions = { ...(next.extensions ?? {}), primeuiSymbol: fresh.extensions!['primeuiSymbol'], primeuiNotation: fresh.extensions!['primeuiNotation'] };

        const commands: DiagramCommand[] = [{ kind: 'replace', collection: 'nodes', record: next }];

        if (data.kind === 'pin') {
            const owner = graph.nodes.get(data.ownerActionId);

            if (owner && activityHasPins(owner.data)) commands.push(...this.relayout(graph, owner.record.id, owner.data.pins, new Map([[id, data.direction]])));
        } else if (activityHasPins(data) && activityHasPins(entry.data) && data.pins.join('\u0000') !== entry.data.pins.join('\u0000')) {
            commands.push(...this.relayout(graph, id, data.pins));
        }

        return this.transact(commands);
    }

    /** Changes the trigger of an accept action; the result pin is created or removed with it, atomically. */
    updateEvent(id: string, trigger: DiagramActivityTrigger): DiagramTransactionResult {
        const graph = activityGraph(this.model);
        const entry = this.node(id, graph);

        if (entry?.data.kind !== 'acceptEvent') return this.reject('/id', 'The node is not an accept action.');

        const had = entry.data.pins.length > 0;
        const wants = trigger.kind !== 'change';
        const pinId = had ? entry.data.pins[0] : activityResultPinId(id);
        const data: Node = { ...clone(entry.data), trigger: clone(trigger), pins: wants ? [pinId] : [] };
        const commands: DiagramCommand[] = [];

        if (had && !wants && this.connected(pinId)) return this.reject('/trigger', 'The result pin has a connected flow; reconnect or remove it first.');

        if (had && !wants) commands.push({ kind: 'remove', collection: 'nodes', id: pinId });

        if (!had && wants) commands.push({ kind: 'add', collection: 'nodes', record: this.pinRecord(id, entry.record.pageId, entry.record.layerId, data, pinId, 'result', 'output', {}, 0.5) });

        return this.transactWith(id, data, commands);
    }

    /** One transaction made of the replacement of node `id` by `data` and extra commands. */
    private transactWith(id: string, data: Node, extra: DiagramCommand[]): DiagramTransactionResult {
        const graph = activityGraph(this.model);
        const entry = graph.nodes.get(id)!;
        const rec = entry.record;
        const symbolChanged = activitySymbolId(data) !== activitySymbolId(entry.data);
        let bounds: DiagramBounds = { ...rec.bounds };

        if (symbolChanged && data.kind === 'acceptEvent') {
            const size = activityDefaultSize(data.trigger.kind === 'time' ? 'acceptTime' : 'acceptEvent');

            bounds = { x: rec.bounds.x + rec.bounds.width / 2 - size.width / 2, y: rec.bounds.y + rec.bounds.height / 2 - size.height / 2, ...size };
        }

        const next = clone(rec) as DiagramNodeRecord;
        const fresh = createDiagramActivityNode(data, { id, pageId: rec.pageId, layerId: rec.layerId, bounds, ...(rec.parentId !== undefined ? { parentId: rec.parentId } : {}) });

        next.bounds = bounds;
        next.labels = fresh.labels;
        next.extensions = { ...(next.extensions ?? {}), primeuiSymbol: fresh.extensions!['primeuiSymbol'], primeuiNotation: fresh.extensions!['primeuiNotation'] };

        return this.transact([...extra, { kind: 'replace', collection: 'nodes', record: next }]);
    }

    /** Adds a pin to an action-like node. Inputs sit on the left edge, outputs on the right, in the order of the owner's `pins`. */
    addPin(ownerId: string, id: string, name: string, direction: 'input' | 'output', options: PinOptions = {}): DiagramTransactionResult {
        const graph = activityGraph(this.model);
        const owner = this.node(ownerId, graph);

        if (!owner || !activityHasPins(owner.data)) return this.reject('/ownerId', 'Only an action, a send, an accept or a structured node owns pins.');

        const order = [...owner.data.pins, id];
        const slots = activityPinSlots(this.pinList(graph, order, new Map([[id, direction]])));
        const slot = slots.get(id)!;
        const record = this.pinRecord(ownerId, owner.record.pageId, owner.record.layerId, owner.data, id, name, direction, options, slot.offset);
        const commands: DiagramCommand[] = [
            { kind: 'add', collection: 'nodes', record },
            this.envelopeUpdate(owner.record, { ...clone(owner.data), pins: order } as Node),
            ...this.relayout(graph, ownerId, order, new Map([[id, direction]]), new Set([id]))
        ];

        return this.transact(commands);
    }

    /** Removes a pin. A pin with connected flows rejects. */
    removePin(id: string): DiagramTransactionResult {
        const graph = activityGraph(this.model);
        const pin = this.node(id, graph);

        if (pin?.data.kind !== 'pin') return this.reject('/id', 'The node is not a pin.');

        const owner = this.node(pin.data.ownerActionId, graph);

        if (!owner || !activityHasPins(owner.data)) return this.reject('/id', 'The owner of the pin is not an Activity node.');

        if (this.connected(id)) return this.reject('/id', 'Flows end on this pin; reconnect or remove them first.');

        const order = owner.data.pins.filter((p) => p !== id);

        return this.transact([{ kind: 'remove', collection: 'nodes', id }, this.envelopeUpdate(owner.record, { ...clone(owner.data), pins: order } as Node), ...this.relayout(graph, owner.record.id, order)]);
    }

    /** Creates a control or object flow. */
    connect(id: string, pageId: string, layerId: string, source: DiagramEndpoint, target: DiagramEndpoint, data: DiagramReadonly<DiagramActivityFlow>): Outcome {
        return this.session.connections.execute({ kind: 'create', connector: createDiagramActivityFlow(id, pageId, layerId, source, target, data) });
    }

    /** Describes a flow with its complete desired profile; `endpoints` may replace both ends. */
    updateFlow(id: string, data: DiagramReadonly<DiagramActivityFlow>, endpoints?: { source: DiagramEndpoint; target: DiagramEndpoint }): Outcome {
        return this.session.connections.execute({
            kind: 'describe',
            id,
            ...(endpoints ? { endpoints } : {}),
            notation: activityEnvelope(data) as never,
            labels: activityRelationLabels(id, data) as never,
            appearance: activityFlowAppearance()
        });
    }

    private handlerEndpoints(data: DiagramReadonly<DiagramActivityExceptionHandler>, graph: ActivityGraph): { source: DiagramEndpoint; target: DiagramEndpoint } | undefined {
        const pin = graph.nodes.get(data.exceptionInputId);

        if (pin?.data.kind !== 'pin') return undefined;

        return { source: { kind: 'node', nodeId: data.protectedNodeId }, target: { kind: 'node', nodeId: data.exceptionInputId, portId: pin.data.portId } };
    }

    /** Creates the exception handler relation from the protected node to the exception input pin of the handler body. */
    connectHandler(id: string, data: DiagramReadonly<DiagramActivityExceptionHandler>): Outcome {
        const graph = activityGraph(this.model);
        const protectedNode = this.node(data.protectedNodeId, graph);
        const ends = this.handlerEndpoints(data, graph);

        if (!protectedNode || !ends) return this.rejectedState('/exceptionInputId', 'A handler needs its protected node and an exception input pin.');

        return this.session.connections.execute({ kind: 'create', connector: createDiagramActivityRelation(id, protectedNode.record.pageId, protectedNode.record.layerId, ends.source, ends.target, data) });
    }

    updateHandler(id: string, data: DiagramReadonly<DiagramActivityExceptionHandler>): Outcome {
        const ends = this.handlerEndpoints(data, activityGraph(this.model));

        if (!ends) return this.rejectedState('/exceptionInputId', 'A handler needs an exception input pin.');

        return this.session.connections.execute({
            kind: 'describe',
            id,
            endpoints: ends,
            notation: activityEnvelope(data) as never,
            labels: activityRelationLabels(id, data) as never,
            appearance: activityRelationAppearance('exceptionHandler') as never
        });
    }

    /** Creates an annotation from a note to the annotated node. */
    annotate(id: string, noteId: string, targetId: string, data: DiagramReadonly<DiagramActivityAnnotation>): Outcome {
        const note = this.node(noteId);

        if (!note) return this.rejectedState('/noteId', 'The note is not an Activity node.');

        return this.session.connections.execute({ kind: 'create', connector: createDiagramActivityRelation(id, note.record.pageId, note.record.layerId, { kind: 'node', nodeId: noteId }, { kind: 'node', nodeId: targetId }, data) });
    }

    updateAnnotation(id: string, data: DiagramReadonly<DiagramActivityAnnotation>, endpoints?: { source: DiagramEndpoint; target: DiagramEndpoint }): Outcome {
        return this.session.connections.execute({
            kind: 'describe',
            id,
            ...(endpoints ? { endpoints } : {}),
            notation: activityEnvelope(data) as never,
            labels: activityRelationLabels(id, data) as never,
            appearance: activityRelationAppearance('annotation') as never
        });
    }

    /**
     * Moves nodes, with the pins and descendants that belong to them and the relations between them, to another scope: the Activity page or a
     * structured activity node. World positions are kept. Content that stays connected to the outside has to move together or the edit rejects.
     */
    moveContents(ids: readonly string[], scopeId: string): DiagramTransactionResult {
        const model = this.model;
        const graph = activityGraph(model);
        const target = graph.pages.has(scopeId)
            ? { activityId: scopeId, parentId: undefined as string | undefined }
            : graph.nodes.get(scopeId)?.data.kind === 'structured'
              ? { activityId: graph.nodes.get(scopeId)!.data.activityId, parentId: scopeId }
              : undefined;

        if (!target) return this.reject('/scopeId', 'The scope must be the Activity or a structured activity node.');

        const roots = new Set(ids);

        for (const id of ids) if (!graph.nodes.has(id)) return this.reject('/ids', 'Only Activity nodes can move.');

        const inSet = new Set(roots);

        for (let grew = true; grew;) {
            grew = false;

            for (const n of model.nodes) {
                if (!inSet.has(n.id) && n.parentId !== undefined && inSet.has(n.parentId)) {
                    inSet.add(n.id);
                    grew = true;
                }
            }
        }

        if (inSet.has(scopeId)) return this.reject('/scopeId', 'Content cannot move into itself.');

        for (const id of ids) if (graph.nodes.get(id)!.data.activityId !== target.activityId) return this.reject('/scopeId', 'The scope belongs to another Activity.');

        const rootsOnly = [...roots].filter((id) => {
            let parent = model.nodes.find((n) => n.id === id)?.parentId;

            while (parent !== undefined) {
                if (roots.has(parent)) return false;

                parent = model.nodes.find((n) => n.id === parent)?.parentId;
            }

            return true;
        });
        const rootSet = new Set(rootsOnly);
        const newScope = new Map<string, string>();
        const commands: DiagramCommand[] = [];
        const newOrigin = diagramNodeOrigin(model, target.parentId);

        const ordered = [...inSet].sort((x, y) => Number(graph.nodes.get(x)?.data.kind === 'pin') - Number(graph.nodes.get(y)?.data.kind === 'pin'));

        for (const id of ordered) {
            const entry = graph.nodes.get(id);

            if (!entry) continue;

            const record = clone(entry.record) as DiagramNodeRecord;
            const data = clone(entry.data) as DiagramActivityNode;

            if (rootSet.has(id) && data.kind !== 'pin') {
                const old = diagramNodeOrigin(model, record.parentId);

                record.bounds = { ...record.bounds, x: record.bounds.x + old.x - newOrigin.x, y: record.bounds.y + old.y - newOrigin.y };

                if (target.parentId === undefined) delete record.parentId;
                else record.parentId = target.parentId;

                data.scopeId = scopeId;
                newScope.set(id, scopeId);
            } else if (data.kind === 'pin') {
                data.scopeId = newScope.get(data.ownerActionId) ?? data.scopeId;
                newScope.set(id, data.scopeId);
            }

            record.extensions = { ...(record.extensions ?? {}), primeuiNotation: activityEnvelope(data) as never };
            commands.push({ kind: 'replace', collection: 'nodes', record });
        }

        const scopeAfter = (nodeId: string, portId: string | undefined): string | undefined => {
            const entry = graph.nodes.get(nodeId);

            if (entry?.data.kind === 'pin' && portId !== undefined && portId === entry.data.innerPortId) return entry.data.ownerActionId;

            return newScope.get(nodeId) ?? activityEndpointScope(graph, nodeId, portId);
        };

        for (const entry of graph.relations.values()) {
            const { source, target: end } = entry.record;

            if (source.kind !== 'node' || end.kind !== 'node' || !inSet.has(source.nodeId) || !inSet.has(end.nodeId)) continue;

            const a = scopeAfter(source.nodeId, source.portId);
            const b = scopeAfter(end.nodeId, end.portId);

            if (a === undefined || a !== b) continue;

            const record = clone(entry.record) as DiagramConnectorRecord;
            const data = clone(entry.data);
            const oldOrigin = diagramNodeOrigin(model, record.parentId);
            const home = a === target.activityId ? undefined : a;
            const origin = diagramNodeOrigin(model, home);
            const shift = (p: { x: number; y: number }) => ({ x: p.x + oldOrigin.x - origin.x, y: p.y + oldOrigin.y - origin.y });

            (data as { scopeId: string }).scopeId = a;

            if (home === undefined) delete record.parentId;
            else record.parentId = home;

            record.waypoints = record.waypoints.map(shift);

            if (record.controls) record.controls = { control1: shift(record.controls.control1), control2: shift(record.controls.control2) };

            record.extensions = { ...(record.extensions ?? {}), primeuiNotation: activityEnvelope(data) as never };
            commands.push({ kind: 'replace', collection: 'connectors', record });
        }

        return this.transact(commands);
    }

    /** The labels a node would get at its current size; used by the form to preview. */
    labelsFor(data: Node, bounds: DiagramBounds, id: string) {
        return activityNodeLabels(data, bounds, id);
    }

    /** The ports a pin would get. */
    portsFor(data: Pin) {
        return activityPinPorts(data);
    }
}
