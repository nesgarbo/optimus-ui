/**
 * Paint order and hit testing over a projected scene. The two share one policy so that what is on top is also what is hit
 * first.
 *
 * @module diagram/core/scene-hit
 */
import type { DiagramBounds, DiagramPoint } from '@openng/optimus-ui/types/diagram';
import type { DiagramEdgeLayer, DiagramHit, DiagramHitOptions, DiagramPaintItem, DiagramScene, DiagramSceneConnector, DiagramSceneLabel, DiagramSceneNode, DiagramScenePort } from '@openng/optimus-ui/types/diagram';
import { boundsContainPoint, boundsContain, boundsIntersect, boundsCorners, distance, invertMatrix, applyMatrix, pointInPolygon, polylineTouchesPolygon } from './geometry';
import { distanceToDiagramPath, flattenDiagramPath } from './routing-path';
import { pointInDiagramShape } from './shapes';

type SceneLike = Pick<DiagramScene, 'nodes' | 'connectors' | 'layerIds'>;

/** Half the default connector stroke, so a click on the visible line counts. */
const STROKE_SLOP = 1;

/**
 * The paint order of a scene, bottom first.
 *
 * Per layer, bottom to top: nodes in authored order (a parent before its children), with connectors placed by the edge
 * policy: `below` puts each connector immediately under its highest endpoint body, `above` paints every connector over the
 * node bodies in connector order. A node's own labels follow the node; connector labels and labels with `stacking: 'layer'`
 * paint above every entity of the layer. Later layers cover earlier ones.
 */
export function diagramPaintOrder(scene: SceneLike, edgeLayer: DiagramEdgeLayer = 'below'): DiagramPaintItem[] {
    const out: DiagramPaintItem[] = [];
    for (const layerId of scene.layerIds) {
        const nodes = scene.nodes.filter((n) => n.layerId === layerId);
        const connectors = scene.connectors.filter((c) => c.layerId === layerId);
        const rank = new Map(nodes.map((n, i) => [n.id, i]));
        const entities: DiagramPaintItem[] = [];
        const raised: DiagramPaintItem[] = [];
        const labelsOf = (ownerKind: 'node' | 'connector', ownerId: string, labels: readonly DiagramSceneLabel[], into: DiagramPaintItem[]) => {
            for (const l of labels) (l.overlay ? raised : into).push({ kind: 'label', id: l.id, ownerId, ownerKind, layerId });
        };
        const connectorItems = (c: DiagramSceneConnector, into: DiagramPaintItem[]) => {
            into.push({ kind: 'connector', id: c.id, layerId });
            labelsOf('connector', c.id, c.labels, into);
        };
        if (edgeLayer === 'above') {
            for (const n of nodes) {
                entities.push({ kind: 'node', id: n.id, layerId });
                labelsOf('node', n.id, n.labels, entities);
            }
            for (const c of connectors) connectorItems(c, entities);
        } else {
            const beforeNode = new Map<number, DiagramSceneConnector[]>();
            const groundLevel: DiagramSceneConnector[] = [];
            for (const c of connectors) {
                const index = Math.max(rank.get(c.sourceNodeId ?? '') ?? -1, rank.get(c.targetNodeId ?? '') ?? -1);
                if (index < 0) groundLevel.push(c);
                else {
                    const bucket = beforeNode.get(index);
                    if (bucket) bucket.push(c);
                    else beforeNode.set(index, [c]);
                }
            }
            for (const c of groundLevel) connectorItems(c, entities);
            nodes.forEach((n, i) => {
                for (const c of beforeNode.get(i) ?? []) connectorItems(c, entities);
                entities.push({ kind: 'node', id: n.id, layerId });
                labelsOf('node', n.id, n.labels, entities);
            });
        }
        out.push(...entities, ...raised);
    }
    return out;
}

// ---- per-entity tests -----------------------------------------------------------------------------------------------

/** 0 when the point is inside the node, the tolerance when only the tolerance reaches it, otherwise null. */
export function hitDiagramNode(node: DiagramSceneNode, point: DiagramPoint, tolerance = 0): number | null {
    if (node.hidden) return null;
    const inv = invertMatrix(node.transform);
    if (!inv) return null;
    const local = applyMatrix(inv, point);
    const { width, height } = node.localBounds;
    if (pointInDiagramShape(node.shape, width, height, local, 0, node.frame === true)) return 0;
    if (tolerance > 0 && pointInDiagramShape(node.shape, width, height, local, tolerance, node.frame === true)) return tolerance;
    return null;
}

