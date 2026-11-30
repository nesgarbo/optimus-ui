/**
 * Detached SVG export. A model snapshot is projected into a portable export scene (compiled primitives with transforms
 * and world-space clips) and serialized to standalone SVG. No DOM, no Store, no viewport, no network: only the model and
 * the options take part, and every text and attribute written is escaped.
 *
 * @module diagram/core/export-svg
 */
import type { DiagramBounds, DiagramDataAbortSignal, DiagramLabelRecord, DiagramModel, DiagramPoint, DiagramReadonly, DiagramRenderedExportSource } from '@openng/optimus-ui/types/diagram';
import type {
    DiagramEdgeLayer,
    DiagramExportDiagnostic,
    DiagramExportFont,
    DiagramExportGraphic,
    DiagramExportLimits,
    DiagramExportOptions,
    DiagramExportPage,
    DiagramExportPaint,
    DiagramExportPrimitive,
    DiagramExportResource,
    DiagramExportResult,
    DiagramExportScene,
    DiagramExportTheme,
    DiagramLabelMetrics,
    DiagramMatrix,
    DiagramScene,
    DiagramSceneConnector,
    DiagramSceneLabel,
    DiagramSceneNode,
    DiagramSceneOptions,
    DiagramSvgDocument
} from '@openng/optimus-ui/types/diagram';
import { applyMatrix, boundsFromPoints, identityMatrix, intersectBounds, matricesEqual, multiplyMatrix, unionAllBounds } from './geometry';
import { diagramPathToSvg } from './routing-path';
import { createDiagramScene, diagramPaintOrder } from './scene';
import { diagramShapePath, diagramShapePolygon } from './shapes';
import { createDiagramAbortController } from './abort';
import { captureDiagramRenderedScene, isTrustedDiagramRenderedAdapter } from './export-source';

type Model = DiagramReadonly<DiagramModel>;

export const DEFAULT_EXPORT_THEME: Readonly<DiagramExportTheme> = Object.freeze({
    nodeFill: '#ffffff',
    nodeStroke: '#334155',
    connector: '#475569',
    text: '#0f172a',
    surface: '#ffffff',
    muted: '#e2e8f0',
    fontFamily: 'sans-serif',
    fontSize: 16
});

/** Admission bounds of a scene, as in the portable contract. */
export const DEFAULT_EXPORT_LIMITS = Object.freeze({ records: 100_000, primitives: 500_000, textUnits: 8_000_000, resources: 256, resourceBytes: 16_000_000, outputBytes: 64_000_000, timeoutMs: 30_000 });

