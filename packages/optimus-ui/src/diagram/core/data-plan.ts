import type { DiagramBusinessId, DiagramCommand, DiagramDataIdentity, DiagramDataMapping, DiagramDataMappingContext, DiagramReadonly, DiagramStore } from '@openng/optimus-ui/types/diagram';
import { createDiagramId } from './ids';
import { DiagramValidationContext, normalizeDiagramRecord } from './model';
import { cloneData, collectOwned, DIAGRAM_DATA_EXTENSION, DIAGRAM_DATA_LIMITS, DiagramDataError, identityKey, isBusinessId, type DiagramDataIdentityTable, type DiagramDataKind, type DiagramDataOwned } from './data-identity';
import { deepEqual, deepFreeze, isPlainObject } from './utils';

export type DiagramDataPlan = { ok: true; commands: DiagramCommand[]; allocations: Map<string, string> } | { ok: false; message: string };

type Mutable = Record<string, unknown>;

const NODE_FIELDS = ['type', 'bounds', 'rotation', 'ports', 'labels', 'container'];
const EDGE_FIELDS = ['type', 'waypoints', 'controls', 'labels', 'sourceDecorator', 'targetDecorator'];
const NODE_TEMPLATE_FORBIDDEN = ['id', 'pageId', 'layerId', 'parentId'];
const EDGE_TEMPLATE_FORBIDDEN = ['id', 'pageId', 'layerId', 'parentId', 'source', 'target'];
const NAMESPACE_PATTERN = /^[A-Za-z][A-Za-z0-9_-]{0,39}$/;

/** The message of a mapping that cannot work, or `undefined` when it is acceptable. Page and layer existence is checked on every refresh. */
export function validateDataMapping(mapping: unknown): string | undefined {
    if (!isPlainObject(mapping)) return 'The mapping must be an object.';

    const m = mapping as Mutable;

    if (typeof m['namespace'] !== 'string' || !NAMESPACE_PATTERN.test(m['namespace'])) return 'The namespace must match [A-Za-z][A-Za-z0-9_-]{0,39}.';

    if (typeof m['pageId'] !== 'string' || !m['pageId'] || typeof m['layerId'] !== 'string' || !m['layerId']) return 'The mapping needs a pageId and a layerId.';

    if (typeof m['id'] !== 'function' || typeof m['node'] !== 'function') return 'The mapping needs id and node callbacks.';

    const hasParent = m['parentId'] !== undefined;
    const hasChildren = m['children'] !== undefined;

    if ((hasParent && typeof m['parentId'] !== 'function') || (hasChildren && typeof m['children'] !== 'function')) return 'parentId and children must be callbacks.';

    if (hasParent && hasChildren) return 'Choose parentId or children, not both.';

    if (m['hierarchy'] !== undefined && m['hierarchy'] !== 'containment' && m['hierarchy'] !== 'connectors') return 'hierarchy must be containment or connectors.';

    if ((hasParent || hasChildren) !== (m['hierarchy'] !== undefined)) return 'hierarchy is required with parentId or children, and only then.';

    if (m['edges'] !== undefined) {
        const edges = m['edges'];

        if (!isPlainObject(edges) || ['id', 'source', 'target', 'connector'].some((key) => typeof edges[key] !== 'function')) return 'edges needs id, source, target and connector callbacks.';
    }

    for (const [key, allowed] of [
        ['nodeFields', NODE_FIELDS],
        ['edgeFields', EDGE_FIELDS]
    ] as const) {
        const list = m[key];

        if (list !== undefined && (!Array.isArray(list) || list.some((field) => !allowed.includes(field)))) return `${key} must list only ${allowed.join(', ')}.`;
    }

    return undefined;
}

interface Flat {
    row: DiagramReadonly<unknown>;
    businessId: DiagramBusinessId;
    key: string;
    depth: number;
    parent: Flat | null;
}

interface Desired {
    collection: 'nodes' | 'connectors';
    id: string;
    record: Mutable;
    existing: DiagramReadonly<Mutable> | undefined;
}

const call = <T>(label: string, fn: () => T): T => {
    try {
        return fn();
    } catch (error) {
        if (error instanceof DiagramDataError) throw error;

        throw new DiagramDataError(`The mapping callback "${label}" failed${error instanceof Error && error.message ? `: ${error.message}` : '.'}`);
    }
};

const businessIdOf = (value: unknown, label: string): DiagramBusinessId => {
    if (!isBusinessId(value)) throw new DiagramDataError(`The mapping callback "${label}" must return a nonempty string up to 1,024 characters or a safe integer.`);

    return value;
};

