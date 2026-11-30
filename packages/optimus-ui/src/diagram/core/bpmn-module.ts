/**
 * The BPMN notation module: semantic validation, history permissions, cut cleanup and the clipboard preparation and remapping of the
 * semantic payloads (scopes, catalogs, categories, Link names). Hooks are pure and synchronous; nothing here touches a store.
 *
 * @module diagram/core/bpmn-module
 */
import type {
    DiagramBpmnCategoryCatalog,
    DiagramBpmnDataCatalog,
    DiagramBpmnNode,
    DiagramJsonValue,
    DiagramModel,
    DiagramNodeRecord,
    DiagramNotationEnvelope,
    DiagramNotationModule,
    DiagramNotationPasteContext,
    DiagramNotationPastePreparation,
    DiagramNotationRemapContext,
    DiagramReadonly
} from '@openng/optimus-ui/types/diagram';
import { bpmnDerived, bpmnLabel } from './bpmn-factory';
import { BPMN_LIMITS, BPMN_MODULE_ID, BPMN_VERSION, bpmnClean, bpmnEnvelope, bpmnEnvelopeOf, bpmnPageProfile, diagramBpmnDestination, hasBpmnEnvelope, isRec, readBpmnNode } from './bpmn-model';
import { bpmnGroupHistoryPermissions, validateDiagramBpmn } from './bpmn-validate';
import { createDiagramId } from './ids';

type Model = DiagramReadonly<DiagramModel>;
type Rec = Record<string, unknown>;
type DataCatalog = DiagramBpmnDataCatalog;
type CategoryCatalog = DiagramBpmnCategoryCatalog;

/** The page envelope data with its catalogs replaced; empty catalogs are omitted. */
function pageData(profile: DiagramReadonly<{ kind: string }>, data: DataCatalog | undefined, categories: CategoryCatalog | undefined): Rec {
    const out: Rec = { kind: profile.kind };

    if (data && (data.items.length || data.definitions.length)) out['dataCatalog'] = data;

    if (categories && categories.categories.length) out['categoryCatalog'] = categories;

    return out;
}

function allIds(model: Model): Set<string> {
    const used = new Set<string>();

    for (const p of model.pages) used.add(p.id);
    for (const l of model.layers) used.add(l.id);

    for (const n of model.nodes) {
        used.add(n.id);
        n.ports.forEach((p) => used.add(p.id));
        n.labels.forEach((l) => used.add(l.id));
    }

    for (const c of model.connectors) {
        used.add(c.id);
        c.labels.forEach((l) => used.add(l.id));
    }

    for (const p of model.pages) {
        const d = bpmnEnvelopeOf(p)?.data;
        const data = d?.['dataCatalog'] as DataCatalog | undefined;
        const cats = d?.['categoryCatalog'] as CategoryCatalog | undefined;

        data?.items.forEach((i) => used.add(i.id));
        data?.definitions.forEach((i) => used.add(i.id));
        cats?.categories.forEach((c) => {
            used.add(c.id);
            c.values.forEach((v) => used.add(v.id));
        });
    }

    return used;
}

// ---- cut ---------------------------------------------------------------------------------------------------------------

/** The IDs a removal of `ids` takes with it: descendants, attached boundaries and the connectors that touch them. */
export function bpmnRemovalSet(model: Model, ids: readonly string[]): Set<string> {
    const removed = new Set(ids);

    for (let grew = true; grew;) {
        grew = false;

        for (const n of model.nodes) {
            if (!removed.has(n.id) && ((n.parentId !== undefined && removed.has(n.parentId)) || (n.attachment && removed.has(n.attachment.nodeId)))) {
                removed.add(n.id);
                grew = true;
            }
        }
    }

    for (const c of model.connectors) {
        if (removed.has(c.id)) continue;

        if ((c.parentId !== undefined && removed.has(c.parentId)) || (c.source.kind === 'node' && removed.has(c.source.nodeId)) || (c.target.kind === 'node' && removed.has(c.target.nodeId))) removed.add(c.id);
    }

    return removed;
}

