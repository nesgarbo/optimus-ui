/**
 * The typed BPMN editor. Every operation builds the commands of one semantic change, including the related appearance, and submits them as
 * one `notation` edit of the session: current permissions, approval and controlled-store acknowledgement all apply, and a rejection keeps
 * the whole graph.
 *
 * @module diagram/core/bpmn-editor
 */
import type {
    DiagramBpmnCategoryCatalog,
    DiagramBpmnDataCatalog,
    DiagramBpmnFlow,
    DiagramBpmnIO,
    DiagramBpmnNode,
    DiagramCommand,
    DiagramConnectionState,
    DiagramConnectorRecord,
    DiagramEditAvailability,
    DiagramModel,
    DiagramNodeRecord,
    DiagramReadonly,
    DiagramSession,
    DiagramStore,
    DiagramStoreDiagnostic,
    DiagramSymbolCreation,
    DiagramTransactionResult
} from '@openng/optimus-ui/types/diagram';
import { diagramAttachmentBounds } from './attachment';
import { bpmnFlowAppearance, bpmnVisuals, createDiagramBpmnFlow, createDiagramBpmnNode } from './bpmn-factory';
import { bpmnCutUpdates } from './bpmn-module';
import { BPMN_MODULE_ID, bpmnCategoryMember, bpmnClean, bpmnEnvelope, bpmnEnvelopeOf, bpmnFlowProblem, bpmnNodeProblem, bpmnPageProfile, diagramBpmnCategoryCatalog, diagramBpmnCategoryValue, diagramBpmnDestination, readBpmnNode } from './bpmn-model';
import { DiagramNotationEditorBase } from './notation-support';
import { diagramNodeOrigin, planDiagramRemoval } from './references';

type Model = DiagramReadonly<DiagramModel>;
type Node = DiagramReadonly<DiagramBpmnNode>;
type Outcome = DiagramReadonly<DiagramConnectionState>;
type Side = 'top' | 'right' | 'bottom' | 'left';
type Rec = Record<string, unknown>;

const COLLAPSED_SIZE = { width: 140, height: 80 };
const EXPANDED_SIZE = { width: 360, height: 200 };

const diagnostic = (message: string, path = ''): DiagramStoreDiagnostic => ({ code: 'invalid-command', path, message });

/** The edit result of a rejected or pending operation, in the shape of a transaction. */
function resultOf(store: DiagramStore, state: Outcome): DiagramTransactionResult {
    if (state.result) return state.result;

    const pending = state.status === 'pending-approval' || state.status === 'pending-store';

    return { status: pending ? 'pending' : 'rejected', transactionId: '', revision: store.revision, diagnostics: state.diagnostics };
}

/** The extensions of a record with the symbol of a profile, keeping a configured symbol's other settings. */
function symbolExtensions(rec: { extensions?: unknown }, symbolId: string, definition: unknown, embedded: boolean, envelope: unknown): Record<string, unknown> {
    const ext = { ...((rec.extensions as Rec | undefined) ?? {}) };
    const ref = ext['primeuiSymbol'] as { id?: string; config?: unknown } | undefined;

    ext['primeuiSymbol'] = { id: symbolId, ...(ref?.config !== undefined ? { config: ref.config } : {}) };
    ext['primeuiNotation'] = envelope;

    if (embedded) ext['primeuiEmbeddedSymbol'] = definition;
    else delete ext['primeuiEmbeddedSymbol'];

    return ext;
}

const sameSize = (a: { width: number; height: number }, b: { width: number; height: number }) => Math.abs(a.width - b.width) < 1e-6 && Math.abs(a.height - b.height) < 1e-6;

export class DiagramBpmnEditor extends DiagramNotationEditorBase {
    constructor(store: DiagramStore, session: DiagramSession) {
        super(store, session, BPMN_MODULE_ID);

        if (!store.hasNotationModule(BPMN_MODULE_ID)) throw new Error('DiagramBpmnEditor needs a store with the BPMN module installed.');
    }

    private get model(): Model {
        return this.store.getSnapshot();
    }

    private refuse(message: string, path = ''): DiagramTransactionResult {
        return { status: 'rejected', transactionId: '', revision: this.store.revision, diagnostics: [diagnostic(message, path)] };
    }

    private refuseState(message: string, path = ''): Outcome {
        return { status: 'rejected', request: null, preview: null, diagnostics: [diagnostic(message, path)], result: null } as Outcome;
    }

