/**
 * Scene projection: turns a model snapshot of one page into world-space geometry (node transforms and bounds, ports,
 * labels, connector routes and decorations), incrementally when a commit touches only a few records.
 *
 * Pure TypeScript. Presentation inputs (measurements, previews, route overrides) come in through `DiagramSceneOptions`.
 *
 * @module diagram/core/scene
 */
import type { DiagramBounds, DiagramConnectorRecord, DiagramDiagnostic, DiagramEndpoint, DiagramModel, DiagramNodeRecord, DiagramPathKind, DiagramPoint, DiagramReadonly, DiagramResult } from '@openng/optimus-ui/types/diagram';
import type {
    DiagramPaintItem,
    DiagramPath,
    DiagramRouteDiagnostic,
    DiagramRouteResult,
    DiagramRouteSide,
    DiagramRoutingTicket,
    DiagramScene,
    DiagramSceneCache,
    DiagramSceneChange,
    DiagramSceneConnector,
    DiagramSceneLabel,
    DiagramSceneNode,
    DiagramSceneOptions
} from '@openng/optimus-ui/types/diagram';
import {
    applyMatrix,
    applyMatrixToVector,
    boundsFromPoints,
    createDiagramSpatialIndex,
    effectiveNodeGeometry,
    invertMatrix,
    isFiniteBounds,
    nodeWorldMatrix,
    pointsEqual,
    rayExitPolygon,
    resolveRotationOrigin,
    transformBounds,
    unionAllBounds,
    unionBounds,
    boundsIntersect,
    boundsCenter,
    identityMatrix,
    type DiagramEffectiveGeometry
} from './geometry';
import { diagramAttachmentBounds } from './attachment';
import { layoutDiagramCompartments } from './compartments';
import { bodyDockSide, resolveDiagramPortSide, resolveDiagramPorts } from './ports';
import { normalizeRoutingOptions, routeDiagramOrthogonal } from './routing';
import { busParentSide, busReportSide, busTopologyViolations, normalizeBusOptions, planDiagramBus, type BusMember, type BusSettings } from './routing-bus';
import { bridgeDiagramRoute } from './routing-bridge';
import { diagramPathDecorators } from './routing-decorators';
import { createDiagramPath, pathFromPoints, diagramPathBounds, diagramPathEndpoints, diagramPathPointAt, isContinuousDiagramPath, sideVector } from './routing-path';
import { placeConnectorLabel, placeNodeLabel } from './scene-label';
import { diagramPaintOrder, hitDiagramConnector, hitDiagramLabel, hitDiagramNode } from './scene-hit';
import { diagramShapeBoundaryPoint, diagramShapePolygon } from './shapes';
import { rotatedExtent } from './organization-validate';
import { layoutDiagramPool } from './swimlane-layout';

type Model = DiagramReadonly<DiagramModel>;
type NodeRec = DiagramReadonly<DiagramNodeRecord>;
type ConnRec = DiagramReadonly<DiagramConnectorRecord>;

const PATH_KINDS: readonly string[] = ['straight', 'polyline', 'orthogonal', 'bezier'];
const diag = (code: DiagramDiagnostic['code'], path: string, message: string): DiagramDiagnostic => ({ code, path, message });

/** The points of a decoration or an adornment outline, grown into bounds. */
function pointsBounds(shapes: readonly (readonly DiagramPoint[])[]): DiagramBounds | null {
    return boundsFromPoints(shapes.flat());
}

/** Whether an axis-aligned polyline passes through the inside of any of the rectangles. */
function polylineHitsBounds(points: readonly DiagramPoint[], boxes: readonly DiagramBounds[]): boolean {
    for (let i = 0; i < points.length - 1; i++) {
        const a = points[i];
        const b = points[i + 1];
        const seg = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) };
        for (const box of boxes) if (seg.x < box.x + box.width - 1e-6 && seg.x + seg.width > box.x + 1e-6 && seg.y < box.y + box.height - 1e-6 && seg.y + seg.height > box.y + 1e-6) return true;
    }
    return false;
}

// ---- engine ---------------------------------------------------------------------------------------------------------

class SceneEngine implements DiagramSceneCache {
    revision = 0;
    diagnostics: DiagramDiagnostic[] = [];
    layerIds: string[] = [];
    worldBounds: DiagramBounds | null = null;
    routingPending = false;
    /** The generation of the latest routing ticket. */
    private generation = 0;
    private modelRevision = 0;
    routingMetrics = { batches: 0, lastMs: 0, maxMs: 0, totalMs: 0 };

    /** Routes and bridges that wait for `settleRouting`. */
    get routingWork(): { routes: number; bridges: number } {
        const routes = this.pending.size;
        return { routes, bridges: routes && normalizeRoutingOptions(this.options.routing).bridgeRadius > 0 ? routes : 0 };
    }
    orderedIds: string[] = [];

    readonly nodes = new Map<string, DiagramSceneNode>();
    readonly connectors = new Map<string, DiagramSceneConnector>();

    private model!: Model;
    private options: DiagramSceneOptions;
    private nodeRecs = new Map<string, NodeRec>();
    private connRecs = new Map<string, ConnRec>();
    private nodeOrder: string[] = [];
    private connOrder: string[] = [];
    private children = new Map<string, string[]>();
    private byNode = new Map<string, Set<string>>();
    private hiddenLayers = new Set<string>();
    private nodeIndex = createDiagramSpatialIndex();
    private connIndex = createDiagramSpatialIndex();
    private pending = new Set<string>();
    private busEligible = new Map<string, string>();
    private busGroups = new Map<string, string[]>();
    private busRefused = new Set<string>();
    private busSettings: BusSettings | null = null;
    private busError = '';
    private busPlans = new Map<string, Map<string, { points?: DiagramPoint[]; diagnostic?: DiagramRouteDiagnostic }>>();
    private rank = new Map<string, number>();
    private order: DiagramPaintItem[] = [];
    private snap: DiagramReadonly<DiagramScene> | null = null;
    private listeners = new Set<(change: DiagramSceneChange) => void>();
    private disposed = false;

    constructor(
        readonly pageId: string,
        options: DiagramSceneOptions
    ) {
        this.options = options;
    }

    // ---- public --------------------------------------------------------------------------------------------------

    get counters() {
        return { nodes: this.nodes.size, connectors: this.connectors.size, nodeIndex: this.nodeIndex.stats(), connectorIndex: this.connIndex.stats() };
    }

