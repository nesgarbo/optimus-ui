import type {
    DiagramClipboardCapture,
    DiagramClipboardController,
    DiagramClipboardFragment,
    DiagramClipboardLimits,
    DiagramClipboardOptions,
    DiagramClipboardState,
    DiagramClipboardTransport,
    DiagramCommand,
    DiagramConnectorRecord,
    DiagramDataRequestContext,
    DiagramEditAvailability,
    DiagramEditResult,
    DiagramJsonValue,
    DiagramModel,
    DiagramNodeRecord,
    DiagramNotationEnvelope,
    DiagramNotationModule,
    DiagramPasteOptions,
    DiagramPastePlan,
    DiagramPasteTarget,
    DiagramPoint,
    DiagramReadonly,
    DiagramResult,
    DiagramStoreDiagnostic
} from '@openng/optimus-ui/types/diagram';
import { createDiagramAbortController } from './abort';
import { createDiagramId } from './ids';
import { normalizeDiagramModel } from './model';
import { diagramNodeOrigin, planDiagramRemoval } from './references';
import { cloneJson, deepFreeze, isPlainObject } from './utils';

/** The ceilings of one clipboard fragment, on top of the native depth and value limits of the model. */
export const DIAGRAM_CLIPBOARD_LIMITS: DiagramClipboardLimits = Object.freeze({ textLength: 8000000, nodes: 1000, connectors: 4000 });

const DEFAULT_OFFSET: DiagramPoint = { x: 24, y: 24 };
const FORMAT = 'primeui.diagram.fragment';

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

function diag(code: DiagramStoreDiagnostic['code'], path: string, message: string): DiagramStoreDiagnostic {
    return { code, path, message };
}

function envelopeOf(record: { extensions?: unknown }): DiagramNotationEnvelope | undefined {
    const extensions = record.extensions as Record<string, unknown> | undefined;
    const value = extensions?.['primeuiNotation'];

    return isPlainObject(value) && typeof value['module'] === 'string' ? (value as unknown as DiagramNotationEnvelope) : undefined;
}

function withExtension<T extends { extensions?: unknown }>(record: T, key: string, value: unknown | undefined): void {
    const extensions: Record<string, unknown> = { ...((record.extensions as Record<string, unknown> | undefined) ?? {}) };

    if (value === undefined) delete extensions[key];
    else extensions[key] = value;

    if (Object.keys(extensions).length) (record as { extensions?: unknown }).extensions = extensions;
    else delete (record as { extensions?: unknown }).extensions;
}

function shiftPoint(p: DiagramPoint, by: DiagramPoint): DiagramPoint {
    return { x: p.x + by.x, y: p.y + by.y };
}

/** Moves every position of a connector, which is expressed in its coordinate space, by a vector. Path-placed labels hold a vector, not a position. */
function shiftConnector(c: Mutable<DiagramConnectorRecord>, by: DiagramPoint): void {
    c.waypoints = c.waypoints.map((p) => shiftPoint(p, by));

    if (c.controls) c.controls = { control1: shiftPoint(c.controls.control1, by), control2: shiftPoint(c.controls.control2, by) };

    for (const end of ['source', 'target'] as const) {
        const e = c[end];

        if (e.kind === 'point') c[end] = { kind: 'point', point: shiftPoint(e.point, by) };
    }

    c.labels = c.labels.map((l) => (l.path ? l : { ...l, position: shiftPoint(l.position, by) }));
}

/** The page-world position an endpoint resolves to without any geometry engine: the port's place when it has one, else the node's center. */
function endpointWorldPoint(model: DiagramReadonly<DiagramModel>, node: DiagramReadonly<DiagramNodeRecord>, portId: string | undefined): DiagramPoint {
    const origin = diagramNodeOrigin(model, node.id);
    const port = portId === undefined ? undefined : node.ports.find((p) => p.id === portId);

    if (!port) return { x: origin.x + node.bounds.width / 2, y: origin.y + node.bounds.height / 2 };

    if (port.mode === 'dynamic') return { x: origin.x + port.position.x * node.bounds.width, y: origin.y + port.position.y * node.bounds.height };

    return { x: origin.x + port.position.x, y: origin.y + port.position.y };
}

/**
 * Captures a self-contained fragment of `ids` (nodes and connectors): the nodes with their descendants, the connectors they own, the connectors
 * whose two ends are both copied and the connectors selected on their own. An end outside the copied graph becomes a free point, and a root that
 * had a parent outside it is stored in page-world coordinates, so the fragment has no reference to what was left behind.
 */
