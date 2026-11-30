import type {
    DiagramCollection,
    DiagramCollections,
    DiagramConnectorRecord,
    DiagramData,
    DiagramDiagnostic,
    DiagramDiagnosticCode,
    DiagramJsonValue,
    DiagramLayer,
    DiagramModel,
    DiagramModelLimits,
    DiagramNodeRecord,
    DiagramPage,
    DiagramRecord,
    DiagramResult
} from '@openng/optimus-ui/types/diagram';
import { isValidDiagramId } from './ids';
import { validateDiagramOrganization } from './organization-validate';
import { cloneJson, deepFreeze, isPlainObject, pointer } from './utils';

/** The native schema version. Optional fields are added without changing it. */
export const DIAGRAM_SCHEMA_VERSION = 1 as const;

/** Ceilings that keep a hostile or runaway document from exhausting the host. */
export const DIAGRAM_MODEL_LIMITS: Readonly<DiagramModelLimits> = Object.freeze({ textLength: 16_000_000, depth: 64, values: 1_000_000, records: 100_000 });

const MAX_DIAGNOSTICS = 100;
const COLLECTIONS: readonly DiagramCollection[] = ['pages', 'layers', 'nodes', 'connectors'];
const DECORATOR_KINDS = new Set(['arrow', 'diamond', 'circle', 'open-arrow', 'open-diamond', 'open-circle', 'slash', 'hollow-triangle', 'hollow-diamond', 'crow-foot']);
const COLOR_PATTERN = /^#(?:[0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

/** Collects diagnostics and tracks the resource budget of one validation run. */
export class DiagramValidationContext {
    readonly diagnostics: DiagramDiagnostic[] = [];
    values = 0;
    private limited = false;

    get ok(): boolean {
        return this.diagnostics.length === 0;
    }

    add(code: DiagramDiagnosticCode, path: string, message: string): void {
        if (this.diagnostics.length < MAX_DIAGNOSTICS) this.diagnostics.push({ code, path, message });
    }

    /** Counts one visited value; returns false once the budget is spent. */
    spend(path: string): boolean {
        if (++this.values > DIAGRAM_MODEL_LIMITS.values) {
            if (!this.limited) {
                this.limited = true;
                this.add('resource-limit', path, 'The model has too many values.');
            }

            return false;
        }

        return true;
    }
}

type Validator = (value: unknown, path: string, ctx: DiagramValidationContext) => unknown;
interface Spec {
    required: readonly string[];
    fields: Record<string, Validator>;
}

// Primitive validators

const str: Validator = (v, p, ctx) => {
    if (typeof v !== 'string') ctx.add('invalid-schema', p, 'Must be a string.');

    return v;
};

const nonEmptyStr: Validator = (v, p, ctx) => {
    if (typeof v !== 'string' || v.length === 0) ctx.add('invalid-schema', p, 'Must be a non-empty string.');

    return v;
};

const bool: Validator = (v, p, ctx) => {
    if (typeof v !== 'boolean') ctx.add('invalid-schema', p, 'Must be a boolean.');

    return v;
};

const id: Validator = (v, p, ctx) => {
    if (!isValidDiagramId(v)) ctx.add('invalid-id', p, 'Must be 1-128 ASCII letters, digits, dots, colons, underscores or hyphens, starting with a letter or digit.');

    return v;
};

const finite =
    (code: DiagramDiagnosticCode = 'invalid-geometry', min?: number, positive = false): Validator =>
    (v, p, ctx) => {
        if (typeof v !== 'number') ctx.add('invalid-schema', p, 'Must be a number.');
        else if (!Number.isFinite(v)) ctx.add(code, p, 'Must be a finite number.');
        else if (positive && v <= 0) ctx.add(code, p, 'Must be greater than zero.');
        else if (min !== undefined && v < min) ctx.add(code, p, `Must be at least ${min}.`);

        return v;
    };

const oneOf =
    (...values: string[]): Validator =>
    (v, p, ctx) => {
        if (typeof v !== 'string' || !values.includes(v)) ctx.add('invalid-schema', p, `Must be one of: ${values.join(', ')}.`);

        return v;
    };