    update(model: Model, ids: readonly string[] = []): DiagramSceneChange {
        const forced = new Set(ids);
        const prevNodeRecs = this.nodeRecs;
        const prevConnRecs = this.connRecs;
        this.model = model;
        this.modelRevision++;
        this.index();
        const dirtyNodes = new Set<string>();
        const dirtyConns = new Set<string>();
        const removedNodes: string[] = [];
        const removedConns: string[] = [];
        const oldBounds: DiagramBounds[] = [];
        for (const [id, rec] of this.nodeRecs) if (prevNodeRecs.get(id) !== rec || forced.has(id) || !this.nodes.has(id)) dirtyNodes.add(id);
        for (const [id, rec] of this.connRecs) if (prevConnRecs.get(id) !== rec || forced.has(id) || !this.connectors.has(id)) dirtyConns.add(id);
        for (const id of [...this.nodes.keys()])
            if (!this.nodeRecs.has(id)) {
                removedNodes.push(id);
                oldBounds.push(this.nodes.get(id)!.worldBounds);
            }
        for (const id of [...this.connectors.keys()]) if (!this.connRecs.has(id)) removedConns.push(id);
        return this.apply(dirtyNodes, dirtyConns, removedNodes, removedConns, oldBounds, true);
    }

    configure(options: DiagramSceneOptions): DiagramSceneChange {
        this.options = options;
        return this.apply(new Set(this.nodeRecs.keys()), new Set(this.connRecs.keys()), [], [], [], false);
    }

    /** Records a size measurement for a node and recomputes it; a later `configure` replaces it with the measured values. */
    measure(id: string, size: { width: number; height: number }): boolean {
        if (!this.nodeRecs.has(id) || !Number.isFinite(size.width) || !Number.isFinite(size.height) || size.width <= 0 || size.height <= 0) return false;

        const measurements = new Map(this.options.measurements ?? []);

        measurements.set(id, { ...measurements.get(id), width: size.width, height: size.height });
        this.options = { ...this.options, measurements };
        this.invalidate([id]);

        return true;
    }

    invalidate(ids: readonly string[]): DiagramSceneChange {
        const nodes = new Set<string>();
        const conns = new Set<string>();
        for (const id of ids) {
            if (this.nodeRecs.has(id)) nodes.add(id);
            else if (this.connRecs.has(id)) conns.add(id);
        }
        return this.apply(nodes, conns, [], [], [], false);
    }

    prepareRouting(): DiagramRoutingTicket {
        return { pageId: this.pageId, modelRevision: this.modelRevision, geometryRevision: this.revision, generation: ++this.generation };
    }

    cancelRouting(ticket?: DiagramRoutingTicket): void {
        if (!ticket || ticket.generation === this.generation) this.generation++;
    }

    settleRouting(ticket?: DiagramRoutingTicket): boolean {
        if (ticket && (ticket.pageId !== this.pageId || ticket.generation !== this.generation || ticket.modelRevision !== this.modelRevision || ticket.geometryRevision !== this.revision)) return false;
        if (!this.pending.size || this.disposed) return false;
        const started = typeof performance === 'undefined' ? Date.now() : performance.now();
        const ids = this.connOrder.filter((id) => this.pending.has(id));
        this.pending.clear();
        this.busPlans.clear();
        const changed: string[] = [];
        for (const id of ids) {
            const rec = this.connRecs.get(id);
            if (!rec) continue;
            const scene = this.projectConnector(rec, false);
            if (scene) {
                this.connectors.set(id, scene);
                this.connIndex.set(id, this.connectorExtent(scene));
                changed.push(id);
            }
        }
        this.routingPending = this.pending.size > 0;
        this.finish();
        this.emit({ revision: ++this.revision, nodeIds: [], connectorIds: changed });
        const ms = (typeof performance === 'undefined' ? Date.now() : performance.now()) - started;
        const m = this.routingMetrics;
        this.routingMetrics = { batches: m.batches + 1, lastMs: ms, maxMs: Math.max(m.maxMs, ms), totalMs: m.totalMs + ms };
        return true;
    }

    descendantIds(id: string): readonly string[] {
        const out: string[] = [];
        const queue = [...(this.children.get(id) ?? [])];
        while (queue.length) {
            const next = queue.shift()!;
            out.push(next);
            queue.push(...(this.children.get(next) ?? []));
        }
        return out;
    }

    affectedConnectorIds(nodeIds: readonly string[]): readonly string[] {
        const set = new Set<string>();
        const roots = new Set<string>();
        for (const id of nodeIds) {
            roots.add(id);
            for (const d of this.descendantIds(id)) roots.add(d);
        }
        for (const id of roots) for (const c of this.byNode.get(id) ?? []) set.add(c);
        return this.connOrder.filter((id) => set.has(id));
    }

    isVisible(id: string): boolean {
        const n = this.nodes.get(id);
        if (n) return !n.hidden;
        const c = this.connectors.get(id);
        return c ? !c.hidden : false;
    }

    pick(point: DiagramPoint, tolerance = 0): { kind: 'node' | 'connector'; id: string } | null {
        const ids = [...this.nodeIndex.queryPoint(point, tolerance + 2), ...this.connIndex.queryPoint(point, tolerance + 2)];
        let best: { kind: 'node' | 'connector'; id: string; rank: number } | null = null;
        for (const id of ids) {
            const node = this.nodes.get(id);
            const conn = node ? undefined : this.connectors.get(id);
            let kind: 'node' | 'connector';
            if (node && hitDiagramNode(node, point, tolerance) !== null) kind = 'node';
            else if (conn && hitDiagramConnector(conn, point, tolerance) !== null) kind = 'connector';
            else continue;
            const r = this.rank.get((kind === 'node' ? 'n:' : 'c:') + id) ?? -1;
            if (!best || r > best.rank) best = { kind, id, rank: r };
        }
        // A lane record belongs to its pool: pointing at it points at the pool.
        const owner = best?.kind === 'node' ? this.nodeRecs.get(best.id)?.laneOf : undefined;
        if (best && owner !== undefined && this.nodes.has(owner)) return { kind: 'node', id: owner };
        return best ? { kind: best.kind, id: best.id } : null;
    }

