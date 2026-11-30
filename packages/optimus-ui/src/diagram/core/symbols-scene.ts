/**
 * The bridge between symbols and the scene. `createDiagramScene` knows nothing of symbols except that `options.shapes` can name the outline of a
 * node, so these helpers feed it: the symbol's boundary becomes the node's shape (picking, docking, clipping), and renderers and the exporter get
 * the resolved artwork with the matrix that places it.
 *
 * @module diagram/core/symbols-scene
 */
import type {
    DiagramBounds,
    DiagramExportGraphic,
    DiagramExportPrimitive,
    DiagramExportResource,
    DiagramExportScene,
    DiagramExportTheme,
    DiagramModel,
    DiagramNodeRecord,
    DiagramNodeSymbol,
    DiagramPoint,
    DiagramReadonly,
    DiagramResolvedSymbol,
    DiagramScene,
    DiagramSceneOptions,
    DiagramShape,
    DiagramSymbolDefinition,
    DiagramSymbolGraphic,
    DiagramSymbolPlacement
} from '@openng/optimus-ui/types/diagram';
import { DEFAULT_EXPORT_THEME } from './export-svg';
import { applyMatrix, intersectBounds, multiplyMatrix, scaleMatrix, transformBounds } from './geometry';
import { isPlainObject } from './utils';
import { diagnoseDiagramSymbol, diagramSymbolReference, resolveDiagramSymbol } from './symbols';

type Symbols = ReadonlyMap<string, DiagramReadonly<DiagramSymbolDefinition>>;

/** The definition that draws a node and where it came from: the registry first, then the node's validated embedded copy. */
function definitionOf(node: DiagramReadonly<DiagramNodeRecord>, symbols: Symbols): { definition: DiagramReadonly<DiagramSymbolDefinition>; source: 'registered' | 'embedded' } | { reason: 'unregistered' | 'invalid-definition'; id: string } | null {
    const reference = diagramSymbolReference(node);

    if (!reference) return null;

    const registered = symbols.get(reference.id);

    // A registered definition wins, and a bad configuration on it does not fall through to a second copy.
    if (registered) return { definition: registered, source: 'registered' };

    const embedded = (node.extensions as Record<string, unknown> | undefined)?.['primeuiEmbeddedSymbol'];

    if (embedded === undefined) return { reason: 'unregistered', id: reference.id };

    const checked = isPlainObject(embedded) ? diagnoseDiagramSymbol(embedded) : null;

    return checked?.ok && checked.value.id === reference.id ? { definition: checked.value, source: 'embedded' } : { reason: 'invalid-definition', id: reference.id };
}

/**
 * What a node's symbol resolved to, or null when the node has no symbol reference. A node whose artwork cannot be resolved stays inert and keeps
 * its saved payload; renderers show an unavailable notice instead.
 */
export function resolveDiagramNodeSymbol(node: DiagramReadonly<DiagramNodeRecord>, symbols: Symbols): DiagramNodeSymbol | null {
    const found = definitionOf(node, symbols);

    if (!found) return null;
    if ('reason' in found) return { status: 'unavailable', id: found.id, reason: found.reason };

    try {
        return { status: 'ready', source: found.source, symbol: resolveDiagramSymbol(node, found.definition) };
    } catch {
        return { status: 'unavailable', id: found.definition.id, reason: 'invalid-config' };
    }
}

/** Node ID to boundary shape for every node whose symbol resolves. This is the value of `DiagramSceneOptions.shapes` and of `DiagramExportGeometry.shapes`. */
export function diagramSymbolShapes(model: DiagramReadonly<Pick<DiagramModel, 'nodes'>>, symbols: Symbols): Map<string, DiagramShape> {
    const out = new Map<string, DiagramShape>();

    for (const node of model.nodes) {
        const found = definitionOf(node, symbols);

        if (found && 'definition' in found) out.set(node.id, found.definition.boundary as DiagramShape);
    }

    return out;
}

/**
 * Scene options that draw symbol nodes with their boundary. Entries already in `base.shapes` win, so an application can still override one node.
 * Rebuild the scene options when the registry's `snapshot` or the model changes.
 */
export function diagramSymbolSceneOptions(model: DiagramReadonly<Pick<DiagramModel, 'nodes'>>, symbols: Symbols, base: DiagramSceneOptions = {}): DiagramSceneOptions {
    const shapes = diagramSymbolShapes(model, symbols);

    for (const [id, shape] of base.shapes ?? []) shapes.set(id, shape);

    return { ...base, shapes };
}

/**
 * The symbol nodes of a scene, each with the matrix from intrinsic symbol coordinates to world coordinates (rotation and the artwork scale
 * included) and its resolution. Paint the graphics of `ready` placements clipped to `[0, width] x [0, height]`, in order.
 */