    private permission(ids: readonly string[], operation: Parameters<DiagramSession['editor']['permission']>[1]): DiagramEditAvailability {
        const known = ids.filter((id) => this.model.nodes.some((n) => n.id === id) || this.model.connectors.some((c) => c.id === id));

        return this.session.editor.permission(known, operation);
    }

    private commit(commands: DiagramCommand[]): DiagramTransactionResult {
        return resultOf(this.store, this.apply(commands));
    }

    private node(id: string): DiagramReadonly<DiagramNodeRecord> | undefined {
        return this.model.nodes.find((n) => n.id === id);
    }

    private nameOf(rec: DiagramReadonly<DiagramNodeRecord>): string {
        return rec.labels[0]?.text ?? '';
    }

    /** The replacement of a node for a new profile: symbol, derived label, container and collapse geometry. */
    private refreshed(rec: DiagramReadonly<DiagramNodeRecord>, d: Node, model: Model, bounds = rec.bounds): DiagramNodeRecord {
        const visuals = bpmnVisuals(d, rec.id, rec.pageId, this.nameOf(rec), bounds, model);
        const next = JSON.parse(JSON.stringify(rec)) as DiagramNodeRecord;
        const before = readBpmnNode(rec);
        const derived = d.kind === 'dataReference' || d.kind === 'group' || d.kind === 'dataInput' || d.kind === 'dataOutput';

        next.bounds = { ...bounds };
        next.extensions = symbolExtensions(rec, visuals.symbolId, visuals.definition, visuals.embedded, bpmnEnvelope(d as DiagramBpmnNode)) as never;

        if (derived || before?.kind !== d.kind) {
            const text = derived ? visuals.derived.name : this.nameOf(rec);

            next.labels = bpmnVisuals(d, rec.id, rec.pageId, text, bounds, model).labels as never;

            if (!text) next.labels = [];
        }

        if (d.kind === 'subprocess') {
            const container: NonNullable<DiagramNodeRecord['container']> = { ...(rec.container ?? {}), sizing: 'fixed' };

            if (d.collapsed) container.collapsed = true;
            else delete container.collapsed;

            next.container = container;
        } else delete next.container;

        if (d.kind === 'group') next.frame = true;
        else delete next.frame;

        return next;
    }

    /** Replaces the decorators and dash of every outgoing sequence flow of a node whose default flow or data changed. */
    private flowAppearance(source: Node, sourceId: string, model: Model, override?: { id: string; data: DiagramBpmnFlow }): DiagramCommand[] {
        const out: DiagramCommand[] = [];

        for (const c of model.connectors) {
            if (c.source.kind !== 'node' || c.source.nodeId !== sourceId) continue;

            const data = override?.id === c.id ? override.data : (bpmnEnvelopeOf(c)?.data as unknown as DiagramBpmnFlow | undefined);

            if (!data) continue;

            out.push({ kind: 'replace', collection: 'connectors', record: this.restyled(c, data, source) });
        }

        return out;
    }

    private restyled(c: DiagramReadonly<DiagramConnectorRecord>, data: DiagramBpmnFlow, source?: Node): DiagramConnectorRecord {
        const next = JSON.parse(JSON.stringify(c)) as DiagramConnectorRecord;

        delete next.strokeDash;
        delete next.sourceDecorator;
        delete next.targetDecorator;
        delete next.midpointAdornment;

        return { ...next, ...bpmnFlowAppearance(data, source, c.id), extensions: { ...(next.extensions ?? {}), primeuiNotation: bpmnEnvelope(data) } };
    }

    // ---- nodes ---------------------------------------------------------------------------------------------------------

    /** Creates a node of a BPMN profile as one history entry. */
    create(data: DiagramBpmnNode, creation: Omit<DiagramSymbolCreation, 'config'>, name = ''): DiagramTransactionResult {
        const problem = bpmnNodeProblem(data);

        if (problem) return this.refuse(problem);

        const inLane = creation.parentId !== undefined && this.node(creation.parentId)?.laneOf !== undefined;
        const layer = this.session.editor.creationAvailability(creation.layerId, inLane ? undefined : creation.parentId);

        if (!layer.available) return { status: 'rejected', transactionId: '', revision: this.store.revision, diagnostics: layer.diagnostics };

        let record: DiagramNodeRecord;

        try {
            record = createDiagramBpmnNode(data, creation, name, this.model);
        } catch (error) {
            return this.refuse((error as Error).message);
        }

        return this.commit([{ kind: 'add', collection: 'nodes', record }]);
    }