    pickLabel(point: DiagramPoint): { ownerId: string; labelId: string } | null {
        const found: { ownerId: string; labelId: string; rank: number }[] = [];
        const consider = (ownerId: string, labels: readonly DiagramSceneLabel[]) => {
            for (const l of labels) if (hitDiagramLabel(l, point) !== null) found.push({ ownerId, labelId: l.id, rank: this.rank.get('l:' + ownerId + ':' + l.id) ?? -1 });
        };
        for (const id of this.nodeIndex.queryPoint(point, 1)) {
            const n = this.nodes.get(id);
            if (n && !n.hidden) consider(id, n.labels);
        }
        for (const id of this.connIndex.queryPoint(point, 1)) {
            const c = this.connectors.get(id);
            if (c && !c.hidden) consider(id, c.labels);
        }
        found.sort((a, b) => b.rank - a.rank);
        return found.length ? { ownerId: found[0].ownerId, labelId: found[0].labelId } : null;
    }

    query(bounds: DiagramBounds): { nodes: readonly DiagramSceneNode[]; connectors: readonly DiagramSceneConnector[] } {
        return {
            nodes: this.nodeIndex
                .query(bounds)
                .map((id) => this.nodes.get(id)!)
                .filter((n) => !n.hidden && boundsIntersect(n.worldBounds, bounds)),
            connectors: this.connIndex
                .query(bounds)
                .map((id) => this.connectors.get(id)!)
                .filter((c) => !c.hidden && boundsIntersect(c.worldBounds, bounds))
        };
    }

    querySnapNodes(bounds: DiagramBounds, limit = 128, excluded?: ReadonlySet<string>): readonly DiagramSceneNode[] {
        const out: DiagramSceneNode[] = [];
        for (const id of this.nodeIndex.query(bounds)) {
            if (excluded?.has(id)) continue;
            const n = this.nodes.get(id);
            if (!n || n.hidden || n.frame) continue;
            out.push(n);
            if (out.length >= limit) break;
        }
        return out;
    }

    snapshot(): DiagramReadonly<DiagramScene> {
        if (!this.snap) {
            this.snap = {
                pageId: this.pageId,
                layerIds: [...this.layerIds],
                nodes: this.nodeOrder.map((id) => this.nodes.get(id)!).filter(Boolean),
                connectors: this.connOrder.map((id) => this.connectors.get(id)!).filter(Boolean),
                worldBounds: this.worldBounds
            } as DiagramReadonly<DiagramScene>;
        }
        return this.snap;
    }

    subscribe(listener: (change: DiagramSceneChange) => void): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    dispose(): void {
        this.disposed = true;
        this.listeners.clear();
        this.nodes.clear();
        this.connectors.clear();
        this.nodeIndex.clear();
        this.connIndex.clear();
        this.pending.clear();
    }

    // ---- indexing ------------------------------------------------------------------------------------------------

    private index(): void {
        const m = this.model;
        this.nodeRecs = new Map();
        this.connRecs = new Map();
        this.children = new Map();
        this.byNode = new Map();
        this.hiddenLayers = new Set();
        const diagnostics: DiagramDiagnostic[] = [];
        const page = m.pages.find((p) => p.id === this.pageId);
        if (!page) diagnostics.push(diag('invalid-reference', '/pages', 'The page does not exist in the model.'));
        const layers = m.layers.filter((l) => l.pageId === this.pageId);
        this.layerIds = layers.map((l) => l.id);
        for (const l of layers) if (l.visible === false) this.hiddenLayers.add(l.id);
        const layerSet = new Set(this.layerIds);
        m.nodes.forEach((n, i) => {
            if (n.pageId !== this.pageId) return;
            if (!isFiniteBounds(n.bounds) || n.bounds.width < 0 || n.bounds.height < 0 || !Number.isFinite(n.rotation)) {
                diagnostics.push(diag('invalid-geometry', `/nodes/${i}/bounds`, 'The node bounds are not finite and non-negative.'));
                return;
            }
            if (!layerSet.has(n.layerId)) {
                diagnostics.push(diag('invalid-reference', `/nodes/${i}/layerId`, 'The node layer does not exist on this page.'));
                return;
            }
            this.nodeRecs.set(n.id, n);
        });
        // A parent that is missing from the page drops the node: its coordinates would have no meaning.
        m.nodes.forEach((n, i) => {
            if (!this.nodeRecs.has(n.id) || !n.parentId) return;
            if (!this.nodeRecs.has(n.parentId)) {
                diagnostics.push(diag('invalid-reference', `/nodes/${i}/parentId`, 'The parent node does not exist on this page.'));
                this.nodeRecs.delete(n.id);
            }
        });
        // Order: parents before children, then authored order; cycles are cut and reported.
        const order: string[] = [];
        const done = new Set<string>();
        const visiting = new Set<string>();
        const visit = (id: string): boolean => {
            if (done.has(id)) return true;
            if (visiting.has(id)) return false;
            visiting.add(id);
            const rec = this.nodeRecs.get(id)!;
            if (rec.parentId && this.nodeRecs.has(rec.parentId) && !visit(rec.parentId)) {
                visiting.delete(id);
                return false;
            }
            visiting.delete(id);
            done.add(id);
            order.push(id);
            return true;
        };
        for (const id of [...this.nodeRecs.keys()]) {
            if (!visit(id)) {
                this.nodeRecs.delete(id);
                diagnostics.push(diag('ownership-cycle', '/nodes', 'The node ownership forms a cycle.'));
            }
        }
        // Depth-first from the roots keeps a child right after its parent's subtree start.
        const kids = new Map<string, string[]>();
        for (const id of order) {
            const rec = this.nodeRecs.get(id);
            if (!rec) continue;
            const p = rec.parentId;
            if (p && this.nodeRecs.has(p)) {
                const list = kids.get(p);
                if (list) list.push(id);
                else kids.set(p, [id]);
            }
        }
        this.children = kids;
        const dfs: string[] = [];
        const emit = (id: string) => {
            dfs.push(id);
            for (const k of kids.get(id) ?? []) emit(k);
        };
        for (const id of order) {
            const rec = this.nodeRecs.get(id);
            if (rec && !(rec.parentId && this.nodeRecs.has(rec.parentId))) emit(id);
        }
        this.nodeOrder = dfs.filter((id) => this.nodeRecs.has(id));
        const connOrder: string[] = [];
        m.connectors.forEach((c, i) => {
            if (c.pageId !== this.pageId) return;
            if (!layerSet.has(c.layerId)) {
                diagnostics.push(diag('invalid-reference', `/connectors/${i}/layerId`, 'The connector layer does not exist on this page.'));
                return;
            }
            for (const end of ['source', 'target'] as const) {
                const ep = c[end];
                if (ep.kind === 'node' && !this.nodeRecs.has(ep.nodeId)) {
                    diagnostics.push(diag('invalid-reference', `/connectors/${i}/${end}`, 'The connector endpoint refers to a node that is not on this page.'));
                    return;
                }
                if (ep.kind === 'point' && !(Number.isFinite(ep.point.x) && Number.isFinite(ep.point.y))) {
                    diagnostics.push(diag('invalid-geometry', `/connectors/${i}/${end}`, 'The connector endpoint is not finite.'));
                    return;
                }
            }
            if (c.parentId && !this.nodeRecs.has(c.parentId)) {
                diagnostics.push(diag('invalid-reference', `/connectors/${i}/parentId`, 'The connector parent does not exist on this page.'));
                return;
            }
            this.connRecs.set(c.id, c);
            connOrder.push(c.id);
            const link = (nodeId: string) => {
                const set = this.byNode.get(nodeId);
                if (set) set.add(c.id);
                else this.byNode.set(nodeId, new Set([c.id]));
            };
            if (c.source.kind === 'node') link(c.source.nodeId);
            if (c.target.kind === 'node') link(c.target.nodeId);
            if (c.parentId) link(c.parentId);
        });
        this.connOrder = connOrder;
        this.diagnostics = diagnostics;
        this.indexBus();
    }

