/**
 * The semantic page query: a bounded, model-backed companion to the virtualized canvas. It lists the nodes then the connectors of one
 * page in model order, with names, context and relationships, and never turns a connection into a tree child.
 *
 * @module diagram/core/semantic-query
 */
import type { DiagramConnectorRecord, DiagramModel, DiagramNodeRecord, DiagramReadonly, DiagramSemanticEntry, DiagramSemanticPage, DiagramSemanticQuery, DiagramSemanticText } from '@openng/optimus-ui/types/diagram';

type Node = DiagramReadonly<DiagramNodeRecord>;
type Connector = DiagramReadonly<DiagramConnectorRecord>;

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;
const MAX_SEARCH = 200;
const MAX_NAMES = 3;

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

const DEFAULT_TEXT: DiagramSemanticText = {
    connector: (source, target) => `Connection from ${source} to ${target}`,
    connectorFallback: (id) => `Connection ${id}`,
    hiddenLayer: (name) => `Hidden by the layer ${name}`,
    collapsedAncestor: (name) => `Collapsed inside ${name}`,
    unavailableInView: 'Not available in the current view',
    incoming: (count, names, more) => `${count} incoming ${plural(count, 'connection', 'connections')}: ${names.join(', ')}${more ? ' and more' : ''}`,
    outgoing: (count, names, more) => `${count} outgoing ${plural(count, 'connection', 'connections')}: ${names.join(', ')}${more ? ' and more' : ''}`,
    noConnections: 'No connections'
};

function resolveText(overrides: Partial<DiagramSemanticText> | undefined): DiagramSemanticText {
    const out: Record<string, unknown> = { ...DEFAULT_TEXT };

    for (const [key, value] of Object.entries(overrides ?? {})) if (value !== undefined && key in DEFAULT_TEXT && typeof value === typeof (DEFAULT_TEXT as unknown as Record<string, unknown>)[key]) out[key] = value;

    return out as unknown as DiagramSemanticText;
}

const nonEmpty = (value: unknown): string => (typeof value === 'string' && value.trim() ? value.trim() : '');

/** The name of a node: its `title` datum, its first nonempty label, or its ID. */
function nodeName(node: Node): string {
    return nonEmpty(node.data?.['title']) || node.labels.map((label) => nonEmpty(label.text)).find(Boolean) || node.id;
}

function clampLimit(value: unknown): number {
    const n = typeof value === 'number' && Number.isFinite(value) ? Math.floor(value) : DEFAULT_LIMIT;

    return n < 1 ? DEFAULT_LIMIT : Math.min(MAX_LIMIT, n);
}

/**
 * Queries the records of one page. `search` is a trimmed, case-insensitive substring over names, labels, port IDs and titles, record IDs, layer
 * names, ancestor names and the text of connected items. The result lists at most `limit` summaries (default 20, bounded to 1-50) from
 * `offset`; `isVisible` (when given) decides availability for records the model alone cannot judge, such as fully clipped ones.
 */