export function captureDiagramClipboard(model: DiagramReadonly<DiagramModel>, ids: readonly string[], options: { notationModules?: readonly DiagramNotationModule[] } = {}): DiagramClipboardCapture {
    const nodesById = new Map(model.nodes.map((n) => [n.id, n]));
    const connectorsById = new Map(model.connectors.map((c) => [c.id, c]));
    const selected: string[] = [];
    const nodeSet = new Set<string>();
    const connectorSet = new Set<string>();

    for (let i = 0; i < ids.length; i++) {
        const id = ids[i];

        if (selected.includes(id)) continue;

        if (nodesById.has(id)) nodeSet.add(id);
        else if (connectorsById.has(id)) connectorSet.add(id);
        else return { ok: false, diagnostics: [diag('invalid-reference', `/ids/${i}`, 'The ID is not a node or a connector.')] };

        selected.push(id);
    }

    if (!selected.length) return { ok: false, diagnostics: [diag('invalid-command', '/ids', 'Select at least one node or connector.')] };

    // Descendants follow their parent into the fragment, however deep.
    for (let grew = true; grew;) {
        grew = false;

        for (const node of model.nodes) {
            if (!nodeSet.has(node.id) && node.parentId !== undefined && nodeSet.has(node.parentId)) {
                nodeSet.add(node.id);
                grew = true;
            }
        }
    }

    for (const c of model.connectors) {
        if (connectorSet.has(c.id)) continue;

        const inside = (end: typeof c.source) => end.kind === 'node' && nodeSet.has(end.nodeId);

        if ((c.parentId !== undefined && nodeSet.has(c.parentId)) || (inside(c.source) && inside(c.target))) connectorSet.add(c.id);
    }

    if (nodeSet.size > DIAGRAM_CLIPBOARD_LIMITS.nodes || connectorSet.size > DIAGRAM_CLIPBOARD_LIMITS.connectors) {
        return { ok: false, diagnostics: [diag('resource-limit', '/ids', 'The selection is too large to copy.')] };
    }

    const registered = new Set((options.notationModules ?? []).map((m) => m.id));
    const markOpaque = (record: { extensions?: unknown }) => {
        const envelope = envelopeOf(record);

        if (envelope && !registered.has(envelope.module) && !envelope.unresolved) withExtension(record, 'primeuiNotation', { ...envelope, unresolved: true });
    };
    const pageIds = new Set<string>();
    const layerIds = new Set<string>();
    const nodes: DiagramNodeRecord[] = [];
    const connectors: DiagramConnectorRecord[] = [];

    for (const source of model.nodes) {
        if (!nodeSet.has(source.id)) continue;

        const node = cloneJson(source) as Mutable<DiagramNodeRecord>;

        pageIds.add(node.pageId);
        layerIds.add(node.layerId);

        if (node.parentId !== undefined && !nodeSet.has(node.parentId)) {
            const origin = diagramNodeOrigin(model, node.parentId);

            node.bounds = { ...node.bounds, x: node.bounds.x + origin.x, y: node.bounds.y + origin.y };
            delete node.parentId;
        }

        if (node.attachment && !nodeSet.has(node.attachment.nodeId)) delete node.attachment;

        if (node.link) {
            const target = node.link.nodeId === undefined ? undefined : nodesById.get(node.link.nodeId);
            const internal = node.link.nodeId !== undefined && nodeSet.has(node.link.nodeId) && target?.pageId === node.link.pageId;

            if (!internal) {
                withExtension(node, 'primeuiClipboard', { ...((node.extensions?.['primeuiClipboard'] as object | undefined) ?? {}), link: cloneJson(node.link) });
                delete node.link;
            }
        }

        markOpaque(node);
        nodes.push(node);
    }

    for (const source of model.connectors) {
        if (!connectorSet.has(source.id)) continue;

        const c = cloneJson(source) as Mutable<DiagramConnectorRecord>;
        const parentInside = c.parentId !== undefined && nodeSet.has(c.parentId);
        // Free points of a connector inside the fragment live in its parent's space; elsewhere they are page-world.
        const spaceOrigin = parentInside ? diagramNodeOrigin(model, c.parentId) : { x: 0, y: 0 };

        pageIds.add(c.pageId);
        layerIds.add(c.layerId);

        for (const end of ['source', 'target'] as const) {
            const e = c[end];

            if (e.kind !== 'node' || nodeSet.has(e.nodeId)) continue;

            const world = endpointWorldPoint(model, nodesById.get(e.nodeId)!, e.portId);

            c[end] = { kind: 'point', point: { x: world.x - spaceOrigin.x, y: world.y - spaceOrigin.y } };
        }

        if (c.parentId !== undefined && !parentInside) {
            shiftConnector(c, diagramNodeOrigin(model, c.parentId));
            delete c.parentId;
        }

        markOpaque(c);
        connectors.push(c);
    }

    const document = normalizeDiagramModel({
        schemaVersion: 1,
        id: model.id,
        pages: model.pages.filter((p) => pageIds.has(p.id)),
        layers: model.layers.filter((l) => layerIds.has(l.id)),
        nodes,
        connectors
    });

    if (document.ok === false) return { ok: false, diagnostics: document.diagnostics.map((d) => diag(d.code, `/document${d.path}`, d.message)) };

    const fragment: DiagramClipboardFragment = { format: FORMAT, version: 1, document: document.value, selectedIds: selected };
    const text = JSON.stringify(fragment);

    if (text.length > DIAGRAM_CLIPBOARD_LIMITS.textLength) return { ok: false, diagnostics: [diag('resource-limit', '', 'The fragment is too large.')] };

    return { ok: true, fragment: deepFreeze(fragment), text, diagnostics: [] };
}