    // ---- projection ----------------------------------------------------------------------------------------------

    private apply(dirtyNodes: Set<string>, dirtyConns: Set<string>, removedNodes: string[], removedConns: string[], oldBounds: DiagramBounds[], fromUpdate: boolean): DiagramSceneChange {
        if (!fromUpdate) this.index();
        this.busPlans.clear();
        // The layer set may have changed visibility without any record changing: compare cheaply.
        for (const id of this.nodeRecs.keys()) {
            const scene = this.nodes.get(id);
            const rec = this.nodeRecs.get(id)!;
            if (scene && this.layerHidden(rec.layerId) !== (scene.hiddenReason === 'layer')) dirtyNodes.add(id);
        }
        // Everything under a changed node moves with it; so do the connectors attached to any of them.
        for (const id of [...dirtyNodes]) for (const d of this.descendantIds(id)) dirtyNodes.add(d);
        for (const id of dirtyNodes) {
            const old = this.nodes.get(id);
            if (old) oldBounds.push(old.worldBounds);
        }
        for (const id of removedNodes) {
            this.nodes.delete(id);
            this.nodeIndex.delete(id);
        }
        const touched: string[] = [];
        for (const id of this.nodeOrder) {
            if (!dirtyNodes.has(id)) continue;
            const scene = this.projectNode(this.nodeRecs.get(id)!);
            this.nodes.set(id, scene);
            this.nodeIndex.set(id, scene.visualBounds);
            touched.push(id);
        }
        for (const id of this.affectedConnectorIds([...dirtyNodes])) dirtyConns.add(id);
        const routing = this.options.routing;
        const routed = routing?.enabled === true;
        if (routed && (touched.length || oldBounds.length)) {
            // A moved obstacle can invalidate any route that passes near it, old or new position.
            const margin = normalizeRoutingOptions(routing).searchMargin + normalizeRoutingOptions(routing).clearance;
            const regions = [...oldBounds, ...touched.map((id) => this.nodes.get(id)!.worldBounds)];
            for (const id of this.connOrder) {
                const c = this.connectors.get(id);
                if (!c || dirtyConns.has(id) || !c.routing) continue;
                if (regions.some((r) => boundsIntersect({ x: c.worldBounds.x - margin, y: c.worldBounds.y - margin, width: c.worldBounds.width + margin * 2, height: c.worldBounds.height + margin * 2 }, r))) dirtyConns.add(id);
            }
        }
        // A shared bus changes as a whole: its siblings follow whatever moved.
        if (this.busEligible.size) {
            for (const id of [...dirtyConns]) {
                const group = this.busEligible.get(id);
                if (group) for (const sibling of this.busGroups.get(group) ?? []) dirtyConns.add(sibling);
            }
        }
        for (const id of removedConns) {
            this.connectors.delete(id);
            this.connIndex.delete(id);
            this.pending.delete(id);
        }
        const touchedConns: string[] = [];
        const movedRoutes: DiagramBounds[] = [];
        for (const id of this.connOrder) {
            if (!dirtyConns.has(id)) continue;
            const previous = this.connectors.get(id);
            if (previous?.routingPath) movedRoutes.push(previous.worldBounds);
            const scene = this.projectConnector(this.connRecs.get(id)!, this.options.routing?.deferred === true);
            if (scene) {
                this.connectors.set(id, scene);
                this.connIndex.set(id, this.connectorExtent(scene));
                touchedConns.push(id);
                if (scene.routingPath) movedRoutes.push(scene.worldBounds);
            } else {
                this.connectors.delete(id);
                this.connIndex.delete(id);
            }
        }
        // A route of lower priority bridges over the ones that moved: refresh the settled ones they now touch or no longer touch.
        if (routed && movedRoutes.length && normalizeRoutingOptions(routing).bridgeRadius > 0) {
            for (const id of this.connOrder) {
                const c = this.connectors.get(id);
                if (dirtyConns.has(id) || !c?.routingPath || c.routing?.status !== 'settled' || !movedRoutes.some((r) => boundsIntersect(c.worldBounds, r))) continue;
                const scene = this.projectConnector(this.connRecs.get(id)!, false);
                if (!scene) continue;
                this.connectors.set(id, scene);
                this.connIndex.set(id, this.connectorExtent(scene));
                touchedConns.push(id);
            }
        }
        this.routingPending = this.pending.size > 0;
        this.finish();
        const change: DiagramSceneChange = { revision: ++this.revision, nodeIds: [...touched, ...removedNodes], connectorIds: [...touchedConns, ...removedConns] };
        this.emit(change);
        return change;
    }

    private finish(): void {
        this.snap = null;
        const nodes = this.nodeOrder.map((id) => this.nodes.get(id)!).filter(Boolean);
        const connectors = this.connOrder.map((id) => this.connectors.get(id)!).filter(Boolean);
        const bounds: DiagramBounds[] = [];
        for (const n of nodes) if (!n.hidden) bounds.push(n.visualBounds);
        for (const c of connectors) if (!c.hidden) bounds.push(this.connectorExtent(c));
        this.worldBounds = unionAllBounds(bounds);
        this.order = diagramPaintOrder({ nodes, connectors, layerIds: this.layerIds }, 'below');
        this.orderedIds = this.order.filter((i) => i.kind !== 'label').map((i) => i.id);
        this.rank = new Map();
        this.order.forEach((item, i) => this.rank.set((item.kind === 'node' ? 'n:' : item.kind === 'connector' ? 'c:' : 'l:' + item.ownerId + ':') + item.id, i));
    }

