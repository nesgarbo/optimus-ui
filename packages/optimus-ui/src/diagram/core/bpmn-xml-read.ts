/**
 * The BPMN 2.0.2 XML reader. It turns a supported standard graph and its diagram interchange (DI) into a detached, validated, frozen native
 * candidate. It never mutates a Store, fetches anything or evaluates an expression.
 *
 * @module diagram/core/bpmn-xml-read
 */
import type {
    DiagramBounds,
    DiagramBpmnCategoryCatalog,
    DiagramBpmnDataCatalog,
    DiagramBpmnFlow,
    DiagramBpmnNode,
    DiagramBpmnXmlIdentity,
    DiagramBpmnXmlReadOptions,
    DiagramBpmnXmlReadResult,
    DiagramConnectorRecord,
    DiagramModel,
    DiagramNodeRecord,
    DiagramPoint,
    DiagramReadonly
} from '@openng/optimus-ui/types/diagram';
import { diagramAttachmentBounds } from './attachment';
import { createDiagramBpmnFlow, createDiagramBpmnNode } from './bpmn-factory';
import { createDiagramBpmnModule } from './bpmn-module';
import { bpmnCategoryCatalogValid, bpmnDataCatalogValid, bpmnEnvelope } from './bpmn-model';
import { inspectDiagramBpmn } from './bpmn-validate';
import { DiagnosticSink, HARD, NS_DC, NS_DD_DI, NS_DI, NS_MODEL, limitOption } from './bpmn-xml-common';
import { ElementReader, type EdgeDraft, type NodeDraft, type PageDraft, type PlaneDraft, type ShapeDraft } from './bpmn-xml-read-elements';
import { XmlError, isNCName, parseXml, type XmlElement } from './bpmn-xml-parser';
import { View, type ReadContext } from './bpmn-xml-view';
import { isValidDiagramId } from './ids';
import { createDiagramStore } from './store';
import { deepFreeze } from './utils';

type Limits = { maxBytes: number; maxDepth: number; maxTokens: number; maxText: number; maxRecords: number; maxDiagnostics: number };

function decode(input: unknown, sink: DiagnosticSink, maxBytes: number): string | undefined {
    if (typeof input === 'string') return input;

    const bytes = input instanceof Uint8Array ? input : input instanceof ArrayBuffer ? new Uint8Array(input) : undefined;

    if (!bytes) {
        sink.error('invalid-input', '', 'The input must be XML text, a Uint8Array or an ArrayBuffer.', undefined, 'incomplete');

        return undefined;
    }

    if (bytes.length > maxBytes) {
        sink.error('xml-limit-bytes', '', 'The document exceeds the byte ceiling.');

        return undefined;
    }

    const encoding = bytes[0] === 0xff && bytes[1] === 0xfe ? 'utf-16le' : bytes[0] === 0xfe && bytes[1] === 0xff ? 'utf-16be' : 'utf-8';

    try {
        return new TextDecoder(encoding, { fatal: true }).decode(bytes);
    } catch {
        sink.error('xml-encoding', '', 'The bytes are not valid text in the detected encoding.');

        return undefined;
    }
}

function limits(options: Record<string, unknown>, sink: DiagnosticSink): Limits | undefined {
    const pick = (name: string, hard: number) => {
        const v = limitOption(options[name], hard, hard);

        if (v === undefined) sink.error('invalid-option', `/options/${name}`, `The option ${name} must be a positive integer.`, undefined, 'incomplete');

        return v ?? hard;
    };
    const out = {
        maxBytes: pick('maxBytes', HARD.bytes),
        maxDepth: pick('maxDepth', HARD.depth),
        maxTokens: pick('maxTokens', HARD.tokens),
        maxText: pick('maxText', HARD.text),
        maxRecords: pick('maxRecords', HARD.records),
        maxDiagnostics: pick('maxDiagnostics', HARD.diagnostics)
    };

    if (options['unsupported'] !== undefined && options['unsupported'] !== 'reject' && options['unsupported'] !== 'omit') sink.error('invalid-option', '/options/unsupported', 'The option unsupported must be reject or omit.', undefined, 'incomplete');

    if (options['extensions'] !== undefined && typeof options['extensions'] !== 'boolean') sink.error('invalid-option', '/options/extensions', 'The option extensions must be a boolean.', undefined, 'incomplete');

    return sink.errors ? undefined : out;
}