const CONNECTOR_WIDTH = 2;
const NODE_WIDTH = 1.5;
const PORT_RADIUS = 4;
const COLOR = /^(#[0-9a-fA-F]{3}|#[0-9a-fA-F]{4}|#[0-9a-fA-F]{6}|#[0-9a-fA-F]{8}|none|transparent)$/;
const PATH_GRAMMAR = /^[MLCZ0-9eE.,\s+-]*$/;

/** Whether a paint value is one of the supported portable colors: hexadecimal, `none` or `transparent`. */
export function isExportColor(value: unknown): value is string {
    return typeof value === 'string' && COLOR.test(value);
}

// ---- helpers --------------------------------------------------------------------------------------------------------

const err = (code: string, message: string, extra: Partial<DiagramExportDiagnostic> = {}): DiagramExportDiagnostic => ({ severity: 'error', code, message, ...extra });
const warn = (code: string, message: string, extra: Partial<DiagramExportDiagnostic> = {}): DiagramExportDiagnostic => ({ severity: 'warning', code, message, ...extra });

function mapOf<V>(rec: Readonly<Record<string, V>> | undefined): Map<string, V> | undefined {
    return rec ? new Map(Object.entries(rec)) : undefined;
}

function validatePaint(id: string, paint: DiagramExportPaint, out: DiagramExportDiagnostic[]): boolean {
    let ok = true;
    const bad = (m: string) => {
        out.push(err('invalid-style', m, { elementId: id }));
        ok = false;
    };
    if (paint.fill !== undefined && !isExportColor(paint.fill)) bad('The fill is not a supported color.');
    if (paint.stroke !== undefined && !isExportColor(paint.stroke)) bad('The stroke is not a supported color.');
    if (paint.strokeWidth !== undefined && !(Number.isFinite(paint.strokeWidth) && paint.strokeWidth >= 0)) bad('The stroke width is not a finite non-negative number.');
    if (paint.opacity !== undefined && !(Number.isFinite(paint.opacity) && paint.opacity >= 0 && paint.opacity <= 1)) bad('The opacity is not between 0 and 1.');
    if (paint.strokeDash !== undefined && !(Array.isArray(paint.strokeDash) && paint.strokeDash.length >= 1 && paint.strokeDash.length <= 8 && paint.strokeDash.every((v) => Number.isFinite(v) && v >= 0 && v <= 64)))
        bad('The stroke dash is not 1-8 lengths between 0 and 64.');
    return ok;
}

function clipChain(node: DiagramSceneNode, nodes: ReadonlyMap<string, DiagramSceneNode>): DiagramPoint[][] {
    const out: DiagramPoint[][] = [];
    for (let p = node.parentId ? nodes.get(node.parentId) : undefined; p; p = p.parentId ? nodes.get(p.parentId) : undefined) {
        if (p.container) out.push(diagramShapePolygon(p.shape, p.localBounds.width, p.localBounds.height).map((pt) => applyMatrix(p.transform, pt)));
    }
    return out;
}

function clippedBounds(bounds: DiagramBounds, clips: readonly DiagramPoint[][]): DiagramBounds | null {
    let out: DiagramBounds | null = bounds;
    for (const c of clips) {
        const cb = boundsFromPoints(c);
        out = cb && out ? intersectBounds(out, cb) : null;
        if (!out) return null;
    }
    return out;
}

// ---- scene ----------------------------------------------------------------------------------------------------------

function withThemeFont(model: Model, theme: DiagramExportTheme): Model {
    // Labels without an authored size take the theme size, so layout and paint agree.
    if (theme.fontSize === 16) return model;
    const fix = (labels: readonly DiagramReadonly<DiagramLabelRecord>[]) => labels.map((l) => (l.font?.size ? l : { ...l, font: { ...l.font, size: theme.fontSize } }));
    return { ...model, nodes: model.nodes.map((n) => ({ ...n, labels: fix(n.labels) })), connectors: model.connectors.map((c) => ({ ...c, labels: fix(c.labels) })) } as Model;
}

/** An advisory portable signal that follows a plain `{ aborted }` object by polling on demand. */
function portableSignal(source: { readonly aborted: boolean }): DiagramDataAbortSignal {
    const native = source as Partial<AbortSignal>;
    return {
        get aborted() {
            return source.aborted;
        },
        addEventListener: (_type, listener) => native.addEventListener?.('abort', listener),
        removeEventListener: (_type, listener) => native.removeEventListener?.('abort', listener)
    };
}

const SAFE_LINK = /^\s*(https?:\/\/[^\s<>"']+|mailto:[^\s<>"']+)\s*$/i;
const GRAPHIC_KINDS = new Set(['path', 'rect', 'ellipse', 'text', 'image']);

/** Why a list of adapter graphics is rejected, or null. Adapters return 1-4,096 inert graphics with finite coordinates. */
function validateAdapterGraphics(graphics: unknown, trusted = false): string | null {
    if (!Array.isArray(graphics) || graphics.length < 1 || graphics.length > 4096) return 'An adapter must return between 1 and 4,096 graphics.';
    const finite = (b: unknown) => !!b && typeof b === 'object' && ['x', 'y', 'width', 'height'].every((k) => Number.isFinite((b as Record<string, unknown>)[k]));
    for (const g of graphics as DiagramExportGraphic[]) {
        if (!g || typeof g !== 'object' || !(GRAPHIC_KINDS.has(g.kind) || (trusted && g.kind === 'html'))) return 'An adapter returned a graphic of an unknown kind.';
        if ((g.kind === 'rect' || g.kind === 'ellipse' || g.kind === 'image' || g.kind === 'html') && !finite(g.bounds)) return `An adapter ${g.kind} needs finite bounds.`;
        if (g.kind === 'text' && !(typeof g.text === 'string' && Number.isFinite(g.x) && Number.isFinite(g.y) && Number.isFinite(g.fontSize) && typeof g.fontFamily === 'string'))
            return 'An adapter text needs text, finite coordinates, a font family and a size.';
        if (g.kind === 'path' && typeof g.d !== 'string') return 'An adapter path needs a path string.';
    }
    return null;
}

/**
 * Project a model snapshot into a portable export scene: one page per selected model page with compiled primitives,
 * transforms and world-space clips. Resolves to `{ ok: false }` when an option is invalid or a limit is exceeded.
 *
 * Hidden layers and nodes, collapsed content and layers that are not selected are omitted. Detached export derives all
 * geometry from the model unless `options.geometry` supplies measurements captured from the same snapshot.
 */
export async function createDiagramExportScene(input: unknown, options: DiagramExportOptions = {}): Promise<DiagramExportResult<DiagramExportScene>> {
    const diagnostics: DiagramExportDiagnostic[] = [];
    const fail = () => ({ ok: false as const, diagnostics });
    const m = input as Partial<DiagramModel> | null;
    if (!m || typeof m !== 'object' || !Array.isArray(m.pages) || !Array.isArray(m.layers) || !Array.isArray(m.nodes) || !Array.isArray(m.connectors) || typeof m.id !== 'string') {
        diagnostics.push(err('invalid-model', 'The input is not a diagram model.'));
        return fail();
    }
    const model = m as Model;
    const limits = { ...DEFAULT_EXPORT_LIMITS, ...options.limits } as Required<DiagramExportLimits>;
    if (options.signal?.aborted) {
        diagnostics.push(err('cancelled', 'The export was cancelled.'));
        return fail();
    }
    const records = model.pages.length + model.layers.length + model.nodes.length + model.connectors.length;
    if (records > limits.records) {
        diagnostics.push(err('resource-limit', 'The model has more records than the export limit allows.'));
        return fail();
    }
    const scale = options.scale ?? 1;
    if (!(Number.isFinite(scale) && scale >= 0.001 && scale <= 1000)) diagnostics.push(err('invalid-options', 'The scale must be a finite number from 0.001 to 1000.'));
    const padding = options.padding ?? 8;
    if (!(Number.isFinite(padding) && padding >= 0 && padding <= 65536)) diagnostics.push(err('invalid-options', 'The padding must be a finite number from 0 to 65536.'));
    const edgeLayer: DiagramEdgeLayer = options.edgeLayer ?? 'below';
    if (edgeLayer !== 'below' && edgeLayer !== 'above') diagnostics.push(err('invalid-options', 'The edge layer must be below or above.'));
    const boundsMode = options.bounds ?? 'content';
    if (boundsMode !== 'content' && boundsMode !== 'page') diagnostics.push(err('invalid-options', 'The bounds must be content or page.'));
    const theme: DiagramExportTheme = { ...DEFAULT_EXPORT_THEME, ...options.theme };
    for (const key of ['nodeFill', 'nodeStroke', 'connector', 'text', 'surface', 'muted'] as const) if (!isExportColor(theme[key])) diagnostics.push(err('invalid-theme', `The theme ${key} is not a supported color.`));
    if (theme.labelSurface !== undefined && !isExportColor(theme.labelSurface)) diagnostics.push(err('invalid-theme', 'The theme labelSurface is not a supported color.'));
    if (typeof theme.fontFamily !== 'string' || !theme.fontFamily.trim()) diagnostics.push(err('invalid-theme', 'The theme font family must be a non-empty name.'));
    if (!(Number.isFinite(theme.fontSize) && theme.fontSize > 0)) diagnostics.push(err('invalid-theme', 'The theme font size must be a positive number.'));
    const background = options.background ?? '#ffffff';
    if (!isExportColor(background)) diagnostics.push(err('invalid-options', 'The background is not a supported color.'));
    const styles = options.styles ?? {};
    for (const [id, paint] of Object.entries(styles)) validatePaint(id, paint, diagnostics);
    const geometry = options.geometry;
    if (geometry && geometry.modelId !== model.id) diagnostics.push(err('geometry-model-mismatch', 'The geometry was captured for a different model.'));

    const pageIds = options.pageIds ?? model.pages.map((p) => p.id);
    for (const id of pageIds) if (!model.pages.some((p) => p.id === id)) diagnostics.push(err('unknown-page', 'A requested page does not exist.', { pageId: id }));
    if (options.layerIds) for (const id of options.layerIds) if (!model.layers.some((l) => l.id === id)) diagnostics.push(err('unknown-layer', 'A requested layer does not exist.', { elementId: id }));
    const selection = options.selection;
    const known = new Set<string>([...model.nodes.map((n) => n.id), ...model.connectors.map((c) => c.id)]);
    if (selection) for (const id of selection.ids) if (!known.has(id)) diagnostics.push(err('unknown-selection', 'A selected ID does not exist.', { elementId: id }));
    if (boundsMode === 'page') for (const id of pageIds) if (!options.pageBounds?.[id]) diagnostics.push(err('page-bounds-required', 'Page bounds were requested but none were supplied for this page.', { pageId: id }));
    if (diagnostics.some((d) => d.severity === 'error')) return fail();

    // Geometry: record maps from the detached inputs, validated against the model.
    const nodeIds = new Set(model.nodes.map((n) => n.id));
    const labelOwners = new Map<string, string>();
    for (const n of model.nodes) for (const l of n.labels) labelOwners.set(l.id, n.id);
    for (const c of model.connectors) for (const l of c.labels) labelOwners.set(l.id, c.id);
    for (const key of ['measurements', 'portMeasurements', 'rotationOrigins', 'shapes'] as const) {
        for (const id of Object.keys(geometry?.[key] ?? {})) if (!nodeIds.has(id)) diagnostics.push(err('unknown-geometry', `The geometry ${key} entry refers to an unknown node.`, { elementId: id }));
    }
    for (const id of Object.keys(geometry?.labelMeasurements ?? {})) if (!labelOwners.has(id)) diagnostics.push(err('unknown-geometry', 'The label measurement refers to an unknown label.', { elementId: id }));
    for (const key of ['connectorKinds', 'routes'] as const) {
        for (const id of Object.keys(geometry?.[key] ?? {})) if (!model.connectors.some((c) => c.id === id)) diagnostics.push(err('unknown-geometry', `The geometry ${key} entry refers to an unknown connector.`, { elementId: id }));
    }
    if (diagnostics.some((d) => d.severity === 'error')) return fail();

    const labelMeasurements = new Map<string, DiagramLabelMetrics>(Object.entries(geometry?.labelMeasurements ?? {}));
    if (options.measureText) {
        // Measurement is awaited here, before projection, so the projection itself stays synchronous.
        const visit = async (labels: readonly DiagramReadonly<DiagramLabelRecord>[]) => {
            for (const l of labels) {
                if (labelMeasurements.has(l.id)) continue;
                if (options.signal?.aborted) return;
                try {
                    const r = await options.measureText!({ text: l.text, family: l.font?.family ?? theme.fontFamily, size: l.font?.size ?? theme.fontSize, weight: l.font?.weight ?? 400 });
                    if (Number.isFinite(r.width) && Number.isFinite(r.height) && Number.isFinite(r.baseline)) labelMeasurements.set(l.id, r);
                    else diagnostics.push(warn('measure-failed', 'The text measurement was not finite and was ignored.', { elementId: l.id }));
                } catch {
                    diagnostics.push(warn('measure-failed', 'The text measurement failed and an estimate was used.', { elementId: l.id }));
                }
            }
        };
        for (const n of model.nodes) if (pageIds.includes(n.pageId)) await visit(n.labels);
        for (const c of model.connectors) if (pageIds.includes(c.pageId)) await visit(c.labels);
        if (options.signal?.aborted) {
            diagnostics.push(err('cancelled', 'The export was cancelled.'));
            return fail();
        }
    }

    // Options of the rendered contract that a detached projection can not honor.
    if (options.colorScheme !== undefined) {
        diagnostics.push(err(options.colorScheme === 'light' || options.colorScheme === 'dark' ? 'render-source-required' : 'render-invalid-options', 'A color scheme needs a rendered source; a detached export has no CSS to evaluate.'));
    }
    if (options.links !== undefined && options.links !== 'omit' && options.links !== 'safe') diagnostics.push(err('invalid-options', 'The links option must be omit or safe.'));
    if (diagnostics.some((d) => d.severity === 'error')) return fail();

    const customTypes = new Set(options.customTypes ?? []);
    const adapters = options.adapters ?? {};
    for (const key of Object.keys(adapters)) if (!customTypes.has(key)) diagnostics.push(err('adapter-undeclared', `The adapter for ${key} needs ${key} in customTypes.`));
    if (diagnostics.some((d) => d.severity === 'error')) return fail();

    const projectedModel = withThemeFont(model, theme);
    const resources: DiagramExportResource[] = [];
    const resourceBudget = { count: 0, bytes: 0 };
    const portable = options.signal ? portableSignal(options.signal) : createDiagramAbortController().signal;
    const custom = new Map<string, DiagramExportGraphic[]>();
    const sceneForAdapters = new Map<string, DiagramReadonly<DiagramSceneNode>>();
    if (customTypes.size) {
        for (const pageId of pageIds) {
            const result = createDiagramScene(projectedModel, pageId, {});
            if (result.ok === true) for (const n of (result.value as DiagramScene).nodes) sceneForAdapters.set(n.id, n);
        }
        for (const n of model.nodes) {
            if (!pageIds.includes(n.pageId) || !customTypes.has(n.type)) continue;
            const geometry = sceneForAdapters.get(n.id);
            if (!geometry || geometry.hidden) continue;
            const adapter = adapters[n.type];
            if (!adapter) {
                diagnostics.push(err('adapter-missing', `The ${n.type} node has no export adapter, so its custom content has no portable representation.`, { elementId: n.id, pageId: n.pageId }));
                continue;
            }
            if (options.signal?.aborted) {
                diagnostics.push(err('cancelled', 'The export was cancelled.'));
                return fail();
            }
            try {
                const graphics = await adapter({ model, node: n, geometry, theme, signal: portable });
                const invalid = validateAdapterGraphics(graphics, isTrustedDiagramRenderedAdapter(adapter));
                if (invalid) diagnostics.push(err('adapter-invalid', invalid, { elementId: n.id, pageId: n.pageId }));
                else custom.set(n.id, graphics.map((g) => ({ ...g })) as DiagramExportGraphic[]);
            } catch (error) {
                diagnostics.push(err(options.signal?.aborted ? 'cancelled' : 'adapter-failed', `The adapter for ${n.type} failed: ${error instanceof Error ? error.message : String(error)}`, { elementId: n.id, pageId: n.pageId }));
            }
        }
        if (diagnostics.some((d) => d.severity === 'error')) return fail();
    }

    // Explicit fonts and keyed image resources, validated and embedded; a broken entry never falls back.
    const fontList: DiagramExportFont[] = [];
    const wanted = new Set<string>();
    for (const graphics of custom.values()) for (const g of graphics) if (g.kind === 'image') wanted.add(g.resource);
    const fetched = new Map<string, DiagramExportResource>();
    const acquire = async (key: string, kind: 'image' | 'font', ownerId?: string): Promise<boolean> => {
        if (fetched.has(key + ':' + kind)) return true;
        if (!options.resourceProvider) {
            diagnostics.push(err('resource-missing', `The ${kind} resource ${key} needs a resourceProvider.`, ownerId ? { elementId: ownerId } : {}));
            return false;
        }
        if (resourceBudget.count + 1 > limits.resources) {
            diagnostics.push(err('resource-limit', 'The export has more resources than the limit allows.'));
            return false;
        }
        try {
            const got = await options.resourceProvider({ key, kind, signal: portable, maxBytes: limits.resourceBytes - resourceBudget.bytes });
            const okMime = kind === 'image' ? got?.mime === 'image/png' : got?.mime === 'font/woff2';
            if (!got || !okMime || typeof got.data !== 'string' || !/^[A-Za-z0-9+/]*={0,2}$/.test(got.data)) {
                diagnostics.push(err('resource-invalid', `The ${kind} resource ${key} is not an approved ${kind === 'image' ? 'PNG' : 'WOFF2'} payload.`, ownerId ? { elementId: ownerId } : {}));
                return false;
            }
            const bytes = Math.floor((got.data.length * 3) / 4);
            if (resourceBudget.bytes + bytes > limits.resourceBytes) {
                diagnostics.push(err('resource-limit', 'The resources are larger than the byte limit.'));
                return false;
            }
            resourceBudget.count++;
            resourceBudget.bytes += bytes;
            const resource: DiagramExportResource = { id: key, kind, mime: got.mime, data: got.data };
            fetched.set(key + ':' + kind, resource);
            resources.push(resource);
            return true;
        } catch (error) {
            diagnostics.push(err(options.signal?.aborted ? 'cancelled' : 'resource-failed', `The ${kind} resource ${key} could not be acquired: ${error instanceof Error ? error.message : String(error)}`, ownerId ? { elementId: ownerId } : {}));
            return false;
        }
    };
    for (const font of options.fonts ?? []) {
        if (!font || typeof font.family !== 'string' || !font.family.trim() || typeof font.resource !== 'string') {
            diagnostics.push(err('invalid-options', 'A font entry needs a literal family and a resource key.'));
            continue;
        }
        if (await acquire(font.resource, 'font')) fontList.push({ ...font });
    }
    for (const key of wanted) await acquire(key, 'image');
    if (diagnostics.some((d) => d.severity === 'error')) return fail();

    const projected = projectedModel;
    const routing = geometry?.routing;
    const sceneOptions: DiagramSceneOptions = {
        measurements: mapOf(geometry?.measurements) as DiagramSceneOptions['measurements'],
        portMeasurements: geometry?.portMeasurements ? new Map(Object.entries(geometry.portMeasurements).map(([k, v]) => [k, new Map(Object.entries(v))])) : undefined,
        labelMeasurements: labelMeasurements.size ? labelMeasurements : undefined,
        rotationOrigins: mapOf(geometry?.rotationOrigins),
        shapes: mapOf(geometry?.shapes),
        connectorKinds: mapOf(geometry?.connectorKinds),
        routes: mapOf(geometry?.routes),
        routing: routing ? { ...routing, portSides: mapOf(routing.portSides) } : undefined
    };

    const pages: DiagramExportPage[] = [];
    let primitiveCount = 0;
    let textUnits = 0;
    for (const pageId of pageIds) {
        const page = model.pages.find((p) => p.id === pageId)!;
        const result = createDiagramScene(projected, pageId, sceneOptions);
        if (result.ok === false) {
            diagnostics.push(err('scene-invalid', 'The page could not be projected: ' + result.diagnostics.map((d) => d.code).join(', ') + '.', { pageId }));
            return fail();
        }
        const compiled = compilePage(result.value as DiagramScene, projected, options, theme, edgeLayer, styles, pageId, diagnostics, custom);
        primitiveCount += compiled.primitives.length;
        for (const p of compiled.primitives) if (p.graphic.kind === 'text') textUnits += p.graphic.text.length;
        if (primitiveCount > limits.primitives) {
            diagnostics.push(err('resource-limit', 'The export has more primitives than the limit allows.', { pageId }));
            return fail();
        }
        if (textUnits > limits.textUnits) {
            diagnostics.push(err('resource-limit', 'The export has more text than the limit allows.', { pageId }));
            return fail();
        }
        const content = unionAllBounds(compiled.primitives.map((p) => p.bounds));
        let frame: DiagramBounds;
        let clipBounds: DiagramBounds | undefined;
        if (boundsMode === 'page') {
            const pb = options.pageBounds![pageId];
            frame = { x: pb.x - padding, y: pb.y - padding, width: pb.width + padding * 2, height: pb.height + padding * 2 };
            clipBounds = { ...pb };
        } else if (content) frame = { x: content.x - padding, y: content.y - padding, width: content.width + padding * 2, height: content.height + padding * 2 };
        else frame = { x: 0, y: 0, width: 1, height: 1 };
        pages.push({ id: pageId, name: page.name, bounds: frame, ...(clipBounds ? { clipBounds } : {}), scale, background, primitives: compiled.primitives });
    }
    if (diagnostics.some((d) => d.severity === 'error')) return fail();
    const families = new Set<string>();
    for (const page of pages) for (const p of page.primitives) if (p.graphic.kind === 'text') families.add(p.graphic.fontFamily);
    const covered = (family: string) => fontList.some((f) => f.family === family);
    if (options.fonts) for (const family of families) if (!covered(family)) diagnostics.push(warn('font-fallback', `No supplied font face matches ${family}; a fallback face is used.`));
    return { ok: true, value: { pages, resources, fonts: fontList, diagnostics: [], embeddedFontsOnly: !!options.fonts && families.size > 0 && [...families].every(covered) }, diagnostics } as DiagramExportResult<DiagramExportScene>;
}

function compilePage(
    scene: DiagramScene,
    model: Model,
    options: DiagramExportOptions,
    theme: DiagramExportTheme,
    edgeLayer: DiagramEdgeLayer,
    styles: Readonly<Record<string, DiagramExportPaint>>,
    pageId: string,
    diagnostics: DiagramExportDiagnostic[],
    custom: ReadonlyMap<string, readonly DiagramExportGraphic[]> = new Map()
): { primitives: DiagramExportPrimitive[] } {
    const nodes = new Map(scene.nodes.map((n) => [n.id, n]));
    const connectors = new Map(scene.connectors.map((c) => [c.id, c]));
    const layers = options.layerIds ? new Set(options.layerIds) : null;
    // Membership: which nodes and connectors take part.
    const includedNodes = new Set<string>();
    const includedConnectors = new Set<string>();
    const sel = options.selection;
    for (const n of scene.nodes) {
        if (n.hidden || (layers && !layers.has(n.layerId))) continue;
        includedNodes.add(n.id);
    }
    if (sel) {
        const chosen = new Set(sel.ids);
        if (sel.descendants) for (const n of scene.nodes) for (let p = n.parentId; p; p = nodes.get(p)?.parentId) if (chosen.has(p)) chosen.add(n.id);
        for (const id of [...includedNodes]) if (!chosen.has(id)) includedNodes.delete(id);
        for (const c of scene.connectors) {
            if (c.hidden || (layers && !layers.has(c.layerId))) continue;
            const endpointsIn = [c.sourceNodeId, c.targetNodeId].every((id) => !id || includedNodes.has(id));
            const picked = chosen.has(c.id) || (sel.edges === 'between-selected' && c.sourceNodeId !== undefined && c.targetNodeId !== undefined && endpointsIn);
            if (!picked) continue;
            if (!endpointsIn) {
                diagnostics.push(warn('connector-omitted', 'A selected connector was omitted because an endpoint node is not part of the export.', { elementId: c.id, pageId }));
                continue;
            }
            includedConnectors.add(c.id);
        }
    } else {
        for (const c of scene.connectors) {
            if (c.hidden || (layers && !layers.has(c.layerId))) continue;
            includedConnectors.add(c.id);
        }
    }
    const connectorScaling = options.connectorStrokeScaling ?? 'viewport';
    const out: DiagramExportPrimitive[] = [];
    const push = (ownerId: string, layerId: string, graphic: DiagramExportGraphic, transform: DiagramMatrix, clips: DiagramPoint[][], bounds: DiagramBounds) => {
        const visible = clippedBounds(bounds, clips);
        if (!visible) return;
        out.push({ ownerId, layerId, graphic, transform, clips, bounds: visible });
    };
    const style = (id: string, base: DiagramExportPaint): DiagramExportPaint => ({ ...base, ...(styles[id] ?? {}) });

    const pushLabel = (owner: DiagramSceneNode | DiagramSceneConnector, label: DiagramSceneLabel, clips: DiagramPoint[][]) => {
        if (!label.text) return;
        const clipsFor = [...clips];
        if (label.layout === 'centered-inside' && 'shape' in owner) clipsFor.push(diagramShapePolygon(owner.shape, owner.localBounds.width, owner.localBounds.height).map((p) => applyMatrix(owner.transform, p)));
        const lb = label.localBounds;
        if (label.overlay) {
            const surface = theme.labelSurface ?? theme.surface;
            if (surface !== 'none' && surface !== 'transparent') push(label.id, owner.layerId, { kind: 'rect', bounds: lb, fill: surface, stroke: 'none' }, label.transform, clipsFor, label.worldBounds);
        }
        const x = label.align === 'center' ? lb.x + lb.width / 2 : label.align === 'end' ? lb.x + lb.width : lb.x;
        const paint = style(label.id, { fill: label.color ?? theme.text });
        push(
            label.id,
            owner.layerId,
            {
                kind: 'text',
                text: label.text,
                x,
                y: lb.y + label.baseline,
                fontFamily: label.fontFamily ?? theme.fontFamily,
                fontSize: label.fontSize,
                ...(label.fontWeight ? { fontWeight: label.fontWeight } : {}),
                anchor: label.align === 'center' ? 'middle' : label.align,
                lineHeight: label.lineHeight,
                ...(label.measured ? { measuredBounds: lb } : {}),
                ...paint,
                stroke: paint.stroke ?? 'none'
            },
            label.transform,
            clipsFor,
            label.worldBounds
        );
    };

    const pushNode = (n: DiagramSceneNode) => {
        const clips = clipChain(n, nodes);
        const replaced = custom.get(n.id);
        if (replaced) {
            for (const graphic of replaced) {
                const { transform: own, ...rest } = graphic as DiagramExportGraphic & { transform?: DiagramMatrix };
                if (rest.link !== undefined) {
                    if (options.links === 'safe' && SAFE_LINK.test(rest.link)) rest.link = rest.link.trim();
                    else {
                        delete rest.link;
                        diagnostics.push(warn('link-omitted', 'A link was omitted: links are off, or the destination is not a plain HTTP(S) or mailto address.', { elementId: n.id, pageId }));
                    }
                }
                push(n.id, n.layerId, rest as DiagramExportGraphic, own ? multiplyMatrix(n.transform, own) : n.transform, clips, n.worldBounds);
            }
            return;
        }
        const paint = style(n.id, { fill: n.frame ? 'none' : theme.nodeFill, stroke: theme.nodeStroke, strokeWidth: NODE_WIDTH, strokeScaling: 'world' });
        const { width, height } = n.localBounds;
        const graphic: DiagramExportGraphic =
            n.shape === 'rectangle' ? { kind: 'rect', bounds: n.localBounds, ...paint } : n.shape === 'ellipse' ? { kind: 'ellipse', bounds: n.localBounds, ...paint } : { kind: 'path', d: diagramShapePath(n.shape, width, height), ...paint };
        push(n.id, n.layerId, graphic, n.transform, clips, n.worldBounds);
    };

    const pushConnector = (c: DiagramSceneConnector) => {
        const clips = c.clip ? [c.clip.map((p) => ({ ...p }))] : [];
        const scaling = connectorScaling;
        const base: DiagramExportPaint = { stroke: theme.connector, strokeWidth: CONNECTOR_WIDTH, strokeScaling: scaling, lineJoin: 'round' };
        const line = style(c.id, { ...base, fill: 'none', ...(c.strokeDash ? { strokeDash: [...c.strokeDash] } : {}), ...(c.lineCap ? { lineCap: c.lineCap } : {}) });
        push(c.id, c.layerId, { kind: 'path', d: diagramPathToSvg(c.path), ...line }, identityMatrix(), clips, c.worldBounds);
        c.decorations.forEach((shape, i) => {
            const fill = c.decorationStyles?.[i]?.fill ?? 'none';
            const decoPaint = style(c.id, { ...base, lineCap: 'round', fill: fill === 'solid' ? (styles[c.id]?.stroke ?? theme.connector) : fill === 'surface' ? theme.surface : 'none' });
            delete decoPaint.strokeDash;
            const b = boundsFromPoints(shape);
            if (b) push(c.id, c.layerId, { kind: 'path', d: polylinePath(shape, false), ...decoPaint }, identityMatrix(), clips, b);
        });
        const adorn = c.midpointAdornment;
        if (adorn) {
            const paint = style(c.id, { ...base, lineCap: 'round', fill: adorn.fill === 'muted' ? theme.muted : theme.surface, fillRule: 'evenodd' });
            delete paint.strokeDash;
            push(c.id, c.layerId, { kind: 'path', d: polylinePath(adorn.outline, true), ...paint }, identityMatrix(), clips, adorn.worldBounds);
            for (const stroke of adorn.strokes) {
                const b = boundsFromPoints(stroke);
                if (b) push(c.id, c.layerId, { kind: 'path', d: polylinePath(stroke, false), ...paint, fill: 'none' }, identityMatrix(), clips, b);
            }
        }
    };

    for (const item of diagramPaintOrder(scene, edgeLayer)) {
        if (item.kind === 'node') {
            if (includedNodes.has(item.id)) pushNode(nodes.get(item.id)!);
        } else if (item.kind === 'connector') {
            if (includedConnectors.has(item.id)) pushConnector(connectors.get(item.id)!);
        } else if (item.ownerKind === 'node') {
            const owner = nodes.get(item.ownerId);
            const label = owner?.labels.find((l) => l.id === item.id);
            if (owner && label && includedNodes.has(owner.id)) pushLabel(owner, label, clipChain(owner, nodes));
        } else {
            const owner = connectors.get(item.ownerId);
            const label = owner?.labels.find((l) => l.id === item.id);
            if (owner && label && includedConnectors.has(owner.id)) pushLabel(owner, label, owner.clip ? [owner.clip.map((p) => ({ ...p }))] : []);
        }
    }
    if (options.ports) {
        for (const n of scene.nodes) {
            if (!includedNodes.has(n.id) || n.frame) continue;
            const clips = clipChain(n, nodes);
            for (const p of n.ports) {
                const b = { x: p.position.x - PORT_RADIUS, y: p.position.y - PORT_RADIUS, width: PORT_RADIUS * 2, height: PORT_RADIUS * 2 };
                push(n.id, n.layerId, { kind: 'ellipse', bounds: b, fill: theme.surface, stroke: theme.connector, strokeWidth: 1, strokeScaling: 'world' }, identityMatrix(), clips, b);
            }
        }
    }
    return { primitives: out };
}

function polylinePath(points: readonly DiagramPoint[], close: boolean): string {
    const n = (v: number) => String(Math.round(v * 1e4) / 1e4);
    return points.map((p, i) => (i ? 'L' : 'M') + n(p.x) + ' ' + n(p.y)).join(' ') + (close ? ' Z' : '');
}

// ---- serialization --------------------------------------------------------------------------------------------------

/** Characters XML 1.0 cannot carry, which also confuse browsers: C0 controls except tab, LF and CR; U+FFFE/U+FFFF; lone surrogates. */
// eslint-disable-next-line no-control-regex
const INVALID_XML = /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

/** Escape text for XML content or a double-quoted attribute. Invalid XML characters are removed. */
export function escapeXml(value: string): string {
    return String(value).replace(INVALID_XML, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const fmt = (v: number): string => (Number.isFinite(v) ? String(Math.round(v * 1e4) / 1e4) : '0');

function safeFamily(family: string): string {
    const cleaned = family.replace(/[^\p{L}\p{N} _.-]/gu, '').trim();
    return cleaned ? (/\s/.test(cleaned) ? `'${cleaned}'` : cleaned) : 'sans-serif';
}

function paintColor(value: string | undefined, fallback: string): string {
    if (value === undefined) return fallback;
    if (!isExportColor(value) || value === 'transparent') return 'none';
    return value;
}

function paintAttrs(g: DiagramExportPaint, scale: number, defaults: { fill: string; stroke: string }): string {
    const a: string[] = [];
    a.push(`fill="${escapeXml(paintColor(g.fill, defaults.fill))}"`);
    const stroke = paintColor(g.stroke, defaults.stroke);
    a.push(`stroke="${escapeXml(stroke)}"`);
    if (stroke !== 'none') {
        const width = g.strokeWidth ?? 1;
        // A viewport stroke stays constant in output pixels, so the world width is its pixel width divided by the scale.
        a.push(`stroke-width="${fmt(g.strokeScaling === 'viewport' ? width / scale : width)}"`);
        if (g.strokeDash?.length) {
            a.push(`stroke-dasharray="${g.strokeDash.map(fmt).join(' ')}"`);
        }
        if (g.lineCap) a.push(`stroke-linecap="${g.lineCap}"`);
        if (g.lineJoin) a.push(`stroke-linejoin="${g.lineJoin}"`);
    }
    if (g.fillRule) a.push(`fill-rule="${g.fillRule}"`);
    if (g.opacity !== undefined && Number.isFinite(g.opacity)) a.push(`opacity="${fmt(Math.min(1, Math.max(0, g.opacity)))}"`);
    return a.join(' ');
}

function transformAttr(m: DiagramMatrix): string {
    return matricesEqual(m, identityMatrix()) ? '' : ` transform="matrix(${fmt(m.a)} ${fmt(m.b)} ${fmt(m.c)} ${fmt(m.d)} ${fmt(m.e)} ${fmt(m.f)})"`;
}

function textElement(g: Extract<DiagramExportGraphic, { kind: 'text' }>, scale: number, tf: string): string {
    const lines = g.text.replace(INVALID_XML, '').split('\n');
    const lh = g.lineHeight ?? g.fontSize * 1.25;
    const attrs = [
        `font-family="${escapeXml(safeFamily(g.fontFamily))}"`,
        `font-size="${fmt(g.fontSize)}"`,
        g.fontWeight ? `font-weight="${fmt(g.fontWeight)}"` : '',
        g.italic ? 'font-style="italic"' : '',
        g.underline ? 'text-decoration="underline"' : '',
        g.anchor && g.anchor !== 'start' ? `text-anchor="${g.anchor}"` : '',
        g.direction === 'rtl' ? 'direction="rtl"' : '',
        g.bidi === 'plaintext' ? 'unicode-bidi="plaintext"' : '',
        paintAttrs(g, scale, { fill: '#000000', stroke: 'none' })
    ]
        .filter(Boolean)
        .join(' ');
    const body = lines.length === 1 ? escapeXml(lines[0]) : lines.map((l, i) => `<tspan x="${fmt(g.x)}" y="${fmt(g.y + i * lh)}">${escapeXml(l)}</tspan>`).join('');
    return `<text x="${fmt(g.x)}" y="${fmt(g.y)}" ${attrs} xml:space="preserve"${tf}>${body}</text>`;
}

function graphicElement(g: DiagramExportGraphic, transform: DiagramMatrix, scale: number, scene: DiagramExportScene, diagnostics: DiagramExportDiagnostic[], ownerId: string): string | null {
    const tf = transformAttr(transform);
    const paint = (defaults: { fill: string; stroke: string }) => paintAttrs(g, scale, defaults);
    switch (g.kind) {
        case 'path':
            if (!PATH_GRAMMAR.test(g.d)) {
                diagnostics.push(warn('invalid-path', 'A path used commands outside the portable grammar and was omitted.', { elementId: ownerId }));
                return null;
            }
            return `<path d="${escapeXml(g.d)}" ${paint({ fill: 'none', stroke: 'none' })}${tf}/>`;
        case 'rect': {
            const r = g.radius && g.radius > 0 ? ` rx="${fmt(g.radius)}" ry="${fmt(g.radius)}"` : '';
            return `<rect x="${fmt(g.bounds.x)}" y="${fmt(g.bounds.y)}" width="${fmt(g.bounds.width)}" height="${fmt(g.bounds.height)}"${r} ${paint({ fill: 'none', stroke: 'none' })}${tf}/>`;
        }
        case 'ellipse':
            return `<ellipse cx="${fmt(g.bounds.x + g.bounds.width / 2)}" cy="${fmt(g.bounds.y + g.bounds.height / 2)}" rx="${fmt(g.bounds.width / 2)}" ry="${fmt(g.bounds.height / 2)}" ${paint({ fill: 'none', stroke: 'none' })}${tf}/>`;
        case 'text':
            return textElement(g, scale, tf);
        case 'image': {
            const res = scene.resources.find((r) => r.id === g.resource && r.kind === 'image');
            if (!res || !/^[A-Za-z0-9+/]*={0,2}$/.test(res.data)) {
                diagnostics.push(warn('missing-resource', 'An image resource is missing or malformed and was omitted.', { elementId: ownerId }));
                return null;
            }
            return `<image href="data:image/png;base64,${res.data}" x="${fmt(g.bounds.x)}" y="${fmt(g.bounds.y)}" width="${fmt(g.bounds.width)}" height="${fmt(g.bounds.height)}"${tf}/>`;
        }
        case 'html':
            return `<foreignObject x="${fmt(g.bounds.x)}" y="${fmt(g.bounds.y)}" width="${fmt(g.bounds.width)}" height="${fmt(g.bounds.height)}"${tf}>${g.html}</foreignObject>`;
    }
}

/**
 * Serialize each page of an export scene as a standalone SVG document. Every value written is escaped or formatted from a
 * validated number, so model text can not break out of its element or attribute. Fails when the output exceeds the byte limit.
 */
export function serializeDiagramSvg(scene: DiagramReadonly<DiagramExportScene> | DiagramExportScene, limits: DiagramExportLimits = {}): DiagramExportResult<DiagramSvgDocument[]> {
    const diagnostics: DiagramExportDiagnostic[] = [];
    const maxBytes = limits.outputBytes ?? DEFAULT_EXPORT_LIMITS.outputBytes;
    const docs: DiagramSvgDocument[] = [];
    const encoder = new TextEncoder();
    let total = 0;
    for (const rawPage of scene.pages) {
        const page = rawPage as DiagramExportPage;
        const scale = Number.isFinite(page.scale) && page.scale > 0 ? page.scale : 1;
        const frame = page.bounds;
        const width = Math.max(1e-4, frame.width * scale);
        const height = Math.max(1e-4, frame.height * scale);
        const clipIds = new Map<string, string>();
        const defs: string[] = [];
        const clipId = (points: readonly DiagramPoint[]): string => {
            const key = points.map((p) => fmt(p.x) + ',' + fmt(p.y)).join(' ');
            let id = clipIds.get(key);
            if (!id) {
                id = 'dgm-clip-' + clipIds.size;
                clipIds.set(key, id);
                defs.push(`<clipPath id="${id}"><polygon points="${key}"/></clipPath>`);
            }
            return id;
        };
        const body: string[] = [];
        for (const prim of page.primitives) {
            const element = graphicElement(prim.graphic, prim.transform, scale, scene as DiagramExportScene, diagnostics, prim.ownerId);
            if (!element) continue;
            let wrapped = prim.graphic.link ? `<a href="${escapeXml(prim.graphic.link)}">${element}</a>` : element;
            for (let i = prim.clips.length - 1; i >= 0; i--) wrapped = `<g clip-path="url(#${clipId(prim.clips[i])})">${wrapped}</g>`;
            body.push(wrapped);
        }
        if (scene.fonts.length) {
            const faces = scene.fonts
                .map((font) => {
                    const res = scene.resources.find((r) => r.id === font.resource && r.kind === 'font');
                    return res && /^[A-Za-z0-9+/]*={0,2}$/.test(res.data)
                        ? `@font-face{font-family:${safeFamily(font.family)};src:url(data:font/woff2;base64,${res.data}) format('woff2');font-weight:${fmt(font.weight ?? 400)};font-style:${font.italic ? 'italic' : 'normal'}}`
                        : '';
                })
                .join('');
            if (faces) defs.push(`<style>${faces}</style>`);
        }
        let cropAttr = '';
        if (page.clipBounds) {
            const c = page.clipBounds;
            const id = 'dgm-crop';
            defs.push(`<clipPath id="${id}"><rect x="${fmt(c.x)}" y="${fmt(c.y)}" width="${fmt(c.width)}" height="${fmt(c.height)}"/></clipPath>`);
            cropAttr = ` clip-path="url(#${id})"`;
        }
        const bg = isExportColor(page.background) && page.background !== 'transparent' && page.background !== 'none' ? `<rect width="100%" height="100%" fill="${escapeXml(page.background)}"/>` : '';
        const svg =
            `<svg xmlns="http://www.w3.org/2000/svg" width="${fmt(width)}" height="${fmt(height)}" viewBox="0 0 ${fmt(width)} ${fmt(height)}">` +
            (defs.length ? `<defs>${defs.join('')}</defs>` : '') +
            bg +
            `<g transform="scale(${fmt(scale)}) translate(${fmt(-frame.x)} ${fmt(-frame.y)})"${cropAttr}>${body.join('')}</g></svg>`;
        const bytes = encoder.encode(svg).length;
        total += bytes;
        if (total > maxBytes) {
            diagnostics.push(err('resource-limit', 'The serialized output is larger than the byte limit.', { pageId: page.id }));
            return { ok: false, diagnostics };
        }
        docs.push({ pageId: page.id, svg, bytes, width: Math.round(width * 1e4) / 1e4, height: Math.round(height * 1e4) / 1e4 });
    }
    return { ok: true, value: docs, diagnostics } as DiagramExportResult<DiagramSvgDocument[]>;
}

/**
 * SVG export of a model: scene construction and serialization in one call, one document per selected page. Without `source` it is detached: no viewport and
 * nothing fetched. With the handle of a mounted viewport (`DiagramViewport.exportSource()`) it captures the templates, CSS, fonts and images that viewport renders.
 */
export async function exportDiagramSvg(model: unknown, options: DiagramExportOptions = {}, source?: DiagramRenderedExportSource): Promise<DiagramExportResult<DiagramSvgDocument[]>> {
    const scene = source === undefined ? await createDiagramExportScene(model, options) : await captureDiagramRenderedScene(model, options, source);
    if (scene.ok === false) return scene;
    const out = serializeDiagramSvg(scene.value as DiagramExportScene, options.limits);
    return out.ok === true ? ({ ok: true, value: out.value, diagnostics: [...scene.diagnostics, ...out.diagnostics] } as DiagramExportResult<DiagramSvgDocument[]>) : { ok: false, diagnostics: [...scene.diagnostics, ...out.diagnostics] };
}