    /** Replaces the complete semantic value of a node; geometry and appearance follow it in the same transaction. */
    updateNode(id: string, data: DiagramBpmnNode): DiagramTransactionResult {
        const rec = this.node(id);
        const problem = bpmnNodeProblem(data);

        if (!rec) return this.refuse('The node does not exist.', '/id');

        if (problem) return this.refuse(problem);

        const model = this.model;
        const old = readBpmnNode(rec);
        const d = bpmnClean(data) as Node;

        if (!old) return this.refuse('The node is not a BPMN node.');

        if (old.kind === 'subprocess' && d.kind !== 'subprocess' && model.nodes.some((n) => n.parentId === id && !n.attachment)) return this.refuse('Move or remove the internal children before converting the subprocess.');

        let bounds = { ...rec.bounds };
        let expanded: { width: number; height: number } | undefined;

        if (old.kind === 'subprocess' && d.kind === 'subprocess' && old.collapsed !== d.collapsed) {
            if (d.collapsed) {
                expanded = { width: rec.bounds.width, height: rec.bounds.height };
                bounds = { ...bounds, ...COLLAPSED_SIZE };
            } else {
                const saved = (rec.extensions as Rec | undefined)?.['primeuiBpmnExpanded'] as { width: number; height: number } | undefined;
                const kids = model.nodes.filter((n) => n.parentId === id && !n.attachment);
                const need = { width: Math.max(0, ...kids.map((k) => k.bounds.x + k.bounds.width)) + 24, height: Math.max(0, ...kids.map((k) => k.bounds.y + k.bounds.height)) + 24 };

                bounds = { ...bounds, width: Math.max(saved?.width ?? EXPANDED_SIZE.width, need.width), height: Math.max(saved?.height ?? EXPANDED_SIZE.height, need.height) };
            }
        }

        const operation = sameSize(bounds, rec.bounds) ? 'content' : 'resize';
        const allowed = this.permission([id], operation);

        if (!allowed.available) return { status: 'rejected', transactionId: '', revision: this.store.revision, diagnostics: allowed.diagnostics };

        const commands: DiagramCommand[] = [];
        let next = this.refreshed(rec, d, model, bounds);

        if (expanded) next = { ...next, extensions: { ...(next.extensions ?? {}), primeuiBpmnExpanded: expanded } as never };
        else if (d.kind === 'subprocess' && old.kind === 'subprocess' && !d.collapsed && (next.extensions as Rec | undefined)?.['primeuiBpmnExpanded']) {
            const ext = { ...(next.extensions as Rec) };

            delete ext['primeuiBpmnExpanded'];
            next = { ...next, extensions: ext as never };
        }

        if (d.kind === 'boundary' && old.kind === 'boundary' && d.attachedToId !== old.attachedToId) {
            const host = this.node(d.attachedToId);

            if (!host) return this.refuse('The host does not exist.', '/attachedToId');

            next.parentId = host.id;
            next.attachment = { nodeId: host.id, side: rec.attachment?.side ?? 'bottom', offset: rec.attachment?.offset ?? 0.75 };
            next.bounds = diagramAttachmentBounds(host.bounds, next.attachment.side, next.attachment.offset, rec.bounds);
        }

        commands.push({ kind: 'replace', collection: 'nodes', record: next });

        // Outgoing flows follow a changed default flow or node kind.
        commands.push(...this.flowAppearance(d, id, model));

        // The collapsed event subprocess shows the Start marker of its child.
        if (d.kind === 'event' && d.position === 'start' && rec.parentId !== undefined) {
            const parent = this.node(rec.parentId);
            const pd = parent ? readBpmnNode(parent) : undefined;

            if (parent && pd?.kind === 'subprocess' && pd.subprocess === 'event' && pd.collapsed) commands.push({ kind: 'replace', collection: 'nodes', record: this.refreshedWith(parent, pd, d, model) });
        }

        return this.commit(commands);
    }