/** Collects every XML ID of the model and diagram namespaces; duplicates and non-NCName IDs are errors. */
function collectIds(root: XmlElement, ctx: ReadContext): void {
    const stack = [root];

    while (stack.length) {
        const el = stack.pop()!;

        if (el.ns === NS_MODEL || el.ns === NS_DI) {
            const id = el.attrs.find((a) => a.ns === '' && a.local === 'id')?.value;

            if (id !== undefined) {
                if (!isNCName(id)) ctx.sink.error('invalid-id', `/${el.local}`, 'An id is not a valid XML name.');
                else if (ctx.ids.has(id)) ctx.sink.error('duplicate-id', `/${el.local}`, 'An XML ID is declared twice.');
                else ctx.ids.set(id, el);
            }
        }

        for (let i = el.children.length - 1; i >= 0; i--) stack.push(el.children[i]);
    }
}

const num = (view: View, name: string): number | undefined => {
    const raw = view.attr(name);
    const n = raw === undefined || !/^\s*[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?\s*$/.test(raw) ? NaN : Number(raw);

    if (!Number.isFinite(n) || Math.abs(n) > 1e7) {
        view.ctx.sink.error('invalid-geometry', view.path, `The attribute ${name} is not a finite coordinate.`);

        return undefined;
    }

    return n;
};

class Interchange {
    readonly planes: { plane: PlaneDraft; shapes: NodeDraft[] }[] = [];
    private readonly rootPlanes = new Set<string>();

    constructor(
        private readonly er: ElementReader,
        private readonly ctx: ReadContext
    ) {}

    private shape(view: View, entry: { plane: PlaneDraft; shapes: NodeDraft[] }): void {
        const element = view.ref(view.attr('bpmnElement'), false);
        const expanded = view.bool('isExpanded');

        view.attr('isMarkerVisible');
        view.attr('id');

        const boundsView = view.kidsOf(NS_DC, ['Bounds']);
        const b = boundsView[0];

        for (const l of view.kidsOf(NS_DI, ['BPMNLabel'])) {
            l.kidsOf(NS_DC, ['Bounds']);
            l.attr('labelStyle');
            l.attr('id');
            l.done();
        }

        if (boundsView.length !== 1 || !b) this.ctx.sink.error('missing-bounds', view.path, 'A shape needs exactly one Bounds.');

        const x = b && num(b, 'x');
        const y = b && num(b, 'y');
        const width = b && num(b, 'width');
        const height = b && num(b, 'height');

        b?.done();
        view.done();

        if (element === undefined) {
            this.ctx.sink.error('missing-reference', view.path, 'A shape needs a bpmnElement.');

            return;
        }

        if (x === undefined || y === undefined || width === undefined || height === undefined) return;

        if (width <= 0 || height <= 0) {
            this.ctx.sink.error('invalid-geometry', view.path, 'A shape needs a positive size.');

            return;
        }

        const node = this.er.nodeByXml.get(element);

        if (!node) {
            if (this.er.flowByXml.has(element)) this.ctx.sink.error('di-kind-mismatch', view.path, 'A shape refers to a flow; flows are drawn by edges.');
            else if (this.ctx.ids.has(element)) this.ctx.sink.info('di-omitted', 'loss', view.path, 'A shape of an element that is not part of the native model was omitted.');
            else this.ctx.sink.error('invalid-reference', view.path, 'A shape refers to an unknown element.');

            return;
        }

        if (node.shape) {
            this.ctx.sink.error('alternate-views', view.path, 'One element has one native view; alternate views are not supported.');

            return;
        }

        const shape: ShapeDraft = { bounds: { x, y, width, height }, plane: entry.plane };

        if (expanded !== undefined) shape.expanded = expanded;

        node.shape = shape;
        entry.shapes.push(node);
    }

    private edge(view: View, plane: PlaneDraft): void {
        const element = view.ref(view.attr('bpmnElement'), false);

        view.attr('id');
        view.attr('sourceElement');
        view.attr('targetElement');

        const points: DiagramPoint[] = [];
        const wps = view.kidsOf(NS_DD_DI, ['waypoint']);

        if (wps.length > HARD.waypoints) this.ctx.sink.error('waypoint-limit', view.path, `An edge has at most ${HARD.waypoints} waypoints.`, undefined, 'incomplete');
        else {
            for (const wp of wps) {
                const px = num(wp, 'x');
                const py = num(wp, 'y');

                wp.done();

                if (px !== undefined && py !== undefined) points.push({ x: px, y: py });
            }
        }

        for (const l of view.kidsOf(NS_DI, ['BPMNLabel'])) {
            l.kidsOf(NS_DC, ['Bounds']);
            l.attr('labelStyle');
            l.attr('id');
            l.done();
        }

        view.done();

        if (element === undefined) {
            this.ctx.sink.error('missing-reference', view.path, 'An edge needs a bpmnElement.');

            return;
        }

        const flow = this.er.flowByXml.get(element);

        if (!flow) {
            if (this.er.nodeByXml.has(element)) this.ctx.sink.error('di-kind-mismatch', view.path, 'An edge refers to a node; nodes are drawn by shapes.');
            else if (this.ctx.ids.has(element)) this.ctx.sink.info('di-omitted', 'loss', view.path, 'An edge of an element that is not part of the native model was omitted.');
            else this.ctx.sink.error('invalid-reference', view.path, 'An edge refers to an unknown element.');

            return;
        }

        if (flow.edge) {
            this.ctx.sink.error('alternate-views', view.path, 'One element has one native view; alternate views are not supported.');

            return;
        }

        if (points.length < 2 || points.length !== wps.length) {
            if (points.length === wps.length) this.ctx.sink.error('invalid-geometry', view.path, 'An edge needs at least two waypoints.');

            return;
        }

        flow.edge = { points, plane } as EdgeDraft;
    }

    read(root: View): void {
        for (const d of root.kidsOf(NS_DI, ['BPMNDiagram'])) {
            d.attr('id');
            d.attr('name');
            d.attr('resolution');

            const planes = d.kidsOf(NS_DI, ['BPMNPlane']);

            d.done();

            if (planes.length !== 1) {
                this.ctx.sink.error('invalid-diagram', d.path, 'A diagram has exactly one plane.');
                continue;
            }

            const pv = planes[0];
            const owner = pv.ref(pv.attr('bpmnElement'), false);

            pv.attr('id');

            const local = pv.own('frame') === 'local';
            const sub = owner === undefined ? undefined : this.er.nodeByXml.get(owner);

            if (owner === undefined || (!this.er.pageByXml.has(owner) && sub?.data['kind'] !== 'subprocess')) {
                this.ctx.sink.error('invalid-reference', pv.path, 'A plane draws a process or a subprocess.');
                pv.done();
                continue;
            }

            if (this.er.pageByXml.has(owner)) {
                if (this.rootPlanes.has(owner)) this.ctx.sink.error('alternate-views', pv.path, 'One semantic root has one native view; alternate root views are not supported.');

                this.rootPlanes.add(owner);
            }

            const plane: PlaneDraft = { owner, view: pv, local, offset: { x: 0, y: 0 } };
            const entry = { plane, shapes: [] as NodeDraft[] };

            this.planes.push(entry);

            for (const k of pv.kidsOf(NS_DI, ['BPMNShape', 'BPMNEdge'])) {
                if (k.name === 'BPMNShape') this.shape(k, entry);
                else this.edge(k, plane);
            }

            pv.done();
        }

        // A nested plane without the owned frame hint is rebased: its children keep their offsets from the top-left corner of the content.
        for (const { plane, shapes } of this.planes) {
            if (plane.local || this.er.pageByXml.has(plane.owner)) continue;

            const own = shapes.filter((n) => n.scopeXml === plane.owner && n.shape);

            if (!own.length) continue;

            plane.offset = { x: Math.min(...own.map((n) => n.shape!.bounds.x)) - 24, y: Math.min(...own.map((n) => n.shape!.bounds.y)) - 48 };
            this.ctx.sink.info('plane-rebased', 'approximation', plane.view.path, 'A nested plane was rebased through its subprocess owner.');
        }
    }
}

/** The origin, in the coordinates of `plane`, that the local coordinates of a parent are relative to. */
function origin(parent: NodeDraft | undefined, plane: PlaneDraft, pageXml: string): DiagramPoint | undefined {
    if (!parent) return plane.owner === pageXml ? plane.offset : undefined;

    if (parent.shape?.plane === plane) return { x: parent.shape.bounds.x, y: parent.shape.bounds.y };

    return plane.owner === parent.xmlId ? plane.offset : undefined;
}

/** Marks drafts that cannot be placed. With `omit` they are dropped with a loss notice and everything that depends on them follows. */
function placeable(er: ElementReader, ctx: ReadContext): void {
    const drop = (path: string, what: string) => {
        if (ctx.omit) ctx.sink.warn('missing-di-omitted', 'loss', path, `${what} has no diagram interchange and was omitted.`);
        else ctx.sink.error('missing-di', path, `${what} has no diagram interchange.`, undefined, 'incomplete');
    };

    for (const p of er.pages) {
        for (const n of p.nodes)
            if (!n.shape) {
                n.omitted = true;
                drop(n.view.path, `The ${n.view.name}`);
            }

        for (const f of p.flows)
            if (!f.edge) {
                f.omitted = true;
                drop(f.view.path, `The ${f.view.name}`);
            }
    }

    for (let changed = true; changed;) {
        changed = false;

        for (const p of er.pages) {
            for (const n of p.nodes) {
                const dependent = !n.omitted && (er.nodeByXml.get(n.scopeXml)?.omitted || (n.hostXml !== undefined && er.nodeByXml.get(n.hostXml)?.omitted));

                if (dependent) {
                    n.omitted = true;
                    changed = true;
                    ctx.sink.warn('dependent-omitted', 'loss', n.view.path, 'An element inside an omitted element was omitted.');
                }
            }

            for (const f of p.flows) {
                const ends = [er.nodeByXml.get(f.sourceXml), er.nodeByXml.get(f.targetXml)];

                if (!f.omitted && (ends.some((e) => e?.omitted) || er.nodeByXml.get(f.scopeXml)?.omitted)) {
                    f.omitted = true;
                    changed = true;
                    ctx.sink.warn('dependent-omitted', 'loss', f.view.path, 'A flow of an omitted element was omitted.');
                }
            }
        }
    }
}

function catalogs(er: ElementReader, page: PageDraft, ctx: ReadContext): { data?: DiagramBpmnDataCatalog; categories?: DiagramBpmnCategoryCatalog } {
    const hinted = (h: string | undefined) => h === page.id;
    const stores = [...er.definitions.values()].filter((d) => d.kind === 'store' && (page.stores.has(d.xmlId) || hinted(d.pageHint)));
    const items = new Set<string>(page.items);

    for (const [xml, item] of er.items) if (hinted(item.page)) items.add(xml);

    for (const d of [...stores, ...page.objects]) if (d.itemXml) items.add(d.itemXml);

    const itemList = [...items].map((xml) => er.items.get(xml)).filter((i): i is NonNullable<typeof i> => i !== undefined);
    const known = new Set(itemList.map((i) => i.xmlId));

    for (const d of [...stores, ...page.objects]) {
        if (d.itemXml && !known.has(d.itemXml)) ctx.sink.error('invalid-reference', d.view.path, 'The item subject names no item definition.');
    }

    const definitions: Record<string, unknown>[] = [
        ...page.objects.map((d) => ({
            id: d.id,
            kind: 'object',
            ...(d.name ? { name: d.name } : {}),
            ...(d.itemXml ? { itemDefinitionId: er.items.get(d.itemXml)?.id } : {}),
            processId: page.id,
            scopeId: d.scopeId,
            ...(d.isCollection !== undefined ? { isCollection: d.isCollection } : {})
        })),
        ...stores.map((d) => ({
            id: d.id,
            kind: 'store',
            ...(d.name ? { name: d.name } : {}),
            ...(d.itemXml ? { itemDefinitionId: er.items.get(d.itemXml)?.id } : {}),
            ...(d.capacity !== undefined ? { capacity: d.capacity } : {}),
            ...(d.isUnlimited !== undefined ? { isUnlimited: d.isUnlimited } : {})
        }))
    ];
    const data =
        itemList.length || definitions.length
            ? ({
                  version: 1,
                  items: itemList.map((i) => ({ id: i.id, ...(i.name ? { name: i.name } : {}), ...(i.structure ? { structure: i.structure } : {}), ...(i.isCollection !== undefined ? { isCollection: i.isCollection } : {}) })),
                  definitions
              } as unknown as DiagramBpmnDataCatalog)
            : undefined;

    if (data && !bpmnDataCatalogValid(data)) {
        ctx.sink.error('catalog-invalid', page.view.path, 'The data declarations of this process exceed the catalog limits or are inconsistent.', undefined, 'incomplete');

        return {};
    }

    const members = new Map<string, string[]>();
    const used = new Set<string>();
    const add = (value: string, id: string) => (members.get(value) ?? members.set(value, []).get(value)!).push(id);

    for (const n of page.nodes) {
        if (n.omitted) continue;

        for (const v of n.members) {
            add(v, n.id);
            used.add(v);
        }

        if (n.groupValueXml) used.add(n.groupValueXml);
    }

    for (const f of page.flows) {
        if (f.omitted) continue;

        for (const v of f.members) {
            add(v, f.id);
            used.add(v);
        }
    }

    const categories = er.categories
        .filter((c) => hinted(c.pageHint) || c.values.some((v) => used.has(v.xmlId)))
        .map((c) => ({ id: c.id, ...(c.name ? { name: c.name } : {}), values: c.values.map((v) => ({ id: v.id, ...(v.value ? { value: v.value } : {}), memberIds: [...new Set(members.get(v.xmlId) ?? [])] })) }));

    for (const v of used) if (!er.valueXml.has(v)) ctx.sink.error('invalid-reference', page.view.path, 'An element names an unknown category value.');

    const catalog = categories.length ? ({ version: 1, categories } as DiagramBpmnCategoryCatalog) : undefined;

    if (catalog && !bpmnCategoryCatalogValid(catalog)) {
        ctx.sink.error('catalog-invalid', page.view.path, 'The categories of this process exceed the catalog limits or are inconsistent.', undefined, 'incomplete');

        return {};
    }

    return { ...(data ? { data } : {}), ...(catalog ? { categories: catalog } : {}) };
}

function nodeBounds(er: ElementReader, n: NodeDraft, page: PageDraft, ctx: ReadContext): { bounds: DiagramBounds; attachment?: DiagramNodeRecord['attachment'] } | undefined {
    const shape = n.shape!;
    const own = shape.bounds;

    if (n.hostXml !== undefined) {
        const host = er.nodeByXml.get(n.hostXml);

        if (!host?.shape || host.shape.plane !== shape.plane) {
            ctx.sink.error('di-frame-mismatch', n.view.path, 'A boundary event is drawn in the plane of its host.');

            return undefined;
        }

        const h = host.shape.bounds;
        const cx = own.x + own.width / 2 - h.x;
        const cy = own.y + own.height / 2 - h.y;
        const dist = { top: Math.abs(cy), bottom: Math.abs(cy - h.height), left: Math.abs(cx), right: Math.abs(cx - h.width) };
        const side = (Object.keys(dist) as (keyof typeof dist)[]).reduce((a, b) => (dist[b] < dist[a] ? b : a));
        const offset = Math.min(1, Math.max(0, side === 'top' || side === 'bottom' ? cx / h.width : cy / h.height));
        const attachment = { nodeId: host.id, side, offset };

        return { bounds: diagramAttachmentBounds(h, side, offset, own), attachment };
    }

    const parent = n.scopeXml === page.xmlId ? undefined : er.nodeByXml.get(n.scopeXml);
    const o = origin(parent, shape.plane, page.xmlId);

    if (!o) {
        ctx.sink.error('di-frame-mismatch', n.view.path, 'The element is drawn in a plane that does not belong to its owner.');

        return undefined;
    }

    return { bounds: { x: own.x - o.x, y: own.y - o.y, width: own.width, height: own.height } };
}

function buildNodes(er: ElementReader, page: PageDraft, model: DiagramModel, layerId: string, ctx: ReadContext): void {
    const made = new Map<string, DiagramNodeRecord>();
    const order = [...page.nodes.filter((n) => n.data['kind'] !== 'subprocess'), ...page.nodes.filter((n) => n.data['kind'] === 'subprocess')];

    for (const n of order) {
        if (n.omitted) continue;

        if (n.data['kind'] === 'subprocess') n.data['collapsed'] = n.shape!.expanded === false;

        const placed = nodeBounds(er, n, page, ctx);

        if (!placed) continue;

        const parent = n.hostXml === undefined && n.scopeXml !== page.xmlId && n.data['kind'] !== 'group' ? er.nodeByXml.get(n.scopeXml) : undefined;
        const name = n.name;
        const rec = createDiagramBpmnNode(n.data as unknown as DiagramBpmnNode, { id: n.id, pageId: page.id, layerId, bounds: placed.bounds, ...(parent ? { parentId: parent.id } : {}) }, name, model);

        if (placed.attachment) {
            rec.bounds = placed.bounds;
            rec.attachment = placed.attachment;
        }

        made.set(n.id, rec);
        model.nodes.push(rec);
    }

    const rank = new Map(page.nodes.map((n, i) => [n.id, i]));
    const ours = model.nodes.filter((n) => n.pageId === page.id).sort((a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0));

    model.nodes = [...model.nodes.filter((n) => n.pageId !== page.id), ...ours];
}

const aligned = (pts: readonly DiagramPoint[]): boolean => pts.every((p, i) => i === 0 || Math.abs(p.x - pts[i - 1].x) < 1e-6 || Math.abs(p.y - pts[i - 1].y) < 1e-6);

function buildFlows(er: ElementReader, page: PageDraft, model: DiagramModel, ctx: ReadContext): void {
    for (const f of page.flows) {
        if (f.omitted) continue;

        f.source = er.nodeByXml.get(f.sourceXml);
        f.target = er.nodeByXml.get(f.targetXml);

        if (!f.source || !f.target) {
            ctx.sink.error('invalid-reference', f.view.path, `The ${f.view.name} names an unknown source or target.`);
            continue;
        }

        if (f.source.omitted || f.target.omitted) continue;

        const parent = f.scopeXml === page.xmlId ? undefined : er.nodeByXml.get(f.scopeXml);
        const o = origin(parent, f.edge!.plane, page.xmlId);

        if (!o) {
            ctx.sink.error('di-frame-mismatch', f.view.path, 'The edge is drawn in a plane that does not belong to its owner.');
            continue;
        }

        const rec = createDiagramBpmnFlow(model as DiagramReadonly<DiagramModel>, f.id, f.source.id, f.target.id, f.data as unknown as DiagramBpmnFlow) as DiagramConnectorRecord;
        const pts = f.edge!.points;
        const interior = pts.slice(1, -1).map((p) => ({ x: p.x - o.x, y: p.y - o.y }));

        rec.waypoints = interior;
        rec.type = aligned(pts) ? 'orthogonal' : interior.length ? 'polyline' : 'straight';

        if (f.name) rec.labels = [{ id: `${f.id}:label`, text: f.name, position: { x: 0, y: 0 }, path: { fraction: 0.5, offset: -10 } }];

        model.connectors.push(rec);
    }
}

/**
 * Reads BPMN 2.0.2 XML text (or UTF-8/UTF-16 bytes) into a detached, frozen model with one page per process. Unsupported content is rejected, or
 * omitted with loss diagnostics when `unsupported` is `'omit'`; broken references and invalid ownership always reject.
 */
export function readDiagramBpmnXml(input: unknown, options?: DiagramBpmnXmlReadOptions): DiagramBpmnXmlReadResult {
    const raw = (options && typeof options === 'object' ? options : {}) as Record<string, unknown>;
    const early = new DiagnosticSink(HARD.diagnostics);
    const cfg = limits(raw, early);

    if (!cfg) return { ok: false, diagnostics: early.failure() };

    const sink = new DiagnosticSink(cfg.maxDiagnostics);
    const fail = (): DiagramBpmnXmlReadResult => ({ ok: false, diagnostics: sink.failure() });
    const text = decode(input, sink, cfg.maxBytes);

    if (text === undefined) return fail();

    let doc;

    try {
        doc = parseXml(text, cfg);
    } catch (e) {
        if (!(e instanceof XmlError)) throw e;

        sink.error(`xml-${e.code}`, '', e.message);

        return fail();
    }

    const root = doc.root;

    if (root.ns !== NS_MODEL || root.local !== 'definitions') {
        sink.error('not-bpmn', '/', 'The root element must be bpmn:definitions in the BPMN 2.0 model namespace.');

        return fail();
    }

    const extensions = raw['extensions'] !== false;
    const ctx: ReadContext = { sink, omit: raw['unsupported'] === 'omit', extensions, targetNamespace: root.attrs.find((a) => a.ns === '' && a.local === 'targetNamespace')?.value ?? '', ids: new Map() };

    collectIds(root, ctx);

    if (doc.processingInstructions) sink.info('processing-instruction-omitted', 'loss', '/', 'Processing instructions are inert and were omitted.');

    const rootView = new View(root, ctx);
    const hint = rootView.own('id');
    const rootId = rootView.attr('id');
    const modelId = hint !== undefined && isValidDiagramId(hint) ? hint : rootId !== undefined && isValidDiagramId(rootId) ? rootId : 'bpmn-document';

    for (const a of ['targetNamespace', 'name', 'exporter', 'exporterVersion', 'expressionLanguage', 'typeLanguage']) rootView.attr(a);

    const er = new ElementReader(ctx, cfg.maxRecords, modelId);

    er.readRoot(rootView);
    er.finish();

    if (er.pages.length > HARD.pages) sink.error('page-limit', '/', `A document has at most ${HARD.pages} processes.`, undefined, 'incomplete');

    if (!er.pages.length && !sink.errors) sink.error('no-process', '/', 'The document has no process.', undefined, 'incomplete');

    new Interchange(er, ctx).read(rootView);
    rootView.done();

    if (sink.errors || sink.saturated) return fail();

    placeable(er, ctx);

    if (sink.errors || sink.saturated) return fail();

    const model: DiagramModel = { schemaVersion: 1, id: modelId, pages: [], layers: [], nodes: [], connectors: [] };
    const catalog = new Map(er.pages.map((p) => [p.id, catalogs(er, p, ctx)]));

    if (sink.errors) return fail();

    for (const p of er.pages) {
        const c = catalog.get(p.id) ?? {};

        model.pages.push({ id: p.id, name: p.name, extensions: { primeuiNotation: bpmnEnvelope({ kind: 'process', ...(c.data ? { dataCatalog: c.data } : {}), ...(c.categories ? { categoryCatalog: c.categories } : {}) }) } as never });
    }

    const layers = new Map<string, string>();

    for (const p of er.pages) {
        const layerId = er.natives.take('main', undefined, p.view.path, 'main');

        layers.set(p.id, layerId);
        model.layers.push({ id: layerId, pageId: p.id, name: p.layer ?? 'Main' });
    }

    for (const p of er.pages) buildNodes(er, p, model, layers.get(p.id)!, ctx);

    for (const p of er.pages) buildFlows(er, p, model, ctx);

    // A flow that is the default of a node must survive; otherwise the notice is the validator's.
    if (sink.errors || sink.saturated) return fail();

    const analysis = inspectDiagramBpmn(model as DiagramReadonly<DiagramModel>);

    for (const e of analysis.errors) sink.error('bpmn-invalid', e.path, e.message, undefined, 'incomplete');

    if (!sink.errors) {
        const store = createDiagramStore(model, { notationModules: [createDiagramBpmnModule()] });

        if (store.ok === false) for (const d of store.diagnostics) sink.error(`model-${d.code}`, d.path, d.message, undefined, 'incomplete');
        else store.value.dispose();
    }

    for (const w of analysis.warnings) sink.warn(`bpmn-${w.code}`, 'incomplete', `/${w.id}`, w.message, w.id);

    if (sink.errors || sink.saturated) return fail();

    const identities: DiagramBpmnXmlIdentity[] = [];

    for (const p of er.pages) {
        identities.push({ domain: 'process', pageId: p.id, ownerId: '', nativeId: p.id, xmlId: p.xmlId });

        for (const n of p.nodes) if (!n.omitted) identities.push({ domain: 'node', pageId: p.id, ownerId: '', nativeId: n.id, xmlId: n.xmlId });

        for (const f of p.flows) if (!f.omitted) identities.push({ domain: 'flow', pageId: p.id, ownerId: '', nativeId: f.id, xmlId: f.xmlId });
    }

    return { ok: true, model: deepFreeze(model) as DiagramReadonly<DiagramModel>, identities, diagnostics: sink.list };
}