/** The distance from the point to the connector's line or decorations when within tolerance, else null. */
export function hitDiagramConnector(connector: DiagramSceneConnector, point: DiagramPoint, tolerance = 0): number | null {
    if (connector.hidden) return null;
    if (!boundsContainPoint(connector.worldBounds, point, tolerance + STROKE_SLOP + 1)) return null;
    let best = distanceToDiagramPath(connector.path, point);
    for (const shape of connector.decorations) {
        const closed = shape.length > 2 && distance(shape[0], shape[shape.length - 1]) < 1e-9;
        if (closed && pointInPolygon(point, shape)) best = Math.min(best, 0);
        for (let i = 1; i < shape.length; i++) best = Math.min(best, segmentDistance(point, shape[i - 1], shape[i]));
    }
    return best <= tolerance + STROKE_SLOP ? best : null;
}

function segmentDistance(p: DiagramPoint, a: DiagramPoint, b: DiagramPoint): number {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** 0 when the point is inside the label's text box (through its transform), else null. */
export function hitDiagramLabel(label: DiagramSceneLabel, point: DiagramPoint, tolerance = 0): number | null {
    const inv = invertMatrix(label.transform);
    if (!inv) return null;
    const p = applyMatrix(inv, point);
    return boundsContainPoint(label.localBounds, p, tolerance) ? 0 : null;
}

export function hitDiagramPort(port: DiagramScenePort, point: DiagramPoint, radius: number): number | null {
    if (radius <= 0) return null;
    const d = distance(port.position, point);
    return d <= radius ? d : null;
}

/**
 * Everything under a world point, topmost first. Ports come before everything else (nearest first), then entities and
 * labels in reverse paint order.
 */
export function hitTestDiagramScene(scene: SceneLike, point: DiagramPoint, options: DiagramHitOptions = {}): DiagramHit[] {
    const tolerance = options.tolerance ?? 0;
    const portRadius = options.portRadius ?? 0;
    const nodes = new Map(scene.nodes.map((n) => [n.id, n]));
    const connectors = new Map(scene.connectors.map((c) => [c.id, c]));
    const hits: DiagramHit[] = [];
    if (portRadius > 0) {
        const ports: DiagramHit[] = [];
        for (const n of scene.nodes) {
            if (n.hidden || n.frame) continue;
            for (const p of n.ports) {
                const d = hitDiagramPort(p, point, portRadius);
                if (d !== null) ports.push({ kind: 'port', id: p.id, ownerId: n.id, distance: d });
            }
        }
        ports.sort((a, b) => a.distance - b.distance);
        hits.push(...ports);
    }
    const order = diagramPaintOrder(scene, options.edgeLayer ?? 'below');
    for (let i = order.length - 1; i >= 0; i--) {
        const item = order[i];
        if (item.kind === 'node') {
            const node = nodes.get(item.id);
            const d = node ? hitDiagramNode(node, point, tolerance) : null;
            if (d !== null) hits.push({ kind: 'node', id: item.id, distance: d });
        } else if (item.kind === 'connector') {
            const c = connectors.get(item.id);
            const d = c ? hitDiagramConnector(c, point, tolerance) : null;
            if (d !== null) hits.push({ kind: 'connector', id: item.id, distance: d });
        } else {
            const owner = item.ownerKind === 'node' ? nodes.get(item.ownerId) : connectors.get(item.ownerId);
            if (!owner || owner.hidden) continue;
            const label = owner.labels.find((l) => l.id === item.id);
            const d = label ? hitDiagramLabel(label, point, tolerance) : null;
            if (d !== null) hits.push({ kind: 'label', id: item.id, ownerId: item.ownerId, distance: d });
        }
    }
    return hits;
}

/** The ids of the nodes and connectors that a rectangle selects: wholly inside (`contain`) or touching (`intersect`). */
export function queryDiagramRect(scene: SceneLike, rect: DiagramBounds, mode: 'contain' | 'intersect' = 'intersect'): { nodes: string[]; connectors: string[] } {
    const polygon = boundsCorners(rect);
    const nodes = scene.nodes.filter((n) => !n.hidden && (mode === 'contain' ? boundsContain(rect, n.worldBounds) : boundsIntersect(n.worldBounds, rect))).map((n) => n.id);
    const connectors = scene.connectors
        .filter((c) => {
            if (c.hidden) return false;
            if (mode === 'contain') return boundsContain(rect, c.worldBounds);
            return boundsIntersect(c.worldBounds, rect) && polylineTouchesPolygon(flattenDiagramPath(c.path), polygon);
        })
        .map((c) => c.id);
    return { nodes, connectors };
}