/** The envelopes of the pages whose catalogs lose members or owner-scoped definitions when `ids` go away. */
export function bpmnCutUpdates(model: Model, ids: readonly string[]): { id: string; notation: DiagramNotationEnvelope }[] {
    const removed = bpmnRemovalSet(model, ids);
    const out: { id: string; notation: DiagramNotationEnvelope }[] = [];

    for (const page of model.pages) {
        const profile = bpmnPageProfile(model, page.id);

        if (!profile) continue;

        let data = profile.dataCatalog as DataCatalog | undefined;
        let categories = profile.categoryCatalog as CategoryCatalog | undefined;
        let changed = false;

        if (categories) {
            const next = {
                version: 1 as const,
                categories: categories.categories.map((c) => ({ ...c, values: c.values.map((v) => ({ ...v, memberIds: v.memberIds.filter((m) => !removed.has(m)) })) }))
            };

            if (JSON.stringify(next) !== JSON.stringify(categories)) {
                categories = next as CategoryCatalog;
                changed = true;
            }
        }

        if (data) {
            const definitions = data.definitions.filter((d) => d.kind !== 'object' || !removed.has(d.scopeId));

            if (definitions.length !== data.definitions.length) {
                data = { ...data, definitions };
                changed = true;
            }
        }

        if (changed) out.push({ id: page.id, notation: bpmnEnvelope(pageData(profile, data, categories) as never) as unknown as DiagramNotationEnvelope });
    }

    return out;
}

// ---- paste -------------------------------------------------------------------------------------------------------------

interface Prepared {
    scopes: Record<string, [string, string]>;
    items: Record<string, string>;
    definitions: Record<string, string>;
    values: Record<string, string>;
    names: Record<string, string>;
}

const reject = (message: string): never => {
    throw new Error(message);
};

type SourceNode = DiagramReadonly<DiagramNodeRecord>;