function normalizeObject(input: unknown, path: string, ctx: DiagramValidationContext, spec: Spec): Record<string, unknown> {
    const out: Record<string, unknown> = {};

    if (!isPlainObject(input)) {
        ctx.add('invalid-schema', path, 'Must be an object.');

        return out;
    }

    if (!ctx.spend(path)) return out;

    for (const key of spec.required) {
        if (!Object.prototype.hasOwnProperty.call(input, key) || input[key] === undefined) ctx.add('invalid-schema', pointer(path, key), 'Missing required property.');
    }

    for (const key of Object.keys(input)) {
        const value = input[key];

        if (value === undefined) continue;

        const validator = spec.fields[key];

        if (!validator) {
            ctx.add('invalid-schema', path, 'Unknown property.');
            continue;
        }

        out[key] = validator(value, pointer(path, key), ctx);
    }

    return out;
}

function array(item: Validator, max = DIAGRAM_MODEL_LIMITS.records): Validator {
    return (v, p, ctx) => {
        if (!Array.isArray(v)) {
            ctx.add('invalid-schema', p, 'Must be an array.');

            return [];
        }

        if (v.length > max) {
            ctx.add('resource-limit', p, 'The array is too long.');

            return [];
        }

        const out: unknown[] = [];

        for (let i = 0; i < v.length; i++) {
            if (!(i in v)) {
                ctx.add('invalid-schema', pointer(p, i), 'Must not be a sparse array.');
                continue;
            }

            out.push(item(v[i], pointer(p, i), ctx));
        }

        return out;
    };
}

/** Validates and copies inert JSON: no functions, `undefined`, cycles or non-finite numbers, within the depth and value budget. */
function jsonValue(value: unknown, path: string, ctx: DiagramValidationContext, depth: number, stack: Set<object>): DiagramJsonValue {
    if (!ctx.spend(path)) return null;

    if (value === null || typeof value === 'boolean' || typeof value === 'string') return value as DiagramJsonValue;

    if (typeof value === 'number') {
        if (!Number.isFinite(value)) ctx.add('invalid-schema', path, 'Numbers must be finite.');

        return value;
    }

    if (typeof value !== 'object') {
        ctx.add('invalid-schema', path, 'Must be inert JSON.');

        return null;
    }

    if (depth >= DIAGRAM_MODEL_LIMITS.depth) {
        ctx.add('resource-limit', path, 'The value is nested too deeply.');

        return null;
    }

    if (stack.has(value)) {
        ctx.add('invalid-schema', path, 'Must not contain cycles.');

        return null;
    }

    stack.add(value);

    try {
        if (Array.isArray(value)) {
            const out: DiagramJsonValue[] = [];

            for (let i = 0; i < value.length; i++) {
                if (!(i in value)) {
                    ctx.add('invalid-schema', pointer(path, i), 'Must not be a sparse array.');
                    continue;
                }

                out.push(jsonValue(value[i], pointer(path, i), ctx, depth + 1, stack));
            }

            return out;
        }

        if (!isPlainObject(value)) {
            ctx.add('invalid-schema', path, 'Must be inert JSON.');

            return null;
        }

        const out: { [key: string]: DiagramJsonValue } = {};

        for (const key of Object.keys(value)) {
            if (key === '__proto__') {
                ctx.add('invalid-schema', path, 'Contains a forbidden key.');
                continue;
            }

            const item = value[key];

            if (item === undefined) {
                ctx.add('invalid-schema', pointer(path, key), 'Must not be undefined.');
                continue;
            }

            out[key] = jsonValue(item, pointer(path, key), ctx, depth + 1, stack);
        }

        return out;
    } finally {
        stack.delete(value);
    }
}

const data: Validator = (v, p, ctx) => {
    if (!isPlainObject(v)) {
        ctx.add('invalid-schema', p, 'Must be an object of JSON values.');

        return {};
    }

    return jsonValue(v, p, ctx, 1, new Set()) as DiagramData;
};

// Structural validators

const point: Validator = (v, p, ctx) => normalizeObject(v, p, ctx, { required: ['x', 'y'], fields: { x: finite(), y: finite() } });

const bounds: Validator = (v, p, ctx) =>
    normalizeObject(v, p, ctx, { required: ['x', 'y', 'width', 'height'], fields: { x: finite(), y: finite(), width: finite('invalid-geometry', undefined, true), height: finite('invalid-geometry', undefined, true) } });