/** Parses and validates clipboard text without any effect on a model. Nothing in a fragment is executed. */
export function parseDiagramClipboard(text: string): DiagramResult<DiagramClipboardFragment> {
    const fail = (code: 'invalid-json' | 'invalid-schema' | 'unsupported-version' | 'resource-limit', path: string, message: string): DiagramResult<DiagramClipboardFragment> => ({ ok: false, diagnostics: [{ code, path, message }] });

    if (typeof text !== 'string') return fail('invalid-json', '', 'The clipboard content must be text.');

    if (text.length > DIAGRAM_CLIPBOARD_LIMITS.textLength) return fail('resource-limit', '', 'The clipboard text is too large.');

    let parsed: unknown;

    try {
        parsed = JSON.parse(text);
    } catch {
        return fail('invalid-json', '', 'The clipboard text is not valid JSON.');
    }

    if (!isPlainObject(parsed) || parsed['format'] !== FORMAT) return fail('invalid-schema', '/format', 'The text is not a diagram fragment.');

    if (parsed['version'] !== 1) return fail('unsupported-version', '/version', 'Only fragment version 1 is supported.');

    if (!Array.isArray(parsed['selectedIds']) || parsed['selectedIds'].some((id) => typeof id !== 'string')) return fail('invalid-schema', '/selectedIds', 'Must be an array of IDs.');

    const document = normalizeDiagramModel(parsed['document']);

    if (document.ok === false) return { ok: false, diagnostics: document.diagnostics.map((d) => ({ ...d, path: `/document${d.path}` })) };

    if (document.value.nodes.length > DIAGRAM_CLIPBOARD_LIMITS.nodes || document.value.connectors.length > DIAGRAM_CLIPBOARD_LIMITS.connectors) return fail('resource-limit', '/document', 'The fragment has too many records.');

    const known = new Set([...document.value.nodes.map((n) => n.id), ...document.value.connectors.map((c) => c.id)]);

    if ((parsed['selectedIds'] as string[]).some((id) => !known.has(id))) return fail('invalid-schema', '/selectedIds', 'Every selected ID must be a node or connector of the fragment.');

    return { ok: true, value: { format: FORMAT, version: 1, document: document.value, selectedIds: [...(parsed['selectedIds'] as string[])] } };
}

function allIds(model: DiagramReadonly<DiagramModel>): Set<string> {
    const used = new Set<string>();

    for (const p of model.pages) used.add(p.id);
    for (const l of model.layers) used.add(l.id);

    for (const n of model.nodes) {
        used.add(n.id);
        n.ports.forEach((p) => used.add(p.id));
        n.labels.forEach((l) => used.add(l.id));
        n.compartments?.forEach((c) => {
            used.add(c.id);
            c.rows.forEach((r) => used.add(r.id));
        });
    }

    for (const c of model.connectors) {
        used.add(c.id);
        c.labels.forEach((l) => used.add(l.id));
    }

    return used;
}