    private emit(change: DiagramSceneChange): void {
        if (this.disposed) return;
        for (const l of [...this.listeners]) l(change);
    }

    private layerHidden(layerId: string): boolean {
        return this.hiddenLayers.has(layerId);
    }

    private connectorExtent(c: DiagramSceneConnector): DiagramBounds {
        return c.labels.reduce((acc, l) => unionBounds(acc, l.worldBounds), c.worldBounds);
    }

    /** Parent-local size, with container-derived sizes resolved. */
    private effective(rec: NodeRec, memo: Map<string, DiagramEffectiveGeometry> = new Map()): DiagramEffectiveGeometry {
        const cached = memo.get(rec.id);
        if (cached) return cached;
        const preview = this.options.previews?.get(rec.id);
        const measurement = this.options.measurements?.get(rec.id);
        let eff = effectiveNodeGeometry(rec, measurement, preview as never);
        // A border attachment is positioned by its host's current size, never by its saved bounds.
        if (rec.attachment && rec.parentId === rec.attachment.nodeId && !preview) {
            const hostRec = this.nodeRecs.get(rec.attachment.nodeId);

            if (hostRec) {
                const host = this.effective(hostRec, memo).bounds;

                eff = { ...eff, bounds: diagramAttachmentBounds(host, rec.attachment.side, rec.attachment.offset, eff.bounds) };
            }
        }
        const kids = this.children.get(rec.id);
        if (rec.container?.sizing === 'children' && !rec.container.collapsed && kids?.length && !preview) {
            // The body grows right and down from the authored origin; the content origin and the rotation pivot stay where they are.
            const padding = rec.container.padding ?? 12;
            let right = 0;
            let bottom = 0;
            for (const kid of kids) {
                const kidRec = this.nodeRecs.get(kid)!;
                if (kidRec.attachment) continue;
                const kb = rotatedExtent(this.effective(kidRec, memo).bounds, kidRec.rotation);
                right = Math.max(right, kb.x + kb.width);
                bottom = Math.max(bottom, kb.y + kb.height);
            }
            const width = Math.max(rec.container.minWidth ?? 0.01, right + padding);
            const height = Math.max(rec.container.minHeight ?? 0.01, bottom + padding);
            eff = { bounds: { x: eff.bounds.x, y: eff.bounds.y, width, height }, rotation: eff.rotation, source: eff.source };
        }
        memo.set(rec.id, eff);
        return eff;
    }

    private projectNode(rec: NodeRec): DiagramSceneNode {
        const parent = rec.parentId ? this.nodes.get(rec.parentId) : undefined;
        const eff = this.effective(rec);
        const { width, height } = eff.bounds;
        const origin = resolveRotationOrigin(width, height, this.options.rotationOrigins?.get(rec.id));
        const transform = nodeWorldMatrix(parent?.transform ?? null, eff.bounds.x, eff.bounds.y, eff.rotation, origin);
        const localBounds = { x: 0, y: 0, width, height };
        const worldBounds = transformBounds(transform, localBounds);
        const shapeOption = this.options.shapes?.get(rec.id);
        const shape = shapeOption ?? (rec.type === 'ellipse' || rec.type === 'diamond' ? rec.type : 'rectangle');
        const compartments = rec.compartments?.length ? layoutDiagramCompartments(rec.compartments, width, height) : undefined;
        const reported = this.options.portMeasurements?.get(rec.id) ?? this.options.measurements?.get(rec.id)?.ports;
        // The anchors of the compartment rows decide where their ports are; no rendered element carries them.
        const measured = compartments?.anchors.length ? new Map([...(reported ?? []), ...compartments.anchors.map((a) => [a.portId, a.position] as const)]) : reported;
        const labels = rec.labels.map((l) => placeNodeLabel(l, { width, height, transform }, this.options.labelMeasurements?.get(l.id)));
        let visualBounds = worldBounds;
        for (const l of labels) if (l.layout !== 'centered-inside') visualBounds = unionBounds(visualBounds, l.worldBounds);
        const node: DiagramSceneNode = {
            id: rec.id,
            pageId: rec.pageId,
            layerId: rec.layerId,
            shape,
            localBounds,
            transform,
            worldBounds,
            visualBounds,
            rotationOrigin: origin,
            sizeSource: eff.source,
            ports: resolveDiagramPorts(rec.ports, width, height, transform, measured),
            labels
        };
        if (rec.parentId) node.parentId = rec.parentId;
        if (rec.container) node.container = true;
        if (rec.frame) node.frame = true;
        const laneContent = this.laneContentOf(rec);
        if (compartments) node.compartments = compartments;
        if (this.layerHidden(rec.layerId)) {
            node.hidden = true;
            node.hiddenReason = 'layer';
        } else if (parent?.hidden) {
            node.hidden = true;
            node.hiddenReason = parent.hiddenReason === 'clip' ? 'collapse' : parent.hiddenReason;
        } else if (rec.parentId !== undefined && this.nodeRecs.get(rec.parentId)?.container?.collapsed && !rec.attachment) {
            node.hidden = true;
            node.hiddenReason = 'collapse';
            node.collapsedBy = rec.parentId;
        }
        if (laneContent) node.laneContent = laneContent;
        if (parent && !rec.attachment) {
            const parentRec = this.nodeRecs.get(parent.id);
            const parentLane = parentRec ? this.laneContentOf(parentRec) : null;
            // A lane clips to its content area, headers excluded; a container clips when it says so or keeps its children inside.
            const clips = parentLane !== null || parentRec?.container?.clip === true || parentRec?.container?.containment === 'inside';
            if (clips) {
                const region = parentLane ?? { x: 0, y: 0, width: parent.localBounds.width, height: parent.localBounds.height };
                node.clip = (parentLane ? diagramShapePolygon('rectangle', region.width, region.height).map((p) => ({ x: p.x + region.x, y: p.y + region.y })) : diagramShapePolygon(parent.shape, region.width, region.height)).map((p) =>
                    applyMatrix(parent.transform, p)
                );
                if (!node.hidden && !boundsIntersect(worldBounds, transformBounds(parent.transform, region))) {
                    node.hidden = true;
                    node.hiddenReason = 'clip';
                }
            } else if (parent.clip) node.clip = parent.clip;
        }
        return node;
    }