const points = array(point);

const strokeDash: Validator = (v, p, ctx) => {
    if (!Array.isArray(v) || v.length < 1 || v.length > 8) {
        ctx.add('invalid-schema', p, 'Must be 1-8 lengths.');

        return v;
    }

    let positive = false;

    v.forEach((n, i) => {
        if (typeof n === 'number' && n > 0) positive = true;

        if (typeof n !== 'number' || !Number.isFinite(n) || n < 0 || n > 64) ctx.add('invalid-schema', pointer(p, i), 'Must be a length from 0 to 64.');
    });

    if (!positive) ctx.add('invalid-schema', p, 'At least one length must be above zero.');

    return [...v];
};

const portSpec: Spec = {
    required: ['id', 'position'],
    fields: {
        id,
        position: point,
        mode: oneOf('fixed', 'dynamic'),
        direction: oneOf('in', 'out', 'input', 'output', 'both'),
        connectionType: str,
        capacity: finite('invalid-schema', 0),
        data,
        extensions: data
    }
};

const port: Validator = (v, p, ctx) => {
    const out = normalizeObject(v, p, ctx, portSpec);
    const position = out['position'] as { x: number; y: number } | undefined;

    // A dynamic port is a fraction of the node's size, so anything outside 0-1 is a mistake rather than a style choice.
    if (out['mode'] === 'dynamic' && position && (position.x < 0 || position.x > 1 || position.y < 0 || position.y > 1)) ctx.add('invalid-geometry', pointer(p, 'position'), 'A dynamic port position must be a fraction from 0 to 1.');

    return out;
};

const fontSpec: Spec = {
    required: [],
    fields: {
        family: str,
        size: finite('invalid-schema', undefined, true),
        weight: finite('invalid-schema', 0),
        color: (v, p, ctx) => (typeof v === 'string' && COLOR_PATTERN.test(v) ? v : (ctx.add('invalid-schema', p, 'Must be #RGB or #RRGGBB.'), v))
    }
};
const font: Validator = (v, p, ctx) => normalizeObject(v, p, ctx, fontSpec);

const pathSpec: Spec = {
    required: ['fraction'],
    fields: { fraction: finite('invalid-schema', 0), offset: finite('invalid-schema'), tangentOffset: finite('invalid-schema'), rotate: oneOf('none', 'tangent', 'upright') }
};

const labelPath: Validator = (v, p, ctx) => {
    const out = normalizeObject(v, p, ctx, pathSpec);

    if (typeof out['fraction'] === 'number' && out['fraction'] > 1) ctx.add('invalid-schema', pointer(p, 'fraction'), 'Must be at most 1.');

    return out;
};

function labelSpec(owner: 'node' | 'connector'): Spec {
    const fields: Record<string, Validator> = {
        id,
        text: str,
        position: point,
        stacking: oneOf('owner', 'layer'),
        align: oneOf('start', 'center', 'end'),
        verticalAlign: oneOf('baseline', 'top', 'middle', 'bottom'),
        rotation: finite('invalid-schema'),
        font,
        data,
        extensions: data
    };

    if (owner === 'node') fields['layout'] = oneOf('centered-inside');
    else fields['path'] = labelPath;

    return { required: ['id', 'text', 'position'], fields };
}

const compartmentRowSpec: Spec = { required: ['id', 'text'], fields: { id, text: str, bold: bool, italic: bool, underline: bool, leftPortId: id, rightPortId: id } };
const compartmentRow: Validator = (v, p, ctx) => normalizeObject(v, p, ctx, compartmentRowSpec);
const compartmentSpec: Spec = { required: ['id', 'title', 'rows'], fields: { id, title: str, subtitle: str, emphasis: bool, collapsed: bool, rows: array(compartmentRow) } };
const compartment: Validator = (v, p, ctx) => normalizeObject(v, p, ctx, compartmentSpec);

const nodeLabel: Validator = (v, p, ctx) => normalizeObject(v, p, ctx, labelSpec('node'));
const connectorLabel: Validator = (v, p, ctx) => normalizeObject(v, p, ctx, labelSpec('connector'));