function checkTarget(model: DiagramReadonly<DiagramModel>, target: DiagramPasteTarget, path: string): DiagramStoreDiagnostic[] {
    const out: DiagramStoreDiagnostic[] = [];
    const layer = model.layers.find((l) => l.id === target.layerId);

    if (!model.pages.some((p) => p.id === target.pageId)) out.push(diag('invalid-reference', `${path}/pageId`, 'The destination page does not exist.'));

    if (!layer) out.push(diag('invalid-reference', `${path}/layerId`, 'The destination layer does not exist.'));
    else if (layer.pageId !== target.pageId) out.push(diag('invalid-reference', `${path}/layerId`, 'The destination layer belongs to another page.'));

    if (target.parentId !== undefined) {
        const parent = model.nodes.find((n) => n.id === target.parentId);

        if (!parent) out.push(diag('invalid-reference', `${path}/parentId`, 'The destination container does not exist.'));
        else if (parent.pageId !== target.pageId) out.push(diag('invalid-reference', `${path}/parentId`, 'The destination container is on another page.'));
        else if (parent.frame) out.push(diag('invalid-reference', `${path}/parentId`, 'A frame cannot contain nodes.'));
    }

    const offset = target.offset;

    if (offset !== undefined && !(Number.isFinite(offset.x) && Number.isFinite(offset.y))) out.push(diag('invalid-geometry', `${path}/offset`, 'The offset must be finite.'));

    return out;
}

/**
 * Plans a paste as one batch of `add` commands. Every node, connector, port and label gets a fresh ID, and parent, endpoint, port, attachment and
 * link references are remapped together. Nothing is written: hand `commands` to the store, whose atomic transaction guarantees that a rejected
 * paste leaves no partial graph.
 */