    private refreshedWith(rec: DiagramReadonly<DiagramNodeRecord>, d: Node, start: Node, model: Model): DiagramNodeRecord {
        const view = {
            ...model,
            nodes: model.nodes.map((n) =>
                n.parentId === rec.id && readBpmnNode(n)?.kind === 'event' && (readBpmnNode(n) as { position?: string }).position === 'start'
                    ? ({ ...n, extensions: { ...(n.extensions ?? {}), primeuiNotation: bpmnEnvelope(start as DiagramBpmnNode) } } as typeof n)
                    : n
            )
        } as Model;

        return this.refreshed(rec, d, view);
    }

    /** Creates a boundary event attached to an activity: 32 units wide, bottom side, 0.75 offset. Compensation never interrupts. */
    attach(id: string, activityId: string, trigger: Extract<DiagramBpmnNode, { kind: 'boundary' }>['trigger'], interrupting = true): DiagramTransactionResult {
        const host = this.node(activityId);
        const hd = host ? readBpmnNode(host) : undefined;

        if (!host || !hd) return this.refuse('The host does not exist.', '/activityId');

        const data = {
            processId: hd.processId,
            scopeId: hd.scopeId,
            kind: 'boundary',
            trigger,
            attachedToId: activityId,
            interrupting: trigger === 'compensation' ? false : trigger === 'error' || trigger === 'cancel' ? true : interrupting
        } as DiagramBpmnNode;

        return this.create(data, { id, pageId: host.pageId, layerId: host.layerId, parentId: host.id, bounds: { x: 0, y: 0, width: 32, height: 32 } });
    }

    placeAttachment(id: string, side: Side, offset: number): DiagramTransactionResult {
        const rec = this.node(id);
        const host = rec?.attachment ? this.node(rec.attachment.nodeId) : undefined;

        if (!rec || !rec.attachment || !host) return this.refuse('The node is not attached to a host.', '/id');

        if (!['top', 'right', 'bottom', 'left'].includes(side) || !Number.isFinite(offset) || offset < 0 || offset > 1) return this.refuse('The side or the offset is not valid.', '/offset');

        const allowed = this.permission([id], 'move');

        if (!allowed.available) return { status: 'rejected', transactionId: '', revision: this.store.revision, diagnostics: allowed.diagnostics };

        const bounds = diagramAttachmentBounds(host.bounds, side, offset, rec.bounds);

        return this.commit([{ kind: 'update', collection: 'nodes', id, changes: { attachment: { nodeId: host.id, side, offset }, bounds } }]);
    }

    /** Moves records to another scope: lane or container parent, scope metadata and internal flow ownership change in one transaction. */
    reparent(ids: readonly string[], parentId: string | null): DiagramTransactionResult {
        const model = this.model;
        const moved = new Set(ids);
        const first = model.nodes.find((n) => n.id === ids[0]);

        if (!first) return this.refuse('The node does not exist.', '/ids');

        const destination = diagramBpmnDestination(model, first.pageId, parentId ?? undefined);

        if (!destination) return this.refuse('The destination is not a BPMN scope.', '/parentId');

        const allowed = this.permission([...ids, ...(parentId ? [parentId] : [])], 'structure');

        if (!allowed.available) return { status: 'rejected', transactionId: '', revision: this.store.revision, diagnostics: allowed.diagnostics };

        const commands: DiagramCommand[] = [];
        const newScope = new Map<string, { processId: string; scopeId: string }>();
        const origin = diagramNodeOrigin(model, parentId ?? undefined);
        const subtree = (id: string): string[] => [id, ...model.nodes.filter((n) => n.parentId === id).flatMap((n) => subtree(n.id))];

        for (const id of ids) {
            const rec = model.nodes.find((n) => n.id === id);
            const d = rec ? readBpmnNode(rec) : undefined;

            if (!rec || !d) return this.refuse('A moved record is not a BPMN node.', '/ids');

            if (rec.parentId === (parentId ?? undefined)) continue;

            const world = diagramNodeOrigin(model, rec.parentId);
            const oldScope = d.scopeId;
            const oldProcess = d.processId;

            for (const sid of subtree(id)) {
                const srec = model.nodes.find((n) => n.id === sid)!;
                const sd = readBpmnNode(srec);

                if (!sd) continue;

                const own = sid === id;
                const scope = own || sd.scopeId === oldScope ? destination : sd.processId === oldProcess ? { processId: destination.processId, scopeId: sd.scopeId } : undefined;

                if (!scope) continue;

                newScope.set(sid, scope);

                const data = { ...sd, processId: scope.processId, scopeId: scope.scopeId } as DiagramBpmnNode;
                let next = this.refreshed(srec, data, model);

                if (own) {
                    next = { ...next, bounds: { ...rec.bounds, x: rec.bounds.x + world.x - origin.x, y: rec.bounds.y + world.y - origin.y } };

                    if (parentId === null) delete next.parentId;
                    else next.parentId = parentId;
                }

                commands.push({ kind: 'replace', collection: 'nodes', record: next });
            }

            moved.add(id);
        }

        // Flows with both ends moved follow their source node's new scope.
        for (const c of model.connectors) {
            const data = bpmnEnvelopeOf(c)?.data as unknown as DiagramBpmnFlow | undefined;

            if (!data || c.source.kind !== 'node') continue;

            const scope = newScope.get(c.source.nodeId);

            if (!scope || data.kind === 'message') continue;

            if (c.target.kind === 'node' && !newScope.has(c.target.nodeId)) continue;

            const next = { ...data, processId: scope.processId, scopeId: scope.scopeId } as DiagramBpmnFlow;
            const record = { ...this.restyled(c, next), ...(scope.scopeId !== first.pageId && model.nodes.find((n) => n.id === scope.scopeId && readBpmnNode(n)?.kind === 'subprocess') ? { parentId: scope.scopeId } : {}) } as DiagramConnectorRecord;

            if (!(record.parentId !== undefined && model.nodes.some((n) => n.id === record.parentId && readBpmnNode(n)?.kind === 'subprocess'))) delete record.parentId;

            commands.push({ kind: 'replace', collection: 'connectors', record });
        }

        return commands.length ? this.commit(commands) : { status: 'noop', transactionId: '', revision: this.store.revision, diagnostics: [] };
    }