const containerSpec: Spec = {
    required: [],
    fields: {
        sizing: oneOf('fixed', 'children'),
        padding: finite('invalid-schema', 0),
        layout: oneOf('none', 'row', 'column'),
        gap: finite('invalid-schema', 0),
        collapsed: bool,
        clip: bool,
        containment: oneOf('none', 'inside'),
        minWidth: finite('invalid-schema', 0.01),
        minHeight: finite('invalid-schema', 0.01)
    }
};
const sizedEntry = (): Spec => ({ required: ['id', 'name', 'size'], fields: { id, name: str, size: finite('invalid-geometry', 32), minSize: finite('invalid-geometry', 32), collapsed: bool } });
const poolSpec: Spec = {
    required: ['orientation', 'lanes', 'phases'],
    fields: {
        orientation: oneOf('horizontal', 'vertical'),
        length: finite('invalid-geometry', 0),
        headerSize: finite('invalid-geometry', 0),
        headerPosition: oneOf('top', 'left'),
        laneHeaderSize: finite('invalid-geometry', 0),
        phaseHeaderSize: finite('invalid-geometry', 0),
        lanes: array((v, p, ctx) => normalizeObject(v, p, ctx, sizedEntry())),
        phases: array((v, p, ctx) => {
            const out = normalizeObject(v, p, ctx, { ...sizedEntry(), fields: { ...sizedEntry().fields } });

            if ('collapsed' in out) ctx.add('invalid-schema', pointer(p, 'collapsed'), 'A phase cannot be collapsed.');

            return out;
        })
    }
};
const attachmentSpec: Spec = { required: ['nodeId', 'side', 'offset'], fields: { nodeId: id, side: oneOf('top', 'right', 'bottom', 'left'), offset: finite() } };
const linkSpec: Spec = { required: ['pageId'], fields: { pageId: id, nodeId: id } };

const frame: Validator = (v, p, ctx) => {
    if (v !== true) ctx.add('invalid-schema', p, 'Must be true when present.');

    return v;
};

const endpoint: Validator = (v, p, ctx) => {
    if (!isPlainObject(v)) {
        ctx.add('invalid-schema', p, 'Must be an object.');

        return v;
    }

    if (v['kind'] === 'point') return normalizeObject(v, p, ctx, { required: ['kind', 'point'], fields: { kind: oneOf('point'), point } });

    if (v['kind'] === 'node') return normalizeObject(v, p, ctx, { required: ['kind', 'nodeId'], fields: { kind: oneOf('node'), nodeId: id, portId: id } });

    ctx.add('invalid-schema', pointer(p, 'kind'), 'Must be one of: point, node.');

    return v;
};

const decorator: Validator = (v, p, ctx) => {
    const out = normalizeObject(v, p, ctx, { required: ['kind', 'size'], fields: { kind: oneOf(...DECORATOR_KINDS), size: finite('invalid-schema', undefined, true), cardinality: str } });

    return out;
};

const adornment: Validator = (v, p, ctx) => normalizeObject(v, p, ctx, { required: ['outline', 'strokes', 'fill'], fields: { outline: points, strokes: array(points), fill: oneOf('surface', 'muted') } });

const controls: Validator = (v, p, ctx) => normalizeObject(v, p, ctx, { required: ['control1', 'control2'], fields: { control1: point, control2: point } });

const SPECS: { [K in DiagramCollection]: Spec } = {
    pages: { required: ['id', 'name'], fields: { id, name: str, data, extensions: data } },
    layers: { required: ['id', 'pageId', 'name'], fields: { id, pageId: id, name: str, visible: bool, locked: bool, data, extensions: data } },
    nodes: {
        required: ['id', 'pageId', 'layerId', 'type', 'bounds', 'rotation', 'ports', 'labels'],
        fields: {
            id,
            pageId: id,
            layerId: id,
            type: nonEmptyStr,
            bounds,
            rotation: finite(),
            ports: array(port),
            labels: array(nodeLabel),
            parentId: id,
            container: (v, p, ctx) => normalizeObject(v, p, ctx, containerSpec),
            attachment: (v, p, ctx) => normalizeObject(v, p, ctx, attachmentSpec),
            frame,
            compartments: array(compartment),
            link: (v, p, ctx) => normalizeObject(v, p, ctx, linkSpec),
            pool: (v, p, ctx) => normalizeObject(v, p, ctx, poolSpec),
            laneOf: id,
            phaseId: id,
            data,
            extensions: data
        }
    },
    connectors: {
        required: ['id', 'pageId', 'layerId', 'type', 'source', 'target', 'waypoints', 'labels'],
        fields: {
            id,
            pageId: id,
            layerId: id,
            type: nonEmptyStr,
            source: endpoint,
            target: endpoint,
            waypoints: points,
            parentId: id,
            controls,
            strokeDash,
            lineCap: oneOf('butt', 'round', 'square'),
            midpointAdornment: adornment,
            sourceDecorator: decorator,
            targetDecorator: decorator,
            labels: array(connectorLabel),
            data,
            extensions: data
        }
    }
};