export function planDiagramPaste(model: DiagramReadonly<DiagramModel>, input: string | DiagramReadonly<DiagramClipboardFragment>, target: DiagramPasteTarget, options: DiagramPasteOptions = {}): DiagramPastePlan {
    let fragment: DiagramReadonly<DiagramClipboardFragment>;

    if (typeof input === 'string') {
        const parsed = parseDiagramClipboard(input);

        if (parsed.ok === false) return { ok: false, diagnostics: parsed.diagnostics.map((d) => diag(d.code, d.path, d.message)) };

        fragment = parsed.value;
    } else {
        // An object may come from anywhere, so it is validated like text.
        const reparsed = parseDiagramClipboard(JSON.stringify(input));

        if (reparsed.ok === false) return { ok: false, diagnostics: reparsed.diagnostics.map((d) => diag(d.code, d.path, d.message)) };

        fragment = reparsed.value;
    }

    const document = fragment.document;
    const diagnostics = checkTarget(model, target, '/target');
    const dangling = options.dangling ?? 'reject';
    const modules = new Map((options.notationModules ?? []).map((m) => [m.id, m]));

    if (options.rootTargets) {
        let n = 0;

        for (const own of options.rootTargets.values()) diagnostics.push(...checkTarget(model, own, `/rootTargets/${n++}`));
    }

    if (diagnostics.length) return { ok: false, diagnostics };

    const connectors = document.connectors;
    const kept: DiagramReadonly<DiagramConnectorRecord>[] = [];

    for (let i = 0; i < connectors.length; i++) {
        const c = connectors[i];
        const free = c.source.kind === 'point' || c.target.kind === 'point';

        if (!free || dangling === 'allow') kept.push(c);
        else if (dangling === 'reject') return { ok: false, diagnostics: [diag('invalid-reference', `/document/connectors/${document.connectors.indexOf(c)}`, 'The connector has a free end and dangling connectors are not allowed.')] };
    }

    // IDs are allocated after the dangling cut, so dropped connectors leave no gaps.
    const used = allIds(model);
    const idMap = new Map<string, string>();
    const allocate = (old: string) => {
        const fresh = createDiagramId(old, used);

        used.add(fresh);
        idMap.set(old, fresh);

        return fresh;
    };

    for (const n of document.nodes) {
        allocate(n.id);
        n.ports.forEach((p) => allocate(p.id));
        n.labels.forEach((l) => allocate(l.id));
        n.compartments?.forEach((c) => {
            allocate(c.id);
            c.rows.forEach((r) => allocate(r.id));
        });
    }

    for (const c of kept) {
        allocate(c.id);
        c.labels.forEach((l) => allocate(l.id));
    }

    const rootNodes = document.nodes.filter((n) => n.parentId === undefined);
    const rootConnectors = kept.filter((c) => c.parentId === undefined);
    const nodesById = new Map(document.nodes.map((n) => [n.id, n]));
    const targetOf = (sourceId: string): DiagramPasteTarget => options.rootTargets?.get(sourceId) ?? target;
    // A descendant lands where its root lands, so a duplicate keeps each tree on its own layer.
    const ownerOf = (parentId: string | undefined, fallback: DiagramPasteTarget): DiagramPasteTarget => {
        let current = parentId;

        for (let guard = 0; current !== undefined && guard <= nodesById.size; guard++) {
            const node = nodesById.get(current);

            if (!node) break;

            if (node.parentId === undefined) return targetOf(node.id);

            current = node.parentId;
        }

        return fallback;
    };
    const offsetOf = (t: DiagramPasteTarget) => t.offset ?? DEFAULT_OFFSET;
    const destinations: (readonly [string, DiagramReadonly<DiagramPasteTarget>])[] = [...rootNodes, ...rootConnectors].map((r) => [idMap.get(r.id)!, targetOf(r.id)] as const);
    const preparations = new Map<string, DiagramJsonValue | undefined>();
    const labelTexts = new Map<string, string>();
    const commands: DiagramCommand[] = [];
    const frozenTarget = deepFreeze({ ...target });
    const ids = [...idMap];

    for (const module of modules.values()) {
        if (!module.preparePaste) continue;

        let prepared;

        try {
            prepared = module.preparePaste({ source: document, model, ids, target: frozenTarget, destinations });
        } catch (error) {
            return { ok: false, diagnostics: [diag('notation-error', '', error instanceof Error && error.message ? error.message : `The notation module "${module.id}" failed to prepare the paste.`)] };
        }

        if (prepared.data !== undefined) preparations.set(module.id, prepared.data);

        for (const lt of prepared.labelTexts ?? []) labelTexts.set(lt.id, lt.text);

        if (prepared.page) {
            const page = model.pages.find((p) => p.id === prepared.page!.id);

            if (!page) return { ok: false, diagnostics: [diag('invalid-reference', '/preparation/page', 'The notation module named a page that does not exist.')] };

            commands.push({ kind: 'update', collection: 'pages', id: page.id, changes: { extensions: { ...(cloneJson(page.extensions) ?? {}), primeuiNotation: cloneJson(prepared.page.notation) as unknown as DiagramJsonValue } } });
        }
    }

    const remapEnvelope = (record: Mutable<DiagramNodeRecord> | Mutable<DiagramConnectorRecord>, collection: 'nodes' | 'connectors', sourceId: string, own: DiagramPasteTarget) => {
        const envelope = envelopeOf(record);

        if (!envelope) return;

        const module = modules.get(envelope.module);

        if (!module) {
            withExtension(record, 'primeuiNotation', { ...envelope, unresolved: true });

            return;
        }

        if (!module.remap) return;

        let next: DiagramNotationEnvelope;

        try {
            next = module.remap(envelope, { preparation: preparations.get(module.id), ids: idMap, target: deepFreeze({ ...own }), collection, sourceId, model });
        } catch {
            diagnostics.push(diag('notation-error', '', `The notation module "${module.id}" failed to remap a record.`));

            return;
        }

        withExtension(record, 'primeuiNotation', cloneJson(next));
    };

    // Active binding identity is provenance in a copy: pasting must never claim an existing business record.
    const demoteBinding = (record: Mutable<DiagramNodeRecord> | Mutable<DiagramConnectorRecord>) => {
        const binding = (record.extensions as Record<string, unknown> | undefined)?.['primeuiData'];

        if (binding === undefined) return;

        const clipboard = (record.extensions as Record<string, unknown>)['primeuiClipboard'];

        withExtension(record, 'primeuiData', undefined);
        withExtension(record, 'primeuiClipboard', { ...(isPlainObject(clipboard) ? clipboard : {}), binding });
    };

    const remapLabels = <L extends { id: string; text: string }>(labels: readonly L[]): L[] => labels.map((l) => ({ ...cloneJson(l), id: idMap.get(l.id)!, text: labelTexts.get(idMap.get(l.id)!) ?? l.text }));

    for (const source of document.nodes) {
        const node = cloneJson(source) as Mutable<DiagramNodeRecord>;
        const root = node.parentId === undefined;
        const own = root ? targetOf(source.id) : ownerOf(source.parentId, target);

        node.id = idMap.get(source.id)!;
        node.pageId = own.pageId;
        node.layerId = own.layerId;
        node.ports = node.ports.map((p) => ({ ...p, id: idMap.get(p.id)! }));
        node.labels = remapLabels(node.labels);

        if (node.compartments) {
            const mapped = (value: string | undefined) => (value === undefined ? undefined : (idMap.get(value) ?? value));

            node.compartments = node.compartments.map((c) => ({
                ...c,
                id: idMap.get(c.id)!,
                rows: c.rows.map((r) => ({ ...r, id: idMap.get(r.id)!, ...(r.leftPortId !== undefined ? { leftPortId: mapped(r.leftPortId)! } : {}), ...(r.rightPortId !== undefined ? { rightPortId: mapped(r.rightPortId)! } : {}) }))
            }));
        }

        if (root) {
            const offset = offsetOf(own);
            const parentOrigin = diagramNodeOrigin(model, own.parentId);

            node.bounds = { ...node.bounds, x: node.bounds.x + offset.x - parentOrigin.x, y: node.bounds.y + offset.y - parentOrigin.y };

            if (own.parentId !== undefined) node.parentId = own.parentId;
        } else {
            node.parentId = idMap.get(node.parentId!)!;
        }

        if (node.attachment) node.attachment = { ...node.attachment, nodeId: idMap.get(node.attachment.nodeId) ?? node.attachment.nodeId };

        if (node.link) {
            const mapped = node.link.nodeId === undefined ? undefined : idMap.get(node.link.nodeId);

            if (mapped !== undefined) node.link = { pageId: own.pageId, nodeId: mapped };
            else {
                withExtension(node, 'primeuiClipboard', { ...((node.extensions?.['primeuiClipboard'] as object | undefined) ?? {}), link: cloneJson(node.link) });
                delete node.link;
            }
        }

        demoteBinding(node);
        remapEnvelope(node, 'nodes', source.id, own);
        commands.push({ kind: 'add', collection: 'nodes', record: node });
    }

    for (const source of kept) {
        const c = cloneJson(source) as Mutable<DiagramConnectorRecord>;
        const root = c.parentId === undefined;
        const own = root ? targetOf(source.id) : ownerOf(source.parentId, target);

        c.id = idMap.get(source.id)!;
        c.pageId = own.pageId;
        c.layerId = own.layerId;
        c.labels = remapLabels(c.labels);

        for (const end of ['source', 'target'] as const) {
            const e = c[end];

            if (e.kind === 'node') c[end] = { kind: 'node', nodeId: idMap.get(e.nodeId)!, ...(e.portId !== undefined ? { portId: idMap.get(e.portId)! } : {}) };
        }

        if (root) {
            const offset = offsetOf(own);
            const parentOrigin = diagramNodeOrigin(model, own.parentId);

            shiftConnector(c, { x: offset.x - parentOrigin.x, y: offset.y - parentOrigin.y });

            if (own.parentId !== undefined) c.parentId = own.parentId;
        } else {
            c.parentId = idMap.get(c.parentId!)!;
        }

        demoteBinding(c);
        remapEnvelope(c, 'connectors', source.id, own);
        commands.push({ kind: 'add', collection: 'connectors', record: c });
    }

    if (diagnostics.length) return { ok: false, diagnostics };

    return {
        ok: true,
        commands,
        createdIds: [...document.nodes.map((n) => idMap.get(n.id)!), ...kept.map((c) => idMap.get(c.id)!)],
        // What the user had selected, minus dropped connectors: descendants and internal connectors come along without being selected.
        selectedIds: fragment.selectedIds.filter((id) => idMap.has(id)).map((id) => idMap.get(id)!),
        idMap,
        diagnostics: []
    };
}