/** Prepares a paste: the destination catalogs gain exactly the dependencies of the pasted graph, under fresh identities. */
function preparePaste(context: DiagramNotationPasteContext): DiagramNotationPastePreparation {
    const { source, model, target } = context;
    const idMap = new Map(context.ids);
    const nodes = source.nodes.map((n) => ({ rec: n as SourceNode, d: readBpmnNode(n) })).filter((n) => n.d !== undefined) as { rec: SourceNode; d: DiagramReadonly<DiagramBpmnNode> }[];
    const flows = source.connectors.map((c) => ({ rec: c, data: bpmnEnvelopeOf(c)?.data as Rec | undefined })).filter((f) => f.data !== undefined) as { rec: (typeof source.connectors)[number]; data: Rec }[];

    if (!nodes.length && !flows.length) return {};

    const destinationPage = bpmnPageProfile(model, target.pageId);

    if (!destinationPage) reject('The destination page is not a BPMN page.');

    const sourcePage = source.pages[0];
    const sourceProfile = sourcePage ? bpmnPageProfile(source, sourcePage.id) : undefined;
    const sourceData = sourceProfile?.dataCatalog as DataCatalog | undefined;
    const sourceCategories = sourceProfile?.categoryCatalog as CategoryCatalog | undefined;
    const byId = new Map(nodes.map((n) => [n.rec.id, n]));
    const nodeIds = new Set(byId.keys());
    const used = allIds(model);

    for (const n of source.nodes) used.add(`__s:${n.id}`);

    const fresh = (old: string) => {
        const id = createDiagramId(old, used);

        used.add(id);

        return id;
    };

    for (const f of flows) {
        if (f.rec.source.kind !== 'node' || f.rec.target.kind !== 'node') reject('A BPMN flow needs both of its endpoints in the copied graph.');
    }

    // Scopes: where each pasted node and flow lands.
    const roots = new Map(context.destinations.map(([id, t]) => [id, t]));
    const scopes = new Map<string, [string, string]>();
    const scopeOfNode = new Map<string, [string, string]>();
    const visit = (id: string, trail: Set<string>): [string, string] => {
        const known = scopeOfNode.get(id);

        if (known) return known;

        if (trail.has(id)) return [target.pageId, target.pageId];

        trail.add(id);

        const n = byId.get(id);
        const newId = idMap.get(id) ?? id;
        let scope: [string, string];

        if (!n) scope = [target.pageId, target.pageId];
        else if (n.d.kind === 'participant') scope = [newId, newId];
        else if (n.d.kind === 'group') scope = [target.pageId, target.pageId];
        else if (n.d.kind === 'boundary') {
            if (!byId.has(n.d.attachedToId)) reject('A boundary event needs its host in the copied graph.');

            scope = visit(n.d.attachedToId, trail);
        } else if (n.rec.parentId !== undefined && source.nodes.some((x) => x.id === n.rec.parentId)) {
            const parent = byId.get(n.rec.parentId);

            scope = (parent ? (scopeFrom(parent) ?? visit(parent.rec.id, trail)) : undefined) ?? parentOwner(n.rec.parentId, trail);
        } else {
            const t = roots.get(newId) ?? target;
            const dest = diagramBpmnDestination(model, t.pageId, t.parentId);

            if (!dest) reject('The destination of the pasted graph is not a BPMN scope.');

            scope = [dest!.processId, dest!.scopeId];
        }

        scopeOfNode.set(id, scope);

        return scope;
    };
    // What a pasted node owns for its children.
    const scopeFrom = (n: { rec: SourceNode; d: DiagramReadonly<DiagramBpmnNode> }): [string, string] | undefined => {
        const newId = idMap.get(n.rec.id) ?? n.rec.id;

        if (n.d.kind === 'subprocess') return [visit(n.rec.id, new Set())[0], newId];

        if (n.d.kind === 'participant') return [newId, newId];

        return undefined;
    };
    // A generic parent (a lane): its content shares what it sits in.
    const parentOwner = (parentId: string, trail: Set<string>): [string, string] => {
        const parent = source.nodes.find((x) => x.id === parentId);

        if (parent?.parentId !== undefined) {
            const up = byId.get(parent.parentId);

            return up ? (scopeFrom(up) ?? parentOwner(parent.parentId, trail)) : [target.pageId, target.pageId];
        }

        const t = roots.get(idMap.get(parentId) ?? parentId) ?? target;
        const dest = diagramBpmnDestination(model, t.pageId, t.parentId);

        return dest ? [dest.processId, dest.scopeId] : [target.pageId, target.pageId];
    };

    for (const n of nodes) scopes.set(n.rec.id, visit(n.rec.id, new Set()));

    for (const f of flows) {
        const from = f.rec.source.kind === 'node' ? f.rec.source.nodeId : '';

        scopes.set(f.rec.id, f.data['kind'] === 'message' ? [target.pageId, target.pageId] : (scopes.get(from) ?? [target.pageId, target.pageId]));
    }

    // Scope identity of a captured scope record, for object definitions.
    const scopeTarget = (oldScope: string): [string, string] => {
        const captured = byId.get(oldScope);

        if (captured && (captured.d.kind === 'subprocess' || captured.d.kind === 'participant')) return scopeFrom(captured)!;

        const first = nodes[0];
        const home = first ? visit(first.rec.id, new Set()) : ([target.pageId, target.pageId] as [string, string]);
        const dest = diagramBpmnDestination(model, target.pageId, target.parentId);

        return oldScope === sourcePage?.id ? [home[0], home[1]] : dest ? [dest.processId, dest.scopeId] : home;
    };

    // Data catalog dependencies.
    const items = new Map<string, string>();
    const definitions = new Map<string, string>();
    const needItem = (id: string) => {
        if (!sourceData?.items.some((i) => i.id === id)) reject('A required item definition is missing from the source.');

        if (!items.has(id)) items.set(id, fresh(id));
    };
    const needDefinition = (id: string) => {
        const def = sourceData?.definitions.find((d) => d.id === id);

        if (!def) return reject('A required data definition is missing from the source.');

        if (!definitions.has(id)) {
            definitions.set(id, fresh(id));

            if (def!.itemDefinitionId !== undefined) needItem(def!.itemDefinitionId);
        }
    };
    const definitionScopes = new Map<string, string>();

    for (const n of nodes) {
        const d = n.d;

        if (d.kind === 'dataReference' && d.definitionId !== undefined) {
            needDefinition(d.definitionId);

            const def = sourceData?.definitions.find((x) => x.id === d.definitionId);

            if (def?.kind === 'object') {
                const dest = scopes.get(n.rec.id)!;
                const mapped = scopeTarget(def.scopeId);
                const key = `${mapped[0]}/${mapped[1]}`;
                const owner = definitionScopes.get(d.definitionId);

                if (owner !== undefined && owner !== key) reject('A shared data definition needs one compatible ownership mapping.');

                definitionScopes.set(d.definitionId, key);
                void dest;
            }
        }

        if (d.kind === 'dataInput' || d.kind === 'dataOutput') {
            if (d.itemDefinitionId !== undefined) needItem(d.itemDefinitionId);
        }

        for (const item of [...(d.io?.inputs ?? []), ...(d.io?.outputs ?? [])]) if (item.itemDefinitionId !== undefined) needItem(item.itemDefinitionId);

        // Object definitions owned by a captured scope travel with it, even before a reference exists.
        if (d.kind === 'subprocess' || d.kind === 'participant') {
            for (const def of sourceData?.definitions ?? []) if (def.kind === 'object' && def.scopeId === n.rec.id) needDefinition(def.id);
        }
    }

    // Categories: every value with a captured member or bound frame gets a fresh category and value.
    const captured = new Set([...nodeIds, ...flows.map((f) => f.rec.id)]);
    const categoryMap = new Map<string, string>();
    const valueMap = new Map<string, string>();
    const newCategories: CategoryCatalog['categories'][number][] = [];

    for (const category of sourceCategories?.categories ?? []) {
        const keep = category.values.filter((v) => v.memberIds.some((m) => captured.has(m)) || nodes.some((n) => n.d.kind === 'group' && n.d.categoryValueId === v.id));

        if (!keep.length) continue;

        const id = fresh(category.id);

        categoryMap.set(category.id, id);

        const values = keep.map((v) => {
            const valueId = fresh(v.id);

            valueMap.set(v.id, valueId);

            return { id: valueId, ...(v.value !== undefined ? { value: v.value } : {}), memberIds: v.memberIds.filter((m) => captured.has(m)).map((m) => idMap.get(m)!) };
        });

        newCategories.push({ id, ...(category.name !== undefined ? { name: category.name } : {}), values });
    }

    for (const n of nodes) if (n.d.kind === 'group' && n.d.categoryValueId !== undefined && !valueMap.has(n.d.categoryValueId)) reject('A Group names a category value that is missing from the source.');

    // Link events: a throw needs its catch in the copy, and the pair shares one fresh name per destination scope.
    const names = new Map<string, string>();
    const existing = new Map<string, Set<string>>();

    for (const n of model.nodes) {
        const d = readBpmnNode(n);

        if (d?.kind === 'event' && d.trigger === 'link' && d.link) (existing.get(d.scopeId) ?? existing.set(d.scopeId, new Set()).get(d.scopeId)!).add(d.link.name);
    }

    for (const n of nodes) {
        const d = n.d;

        if (d.kind !== 'event' || d.trigger !== 'link' || !d.link) continue;

        if (d.position === 'intermediateThrow' && d.link.targetId !== undefined && !byId.has(d.link.targetId)) reject('A Link throw needs its catch in the copied graph.');

        const scope = scopes.get(n.rec.id)![1];
        const taken = existing.get(scope) ?? new Set<string>();
        const key = `${scope}\u0000${d.link.name}`;

        if (!names.has(key)) {
            let name = d.link.name;

            for (let i = 2; taken.has(name); i++) name = `${d.link.name.slice(0, BPMN_LIMITS.text - 8)} (${i})`;

            names.set(key, name);
            (existing.get(scope) ?? existing.set(scope, new Set()).get(scope)!).add(name);
        }
    }

    for (const n of nodes) {
        const d = n.d;

        if (d.kind === 'event' && d.compensation?.activityId !== undefined && !byId.has(d.compensation.activityId)) reject('A compensation throw needs its activity in the copied graph.');

        if (d.kind === 'call' && d.calledElement && d.calledElement.documentId !== model.id) reject('A call activity target cannot cross models; clear it before copying.');
    }

    // Merge into the destination catalogs.
    const baseData = (destinationPage!.dataCatalog as DataCatalog | undefined) ?? { version: 1 as const, items: [], definitions: [] };
    const baseCategories = (destinationPage!.categoryCatalog as CategoryCatalog | undefined) ?? { version: 1 as const, categories: [] };
    const mergedItems = [...baseData.items, ...[...items].map(([old, id]) => ({ ...sourceData!.items.find((i) => i.id === old)!, id }))];
    const mergedDefinitions = [
        ...baseData.definitions,
        ...[...definitions].map(([old, id]) => {
            const def = sourceData!.definitions.find((d) => d.id === old)!;
            const next: Rec = { ...def, id };

            if (def.itemDefinitionId !== undefined) next['itemDefinitionId'] = items.get(def.itemDefinitionId);

            if (def.kind === 'object') {
                const [processId, scopeId] = scopeTarget(def.scopeId);

                next['processId'] = processId;
                next['scopeId'] = scopeId;
            }

            return next as unknown as DataCatalog['definitions'][number];
        })
    ];
    const data: DataCatalog = { version: 1, items: mergedItems, definitions: mergedDefinitions };
    const categories: CategoryCatalog = { version: 1, categories: [...baseCategories.categories, ...newCategories] };
    const prepared: Prepared = {
        scopes: Object.fromEntries([...scopes].map(([k, v]) => [idMap.get(k) ?? k, v])),
        items: Object.fromEntries(items),
        definitions: Object.fromEntries(definitions),
        values: Object.fromEntries(valueMap),
        names: Object.fromEntries(names)
    };
    const merged = { ...model, pages: model.pages.map((p) => (p.id === target.pageId ? { ...p, extensions: { ...(p.extensions ?? {}), primeuiNotation: bpmnEnvelope(pageData(destinationPage!, data, categories) as never) } } : p)) } as Model;
    const labelTexts: { id: string; text: string }[] = [];

    for (const n of nodes) {
        const label = n.rec.labels[0];

        if (!label || (n.d.kind !== 'dataReference' && n.d.kind !== 'group' && n.d.kind !== 'dataInput' && n.d.kind !== 'dataOutput')) continue;

        const next = remapNode(
            n.d as DiagramReadonly<DiagramBpmnNode>,
            n.rec.id,
            { preparation: prepared as unknown as DiagramJsonValue, ids: idMap, target, collection: 'nodes', sourceId: n.rec.id, model } as DiagramNotationRemapContext,
            idMap,
            prepared
        );
        const derived = bpmnDerived(next as DiagramReadonly<DiagramBpmnNode>, merged, target.pageId, label.text);
        const text = derived.name || label.text;

        labelTexts.push({ id: idMap.get(label.id) ?? label.id, text });
    }

    return { page: { id: target.pageId, notation: bpmnEnvelope(pageData(destinationPage!, data, categories) as never) as unknown as DiagramNotationEnvelope }, labelTexts, data: prepared as unknown as DiagramJsonValue };
}