/**
 * Validates one record of `collection` and returns a detached copy. References to other records are not checked here; that needs the whole model
 * and is done by {@link validateDiagramReferences}.
 */
export function normalizeDiagramRecord<K extends DiagramCollection>(collection: K, input: unknown, path: string, ctx: DiagramValidationContext): DiagramCollections[K] {
    return normalizeObject(input, path, ctx, SPECS[collection]) as unknown as DiagramCollections[K];
}

const MODEL_FIELDS: Spec = {
    required: ['schemaVersion', 'id', 'pages', 'layers', 'nodes', 'connectors'],
    fields: {
        schemaVersion: (v) => v,
        id,
        pages: () => undefined,
        layers: () => undefined,
        nodes: () => undefined,
        connectors: () => undefined,
        data,
        extensions: data
    }
};

/** Everything that is not a collection: the metadata of the model. */
export function pickMetadata(model: DiagramModel): Omit<DiagramModel, DiagramCollection> {
    const { pages: _pages, layers: _layers, nodes: _nodes, connectors: _connectors, ...rest } = model;

    return rest;
}

interface NodeIndexEntry {
    node: DiagramNodeRecord;
    index: number;
}

/**
 * Checks the rules that span records: unique IDs across records, nested ports and labels, and every reference (page, layer, parent, endpoint, port,
 * attachment, link), plus ownership and attachment cycles.
 */