    /** The content area of a lane record in lane-local coordinates (headers excluded), or null for any other node. */
    private laneContentOf(rec: NodeRec): DiagramBounds | null {
        if (rec.laneOf === undefined) return null;
        const pool = this.nodeRecs.get(rec.laneOf)?.pool;
        if (!pool) return null;
        const index = pool.lanes.findIndex((lane) => lane.id === rec.id);
        if (index < 0) return null;
        const layout = layoutDiagramPool(pool);
        const lane = layout.lanes[index];
        return { x: lane.content.x - lane.bounds.x, y: lane.content.y - lane.bounds.y, width: lane.content.width, height: lane.content.height };
    }

    // ---- connectors ----------------------------------------------------------------------------------------------

    /** The visible stand-in of an endpoint: the nearest collapsed ancestor when the node itself is hidden by a collapse. */
    private proxyOf(nodeId: string): string {
        let node = this.nodes.get(nodeId);
        let id = nodeId;
        while (node?.hidden && node.hiddenReason === 'collapse' && node.parentId !== undefined) {
            id = node.parentId;
            node = this.nodes.get(id);
        }
        return id;
    }

    private refPoint(ep: DiagramEndpoint, pm: ReturnType<typeof identityMatrix>): DiagramPoint | null {
        if (ep.kind === 'point') return applyMatrix(pm, ep.point);
        const nodeId = this.proxyOf(ep.nodeId);
        const n = this.nodes.get(nodeId);
        if (!n) return null;
        const port = ep.portId && nodeId === ep.nodeId ? n.ports.find((p) => p.id === ep.portId) : undefined;
        return port ? port.position : applyMatrix(n.transform, boundsCenter(n.localBounds));
    }

    private resolveEnd(ep: DiagramEndpoint, toward: DiagramPoint, pm: ReturnType<typeof identityMatrix>, orthogonal: boolean, forcedSide?: DiagramRouteSide): { point: DiagramPoint; side?: DiagramRouteSide; nodeId?: string } | null {
        if (ep.kind === 'point') return { point: applyMatrix(pm, ep.point) };
        const proxied = this.proxyOf(ep.nodeId);
        const n = this.nodes.get(proxied);
        if (!n) return null;
        const inv = invertMatrix(n.transform);
        const { width, height } = n.localBounds;
        const port = ep.portId && proxied === ep.nodeId ? n.ports.find((p) => p.id === ep.portId) : undefined;
        if (port) {
            const local = inv ? applyMatrix(inv, port.position) : port.layoutPosition;
            return { point: port.position, side: resolveDiagramPortSide(port, local, width, height, n.transform, this.options.routing?.portSides, n.id), nodeId: n.id };
        }
        const center = applyMatrix(n.transform, boundsCenter(n.localBounds));
        if (!inv) return { point: center, nodeId: n.id };
        if (orthogonal) {
            // Dock where a world-axis ray from the center leaves the body, on the side that faces the flow.
            const side = forcedSide ?? bodyDockSide(center, toward);
            const dir = applyMatrixToVector(inv, sideVector(side));
            const len = Math.hypot(dir.x, dir.y) || 1;
            const hit = rayExitPolygon(boundsCenter(n.localBounds), { x: dir.x / len, y: dir.y / len }, diagramShapePolygon(n.shape, width, height));
            return { point: hit ? applyMatrix(n.transform, hit) : center, side, nodeId: n.id };
        }
        const local = diagramShapeBoundaryPoint(n.shape, width, height, applyMatrix(inv, toward));
        return { point: applyMatrix(n.transform, local), nodeId: n.id };
    }

    private obstaclesFor(src: string | undefined, tgt: string | undefined, region: DiagramBounds): DiagramBounds[] {
        const excluded = new Set<string>();
        for (const root of [src, tgt]) {
            if (!root) continue;
            excluded.add(root);
            for (let p = this.nodes.get(root)?.parentId; p; p = this.nodes.get(p)?.parentId) excluded.add(p);
        }
        const out: DiagramBounds[] = [];
        for (const id of this.nodeIndex.query(region)) {
            const n = this.nodes.get(id);
            if (!n || n.hidden || n.frame || excluded.has(id)) continue;
            // Nodes inside an endpoint container are part of it, not in the way.
            let inside = false;
            for (let p = n.parentId; p; p = this.nodes.get(p)?.parentId)
                if (p === src || p === tgt) {
                    inside = true;
                    break;
                }
            if (!inside) out.push(n.worldBounds);
        }
        return out;
    }

    // ---- shared buses --------------------------------------------------------------------------------------------

    /** Which connectors may join a shared bus, grouped by their parent, and which groups break the forest rule. */
    private indexBus(): void {
        this.busEligible = new Map();
        this.busGroups = new Map();
        this.busRefused = new Set();
        this.busSettings = null;
        this.busError = '';
        this.busPlans.clear();
        const bus = this.options.routing?.bus;
        if (!bus) return;
        const settings = normalizeBusOptions(bus);
        if (settings.ok === false) this.busError = settings.message;
        else this.busSettings = settings.value;
        const allowed = Array.isArray(bus.connectorIds) ? new Set(bus.connectorIds) : null;
        const edges: { sourceId: string; targetId: string }[] = [];
        for (const id of this.connOrder) {
            const rec = this.connRecs.get(id)!;
            if (rec.type !== 'orthogonal' || this.options.connectorKinds?.has(id) || this.options.routes?.has(id) || rec.waypoints.length || (allowed && !allowed.has(id))) continue;
            if (rec.source.kind !== 'node' || rec.target.kind !== 'node' || rec.source.nodeId === rec.target.nodeId) continue;
            this.busEligible.set(id, rec.source.nodeId);
            const list = this.busGroups.get(rec.source.nodeId);
            if (list) list.push(id);
            else this.busGroups.set(rec.source.nodeId, [id]);
            edges.push({ sourceId: rec.source.nodeId, targetId: rec.target.nodeId });
        }
        this.busRefused = busTopologyViolations(edges);
    }

    private busPlanFor(id: string): { points?: DiagramPoint[]; diagnostic?: DiagramRouteDiagnostic } | undefined {
        const group = this.busEligible.get(id);
        if (!group) return undefined;
        let plan = this.busPlans.get(group);
        if (!plan) {
            plan = this.planBus(group);
            this.busPlans.set(group, plan);
        }
        return plan.get(id);
    }