/**
 * Plans a local copy of `ids`: capture and paste in one step, with each root keeping its source parent and layer and moving by `offset`
 * (default 24, 24). The system clipboard is never touched.
 */
export function planDiagramDuplicate(
    model: DiagramReadonly<DiagramModel>,
    ids: readonly string[],
    options: { offset?: DiagramPoint; dangling?: DiagramPasteOptions['dangling']; notationModules?: readonly DiagramNotationModule[] } = {}
): DiagramPastePlan {
    const captured = captureDiagramClipboard(model, ids, { notationModules: options.notationModules });

    if (captured.ok === false) return captured;

    const rootTargets = new Map<string, DiagramPasteTarget>();

    for (const id of captured.fragment.selectedIds) {
        const record = model.nodes.find((n) => n.id === id) ?? model.connectors.find((c) => c.id === id);

        if (record) rootTargets.set(id, { pageId: record.pageId, layerId: record.layerId, parentId: record.parentId, offset: options.offset });
    }

    // Roots that were pulled in without being selected cannot occur: only selected records can lack a parent inside the fragment.
    const first = rootTargets.values().next().value as DiagramPasteTarget;

    return planDiagramPaste(model, captured.fragment, first, { dangling: options.dangling, notationModules: options.notationModules, rootTargets });
}

/**
 * A framework-free clipboard controller over a store. The transport is abstract and has no fallback: without one, copy, cut and paste report a
 * diagnostic instead of pretending to have written anywhere. Duplicate is a local operation and needs no transport.
 */