export function validateDiagramReferences(model: DiagramModel, ctx: DiagramValidationContext): void {
    const seen = new Set<string>();
    const claim = (value: string, path: string) => {
        if (seen.has(value)) ctx.add('duplicate-id', path, 'The ID is already used by another record, port or label.');
        else seen.add(value);
    };
    const pages = new Set<string>();
    const layers = new Map<string, DiagramLayer>();
    const nodes = new Map<string, NodeIndexEntry>();

    model.pages.forEach((page, i) => {
        claim(page.id, `/pages/${i}/id`);
        pages.add(page.id);
    });
    model.layers.forEach((layer, i) => {
        claim(layer.id, `/layers/${i}/id`);
        layers.set(layer.id, layer);
    });
    model.nodes.forEach((node, i) => {
        claim(node.id, `/nodes/${i}/id`);
        nodes.set(node.id, { node, index: i });
        node.ports.forEach((p, j) => claim(p.id, `/nodes/${i}/ports/${j}/id`));
        node.labels.forEach((l, j) => claim(l.id, `/nodes/${i}/labels/${j}/id`));
        node.compartments?.forEach((c, j) => {
            claim(c.id, `/nodes/${i}/compartments/${j}/id`);
            c.rows.forEach((r, k) => {
                claim(r.id, `/nodes/${i}/compartments/${j}/rows/${k}/id`);

                for (const side of ['leftPortId', 'rightPortId'] as const) {
                    const portId = r[side];

                    if (portId !== undefined && !node.ports.some((p) => p.id === portId)) ctx.add('invalid-reference', `/nodes/${i}/compartments/${j}/rows/${k}/${side}`, 'The port does not exist on that node.');
                }
            });
        });
    });
    model.connectors.forEach((connector, i) => {
        claim(connector.id, `/connectors/${i}/id`);
        connector.labels.forEach((l, j) => claim(l.id, `/connectors/${i}/labels/${j}/id`));
    });

    model.layers.forEach((layer, i) => {
        if (!pages.has(layer.pageId)) ctx.add('invalid-reference', `/layers/${i}/pageId`, 'The page does not exist.');
    });

    const checkOwner = (record: DiagramNodeRecord | DiagramConnectorRecord, base: string) => {
        if (!pages.has(record.pageId)) ctx.add('invalid-reference', `${base}/pageId`, 'The page does not exist.');

        const layer = layers.get(record.layerId);

        if (!layer) ctx.add('invalid-reference', `${base}/layerId`, 'The layer does not exist.');
        else if (layer.pageId !== record.pageId) ctx.add('invalid-reference', `${base}/layerId`, 'The layer belongs to another page.');

        if (record.parentId !== undefined) {
            const parent = nodes.get(record.parentId)?.node;

            if (!parent) ctx.add('invalid-reference', `${base}/parentId`, 'The parent node does not exist.');
            else if (parent.id === record.id) ctx.add('ownership-cycle', `${base}/parentId`, 'A node cannot be its own parent.');
            else if (parent.pageId !== record.pageId) ctx.add('invalid-reference', `${base}/parentId`, 'The parent node is on another page.');
            else if (parent.frame) ctx.add('invalid-reference', `${base}/parentId`, 'A frame cannot have children.');
        }
    };

    model.nodes.forEach((node, i) => {
        const base = `/nodes/${i}`;

        checkOwner(node, base);

        if (node.attachment) {
            const host = nodes.get(node.attachment.nodeId)?.node;

            if (!host) ctx.add('invalid-reference', `${base}/attachment/nodeId`, 'The host node does not exist.');
            else if (host.id === node.id) ctx.add('ownership-cycle', `${base}/attachment/nodeId`, 'A node cannot be attached to itself.');
            else if (host.pageId !== node.pageId) ctx.add('invalid-reference', `${base}/attachment/nodeId`, 'The host node is on another page.');
        }

        if (node.link) {
            if (!pages.has(node.link.pageId)) ctx.add('invalid-reference', `${base}/link/pageId`, 'The page does not exist.');
            else if (node.link.nodeId !== undefined) {
                const target = nodes.get(node.link.nodeId)?.node;

                if (!target || target.pageId !== node.link.pageId) ctx.add('invalid-reference', `${base}/link/nodeId`, 'The node does not exist on that page.');
            }
        }
    });

    // Both chains are followed with a visited set, so a cycle is reported once per member without looping.
    const followChain = (start: DiagramNodeRecord, next: (node: DiagramNodeRecord) => string | undefined, path: (i: number) => string) => {
        const trail = new Set<string>([start.id]);
        let current = next(start);

        // A direct self reference is reported where it is found; the walk is for longer loops.
        if (current === start.id) return;

        while (current !== undefined) {
            if (trail.has(current)) {
                ctx.add('ownership-cycle', path(nodes.get(start.id)!.index), 'The chain forms a cycle.');

                return;
            }

            trail.add(current);
            current = nodes.get(current) ? next(nodes.get(current)!.node) : undefined;
        }
    };

    for (const { node } of nodes.values()) {
        followChain(
            node,
            (n) => n.parentId,
            (i) => `/nodes/${i}/parentId`
        );
        followChain(
            node,
            (n) => n.attachment?.nodeId,
            (i) => `/nodes/${i}/attachment/nodeId`
        );
    }

    model.connectors.forEach((connector, i) => {
        const base = `/connectors/${i}`;

        checkOwner(connector, base);

        for (const side of ['source', 'target'] as const) {
            const end = connector[side];

            if (end.kind !== 'node') continue;

            const node = nodes.get(end.nodeId)?.node;

            if (!node) ctx.add('invalid-reference', `${base}/${side}/nodeId`, 'The node does not exist.');
            else if (node.pageId !== connector.pageId) ctx.add('invalid-reference', `${base}/${side}/nodeId`, 'The node is on another page.');
            else if (node.frame) ctx.add('invalid-reference', `${base}/${side}/nodeId`, 'A frame cannot be connected.');
            else if (end.portId !== undefined && !node.ports.some((p) => p.id === end.portId)) ctx.add('invalid-reference', `${base}/${side}/portId`, 'The port does not exist on that node.');
        }
    });

    validateDiagramOrganization(model, ctx);
}

/**
 * Validates an unknown candidate in full and returns a detached copy of it, optionally frozen. This is the single entry that the public
 * validator, the store and the codecs share.
 */