    private planBus(group: string): Map<string, { points?: DiagramPoint[]; diagnostic?: DiagramRouteDiagnostic }> {
        const out = new Map<string, { points?: DiagramPoint[]; diagnostic?: DiagramRouteDiagnostic }>();
        const recs = (this.busGroups.get(group) ?? [])
            .map((id) => this.connRecs.get(id)!)
            .filter((rec) => {
                if (this.layerHidden(rec.layerId)) return false;
                return rec.source.kind === 'node' && rec.target.kind === 'node' && !this.nodes.get(rec.source.nodeId)?.hidden && !this.nodes.get(rec.target.nodeId)?.hidden;
            });
        // A single remaining report is an ordinary orthogonal connection.
        if (recs.length < 2) return out;
        const refuse = (code: DiagramRouteDiagnostic['code'], message: string) => {
            for (const rec of recs) out.set(rec.id, { diagnostic: { code, message } });
            return out;
        };
        if (!this.busSettings) return refuse('bus-constraint', this.busError || 'The bus options are not valid.');
        if (this.busRefused.has(group)) return refuse('bus-constraint', 'The connectors do not form a forest: a report has more than one parent, or they form a cycle.');
        if (recs.some((rec) => rec.parentId)) return refuse('bus-constraint', 'A connector inside a clipped container cannot join a shared bus.');
        const { direction } = this.busSettings;
        const exit = busParentSide(direction);
        const entry = busReportSide(direction);
        const origin = { x: 0, y: 0 };
        const identity = identityMatrix();
        const members: BusMember[] = [];
        const ends: { nodeIds: [string, string] }[] = [];
        for (const rec of recs) {
            const source = rec.source as Extract<DiagramEndpoint, { kind: 'node' }>;
            const target = rec.target as Extract<DiagramEndpoint, { kind: 'node' }>;
            const a = this.resolveEnd(source, origin, identity, true, exit);
            const b = this.resolveEnd(target, origin, identity, true, entry);
            if (!a || !b) return refuse('bus-constraint', 'An endpoint of the bus cannot be resolved.');
            members.push({ id: rec.id, source: { point: a.point, side: a.side, port: !!source.portId }, target: { point: b.point, side: b.side, port: !!target.portId } });
            ends.push({ nodeIds: [source.nodeId, target.nodeId] });
        }
        const cfg = normalizeRoutingOptions(this.options.routing);
        const plan = planDiagramBus(members, this.busSettings, this.options.routing?.enabled === true ? Math.max(12, cfg.clearance) : 12);
        if (plan.ok === false) return refuse('bus-constraint', plan.message);
        if (this.options.routing?.enabled === true) {
            // With avoidance on, a bus that would cross a node is refused rather than drawn through it.
            for (let i = 0; i < members.length; i++) {
                const points = plan.paths.get(members[i].id)!;
                const box = boundsFromPoints(points)!;
                const region = { x: box.x - 1, y: box.y - 1, width: box.width + 2, height: box.height + 2 };
                const obstacles = this.obstaclesFor(ends[i].nodeIds[0], ends[i].nodeIds[1], region).map((o) => ({ x: o.x - cfg.clearance, y: o.y - cfg.clearance, width: o.width + cfg.clearance * 2, height: o.height + cfg.clearance * 2 }));
                if (polylineHitsBounds(points, obstacles)) return refuse('blocked', 'The shared bus would pass through an obstacle.');
            }
        }
        for (const [id, points] of plan.paths) out.set(id, { points });
        return out;
    }