/** Normalizes a candidate for comparison only; an invalid one is compared as it is and rejected by the store. */
const normalized = (collection: 'nodes' | 'connectors', record: Mutable): Mutable => {
    const ctx = new DiagramValidationContext();
    const result = normalizeDiagramRecord(collection, record, '', ctx) as unknown as Mutable;

    return ctx.ok ? result : record;
};

/**
 * Plans one refresh: every mapped record of the source against the namespace-owned records of the store. The result is the commands of one
 * transaction (empty when the snapshot equals the store) and the identities it allocated, or a message when the whole refresh must be refused.
 */
export function planDataRefresh(store: DiagramStore, mapping: DiagramDataMapping<unknown, unknown>, source: unknown, table: DiagramDataIdentityTable): DiagramDataPlan {
    try {
        return plan(store, mapping, source, table);
    } catch (error) {
        return { ok: false, message: error instanceof DiagramDataError ? error.message : `The refresh failed unexpectedly${error instanceof Error && error.message ? `: ${error.message}` : '.'}` };
    }
}

function plan(store: DiagramStore, mapping: DiagramDataMapping<unknown, unknown>, source: unknown, table: DiagramDataIdentityTable): DiagramDataPlan {
    const namespace = mapping.namespace;
    const snapshot = store.getSnapshot();

    if (!isPlainObject(source) || !Array.isArray(source['nodes']) || (source['edges'] !== undefined && !Array.isArray(source['edges']))) throw new DiagramDataError('The source must be { nodes: [...], edges?: [...] }.');

    if (!snapshot.pages.some((page) => page.id === mapping.pageId)) throw new DiagramDataError('The mapped page does not exist.');

    if (!snapshot.layers.some((layer) => layer.id === mapping.layerId && layer.pageId === mapping.pageId)) throw new DiagramDataError('The mapped layer does not exist on the mapped page.');

    const rawEdges = (source['edges'] ?? []) as unknown[];

    if (source['nodes'].length > DIAGRAM_DATA_LIMITS.nodes) throw new DiagramDataError('The source has more than 1,000 nodes.');

    if (rawEdges.length > DIAGRAM_DATA_LIMITS.edges) throw new DiagramDataError('The source has more than 4,000 edges.');

    if (rawEdges.length && !mapping.edges) throw new DiagramDataError('The source has edges, so the mapping needs an edges section.');

    const owned = collectOwned(store, namespace, table);

    for (const record of owned.values()) {
        if (record.pageId !== mapping.pageId || record.layerId !== mapping.layerId) throw new DiagramDataError('A bound record left the mapped page or layer: ownership conflict.');
    }

    const frozenNodes = deepFreeze(cloneData(source['nodes'], 'The node rows', { strict: false })) as readonly DiagramReadonly<unknown>[];
    const frozenEdges = deepFreeze(cloneData(rawEdges, 'The edge rows', { strict: false })) as readonly DiagramReadonly<unknown>[];
    const flat = flatten(mapping, frozenNodes);
    const byKey = new Map(flat.map((entry) => [entry.key, entry]));

    // Identity allocation. Nothing reaches the table until the plan is complete.
    const allocations = new Map<string, string>();
    const stagedIds = new Set<string>();
    const taken = { has: (id: string) => store.getEntity(id) !== undefined || table.reserved.has(id) || stagedIds.has(id) };
    const idFor = (kind: DiagramDataKind, businessId: DiagramBusinessId): string => {
        const key = identityKey(kind, businessId);
        const known = table.ids.get(key) ?? allocations.get(key);

        if (known !== undefined) return known;

        if (table.ids.size + allocations.size >= DIAGRAM_DATA_LIMITS.identities) throw new DiagramDataError('The binding retains more than 10,000 identities.');

        const id = createDiagramId(`${namespace}-${kind === 'node' ? 'node' : kind === 'edge' ? 'edge' : 'link'}`, taken);

        allocations.set(key, id);
        stagedIds.add(id);

        return id;
    };
    const identityOf = (kind: DiagramDataKind, businessId: DiagramBusinessId): DiagramDataIdentity => ({ namespace, kind, businessId });
    const desired: Desired[] = [];
    const nodeFields = new Set<string>(mapping.nodeFields ?? []);
    const edgeFields = new Set<string>(mapping.edgeFields ?? []);

    for (const entry of flat) {
        const id = idFor('node', entry.businessId);
        const context: DiagramDataMappingContext = { id, businessId: entry.businessId, depth: entry.depth };
        const template = templateOf(
            call('node', () => mapping.node(entry.row, context)),
            'The node template',
            NODE_TEMPLATE_FORBIDDEN
        );
        const parentId = mapping.hierarchy === 'containment' && entry.parent ? idFor('node', entry.parent.businessId) : undefined;
        const existing = store.getRecord('nodes', id) as DiagramReadonly<Mutable> | undefined;

        desired.push({ collection: 'nodes', id, existing, record: compose(existing, template, NODE_FIELDS, nodeFields, { id, pageId: mapping.pageId, layerId: mapping.layerId, parentId }, namespace, identityOf('node', entry.businessId)) });
    }

    const connectorRecord = (kind: DiagramDataKind, businessId: DiagramBusinessId, templateInput: unknown, sourceId: string, targetId: string): void => {
        const id = idFor(kind, businessId);
        const template = templateOf(templateInput, 'The connector template', EDGE_TEMPLATE_FORBIDDEN);
        const existing = store.getRecord('connectors', id) as DiagramReadonly<Mutable> | undefined;
        const structural = { id, pageId: mapping.pageId, layerId: mapping.layerId, source: { kind: 'node', nodeId: sourceId }, target: { kind: 'node', nodeId: targetId } };

        desired.push({ collection: 'connectors', id, existing, record: compose(existing, template, EDGE_FIELDS, edgeFields, structural, namespace, identityOf(kind, businessId)) });
    };

    const seenEdges = new Set<string>();

    rawEdges.forEach((_, index) => {
        const row = frozenEdges[index];
        const businessId = businessIdOf(
            call('edges.id', () => mapping.edges!.id(row)),
            'edges.id'
        );
        const key = identityKey('edge', businessId);

        if (seenEdges.has(key)) throw new DiagramDataError('Two edges share one business identity.');

        seenEdges.add(key);

        const endpoint = (label: 'source' | 'target'): string => {
            const end = businessIdOf(
                call(`edges.${label}`, () => mapping.edges![label](row)),
                `edges.${label}`
            );
            const node = byKey.get(identityKey('node', end));

            if (!node) throw new DiagramDataError(`An edge ${label} refers to a node that is not in the source.`);

            return idFor('node', node.businessId);
        };
        const sourceId = endpoint('source');
        const targetId = endpoint('target');
        const context: DiagramDataMappingContext = { id: idFor('edge', businessId), businessId, depth: 0 };

        connectorRecord(
            'edge',
            businessId,
            call('edges.connector', () => mapping.edges!.connector(row, context)),
            sourceId,
            targetId
        );
    });

    if (mapping.hierarchy === 'connectors') {
        for (const entry of flat) {
            if (entry.parent) connectorRecord('hierarchy', entry.businessId, { type: 'straight', waypoints: [], labels: [] }, idFor('node', entry.parent.businessId), idFor('node', entry.businessId));
        }
    }

    const commands: DiagramCommand[] = [];
    const wanted = new Set(desired.map((item) => item.id));

    // Removals first: connectors, then nodes from the deepest owned node up.
    const stale = [...owned.values()].filter((record) => !wanted.has(record.id));
    const depthOf = (record: DiagramDataOwned): number => {
        let depth = 0;
        let parent = (store.getRecord('nodes', record.id) as DiagramReadonly<{ parentId?: string }> | undefined)?.parentId;

        while (parent !== undefined && depth < 1000) {
            depth++;
            parent = (store.getRecord('nodes', parent) as DiagramReadonly<{ parentId?: string }> | undefined)?.parentId;
        }

        return depth;
    };

    for (const record of stale.filter((item) => item.collection === 'connectors')) commands.push({ kind: 'remove', collection: 'connectors', id: record.id });

    for (const record of stale.filter((item) => item.collection === 'nodes').sort((a, b) => depthOf(b) - depthOf(a))) commands.push({ kind: 'remove', collection: 'nodes', id: record.id });

    for (const collection of ['nodes', 'connectors'] as const) {
        for (const item of desired.filter((entry) => entry.collection === collection)) {
            if (item.existing) {
                if (!owned.has(item.id)) throw new DiagramDataError('A record that is not bound to this namespace uses an allocated ID: ownership conflict.');

                if (!deepEqual(item.existing, normalized(collection, item.record))) commands.push({ kind: 'replace', collection, record: item.record } as unknown as DiagramCommand);
            } else commands.push({ kind: 'add', collection, record: item.record } as unknown as DiagramCommand);
        }
    }

    return { ok: true, commands, allocations };
}