    /** Turns a new pool into a participant: its own process, one Process lane of 280 and a pool 700 long. */
    createParticipant(id: string, pageId: string, layerId: string, x: number, y: number): DiagramTransactionResult {
        const node = {
            id,
            type: 'pool',
            pageId,
            layerId,
            bounds: { x, y, width: 1, height: 1 },
            rotation: 0,
            ports: [],
            labels: [],
            data: { title: id },
            extensions: { primeuiNotation: bpmnEnvelope({ processId: id, scopeId: id, kind: 'participant' }) },
            pool: { orientation: 'horizontal', length: 700, lanes: [{ id: `${id}:lane`, name: 'Process', size: 280 }], phases: [] }
        } as unknown as DiagramNodeRecord & { pool: never };
        const profile = bpmnPageProfile(this.model, pageId);

        if (!profile || profile.kind !== 'collaboration') return this.refuse('A participant needs a collaboration page.', '/pageId');

        const allowed = this.session.editor.creationAvailability(layerId);

        if (!allowed.available) return { status: 'rejected', transactionId: '', revision: this.store.revision, diagnostics: allowed.diagnostics };

        return this.session.swimlanes.execute({ kind: 'create', node });
    }

    // ---- flows ---------------------------------------------------------------------------------------------------------

    /** Creates a flow between two nodes through the connection lane of the session. */
    connect(id: string, sourceId: string, targetId: string, data: DiagramBpmnFlow): Outcome {
        const problem = bpmnFlowProblem(data);

        if (problem) return this.refuseState(problem);

        const allowed = this.session.editor.permission([sourceId, targetId], 'connect');

        if (!allowed.available) return this.refuseState(allowed.diagnostics[0]?.message ?? 'Connecting is not available.');

        let record: DiagramConnectorRecord;

        try {
            record = createDiagramBpmnFlow(this.model, id, sourceId, targetId, data);
        } catch (error) {
            return this.refuseState((error as Error).message);
        }

        return this.apply([{ kind: 'add', collection: 'connectors', record }]);
    }