function remapNode(d: DiagramReadonly<DiagramBpmnNode>, sourceId: string, context: DiagramNotationRemapContext, ids: ReadonlyMap<string, string>, prep: Prepared): DiagramBpmnNode {
    const next = bpmnClean(JSON.parse(JSON.stringify(d))) as Rec;
    const newId = ids.get(sourceId) ?? sourceId;
    const scope = prep.scopes[newId];
    const map = (id: unknown): string | undefined => (typeof id === 'string' ? ids.get(id) : undefined);

    if (scope) {
        next['processId'] = scope[0];
        next['scopeId'] = scope[1];
    }

    if (typeof next['defaultFlowId'] === 'string') {
        const m = map(next['defaultFlowId']);

        if (m) next['defaultFlowId'] = m;
        else delete next['defaultFlowId'];
    }

    switch (d.kind) {
        case 'boundary':
            next['attachedToId'] = map(d.attachedToId) ?? d.attachedToId;

        // falls through
        case 'event': {
            const link = next['link'] as { name: string; targetId?: string } | undefined;

            if (link) {
                const key = `${scope?.[1] ?? ''}\u0000${link.name}`;

                next['link'] = { name: prep.names[key] ?? link.name, ...(link.targetId !== undefined ? { targetId: map(link.targetId) ?? link.targetId } : {}) };
            }

            const comp = next['compensation'] as { activityId?: string; waitForCompletion?: boolean } | undefined;

            if (comp?.activityId !== undefined) next['compensation'] = { ...comp, activityId: map(comp.activityId) ?? comp.activityId };

            break;
        }

        case 'dataReference':
            if (d.definitionId !== undefined) next['definitionId'] = prep.definitions[d.definitionId] ?? d.definitionId;

            break;

        case 'dataInput':
        case 'dataOutput':
            if (d.itemDefinitionId !== undefined) next['itemDefinitionId'] = prep.items[d.itemDefinitionId] ?? d.itemDefinitionId;

            break;

        case 'group':
            if (d.categoryValueId !== undefined) next['categoryValueId'] = prep.values[d.categoryValueId] ?? d.categoryValueId;

            break;

        default:
            break;
    }

    const io = next['io'] as { inputs: Rec[]; outputs: Rec[] } | undefined;

    if (io) {
        const fix = (item: Rec) => (typeof item['itemDefinitionId'] === 'string' ? { ...item, itemDefinitionId: prep.items[item['itemDefinitionId']] ?? item['itemDefinitionId'] } : item);

        next['io'] = { inputs: io.inputs.map(fix), outputs: io.outputs.map(fix) };
    }

    void context;

    return next as unknown as DiagramBpmnNode;
}