export function diagramSymbolPlacements(scene: DiagramReadonly<DiagramScene>, model: DiagramReadonly<Pick<DiagramModel, 'nodes'>>, symbols: Symbols): DiagramSymbolPlacement[] {
    const nodes = new Map(model.nodes.map((n) => [n.id, n]));
    const out: DiagramSymbolPlacement[] = [];

    for (const sceneNode of scene.nodes) {
        const record = nodes.get(sceneNode.id);
        const resolution = record ? resolveDiagramNodeSymbol(record, symbols) : null;

        if (!resolution) continue;

        const size = resolution.status === 'ready' ? resolution.symbol : null;
        const matrix = size ? multiplyMatrix(sceneNode.transform, scaleMatrix(sceneNode.localBounds.width / size.width, sceneNode.localBounds.height / size.height)) : { ...sceneNode.transform };

        out.push({ nodeId: sceneNode.id, layerId: sceneNode.layerId, matrix, resolution });
    }

    return out;
}

// ---- export ---------------------------------------------------------------------------------------------------------

interface ConvertedPath {
    d: string;
    points: DiagramPoint[];
}

const fmt = (n: number): string => String(Math.round(n * 1e4) / 1e4);

/** Rewrites a normalized symbol path into the export grammar (`M`, `L`, `C`, `Z`) and collects its control points for a bounding box. */
function toExportPath(d: string): ConvertedPath {
    const tokens = d.split(' ');
    const out: string[] = [];
    const points: DiagramPoint[] = [];
    let current: DiagramPoint = { x: 0, y: 0 };
    let start: DiagramPoint = { x: 0, y: 0 };
    const to = (p: DiagramPoint, command: string, extra: DiagramPoint[] = []) => {
        out.push(command + extra.map((e) => ` ${fmt(e.x)} ${fmt(e.y)}`).join('') + ` ${fmt(p.x)} ${fmt(p.y)}`);
        points.push(...extra, p);
        current = p;
    };

    for (let i = 0; i < tokens.length;) {
        const c = tokens[i++];
        const v = (n: number) => Number(tokens[i + n]);

        switch (c) {
            case 'M':
                start = { x: v(0), y: v(1) };
                to(start, 'M');
                i += 2;
                break;
            case 'L':
                to({ x: v(0), y: v(1) }, 'L');
                i += 2;
                break;
            case 'H':
                to({ x: v(0), y: current.y }, 'L');
                i += 1;
                break;
            case 'V':
                to({ x: current.x, y: v(0) }, 'L');
                i += 1;
                break;
            case 'C':
                to({ x: v(4), y: v(5) }, 'C', [
                    { x: v(0), y: v(1) },
                    { x: v(2), y: v(3) }
                ]);
                i += 6;
                break;
            case 'Q': {
                // A quadratic is an exact cubic: each control sits two thirds of the way from its end to the quadratic control.
                const q = { x: v(0), y: v(1) };
                const p = { x: v(2), y: v(3) };

                to(p, 'C', [
                    { x: current.x + ((q.x - current.x) * 2) / 3, y: current.y + ((q.y - current.y) * 2) / 3 },
                    { x: p.x + ((q.x - p.x) * 2) / 3, y: p.y + ((q.y - p.y) * 2) / 3 }
                ]);
                i += 4;
                break;
            }
            case 'Z':
                out.push('Z');
                current = start;
                break;
        }
    }

    return { d: out.join(' '), points };
}