    private projectConnector(rec: ConnRec, deferred: boolean): DiagramSceneConnector | null {
        const parent = rec.parentId ? this.nodes.get(rec.parentId) : undefined;
        const pm = parent?.transform ?? identityMatrix();
        const kind: DiagramPathKind = this.options.connectorKinds?.get(rec.id) ?? (PATH_KINDS.includes(rec.type) ? (rec.type as DiagramPathKind) : 'polyline');
        const waypoints = rec.waypoints.map((p) => applyMatrix(pm, p));
        const orthogonal = kind === 'orthogonal';
        const srcRef = this.refPoint(rec.source, pm);
        const tgtRef = this.refPoint(rec.target, pm);
        if (!srcRef || !tgtRef) return null;
        const src = this.resolveEnd(rec.source, waypoints[0] ?? tgtRef, pm, orthogonal);
        const tgt = this.resolveEnd(rec.target, waypoints[waypoints.length - 1] ?? srcRef, pm, orthogonal);
        if (!src || !tgt) return null;
        let path: DiagramPath | undefined;
        let routing: DiagramSceneConnector['routing'];
        let routingPath: DiagramPath | undefined;
        const override = this.options.routes?.get(rec.id);
        if (override) {
            const ends = diagramPathEndpoints(override);
            if (ends && isContinuousDiagramPath(override) && pointsEqual(ends.start, src.point, 1e-3) && pointsEqual(ends.end, tgt.point, 1e-3)) path = override as DiagramPath;
            else this.diagnostics.push(diag('invalid-geometry', '/connectors/' + this.connOrder.indexOf(rec.id), 'The supplied route does not agree with the resolved endpoints.'));
        }
        // An edge between two records that a collapse folds into one visible owner is internal to it and not drawn.
        const folded = rec.source.kind === 'node' && rec.target.kind === 'node' && rec.source.nodeId !== rec.target.nodeId && src.nodeId !== undefined && src.nodeId === tgt.nodeId;
        const hidden = this.layerHidden(rec.layerId) || this.nodes.get(src.nodeId ?? '')?.hidden === true || this.nodes.get(tgt.nodeId ?? '')?.hidden === true || folded;
        let busNote: DiagramRouteDiagnostic | undefined;
        if (!path && !hidden && this.busEligible.has(rec.id)) {
            const planned = this.busPlanFor(rec.id);
            if (planned?.points) {
                path = pathFromPoints(planned.points);
                routing = { status: 'settled', diagnostics: [], visited: 0, obstacles: 0 };
            } else busNote = planned?.diagnostic;
        }
        if (!path) {
            const sides = { source: src.side, target: tgt.side };
            const routed = orthogonal && this.options.routing?.enabled === true && !hidden;
            if (routed) {
                const cfg = normalizeRoutingOptions(this.options.routing);
                const box = boundsFromPoints([src.point, tgt.point, ...waypoints])!;
                const region = { x: box.x - cfg.searchMargin - cfg.clearance, y: box.y - cfg.searchMargin - cfg.clearance, width: box.width + (cfg.searchMargin + cfg.clearance) * 2, height: box.height + (cfg.searchMargin + cfg.clearance) * 2 };
                const plain = createDiagramPath(src.point, tgt.point, { kind, waypoints }, sides);
                if (deferred) {
                    path = plain;
                    this.pending.add(rec.id);
                    routing = { status: 'provisional', diagnostics: [{ code: 'provisional', message: 'The route is waiting to be settled.' }], visited: 0, obstacles: 0 };
                } else {
                    const mine = this.connOrder.indexOf(rec.id);
                    const occupied: DiagramPath[] = [];
                    for (const id of this.connIndex.query(region)) {
                        const other = this.connectors.get(id);
                        if (other && !other.hidden && other.routing && this.connOrder.indexOf(id) < mine) occupied.push(other.routingPath ?? other.path);
                    }
                    const obstacles = this.obstaclesFor(src.nodeId, tgt.nodeId, region);
                    const result: DiagramRouteResult = routeDiagramOrthogonal({
                        source: src.point,
                        target: tgt.point,
                        waypoints,
                        obstacles,
                        occupied,
                        sourceSide: src.side,
                        targetSide: tgt.side,
                        options: this.options.routing
                    });
                    path = result.path as DiagramPath;
                    routing = { status: result.status, diagnostics: result.diagnostics as DiagramRouteDiagnostic[], visited: result.visited, obstacles: result.obstacles };
                    routingPath = path;
                    // Bridges are derived from the unbridged route of each higher priority connector.
                    if (result.status !== 'cancelled') path = bridgeDiagramRoute(path, occupied, normalizeRoutingOptions(this.options.routing).bridgeRadius, obstacles) as DiagramPath;
                }
                routingPath ??= path;
            } else path = createDiagramPath(src.point, tgt.point, { kind, waypoints, controls: rec.controls ? { control1: applyMatrix(pm, rec.controls.control1), control2: applyMatrix(pm, rec.controls.control2) } : undefined }, sides);
        }
        if (busNote && routing?.status !== 'provisional') routing = { status: 'fallback', diagnostics: [busNote, ...(routing?.diagnostics ?? [])], visited: routing?.visited ?? 0, obstacles: routing?.obstacles ?? 0 };
        const deco = diagramPathDecorators(path, rec.sourceDecorator as never, rec.targetDecorator as never);
        let bounds = diagramPathBounds(path);
        const extra = pointsBounds(deco.shapes);
        if (extra) bounds = unionBounds(bounds, extra);
        let adornment: DiagramSceneConnector['midpointAdornment'];
        if (rec.midpointAdornment) {
            const mid = diagramPathPointAt(path, 0.5).point;
            const shift = (pts: readonly DiagramPoint[]) => pts.map((p) => ({ x: mid.x + p.x, y: mid.y + p.y }));
            const outline = shift(rec.midpointAdornment.outline);
            const strokes = rec.midpointAdornment.strokes.map(shift);
            const ab = pointsBounds([outline, ...strokes]);
            adornment = { outline, strokes, fill: rec.midpointAdornment.fill, position: mid, worldBounds: ab ?? { x: mid.x, y: mid.y, width: 0, height: 0 }, fillRule: 'evenodd' };
            if (ab) bounds = unionBounds(bounds, ab);
        }
        const labels = rec.labels.map((l) => placeConnectorLabel(l, path!, parent?.transform ?? null, this.options.labelMeasurements?.get(l.id)));
        const connector: DiagramSceneConnector = {
            id: rec.id,
            pageId: rec.pageId,
            layerId: rec.layerId,
            source: src.point,
            target: tgt.point,
            authoredWaypoints: waypoints,
            decorations: deco.shapes,
            decorationStyles: deco.styles,
            path,
            worldBounds: bounds,
            labels
        };
        if (src.nodeId) connector.sourceNodeId = src.nodeId;
        if (tgt.nodeId) connector.targetNodeId = tgt.nodeId;
        if (rec.strokeDash) connector.strokeDash = [...rec.strokeDash];
        if (rec.lineCap) connector.lineCap = rec.lineCap;
        if (adornment) connector.midpointAdornment = adornment;
        if (routing) {
            connector.routing = routing;
            connector.routingPath = routingPath;
        }
        if (hidden) connector.hidden = true;
        if (parent) {
            const parentRec = this.nodeRecs.get(parent.id);
            const lane = parentRec ? this.laneContentOf(parentRec) : null;
            if (lane) connector.clip = diagramShapePolygon('rectangle', lane.width, lane.height).map((p) => applyMatrix(parent.transform, { x: p.x + lane.x, y: p.y + lane.y }));
            else if (parentRec?.container?.clip === true || parentRec?.container?.containment === 'inside')
                connector.clip = diagramShapePolygon(parent.shape, parent.localBounds.width, parent.localBounds.height).map((p) => applyMatrix(parent.transform, p));
            else if (parent.clip) connector.clip = parent.clip;
        }
        return connector;
    }
}

// ---- public API -----------------------------------------------------------------------------------------------------

/**
 * Create an incremental scene cache for one page of a model. The cache projects the page once, then `update` recomputes
 * only what a commit changed (the changed records, their descendants, the connectors attached to them and, with routing
 * on, the routes near a moved obstacle).
 */
export function createDiagramSceneCache(model: Model, pageId: string, options: DiagramSceneOptions = {}): DiagramSceneCache {
    const cache = new SceneEngine(pageId, options);
    cache.update(model);
    return cache;
}

/**
 * Project one independent page into a scene. Nothing is measured or mutated implicitly.
 *
 * Fails with diagnostics (and no scene) when the input is not a model, the page is missing, or a record cannot be
 * projected: non-finite geometry, a reference that does not resolve, or a supplied route that disagrees with its endpoints.
 */
export function createDiagramScene(input: unknown, pageId: string, options: DiagramSceneOptions = {}): DiagramResult<DiagramReadonly<DiagramScene>> {
    const m = input as Partial<DiagramModel> | null;
    if (!m || typeof m !== 'object' || !Array.isArray(m.pages) || !Array.isArray(m.layers) || !Array.isArray(m.nodes) || !Array.isArray(m.connectors)) {
        return { ok: false, diagnostics: [diag('invalid-schema', '', 'The input is not a diagram model.')] };
    }
    const cache = createDiagramSceneCache(m as Model, pageId, options);
    if (cache.diagnostics.length) return { ok: false, diagnostics: cache.diagnostics };
    return { ok: true, value: cache.snapshot() };
}

export { diagramPaintOrder, hitTestDiagramScene, queryDiagramRect } from './scene-hit';