export function createDiagramClipboardController(options: DiagramClipboardOptions): DiagramClipboardController {
    const store = options.store;
    const listeners = new Set<(state: DiagramReadonly<DiagramClipboardState>) => void>();
    let transport = options.transport;
    let state: DiagramClipboardState = deepFreeze({ status: 'idle', diagnostics: [] });
    let token = 0;
    let abort: ReturnType<typeof createDiagramAbortController> | undefined;
    let counter = 0;
    let disposed = false;
    const requestId = () => (options.createRequestId ? options.createRequestId() : `clipboard-${++counter}`);
    const origin = options.origin ?? { kind: 'user' as const };
    const selection = () => options.getSelection?.() ?? [];
    const danglingNow = () => options.getDangling?.() ?? options.dangling;

    const set = (next: DiagramClipboardState) => {
        if (disposed) return;

        state = deepFreeze(next);

        for (const listener of [...listeners]) {
            try {
                listener(state);
            } catch {
                // A listener cannot break the controller.
            }
        }
    };

    const defaultTarget = (): DiagramPasteTarget | undefined => {
        const layer = store.getSnapshot().layers.find((l) => l.pageId === options.pageId && l.visible !== false && !l.locked);

        return layer ? { pageId: options.pageId, layerId: layer.id } : undefined;
    };

    const busy = (): DiagramStoreDiagnostic[] => {
        if (disposed) return [diag('disposed', '', 'The clipboard controller is disposed.')];

        if (store.pendingProposal) return [diag('busy', '', 'A proposal is pending.')];

        if (store.activePreviewId !== undefined) return [diag('busy', '', 'A preview is active.')];

        return [];
    };

    const finish = (result: DiagramEditResult, ok: 'committed' | 'cut' = 'committed') => {
        const status = result.status === 'committed' ? ok : result.status === 'pending' ? 'pending' : result.status === 'stale' ? 'stale' : result.status === 'cancelled' ? 'cancelled' : 'rejected';

        set({ status, diagnostics: result.diagnostics, result });

        return result;
    };

    const submit = (commands: DiagramCommand[], createdIds: string[] | undefined, ok: 'committed' | 'cut' = 'committed') => {
        const id = requestId();
        const result = (options.transact ?? ((tx) => store.transact(tx)))({ id, origin, commands });

        return finish(createdIds ? { ...result, createdIds } : result, ok);
    };

    const refuse = (diagnostics: readonly DiagramStoreDiagnostic[]) => finish({ status: 'rejected', transactionId: requestId(), revision: store.revision, diagnostics });

    const controller: DiagramClipboardController = {
        getSnapshot: () => state,

        subscribe(listener) {
            listeners.add(listener);

            return () => listeners.delete(listener);
        },

        configure(next) {
            transport = next;
        },

        availability(kind, ids, requireTransport = true): DiagramEditAvailability {
            const diagnostics: DiagramStoreDiagnostic[] = [];

            if (kind !== 'paste') {
                const chosen = ids ?? selection();
                const model = store.getSnapshot();

                if (!chosen.length) diagnostics.push(diag('invalid-command', '/ids', 'Nothing is selected.'));
                else if (chosen.some((id) => !model.nodes.some((n) => n.id === id) && !model.connectors.some((c) => c.id === id))) diagnostics.push(diag('invalid-reference', '/ids', 'The selection holds an unknown ID.'));
            }

            if (kind !== 'copy') diagnostics.push(...busy());

            if (requireTransport && kind !== 'duplicate' && !transport) diagnostics.push(diag('invalid-command', '/transport', 'No clipboard transport is configured.'));

            return { available: diagnostics.length === 0, diagnostics };
        },

        capture: (ids) => captureDiagramClipboard(store.getSnapshot(), ids ?? selection(), { notationModules: options.notationModules }),

        pasteText(text, target) {
            const blocked = busy();

            if (blocked.length) return refuse(blocked);

            const destination = target ?? defaultTarget();

            if (!destination) return refuse([diag('invalid-reference', '/target', 'The page has no visible, unlocked layer to paste into.')]);

            const plan = planDiagramPaste(store.getSnapshot(), text, destination, { dangling: danglingNow(), notationModules: options.notationModules });

            if (plan.ok === false) return refuse(plan.diagnostics);

            return submit(plan.commands, plan.createdIds);
        },

        duplicate(ids, offset) {
            const blocked = busy();

            if (blocked.length) return refuse(blocked);

            const plan = planDiagramDuplicate(store.getSnapshot(), ids ?? selection(), { offset, dangling: danglingNow(), notationModules: options.notationModules });

            if (plan.ok === false) return refuse(plan.diagnostics);

            return submit(plan.commands, plan.createdIds);
        },

        async run(kind, override, target) {
            if (disposed) return state;

            const provider = override ?? transport;
            const available = controller.availability(kind, undefined, false);

            if (!available.available) {
                set({ status: 'rejected', diagnostics: available.diagnostics });

                return state;
            }

            if (!provider) {
                set({ status: 'rejected', diagnostics: [diag('invalid-command', '/transport', 'No clipboard transport is configured.')] });

                return state;
            }

            // Latest wins: a newer run cancels the previous one locally.
            abort?.abort();

            const mine = ++token;
            const controllerAbort = (abort = createDiagramAbortController());
            const context: DiagramDataRequestContext = { requestId: requestId(), revision: store.revision, signal: controllerAbort.signal };
            const alive = () => mine === token && !disposed;
            const failed = (): DiagramStoreDiagnostic[] => [diag('invalid-command', '/transport', 'The clipboard transport failed.')];

            if (kind === 'paste') {
                set({ status: 'reading', diagnostics: [] });

                let text: string;

                try {
                    text = await provider.read(context);
                } catch {
                    if (alive()) set({ status: 'rejected', diagnostics: failed() });

                    return state;
                }

                if (!alive()) return state;

                if (store.revision !== context.revision || store.pendingProposal) {
                    set({ status: 'stale', diagnostics: [diag('stale-revision', '', 'The model changed while the clipboard was read.')] });

                    return state;
                }

                controller.pasteText(text, target);

                return state;
            }

            const captured = controller.capture();

            if (captured.ok === false) {
                set({ status: 'rejected', diagnostics: captured.diagnostics });

                return state;
            }

            set({ status: 'writing', diagnostics: [] });

            try {
                await provider.write(captured.text, context);
            } catch {
                if (alive()) set({ status: 'rejected', diagnostics: failed() });

                return state;
            }

            if (!alive()) return state;

            if (kind === 'copy') {
                set({ status: 'copied', diagnostics: [] });

                return state;
            }

            // Cut deletes only after the write succeeded and only if nothing else changed meanwhile.
            if (store.revision !== context.revision || store.pendingProposal || store.activePreviewId !== undefined) {
                set({ status: 'stale', diagnostics: [diag('stale-revision', '', 'The model changed while the clipboard was written; nothing was deleted.')] });

                return state;
            }

            const removal = planDiagramRemoval(store.getSnapshot(), captured.fragment.selectedIds);

            submit([...removal.commands, ...notationCutCommands(store.getSnapshot(), captured.fragment.selectedIds, removal.commands, options.notationModules ?? store.notationModules ?? [])], undefined, 'cut');

            return state;
        },

        cancel(status = 'cancelled') {
            if (disposed) return;

            token++;
            abort?.abort();
            abort = undefined;

            if (state.status === 'reading' || state.status === 'writing') set({ status, diagnostics: [] });
        },

        dispose() {
            if (disposed) return;

            token++;
            abort?.abort();
            set({ status: 'disposed', diagnostics: [] });
            disposed = true;
            listeners.clear();
        }
    };

    return controller;
}