function boundsOfPoints(points: readonly DiagramPoint[]): DiagramBounds | null {
    if (!points.length) return null;

    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const x = Math.min(...xs);
    const y = Math.min(...ys);

    return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

function exportPaint(value: string | undefined, theme: Pick<DiagramExportTheme, 'nodeFill' | 'nodeStroke'>, fallback: string): string {
    if (value === undefined) return fallback;
    if (value === 'nodeFill') return theme.nodeFill;
    if (value === 'currentColor') return theme.nodeStroke;

    return value;
}

/**
 * Compiles the artwork of one placement into export primitives. Unspecified `fill` and `stroke` mean `none`; `nodeFill` takes the theme interior and
 * `currentColor` the theme node stroke. Every primitive is clipped to the symbol viewport, and strokes scale with the artwork.
 *
 * @param inherited Clips of the replaced node primitive (parent containers) to keep.
 * @returns Primitives in paint order and the PNG resources they reference.
 */
export function compileDiagramSymbolPrimitives(
    nodeId: string,
    layerId: string,
    symbol: DiagramReadonly<DiagramResolvedSymbol>,
    matrix: DiagramSymbolPlacement['matrix'],
    theme: Pick<DiagramExportTheme, 'nodeFill' | 'nodeStroke' | 'fontFamily'> = DEFAULT_EXPORT_THEME,
    inherited: readonly (readonly DiagramPoint[])[] = [],
    resources: DiagramExportResource[] = []
): { primitives: DiagramExportPrimitive[]; resources: DiagramExportResource[] } {
    const viewport: DiagramBounds = { x: 0, y: 0, width: symbol.width, height: symbol.height };
    const clip = [
        { x: 0, y: 0 },
        { x: symbol.width, y: 0 },
        { x: symbol.width, y: symbol.height },
        { x: 0, y: symbol.height }
    ].map((p) => applyMatrix(matrix, p));
    const worldViewport = transformBounds(matrix, viewport);
    const primitives: DiagramExportPrimitive[] = [];

    for (const g of symbol.graphics as readonly DiagramSymbolGraphic[]) {
        const paint = { fill: exportPaint(g.fill, theme, 'none'), stroke: exportPaint(g.stroke, theme, 'none') };
        const style = {
            ...paint,
            ...(paint.stroke !== 'none' ? { strokeWidth: g.strokeWidth ?? 1, strokeScaling: 'world' as const } : {}),
            ...(g.strokeDash ? { strokeDash: [...g.strokeDash] } : {}),
            ...(g.opacity !== undefined ? { opacity: g.opacity } : {})
        };
        let graphic: DiagramExportGraphic | null = null;
        let box: DiagramBounds | null = null;

        switch (g.kind) {
            case 'path': {
                const converted = toExportPath(g.d);

                graphic = { kind: 'path', d: converted.d, ...style };
                box = boundsOfPoints(converted.points);
                break;
            }
            case 'rect':
                box = { x: g.x, y: g.y, width: g.width, height: g.height };
                graphic = { kind: 'rect', bounds: box, ...(g.rx ? { radius: g.rx } : {}), ...style };
                break;
            case 'ellipse':
                box = { x: g.cx - g.rx, y: g.cy - g.ry, width: g.rx * 2, height: g.ry * 2 };
                graphic = { kind: 'ellipse', bounds: box, ...style };
                break;
            case 'text': {
                const width = g.text.length * g.fontSize * 0.6;
                const left = g.anchor === 'middle' ? g.x - width / 2 : g.anchor === 'end' ? g.x - width : g.x;

                box = { x: left, y: g.y - g.fontSize, width, height: g.fontSize * 1.25 };
                graphic = { kind: 'text', text: g.text, x: g.x, y: g.y, fontFamily: theme.fontFamily, fontSize: g.fontSize, ...(g.anchor ? { anchor: g.anchor } : {}), ...style };
                break;
            }
            case 'image': {
                const data = g.source.slice('data:image/png;base64,'.length);
                let resource = resources.find((r) => r.data === data);

                if (!resource) {
                    resource = { id: `symbol-image-${resources.length + 1}`, kind: 'image', mime: 'image/png', data };
                    resources.push(resource);
                }

                box = { x: g.x, y: g.y, width: g.width, height: g.height };
                graphic = { kind: 'image', bounds: box, resource: resource.id, ...(g.opacity !== undefined ? { opacity: g.opacity } : {}) };
                break;
            }
        }

        if (!graphic || !box) continue;

        const full = g.transform ? multiplyMatrix(matrix, g.transform) : matrix;
        const visible = intersectBounds(transformBounds(full, box), worldViewport);

        if (!visible) continue;

        primitives.push({ ownerId: nodeId, layerId, graphic, transform: { ...full }, clips: [...inherited.map((c) => c.map((p) => ({ ...p }))), clip.map((p) => ({ ...p }))], bounds: visible });
    }

    return { primitives, resources };
}

/**
 * Draws symbol nodes in a detached export scene. `createDiagramExportScene` draws every node as its boundary; this replaces that one primitive per
 * symbol node with the node's artwork and adds the PNG resources it needs. Nodes whose symbol is unavailable keep their boundary.
 * The artwork scale comes from the boundary primitive's size (rect and ellipse) or the model bounds.
 */
export function applyDiagramSymbolsToExportScene(scene: DiagramReadonly<DiagramExportScene>, model: DiagramReadonly<Pick<DiagramModel, 'nodes'>>, symbols: Symbols, theme: Partial<DiagramExportTheme> = {}): DiagramExportScene {
    const merged = { ...DEFAULT_EXPORT_THEME, ...theme };
    const nodes = new Map(model.nodes.map((n) => [n.id, n]));
    const resources: DiagramExportResource[] = scene.resources.map((r) => ({ ...r }));
    const pages = scene.pages.map((page) => {
        const done = new Set<string>();
        const primitives: DiagramExportPrimitive[] = [];

        for (const primitive of page.primitives as readonly DiagramReadonly<DiagramExportPrimitive>[]) {
            const record = nodes.get(primitive.ownerId);
            const resolution = record && !done.has(record.id) ? resolveDiagramNodeSymbol(record, symbols) : null;

            if (!record || !resolution || resolution.status !== 'ready') {
                primitives.push(primitive as DiagramExportPrimitive);
                continue;
            }

            done.add(record.id);

            const g = primitive.graphic;
            const size = g.kind === 'rect' || g.kind === 'ellipse' ? { width: g.bounds.width, height: g.bounds.height } : { width: record.bounds.width, height: record.bounds.height };
            const matrix = multiplyMatrix({ ...primitive.transform }, scaleMatrix(size.width / resolution.symbol.width, size.height / resolution.symbol.height));
            const compiled = compileDiagramSymbolPrimitives(record.id, primitive.layerId, resolution.symbol, matrix, merged, primitive.clips as readonly (readonly DiagramPoint[])[], resources);

            primitives.push(...compiled.primitives);
        }

        // The page frame was sized to the boundaries and the artwork is clipped to them, so the frame stays as it was.
        return { ...(page as object), primitives } as DiagramExportScene['pages'][number];
    });

    return { ...(scene as object), pages, resources } as DiagramExportScene;
}