function remap(envelope: DiagramReadonly<DiagramNotationEnvelope>, context: DiagramNotationRemapContext): DiagramNotationEnvelope {
    if (!isRec(envelope.data) || envelope.version !== BPMN_VERSION) return envelope as DiagramNotationEnvelope;

    const prep = context.preparation as unknown as Prepared | undefined;
    const sourceId = context.sourceId;

    if (!prep || sourceId === undefined) return envelope as DiagramNotationEnvelope;

    if (context.collection === 'nodes') {
        const data = remapNode(envelope.data as unknown as DiagramReadonly<DiagramBpmnNode>, sourceId, context, context.ids, prep);

        return { ...(envelope as DiagramNotationEnvelope), data: bpmnClean(data) as unknown as DiagramNotationEnvelope['data'] };
    }

    const next = JSON.parse(JSON.stringify(envelope.data)) as Rec;
    const scope = prep.scopes[context.ids.get(sourceId) ?? sourceId];

    if (scope) {
        next['processId'] = scope[0];
        next['scopeId'] = scope[1];
    }

    return { ...(envelope as DiagramNotationEnvelope), data: next as unknown as DiagramNotationEnvelope['data'] };
}

/** The BPMN notation module. Install it with `createDiagramStore(model, { notationModules: [createDiagramBpmnModule()] })`. */
export function createDiagramBpmnModule(): DiagramNotationModule {
    return {
        id: BPMN_MODULE_ID,
        validate: (model) => validateDiagramBpmn(model),
        historyPermissions: (patches, model) => bpmnGroupHistoryPermissions(model, patches),
        prepareCut: (model, ids) => bpmnCutUpdates(model, ids),
        preparePaste,
        remap
    };
}

export { hasBpmnEnvelope };
export { bpmnLabel };