export function normalizeDiagramModel(input: unknown, options: { freeze?: boolean } = {}): DiagramResult<DiagramModel> {
    const ctx = new DiagramValidationContext();

    if (!isPlainObject(input)) {
        ctx.add('invalid-schema', '', 'The model must be an object.');

        return { ok: false, diagnostics: ctx.diagnostics };
    }

    if (!Object.prototype.hasOwnProperty.call(input, 'schemaVersion')) {
        ctx.add('invalid-schema', '/schemaVersion', 'Missing required property.');

        return { ok: false, diagnostics: ctx.diagnostics };
    }

    if (input['schemaVersion'] !== DIAGRAM_SCHEMA_VERSION) {
        ctx.add('unsupported-version', '/schemaVersion', `Only schema version ${DIAGRAM_SCHEMA_VERSION} is supported.`);

        return { ok: false, diagnostics: ctx.diagnostics };
    }

    const out = normalizeObject(input, '', ctx, MODEL_FIELDS);
    let records = 0;

    for (const collection of COLLECTIONS) {
        const raw = input[collection];

        if (raw === undefined) continue;

        if (!Array.isArray(raw)) {
            ctx.add('invalid-schema', `/${collection}`, 'Must be an array.');
            continue;
        }

        records += raw.length;

        if (records > DIAGRAM_MODEL_LIMITS.records) {
            ctx.add('resource-limit', `/${collection}`, 'The model has too many records.');
            break;
        }

        const items: unknown[] = [];

        for (let i = 0; i < raw.length; i++) {
            if (!(i in raw)) {
                ctx.add('invalid-schema', `/${collection}/${i}`, 'Must not be a sparse array.');
                continue;
            }

            items.push(normalizeDiagramRecord(collection, raw[i], `/${collection}/${i}`, ctx));
        }

        out[collection] = items;
    }

    if (!ctx.ok) return { ok: false, diagnostics: ctx.diagnostics };

    // Key order of the input is kept for the metadata, but the collections always read in the same order.
    const model = out as unknown as DiagramModel;

    validateDiagramReferences(model, ctx);

    if (!ctx.ok) return { ok: false, diagnostics: ctx.diagnostics };

    return { ok: true, value: options.freeze ? deepFreeze(model) : model };
}

/** Builds a model of the current schema version from its parts and validates it. */
export function createDiagramModel(parts: Omit<DiagramModel, 'schemaVersion'>): DiagramResult<DiagramModel> {
    return normalizeDiagramModel({ schemaVersion: DIAGRAM_SCHEMA_VERSION, ...parts });
}

/**
 * Validates a candidate: schema, versions, ID uniqueness, geometry, references, ownership cycles, JSON-safety and resource limits. The result is a
 * detached copy. Diagnostics carry JSON Pointer paths and fixed messages, never the offending values.
 */
export function validateDiagramModel(input: unknown): DiagramResult<DiagramModel> {
    return normalizeDiagramModel(input);
}

/** Validates a model and returns it as JSON text. */
export function serializeDiagramModel(model: unknown): DiagramResult<string> {
    const result = normalizeDiagramModel(model);

    if (result.ok === false) return result;

    const text = JSON.stringify(result.value);

    if (text.length > DIAGRAM_MODEL_LIMITS.textLength) return { ok: false, diagnostics: [{ code: 'resource-limit', path: '', message: 'The serialized model is too large.' }] };

    return { ok: true, value: text };
}

/** Parses and validates JSON text without committing anything. */
export function deserializeDiagramModel(text: string): DiagramResult<DiagramModel> {
    if (typeof text !== 'string') return { ok: false, diagnostics: [{ code: 'invalid-json', path: '', message: 'The input must be text.' }] };

    if (text.length > DIAGRAM_MODEL_LIMITS.textLength) return { ok: false, diagnostics: [{ code: 'resource-limit', path: '', message: 'The text is too large.' }] };

    let parsed: unknown;

    try {
        parsed = JSON.parse(text);
    } catch {
        return { ok: false, diagnostics: [{ code: 'invalid-json', path: '', message: 'The text is not valid JSON.' }] };
    }

    return normalizeDiagramModel(parsed);
}

/** A detached copy of a record, for callers that need to edit what the store handed out. */
export function cloneDiagramRecord<T extends DiagramRecord | DiagramPage | DiagramLayer>(record: T): T {
    return cloneJson(record);
}