    /** Moves one end of a flow to another node; the flow keeps its semantic data. */
    reconnect(id: string, end: 'source' | 'target', nodeId: string): Outcome {
        const c = this.model.connectors.find((x) => x.id === id);

        if (!c) return this.refuseState('The flow does not exist.');

        if (!this.node(nodeId)) return this.refuseState('The node does not exist.');

        const allowed = this.session.editor.connectionPermission([id], 'reconnect');

        if (!allowed.available) return this.refuseState(allowed.diagnostics[0]?.message ?? 'Reconnecting is not available.');

        const data = bpmnEnvelopeOf(c)?.data as unknown as DiagramBpmnFlow | undefined;
        const next = { ...JSON.parse(JSON.stringify(c)), [end]: { kind: 'node', nodeId } } as DiagramConnectorRecord;
        const sourceId = end === 'source' ? nodeId : c.source.kind === 'node' ? c.source.nodeId : '';
        const source = readBpmnNode(this.node(sourceId) ?? ({ extensions: {} } as never));

        next.waypoints = [];

        return this.apply([{ kind: 'replace', collection: 'connectors', record: data ? { ...next, ...this.restyled(next as never, data, source) } : next }]);
    }

    /** Replaces the complete semantic value of a flow, with its decorators, dash and envelope. */
    updateFlow(id: string, data: DiagramBpmnFlow): Outcome | DiagramTransactionResult {
        const c = this.model.connectors.find((x) => x.id === id);
        const problem = bpmnFlowProblem(data);

        if (!c) return this.refuse('The flow does not exist.', '/id');

        if (problem) return this.refuse(problem);

        const allowed = this.session.editor.connectionPermission([id], 'path');

        if (!allowed.available) return { status: 'rejected', transactionId: '', revision: this.store.revision, diagnostics: allowed.diagnostics };

        const clean = bpmnClean(data);
        const source = c.source.kind === 'node' ? readBpmnNode(this.node(c.source.nodeId) ?? ({ extensions: {} } as never)) : undefined;

        return resultOf(this.store, this.apply([{ kind: 'replace', collection: 'connectors', record: this.restyled(c, clean, source) }]));
    }

    // ---- data ----------------------------------------------------------------------------------------------------------

    private pageEnvelope(pageId: string, patch: Rec): { command: DiagramCommand; model: Model } | undefined {
        const model = this.model;
        const page = model.pages.find((p) => p.id === pageId);
        const profile = bpmnPageProfile(model, pageId);

        if (!page || !profile) return undefined;

        const data: Rec = { kind: profile.kind, ...(profile.dataCatalog ? { dataCatalog: profile.dataCatalog } : {}), ...(profile.categoryCatalog ? { categoryCatalog: profile.categoryCatalog } : {}), ...patch };

        for (const key of Object.keys(data)) if (data[key] === undefined) delete data[key];

        const envelope = bpmnEnvelope(data as never);
        const next = { ...page, extensions: { ...(page.extensions ?? {}), primeuiNotation: envelope } };

        return { command: { kind: 'replace', collection: 'pages', record: JSON.parse(JSON.stringify(next)) }, model: { ...model, pages: model.pages.map((p) => (p.id === pageId ? next : p)) } as Model };
    }

    /** The replacements of the nodes of a page whose derived names, markers or symbols depend on the catalogs. */
    private derivedNodes(model: Model, pageId: string): DiagramCommand[] {
        const out: DiagramCommand[] = [];

        for (const rec of this.model.nodes) {
            if (rec.pageId !== pageId) continue;

            const d = readBpmnNode(rec);

            if (!d || !(d.kind === 'dataReference' || d.kind === 'dataInput' || d.kind === 'dataOutput' || d.kind === 'group')) continue;

            const next = this.refreshed(rec, d, model);

            if (JSON.stringify(next) !== JSON.stringify(rec)) out.push({ kind: 'replace', collection: 'nodes', record: next });
        }

        return out;
    }

    private pageNodeIds(pageId: string): string[] {
        return [...this.model.nodes.filter((n) => n.pageId === pageId && readBpmnNode(n)).map((n) => n.id), ...this.model.connectors.filter((c) => c.pageId === pageId && bpmnEnvelopeOf(c)).map((c) => c.id)];
    }