/** What the installed notations clean up when records are cut: updates of the envelopes of records that stay. */
function notationCutCommands(model: DiagramReadonly<DiagramModel>, ids: readonly string[], removal: readonly DiagramCommand[], modules: readonly DiagramNotationModule[]): DiagramCommand[] {
    const removed = new Set(removal.filter((c) => c.kind === 'remove').map((c) => (c as { id: string }).id));
    const out: DiagramCommand[] = [];

    for (const module of modules) {
        if (!module.prepareCut) continue;

        let updates: { id: string; notation: DiagramNotationEnvelope }[] = [];

        try {
            updates = module.prepareCut(model, ids);
        } catch {
            continue;
        }

        for (const u of updates) {
            if (removed.has(u.id)) continue;

            const collection = model.pages.some((p) => p.id === u.id) ? 'pages' : model.nodes.some((n) => n.id === u.id) ? 'nodes' : model.connectors.some((c) => c.id === u.id) ? 'connectors' : undefined;

            if (!collection) continue;

            const record = (model[collection] as readonly { id: string; extensions?: unknown }[]).find((r) => r.id === u.id)!;

            out.push({
                kind: 'update',
                collection,
                id: u.id,
                changes: { extensions: { ...((cloneJson(record.extensions as never) as object | undefined) ?? {}), primeuiNotation: cloneJson(u.notation) as unknown as DiagramJsonValue } }
            } as DiagramCommand);
        }
    }

    return out;
}

export type { DiagramClipboardTransport };