function templateOf(value: unknown, what: string, forbidden: readonly string[]): Mutable {
    const clone = cloneData(value, what, { strict: true });

    if (!isPlainObject(clone)) throw new DiagramDataError(`${what} must be an object.`);

    for (const key of forbidden) if (key in clone) throw new DiagramDataError(`${what} must not define ${forbidden.join(', ')}.`);

    return clone;
}

/**
 * The record a source row wants. A new record starts from the template; an existing one keeps its local edits except the opted-in fields (replaced
 * in full, an omitted optional one removed), the namespace data, the binding trace and the structural fields.
 */
function compose(existing: DiagramReadonly<Mutable> | undefined, template: Mutable, allFields: readonly string[], owned: ReadonlySet<string>, structural: Mutable, namespace: string, identity: DiagramDataIdentity): Mutable {
    const record: Mutable = existing ? (cloneData(existing, 'A record', { strict: false }) as Mutable) : { ...template };

    if (existing) {
        for (const field of allFields) {
            if (!owned.has(field)) continue;

            if (field in template) record[field] = template[field];
            else delete record[field];
        }
    }

    for (const [key, value] of Object.entries(structural)) {
        if (value === undefined) delete record[key];
        else record[key] = value;
    }

    const data: Mutable = isPlainObject(existing?.['data']) ? { ...(cloneData(existing?.['data'], 'Data', { strict: false }) as Mutable) } : {};

    if (template['data'] !== undefined) data[namespace] = template['data'];
    else delete data[namespace];

    if (Object.keys(data).length) record['data'] = data;
    else delete record['data'];

    const base = existing ? (isPlainObject(existing['extensions']) ? (cloneData(existing['extensions'], 'Extensions', { strict: false }) as Mutable) : {}) : isPlainObject(template['extensions']) ? { ...template['extensions'] } : {};

    record['extensions'] = { ...base, [DIAGRAM_DATA_EXTENSION]: { namespace: identity.namespace, kind: identity.kind, businessId: identity.businessId } };

    return record;
}