    /** Replaces the data catalog of a page. Bound references derive their names and markers again in the same transaction. */
    setDataCatalog(pageId: string, catalog: DiagramBpmnDataCatalog): DiagramTransactionResult {
        const planned = this.pageEnvelope(pageId, { dataCatalog: catalog });

        if (!planned) return this.refuse('The page is not a BPMN page.', '/pageId');

        const content = this.permission(this.pageNodeIds(pageId), 'content');

        if (!content.available) return { status: 'rejected', transactionId: '', revision: this.store.revision, diagnostics: content.diagnostics };

        const before = JSON.stringify(bpmnPageProfile(this.model, pageId)?.dataCatalog?.definitions.map((d) => d.id) ?? []) + JSON.stringify(bpmnPageProfile(this.model, pageId)?.dataCatalog?.items.map((d) => d.id) ?? []);
        const after = JSON.stringify(catalog.definitions.map((d) => d.id)) + JSON.stringify(catalog.items.map((d) => d.id));

        if (before !== after) {
            const structure = this.permission(this.pageNodeIds(pageId), 'structure');

            if (!structure.available) return { status: 'rejected', transactionId: '', revision: this.store.revision, diagnostics: structure.diagnostics };
        }

        return this.commit([planned.command, ...this.derivedNodes(planned.model, pageId)]);
    }

    /** Sets or clears the local IO of an activity or event. */
    setIO(id: string, io?: DiagramBpmnIO): DiagramTransactionResult {
        const rec = this.node(id);
        const d = rec ? readBpmnNode(rec) : undefined;

        if (!rec || !d) return this.refuse('The node does not exist.', '/id');

        const next = { ...d } as Rec;

        if (io) next['io'] = io;
        else delete next['io'];

        return this.updateNode(id, next as unknown as DiagramBpmnNode);
    }

    /** Renames a local IO; the data associations that name it follow in the same transaction. */
    renameIO(id: string, oldId: string, newId: string): DiagramTransactionResult {
        const rec = this.node(id);
        const d = rec ? readBpmnNode(rec) : undefined;
        const io = d?.io;

        if (!rec || !d || !io) return this.refuse('The node has no local IO.', '/id');

        if (![...io.inputs, ...io.outputs].some((i) => i.id === oldId)) return this.refuse('The IO does not exist.', '/oldId');

        if ([...io.inputs, ...io.outputs].some((i) => i.id === newId)) return this.refuse('The new IO ID is already used.', '/newId');

        const rename = (list: readonly DiagramReadonly<{ id: string }>[]) => list.map((i) => (i.id === oldId ? { ...i, id: newId } : i));
        const data = { ...d, io: { inputs: rename(io.inputs), outputs: rename(io.outputs) } } as unknown as DiagramBpmnNode;
        const commands: DiagramCommand[] = [{ kind: 'replace', collection: 'nodes', record: this.refreshed(rec, bpmnClean(data) as Node, this.model) }];

        for (const c of this.model.connectors) {
            const flow = bpmnEnvelopeOf(c)?.data as unknown as DiagramBpmnFlow | undefined;
            const touches = (c.source.kind === 'node' && c.source.nodeId === id) || (c.target.kind === 'node' && c.target.nodeId === id);

            if (flow?.kind === 'dataAssociation' && flow.ioId === oldId && touches) commands.push({ kind: 'replace', collection: 'connectors', record: this.restyled(c, { ...flow, ioId: newId }) });
        }

        const allowed = this.permission([id], 'content');

        if (!allowed.available) return { status: 'rejected', transactionId: '', revision: this.store.revision, diagnostics: allowed.diagnostics };

        return this.commit(commands);
    }

    /** A new reference that deliberately shares the definition of an existing one. */
    duplicateDataReference(id: string, creation: Omit<DiagramSymbolCreation, 'config'>): DiagramTransactionResult {
        const d = this.node(id) ? readBpmnNode(this.node(id)!) : undefined;

        if (!d || d.kind !== 'dataReference') return this.refuse('The node is not a data reference.', '/id');

        return this.create({ ...d } as DiagramBpmnNode, creation);
    }

    // ---- groups and categories -----------------------------------------------------------------------------------------

    /** Replaces the category catalog of a page; bound Group labels derive again in the same transaction. */
    setCategoryCatalog(pageId: string, catalog: DiagramBpmnCategoryCatalog): DiagramTransactionResult {
        const planned = this.pageEnvelope(pageId, { categoryCatalog: catalog.categories.length ? catalog : undefined });

        if (!planned) return this.refuse('The page is not a BPMN page.', '/pageId');

        const ids = this.pageNodeIds(pageId);
        const content = this.permission(ids, 'content');

        if (!content.available) return { status: 'rejected', transactionId: '', revision: this.store.revision, diagnostics: content.diagnostics };

        const identity = (c: DiagramReadonly<DiagramBpmnCategoryCatalog> | undefined) => JSON.stringify((c?.categories ?? []).map((x) => [x.id, x.values.map((v) => [v.id, v.memberIds])]));

        if (identity(diagramBpmnCategoryCatalog(this.model, pageId)) !== identity(catalog)) {
            const structure = this.permission(ids, 'structure');

            if (!structure.available) return { status: 'rejected', transactionId: '', revision: this.store.revision, diagnostics: structure.diagnostics };
        }

        return this.commit([planned.command, ...this.derivedNodes(planned.model, pageId)]);
    }