export function queryDiagramSemanticPage(model: DiagramReadonly<DiagramModel>, pageId: string, options: DiagramSemanticQuery = {}): DiagramSemanticPage {
    const text = resolveText(options.text);
    const page = model.pages.find((p) => p.id === pageId);
    const needle = (typeof options.search === 'string' ? options.search : '').trim().slice(0, MAX_SEARCH).toLowerCase();
    const limit = clampLimit(options.limit);
    const layers = new Map(model.layers.filter((l) => l.pageId === pageId).map((l) => [l.id, l]));
    const nodes = model.nodes.filter((n) => n.pageId === pageId);
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const connectors = model.connectors.filter((c) => c.pageId === pageId);
    const names = new Map(nodes.map((n) => [n.id, nodeName(n)]));
    const incoming = new Map<string, Connector[]>();
    const outgoing = new Map<string, Connector[]>();
    const push = (map: Map<string, Connector[]>, key: string, c: Connector) => {
        const list = map.get(key);

        if (list) list.push(c);
        else map.set(key, [c]);
    };

    for (const c of connectors) {
        if (c.source.kind === 'node') push(outgoing, c.source.nodeId, c);

        if (c.target.kind === 'node') push(incoming, c.target.nodeId, c);
    }

    const endpointName = (end: Connector['source']): string => (end.kind === 'node' ? (names.get(end.nodeId) ?? end.nodeId) : 'Free point');
    const connectorName = (c: Connector): string => c.labels.map((label) => nonEmpty(label.text)).find(Boolean) || text.connectorFallback(c.id, false);
    const ancestors = (node: Node): Node[] => {
        const out: Node[] = [];
        const seen = new Set<string>([node.id]);

        for (let p = node.parentId ? byId.get(node.parentId) : undefined; p && !seen.has(p.id); p = p.parentId ? byId.get(p.parentId) : undefined) {
            out.push(p);
            seen.add(p.id);
        }

        return out;
    };
    const summarize = (list: readonly Connector[], other: (c: Connector) => string, say: DiagramSemanticText['incoming']): string => say(list.length, list.slice(0, MAX_NAMES).map(other), list.length > MAX_NAMES);
    const availability = (id: string, layerId: string, chain: readonly Node[]): { available: boolean; unavailableReason?: string } => {
        const layer = layers.get(layerId);

        if (layer?.visible === false) return { available: false, unavailableReason: text.hiddenLayer(layer.name) };

        const collapsed = chain.find((a) => (a.container as { collapsed?: boolean } | undefined)?.collapsed === true);

        if (collapsed) return { available: false, unavailableReason: text.collapsedAncestor(names.get(collapsed.id) ?? collapsed.id) };

        if (options.isVisible && !options.isVisible(id)) return { available: false, unavailableReason: text.unavailableInView };

        return { available: true };
    };
    const matches: DiagramSemanticEntry[] = [];
    let total = 0;

    for (const node of nodes) {
        total++;

        const chain = ancestors(node);
        const layerName = layers.get(node.layerId)?.name ?? '';
        const name = names.get(node.id)!;
        const connected = [...(incoming.get(node.id) ?? []), ...(outgoing.get(node.id) ?? [])];

        if (needle) {
            const haystack = [
                name,
                node.id,
                layerName,
                ...node.labels.map((l) => l.text),
                ...node.ports.flatMap((p) => [p.id, nonEmpty(p.data?.['title'])]),
                ...chain.map((a) => names.get(a.id) ?? a.id),
                ...connected.flatMap((c) => [connectorName(c), endpointName(c.source), endpointName(c.target)])
            ];

            if (!haystack.some((value) => value && value.toLowerCase().includes(needle))) continue;
        }

        const inn = incoming.get(node.id) ?? [];
        const out = outgoing.get(node.id) ?? [];
        const relationship =
            inn.length || out.length ? [inn.length ? summarize(inn, (c) => endpointName(c.source), text.incoming) : '', out.length ? summarize(out, (c) => endpointName(c.target), text.outgoing) : ''].filter(Boolean).join('; ') : text.noConnections;

        matches.push({
            id: node.id,
            kind: 'node',
            name,
            context: [layerName, ...chain.map((a) => names.get(a.id) ?? a.id).reverse()].filter(Boolean).join(' / '),
            relationship,
            ...availability(node.id, node.layerId, chain)
        });
    }

    for (const c of connectors) {
        total++;

        const layerName = layers.get(c.layerId)?.name ?? '';
        const name = connectorName(c);
        const source = endpointName(c.source);
        const target = endpointName(c.target);
        const parent = c.parentId ? byId.get(c.parentId) : undefined;
        const chain = parent ? [parent, ...ancestors(parent)] : [];

        if (needle) {
            const haystack = [name, c.id, layerName, source, target, ...c.labels.map((l) => l.text), ...chain.map((a) => names.get(a.id) ?? a.id)];

            if (!haystack.some((value) => value && value.toLowerCase().includes(needle))) continue;
        }

        const ends = [c.source, c.target].filter((e): e is Extract<Connector['source'], { kind: 'node' }> => e.kind === 'node');
        const hiddenEnd = ends.map((e) => byId.get(e.nodeId)).find((n) => n && availability(n.id, n.layerId, ancestors(n)).available === false);
        const own = availability(c.id, c.layerId, chain);

        matches.push({
            id: c.id,
            kind: 'connector',
            name,
            context: [layerName, ...chain.map((a) => names.get(a.id) ?? a.id).reverse()].filter(Boolean).join(' / '),
            relationship: text.connector(source, target, false),
            ...(own.available && hiddenEnd ? availability(hiddenEnd.id, hiddenEnd.layerId, ancestors(hiddenEnd)) : own)
        });
    }

    const lastStart = matches.length ? Math.floor((matches.length - 1) / limit) * limit : 0;
    const requested = typeof options.offset === 'number' && Number.isFinite(options.offset) ? Math.max(0, Math.floor(options.offset)) : 0;
    const offset = Math.min(requested, lastStart);

    return { pageName: page?.name ?? '', total, matching: matches.length, offset, entries: matches.slice(offset, offset + limit) };
}