function flatten(mapping: DiagramDataMapping<unknown, unknown>, rows: readonly DiagramReadonly<unknown>[]): Flat[] {
    const flat: Flat[] = [];
    const byKey = new Map<string, Flat>();
    const register = (row: DiagramReadonly<unknown>, depth: number, parent: Flat | null): Flat => {
        const businessId = businessIdOf(
            call('id', () => mapping.id(row)),
            'id'
        );
        const key = identityKey('node', businessId);

        if (byKey.has(key)) throw new DiagramDataError('Two nodes share one business identity.');

        const entry: Flat = { row, businessId, key, depth, parent };

        byKey.set(key, entry);

        return entry;
    };

    if (mapping.children) {
        const walk = (items: readonly DiagramReadonly<unknown>[], depth: number, parent: Flat | null) => {
            for (const row of items) {
                const entry = register(row, depth, parent);

                flat.push(entry);

                const kids = call('children', () => mapping.children!(row));

                if (!Array.isArray(kids)) throw new DiagramDataError('The mapping callback "children" must return an array.');

                if (kids.length) {
                    if (depth + 1 >= DIAGRAM_DATA_LIMITS.depth) throw new DiagramDataError('The hierarchy is deeper than 32 levels.');

                    walk(deepFreeze(cloneData(kids, 'The child rows', { strict: false })) as readonly DiagramReadonly<unknown>[], depth + 1, entry);
                }

                if (flat.length > DIAGRAM_DATA_LIMITS.nodes) throw new DiagramDataError('The source has more than 1,000 nodes.');
            }
        };

        walk(rows, 0, null);

        return flat;
    }

    const entries = rows.map((row) => register(row, 0, null));

    if (!mapping.parentId) return entries;

    const parents = new Map<Flat, Flat | null>();

    for (const entry of entries) {
        const raw = call('parentId', () => mapping.parentId!(entry.row));

        if (raw === null) {
            parents.set(entry, null);
            continue;
        }

        const parent = byKey.get(identityKey('node', businessIdOf(raw, 'parentId')));

        if (!parent) throw new DiagramDataError('A node refers to a parent that is not in the source.');

        parents.set(entry, parent);
    }

    const children = new Map<Flat | null, Flat[]>();

    for (const entry of entries) {
        let steps = 0;

        for (let cursor = parents.get(entry); cursor; cursor = parents.get(cursor)) {
            if (++steps >= DIAGRAM_DATA_LIMITS.depth) throw new DiagramDataError('The hierarchy has a cycle or is deeper than 32 levels.');
        }

        entry.depth = steps;
        entry.parent = parents.get(entry) ?? null;
        children.set(entry.parent, [...(children.get(entry.parent) ?? []), entry]);
    }

    const emit = (parent: Flat | null) => {
        for (const entry of children.get(parent) ?? []) {
            flat.push(entry);
            emit(entry);
        }
    };

    emit(null);

    return flat;
}