    /** The recorded logical members of a Group's category value. */
    groupMemberIds(id: string): readonly string[] {
        const rec = this.node(id);
        const d = rec ? readBpmnNode(rec) : undefined;

        if (!rec || d?.kind !== 'group') return [];

        return diagramBpmnCategoryValue(this.model, rec.pageId, d.categoryValueId)?.value.memberIds ?? [];
    }

    /** Adds the flow elements fully enclosed by a Group, and the sequence flows between them, to its category value. */
    categorizeEnclosed(id: string): DiagramTransactionResult {
        const model = this.model;
        const group = this.node(id);
        const d = group ? readBpmnNode(group) : undefined;

        if (!group || d?.kind !== 'group') return this.refuse('The node is not a Group.', '/id');

        const found = diagramBpmnCategoryValue(model, group.pageId, d.categoryValueId);

        if (!found) return this.refuse('Bind the Group to a category value first.', '/id');

        const frame = group.bounds;
        const world = (n: DiagramReadonly<DiagramNodeRecord>) => {
            const o = diagramNodeOrigin(model, n.parentId);

            return { x: n.bounds.x + o.x, y: n.bounds.y + o.y, width: n.bounds.width, height: n.bounds.height };
        };
        const inside = new Set<string>();

        for (const n of model.nodes) {
            const nd = n.pageId === group.pageId && n.id !== id ? readBpmnNode(n) : undefined;

            if (!nd || !bpmnCategoryMember(nd.kind)) continue;

            const b = world(n);

            if (b.x >= frame.x && b.y >= frame.y && b.x + b.width <= frame.x + frame.width && b.y + b.height <= frame.y + frame.height) inside.add(n.id);
        }

        const flows = model.connectors
            .filter((c) => c.pageId === group.pageId && bpmnEnvelopeOf(c)?.data['kind'] === 'sequence' && c.source.kind === 'node' && c.target.kind === 'node' && inside.has(c.source.nodeId) && inside.has(c.target.nodeId))
            .map((c) => c.id);
        const members = [...new Set([...found.value.memberIds, ...inside, ...flows])];
        const catalog = diagramBpmnCategoryCatalog(model, group.pageId)!;
        const next = { version: 1 as const, categories: catalog.categories.map((c) => ({ ...c, values: c.values.map((v) => (v.id === found.value.id ? { ...v, memberIds: members } : v)) })) };

        return this.setCategoryCatalog(group.pageId, next as DiagramBpmnCategoryCatalog);
    }

    /** A new Group frame that shares the category value of an existing one. */
    duplicateGroup(id: string, creation: Omit<DiagramSymbolCreation, 'config'>): DiagramTransactionResult {
        const rec = this.node(id);
        const d = rec ? readBpmnNode(rec) : undefined;

        if (!d || d.kind !== 'group') return this.refuse('The node is not a Group.', '/id');

        return this.create({ ...d } as DiagramBpmnNode, creation);
    }

    /** Deletes records with their dependents and removes them from category values and scope-owned definitions in one transaction. */
    deleteCategorized(ids: readonly string[]): DiagramTransactionResult {
        const model = this.model;
        const allowed = this.permission(ids, 'delete');

        if (!allowed.available) return { status: 'rejected', transactionId: '', revision: this.store.revision, diagnostics: allowed.diagnostics };

        const removal = planDiagramRemoval(model, ids);
        const removed = new Set(removal.commands.filter((c) => c.kind === 'remove').map((c) => (c as { id: string }).id));
        const cleanup = bpmnCutUpdates(model, ids)
            .filter((u) => !removed.has(u.id))
            .map((u): DiagramCommand => {
                const page = model.pages.find((p) => p.id === u.id)!;

                return { kind: 'update', collection: 'pages', id: u.id, changes: { extensions: { ...(page.extensions ?? {}), primeuiNotation: u.notation } } as never };
            });

        return this.commit([...removal.commands, ...cleanup]);
    }
}
