import { afterNextRender, booleanAttribute, ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, forwardRef, inject, input, signal, untracked, ViewEncapsulation } from '@angular/core';
import { PARENT_INSTANCE, BaseComponent } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import type {
    DiagramConnectorStrokeScaling,
    DiagramDetailFrameOptions,
    DiagramEdgeLayer,
    DiagramInitialFrame,
    DiagramPassThrough,
    DiagramPoint,
    DiagramPointerInput,
    DiagramReadonly,
    DiagramRenderedExportSource,
    DiagramSceneConnector,
    DiagramSceneLabel,
    DiagramSceneNode,
    DiagramSession,
    DiagramShape,
    DiagramVirtualizationOptions,
    DiagramVisibility
} from '@openng/optimus-ui/types/diagram';
import { DIAGRAM_CONTEXT } from './context';
import { diagramShapePath, diagramShapePolygon } from './core/shapes';
import { registerDiagramRenderedSource } from './core/export-source';
import { diagramPaintOrder } from './core/scene-hit';
import { createDiagramBrowserClipboardTransport } from './core/state-clipboard-browser';
import { normalizeWheelDelta } from './core/viewport';
import { DiagramConnector } from './diagram-connector';
import { DIAGRAM_OVERLAYS, DIAGRAM_VIEWPORT, INTERACTIVE_SELECTOR, RUNTIME_CONTROL_SELECTOR, type DiagramViewportHost } from './diagram-internal';
import { DiagramLabel } from './diagram-label';
import { DiagramNode } from './diagram-node';
import { DiagramSwimlaneTools } from './diagram-swimlane-tools';
import { DiagramStyle } from './style/diagramstyle';
import { captureRenderedExportScene } from './ui/ui-export-capture';

let counter = 0;

/** What `exportSource()` returns. Nothing is readable from it: the output controls look the viewport up by handle. */
class RenderedExportSource implements DiagramRenderedExportSource {}

const SOURCES = new WeakMap<DiagramRenderedExportSource, DiagramViewport>();

const HANDLES = new WeakMap<Element, DiagramRenderedExportSource>();

/** The export handles of the viewports a root owns directly; the viewports of a nested root do not count. */
export function findDiagramExportSources(root: Element): DiagramRenderedExportSource[] {
    return Array.from(root.querySelectorAll('p-diagram-viewport'))
        .filter((element) => element.closest('p-diagram-root') === root)
        .map((element) => HANDLES.get(element))
        .filter((handle): handle is DiagramRenderedExportSource => !!handle);
}

/** The viewport behind an export handle, or null once the viewport is destroyed. For the parts that capture rendered output. */
export function resolveDiagramExportSource(source: DiagramRenderedExportSource): DiagramViewport | null {
    return SOURCES.get(source) ?? null;
}

interface Budget {
    overscan: number;
    hysteresis: number;
    maxNodes: number;
    maxConnectors: number;
    overviewZoom: number;
    measureNodes: boolean;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const finite = (n: unknown, fallback: number) => (typeof n === 'number' && Number.isFinite(n) ? n : fallback);

function budget(o: DiagramVirtualizationOptions | undefined): Budget {
    return {
        overscan: Math.max(0, finite(o?.overscan, 160)),
        hysteresis: Math.max(0, finite(o?.hysteresis, 96)),
        maxNodes: clamp(Math.floor(finite(o?.maxNodes, 160)), 4, 1000),
        maxConnectors: clamp(Math.floor(finite(o?.maxConnectors, 300)), 4, 2000),
        overviewZoom: finite(o?.overviewZoom, 0.35),
        measureNodes: o?.measureNodes === true
    };
}

type PaintEntry =
    | { key: string; kind: 'node'; id: string }
    | { key: string; kind: 'connector'; id: string; geometry: DiagramReadonly<DiagramSceneConnector> }
    | { key: string; kind: 'label'; id: string; ownerId: string; geometry: DiagramReadonly<DiagramSceneLabel>; clip: DiagramSceneNode['clip']; shapeClip: readonly DiagramPoint[] | undefined };

function sameSet(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
    if (a.size !== b.size) return false;

    for (const id of a) if (!b.has(id)) return false;

    return true;
}

function sameList(a: readonly string[], b: readonly string[]): boolean {
    return a.length === b.length && a.every((id, i) => id === b[i]);
}

function sameVisibility(a: DiagramVisibility, b: DiagramVisibility): boolean {
    return (
        a.overview === b.overview &&
        a.totalNodes === b.totalNodes &&
        a.totalConnectors === b.totalConnectors &&
        a.queryCount === b.queryCount &&
        sameList(a.nodeIds, b.nodeIds) &&
        sameList(a.connectorIds, b.connectorIds) &&
        a.queryBounds.x === b.queryBounds.x &&
        a.queryBounds.y === b.queryBounds.y &&
        a.queryBounds.width === b.queryBounds.width &&
        a.queryBounds.height === b.queryBounds.height
    );
}

/** A ruler step that keeps ticks at least 50 pixels apart. */
function rulerStep(zoom: number): number {
    const raw = 50 / zoom;
    const magnitude = 10 ** Math.floor(Math.log10(raw));
    const normalized = raw / magnitude;

    return (normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10) * magnitude;
}

/**
 * DiagramViewport draws the active scene of its root: grid and rulers, connectors with their decorators and labels, node shapes and
 * content, ports, the selection with its resize and rotate handles, guides, the selection rectangle and the connection preview. It
 * also turns browser pointer, wheel, touch, clipboard and keyboard input into session inputs.
 *
 * Give it an explicit height. Only the rich views near the viewport are mounted: the rest of a large graph is drawn as aggregate
 * geometry (see `virtualization`).
 *
 * @group Components
 */
@Component({
    selector: 'p-diagram-viewport',
    exportAs: 'pDiagramViewport',
    standalone: true,
    imports: [Bind, DiagramNode, DiagramConnector, DiagramLabel, DiagramSwimlaneTools],
    template: `
        <span [id]="uid + '-instructions'" [class]="cx('instructions')">{{ wording().viewportInstructions }}</span>
        <div role="status" aria-live="polite" [class]="cx('announcer')" [pBind]="ptm('announcer')">{{ announcement() }}</div>
        @if (aids(); as a) {
            <svg [class]="cx('aids')" aria-hidden="true" [pBind]="ptm('aids')">
                @if (a.grid; as g) {
                    <defs>
                        <pattern [id]="uid + '-grid'" patternUnits="userSpaceOnUse" [attr.width]="g.size" [attr.height]="g.size" [attr.x]="g.x" [attr.y]="g.y">
                            <path class="p-diagram-aids-grid" fill="none" stroke-width="1" [attr.d]="'M ' + g.size + ' 0 H 0 V ' + g.size" />
                        </pattern>
                    </defs>
                    <rect width="100%" height="100%" [attr.fill]="'url(#' + uid + '-grid)'" />
                }
                @if (a.rulers; as r) {
                    <rect class="p-diagram-aids-ruler" x="0" y="0" width="100%" height="16" />
                    <rect class="p-diagram-aids-ruler" x="0" y="0" width="16" height="100%" />
                    @for (tick of r.x; track tick.at) {
                        <line class="p-diagram-aids-tick" [attr.x1]="tick.at" y1="8" [attr.x2]="tick.at" y2="16" />
                        <text class="p-diagram-aids-text" [attr.x]="tick.at + 2" y="8">{{ tick.value }}</text>
                    }
                    @for (tick of r.y; track tick.at) {
                        <line class="p-diagram-aids-tick" x1="8" [attr.y1]="tick.at" x2="16" [attr.y2]="tick.at" />
                        <text class="p-diagram-aids-text" x="1" [attr.y]="tick.at - 2">{{ tick.value }}</text>
                    }
                }
            </svg>
        }
        <div [class]="cx('world')" [style.transform]="worldTransform()" [pBind]="ptm('world')">
            <ng-content select="svg" />
            @if (aggregate(); as agg) {
                <svg [class]="cx('aggregate')" width="1" height="1" aria-hidden="true">
                    @for (c of agg.connectors; track c.id) {
                        <path class="p-diagram-aggregate-connector" [attr.d]="c.d" [attr.data-selected]="c.selected" />
                    }
                    @for (n of agg.nodes; track n.id) {
                        <path class="p-diagram-aggregate-node" [attr.d]="n.d" [attr.transform]="n.transform" [attr.data-selected]="n.selected" />
                    }
                </svg>
            }
            @for (item of paint(); track item.key) {
                @if (item.kind === 'node') {
                    <p-diagram-node [nodeId]="item.id" [measureContent]="measureNodes()" />
                } @else if (item.kind === 'connector') {
                    <p-diagram-connector [geometry]="item.geometry" />
                } @else {
                    <p-diagram-label [ownerId]="item.ownerId" [geometry]="item.geometry" [clip]="item.clip" [shapeClip]="item.shapeClip" />
                }
            }
            @if (preview(); as p) {
                <svg class="p-diagram-connector" width="1" height="1" overflow="visible" aria-hidden="true" [pBind]="ptm('preview')">
                    <path [class]="cx('preview')" data-connection-preview [attr.data-valid]="p.valid" [attr.d]="p.d" />
                </svg>
            }
            @if (drawingPreview(); as d) {
                <svg class="p-diagram-connector" width="1" height="1" overflow="visible" aria-hidden="true" [pBind]="ptm('drawingPreview')">
                    <path [class]="cx('drawingPreview')" data-drawing-preview [attr.data-valid]="d.valid" [attr.d]="d.d" [attr.transform]="d.transform" />
                </svg>
            }
        </div>
        <div [class]="cx('overlay')" [pBind]="ptm('overlay')">
            @if (guides().length) {
                <svg class="p-diagram-overlay-svg p-diagram-guides" aria-hidden="true" [pBind]="ptm('guides')">
                    @for (g of guides(); track $index) {
                        <line data-diagram-guide [attr.x1]="g.x1" [attr.y1]="g.y1" [attr.x2]="g.x2" [attr.y2]="g.y2" />
                    }
                </svg>
            }
            @if (marquee(); as m) {
                <div [class]="cx('marquee')" [pBind]="ptm('marquee')" [style.left.px]="m.x" [style.top.px]="m.y" [style.width.px]="m.width" [style.height.px]="m.height"></div>
            }
            @for (h of transformHandles(); track h.id) {
                <button
                    type="button"
                    [class]="cx('handle')"
                    [pBind]="ptm('handle')"
                    [attr.data-diagram-handle]="h.id"
                    [attr.data-handle-id]="h.id"
                    [attr.data-transform-kind]="h.kind"
                    [attr.aria-label]="h.label"
                    [attr.aria-disabled]="h.available ? null : 'true'"
                    [attr.title]="h.available ? null : h.reason"
                    [style.left.px]="h.x"
                    [style.top.px]="h.y"
                    (keydown)="onHandleKey($event, h)"
                ></button>
            }
            @for (h of connectorHandles(); track h.id) {
                <button
                    type="button"
                    [class]="cx('handle')"
                    [pBind]="ptm('handle')"
                    [attr.data-connection-handle]="h.id"
                    [attr.data-connection-kind]="h.kind"
                    [attr.data-axis]="h.axis ?? null"
                    [attr.data-compact]="h.compact ? 'true' : null"
                    [attr.aria-label]="wording().connectionHandle(h.kind)"
                    [style.left.px]="h.x"
                    [style.top.px]="h.y"
                    (keydown)="onConnectionHandleKey($event, h)"
                ></button>
            }
            <p-diagram-swimlane-tools />
            <ng-content />
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramStyle, { provide: PARENT_INSTANCE, useExisting: forwardRef(() => DiagramViewport) }, { provide: DIAGRAM_VIEWPORT, useExisting: forwardRef(() => DiagramViewport) }],
    host: {
        '[class]': "cx('viewport')",
        'data-scope': 'diagram',
        'data-part': 'viewport',
        role: 'region',
        tabindex: '0',
        '[attr.aria-label]': 'label() || wording().viewportLabel',
        '[attr.aria-describedby]': "uid + '-instructions'",
        '[attr.aria-activedescendant]': 'activeDescendant()',
        '(pointerdown)': 'onPointerDown($event)',
        '(pointermove)': 'onPointerMove($event)',
        '(pointerup)': 'onPointerUp($event)',
        '(pointercancel)': 'onPointerCancel($event)',
        '(lostpointercapture)': 'onLostCapture($event)',
        '(pointerleave)': 'hovered.set(null)',
        '(contextmenu)': 'onContextMenu($event)',
        '(keydown)': 'onKeyDown($event)',
        '(copy)': 'onCopy($event, false)',
        '(cut)': 'onCopy($event, true)',
        '(paste)': 'onPaste($event)'
    },
    hostDirectives: [Bind]
})
export class DiagramViewport extends BaseComponent<DiagramPassThrough> implements DiagramViewportHost {
    componentName = 'Diagram';

    /** @internal */
    _componentStyle = inject(DiagramStyle);

    private readonly bindDirectiveInstance = inject(Bind, { self: true });

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'viewport']));
    }

    /**
     * The accessible name of the viewport.
     * @group Props
     */
    readonly label = input<string>('Diagram');
    /**
     * Fits the diagram once, after the first nonzero measurement. Later resizes keep the view of the user.
     * @group Props
     */
    readonly autoFit = input(false, { transform: booleanAttribute });
    /**
     * Port acquisition radius in client CSS pixels. Zero turns proximity acquisition off.
     * @group Props
     */
    readonly portHitRadius = input(22, { transform: (v: number | string) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : 22) });
    /**
     * `viewport` keeps the stroke width in screen pixels; `world` scales it with the graph.
     * @group Props
     */
    readonly connectorStrokeScaling = input<DiagramConnectorStrokeScaling>('viewport');
    /**
     * Whether connectors paint below or above the node bodies of their layer.
     * @group Props
     */
    readonly edgeLayer = input<DiagramEdgeLayer, DiagramEdgeLayer | undefined>('below', { transform: (v) => (v === 'above' ? 'above' : 'below') });
    /**
     * The layer new content goes to. The viewport only carries it for the parts that insert.
     * @group Props
     */
    readonly layerId = input<string | undefined>(undefined);
    /**
     * Optional readable first frame of a node or connector, instead of fitting everything.
     * @group Props
     */
    readonly initialFrame = input<DiagramInitialFrame | undefined>(undefined);
    /**
     * Budgets of the rich node and connector views, and the zoom below which aggregate geometry replaces them. Keep the object stable.
     * @group Props
     */
    readonly virtualization = input<DiagramVirtualizationOptions>({});

    private readonly ctx = inject(DIAGRAM_CONTEXT);
    private readonly overlays = inject(DIAGRAM_OVERLAYS);
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly destroyRef = inject(DestroyRef);

    readonly uid = `p-diagram-${counter++}`;
    readonly strokeScaling = this.connectorStrokeScaling;
    readonly editingLabel = signal<{ ownerId: string; labelId: string } | null>(null);
    readonly policyVersion = signal(0);
    protected readonly hovered = signal<string | null>(null);
    private readonly size = signal({ width: 0, height: 0 });
    private readonly framed = new WeakSet<DiagramSession>();
    private readonly source = new RenderedExportSource();

    protected readonly wording = this.ctx.wording;
    protected readonly budget = computed(() => budget(this.virtualization()));
    readonly measureNodes = computed(() => this.budget().measureNodes);
    /** The camera, replaced only when it moved, so what depends on it ignores the other changes of the session. */
    private readonly viewKey = computed(() => this.ctx.interaction().viewport, { equal: (a, b) => a.x === b.x && a.y === b.y && a.zoom === b.zoom });
    readonly zoom = computed(() => this.viewKey().zoom);
    readonly selectedIds = computed<ReadonlySet<string>>(() => new Set(this.ctx.interaction().selectedIds), { equal: sameSet });
    readonly focusedId = computed(() => this.ctx.interaction().focusedId);
    readonly selectedLabel = computed(() => this.ctx.interaction().selectedLabel);
    readonly connecting = computed(() => {
        this.ctx.interaction();

        return this.ctx.session().connections.active;
    });
    /** The nodes that expose their ports: selected, focused or under the pointer. */
    readonly exposedNodeIds = computed<ReadonlySet<string>>(
        () => {
            const out = new Set(this.selectedIds());
            const focused = this.focusedId();
            const hovered = this.hovered();

            if (focused) out.add(focused);

            if (hovered) out.add(hovered);

            return out;
        },
        { equal: sameSet }
    );

    protected readonly tool = computed(() => this.ctx.interaction().activeTool);
    protected readonly interacting = computed(() => this.ctx.interaction().interacting);
    protected readonly overview = computed(() => this.visible().overview);

    // ---- what is mounted --------------------------------------------------------------------------------------------

    /** What this viewport currently mounts as rich views. */
    readonly visible = computed<DiagramVisibility>(
        () => {
            const scene = this.ctx.scene();
            const view = this.viewKey();
            const size = this.size();
            const b = this.budget();
            const empty: DiagramVisibility = { layers: [], nodeIds: [], connectorIds: [], totalNodes: 0, totalConnectors: 0, overview: false, queryBounds: { x: 0, y: 0, width: 0, height: 0 }, queryCount: 0 };

            if (!scene) return empty;

            const margin = (b.overscan + b.hysteresis) / view.zoom;
            const width = (size.width || 1) / view.zoom;
            const height = (size.height || 1) / view.zoom;
            const queryBounds = { x: -view.x / view.zoom - margin, y: -view.y / view.zoom - margin, width: width + margin * 2, height: height + margin * 2 };
            const overview = view.zoom < b.overviewZoom;
            const geometry = untracked(() => this.ctx.session().geometry);
            const found = geometry.query(queryBounds);

            // The focus and an open editor keep their rich view even off screen, within the budget.
            const pins = new Set<string>();
            const focused = this.focusedId();

            if (focused) pins.add(focused);

            const editing = this.editingLabel();

            if (editing) pins.add(editing.ownerId);

            const nodeIds = new Set<string>();
            const connectorIds = new Set<string>();

            for (const id of pins) {
                if (geometry.nodes.has(id) && !geometry.nodes.get(id)!.hidden) nodeIds.add(id);
                else if (geometry.connectors.has(id) && !geometry.connectors.get(id)!.hidden) connectorIds.add(id);
            }

            if (!overview) {
                for (const n of found.nodes) {
                    if (nodeIds.size >= b.maxNodes) break;

                    nodeIds.add(n.id);
                }

                for (const c of found.connectors) {
                    if (connectorIds.size >= b.maxConnectors) break;

                    connectorIds.add(c.id);
                }
            }

            const layers = scene.layerIds.map((id) => ({
                id,
                nodeIds: scene.nodes.filter((n) => n.layerId === id && nodeIds.has(n.id)).map((n) => n.id),
                connectorIds: scene.connectors.filter((c) => c.layerId === id && connectorIds.has(c.id)).map((c) => c.id)
            }));

            return {
                layers,
                nodeIds: [...nodeIds],
                connectorIds: [...connectorIds],
                totalNodes: scene.nodes.length,
                totalConnectors: scene.connectors.length,
                overview,
                queryBounds,
                queryCount: found.nodes.length + found.connectors.length
            };
        },
        { equal: sameVisibility }
    );

    protected readonly paint = computed<readonly PaintEntry[]>(() => {
        const scene = this.ctx.scene();

        if (!scene) return [];

        const visible = this.visible();
        const nodes = new Set(visible.nodeIds);
        const connectors = new Set(visible.connectorIds);
        const geometry = untracked(() => this.ctx.session().geometry);
        const out: PaintEntry[] = [];

        for (const item of diagramPaintOrder(scene as never, this.edgeLayer())) {
            if (item.kind === 'node') {
                if (nodes.has(item.id)) out.push({ key: 'n:' + item.id, kind: 'node', id: item.id });
            } else if (item.kind === 'connector') {
                const c = geometry.connectors.get(item.id);

                if (c && connectors.has(item.id)) out.push({ key: 'c:' + item.id, kind: 'connector', id: item.id, geometry: c });
            } else if (item.ownerKind === 'node' ? nodes.has(item.ownerId) : connectors.has(item.ownerId)) {
                const owner = item.ownerKind === 'node' ? geometry.nodes.get(item.ownerId) : geometry.connectors.get(item.ownerId);
                const label = owner?.labels.find((l) => l.id === item.id);

                if (!owner || !label) continue;

                const shapeClip =
                    item.ownerKind === 'node' && label.layout === 'centered-inside'
                        ? diagramShapePolygon((owner as DiagramSceneNode).shape as DiagramShape, (owner as DiagramSceneNode).localBounds.width, (owner as DiagramSceneNode).localBounds.height)
                        : undefined;

                out.push({ key: `l:${item.ownerId}:${item.id}`, kind: 'label', id: item.id, ownerId: item.ownerId, geometry: label, clip: owner.clip, shapeClip });
            }
        }

        return out;
    });

    /** What the queried geometry without a rich view is drawn as: plain silhouettes and routes. */
    protected readonly aggregate = computed(() => {
        const scene = this.ctx.scene();

        if (!scene) return null;

        const visible = this.visible();
        const rich = new Set(visible.nodeIds);
        const richConnectors = new Set(visible.connectorIds);
        const selected = this.selectedIds();
        const geometry = untracked(() => this.ctx.session().geometry);
        const found = geometry.query(visible.queryBounds);
        const nodes = found.nodes
            .filter((n) => !rich.has(n.id))
            .map((n) => ({
                id: n.id,
                d: diagramShapePath(n.shape as DiagramShape, n.localBounds.width, n.localBounds.height),
                transform: `matrix(${n.transform.a} ${n.transform.b} ${n.transform.c} ${n.transform.d} ${n.transform.e} ${n.transform.f})`,
                selected: selected.has(n.id) ? 'true' : 'false'
            }));
        const connectors = found.connectors
            .filter((c) => !richConnectors.has(c.id))
            .map((c) => ({
                id: c.id,
                d: c.path.segments
                    .map(
                        (s, i) =>
                            `${i === 0 || s.start !== (c.path.segments[i - 1] as { end: DiagramPoint }).end ? `M${s.start.x} ${s.start.y}` : ''}${s.kind === 'line' ? `L${s.end.x} ${s.end.y}` : `C${s.control1.x} ${s.control1.y} ${s.control2.x} ${s.control2.y} ${s.end.x} ${s.end.y}`}`
                    )
                    .join(' '),
                selected: selected.has(c.id) ? 'true' : 'false'
            }));

        return nodes.length || connectors.length ? { nodes, connectors } : null;
    });

    protected readonly worldTransform = computed(() => {
        const v = this.viewKey();

        return `matrix(${v.zoom}, 0, 0, ${v.zoom}, ${v.x}, ${v.y})`;
    });

    protected readonly activeDescendant = computed(() => {
        const id = this.focusedId();

        if (!id) return null;

        const geometry = this.ctx.session().geometry;

        return geometry.nodes.has(id) ? `${this.uid}-n-${id}` : geometry.connectors.has(id) ? `${this.uid}-c-${id}` : null;
    });

    protected readonly announcement = computed(() => {
        const state = this.ctx.interaction();
        const connection = this.ctx.session().connections.getSnapshot();

        return this.wording().viewportAnnouncement({
            connectionStatus: connection.status,
            connectionDiagnostic: connection.diagnostics[0],
            selectedCount: state.selectedIds.length,
            activeTool: state.activeTool,
            editDiagnostic: state.editResult && state.editResult.status === 'rejected' ? state.editResult.diagnostics[0] : undefined
        });
    });

    // ---- overlays in viewport pixels ---------------------------------------------------------------------------------

    private toScreen(p: DiagramPoint): DiagramPoint {
        const v = this.viewKey();

        return { x: p.x * v.zoom + v.x, y: p.y * v.zoom + v.y };
    }

    protected readonly aids = computed(() => {
        const state = this.ctx.interaction();
        const options = this.ctx.session().aidOptions;
        const v = state.viewport;
        const { width, height } = this.size();

        if (!options.grid && !options.rulers) return null;

        const grid = options.grid && options.gridSize * v.zoom >= 6 ? { size: options.gridSize * v.zoom, x: v.x, y: v.y } : null;
        let rulers: { x: { at: number; value: number }[]; y: { at: number; value: number }[] } | null = null;

        if (options.rulers) {
            const step = rulerStep(v.zoom);
            const tick = (from: number, span: number, offset: number) => {
                const out: { at: number; value: number }[] = [];
                const start = Math.floor(from / step) * step;

                for (let w = start; (w - from) * v.zoom < span + step * v.zoom && out.length < 200; w += step) {
                    const at = w * v.zoom + offset;

                    if (at >= 16 && at <= span) out.push({ at, value: Math.round(w * 1000) / 1000 });
                }

                return out;
            };

            rulers = { x: tick(-v.x / v.zoom, width, v.x), y: tick(-v.y / v.zoom, height, v.y) };
        }

        return { grid, rulers };
    });

    protected readonly guides = computed(() => this.ctx.interaction().guides.map((g) => (g.axis === 'x' ? { ...this.line(g.position, g.from, g.position, g.to) } : { ...this.line(g.from, g.position, g.to, g.position) })));

    private line(x1: number, y1: number, x2: number, y2: number) {
        const a = this.toScreen({ x: x1, y: y1 });
        const b = this.toScreen({ x: x2, y: y2 });

        return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
    }

    protected readonly marquee = computed(() => {
        const m = this.ctx.interaction().marquee;

        if (!m) return null;

        const a = this.toScreen({ x: m.x, y: m.y });
        const zoom = this.zoom();

        return { x: a.x, y: a.y, width: m.width * zoom, height: m.height * zoom };
    });

    protected readonly preview = computed(() => {
        this.ctx.interaction();

        const state = this.ctx.session().connections.getSnapshot();
        const p = state.preview;

        if (!p) return null;

        return {
            d: p.path.segments.map((s) => `M${s.start.x} ${s.start.y}` + (s.kind === 'line' ? `L${s.end.x} ${s.end.y}` : `C${s.control1.x} ${s.control1.y} ${s.control2.x} ${s.control2.y} ${s.end.x} ${s.end.y}`)).join(' '),
            valid: state.diagnostics.length === 0
        };
    });

    /** The transient frame of a shape being drawn, in world space. */
    protected readonly drawingPreview = computed(() => {
        this.ctx.interaction();

        const state = this.ctx.session().drawing.getSnapshot();
        const node = state.node;

        if (!node || (state.status !== 'preview' && state.status !== 'rejected')) return null;

        const parent = node.parentId ? this.ctx.session().geometry.nodes.get(node.parentId) : undefined;
        const m = parent?.transform ?? { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
        const { x, y, width, height } = node.bounds;
        const shape = node.type === 'ellipse' || node.type === 'diamond' ? node.type : 'rectangle';

        return {
            d: diagramShapePath(shape, width, height),
            transform: `matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e + m.a * x + m.c * y} ${m.f + m.b * x + m.d * y})`,
            valid: state.status === 'preview'
        };
    });

    protected readonly transformHandles = computed(() => {
        this.ctx.interaction();
        this.ctx.scene();
        this.policyVersion();

        if (this.ctx.readOnly()) return [];

        return this.ctx.session().editHandles.map((h) => ({ id: h.id, kind: h.id.startsWith('rotate') ? 'rotate' : 'resize', label: h.label, available: h.available, reason: h.reason, command: h.command, ...this.toScreen(h.point) }));
    });

    protected readonly connectorHandles = computed(() => {
        const state = this.ctx.interaction();
        this.ctx.scene();
        this.policyVersion();

        if (this.ctx.readOnly() || state.activeTool !== 'select' || state.selectedIds.length !== 1) return [];

        const id = state.selectedIds[0];
        const session = this.ctx.session();

        if (!session.geometry.connectors.has(id)) return [];

        return session.connections.handles(id).map((h) => ({ ...h, ...this.toScreen(h.point) }));
    });

    // ---- public ---------------------------------------------------------------------------------------------------------

    /**
     * Frames a visible node or connector without selecting it. False for an unusable target or size.
     * @group Method
     */
    frame(id: string, options?: DiagramDetailFrameOptions): boolean {
        return this.ctx.session().frame(id, options);
    }

    /**
     * Gives the canvas the keyboard focus, for an external control that reveals an item.
     * @group Method
     */
    focus(): void {
        this.host.nativeElement.focus({ preventScroll: true });
    }

    /**
     * The stable opaque handle the output controls capture this viewport with. It expires when the viewport is destroyed.
     * @group Method
     */
    exportSource(): DiagramRenderedExportSource {
        return this.source;
    }

    // ---- DiagramViewportHost ---------------------------------------------------------------------------------------

    /**
     * Gives the canvas the keyboard focus. Same as `focus()`.
     * @group Method
     */
    focusViewport(): void {
        this.focus();
    }

    /**
     * Converts a pointer position in client coordinates to a viewport-local point in CSS pixels.
     * @group Method
     */
    localPoint(clientX: number, clientY: number): DiagramPoint {
        const el = this.host.nativeElement;
        const rect = el.getBoundingClientRect();
        const sx = el.offsetWidth > 0 && rect.width > 0 ? rect.width / el.offsetWidth : 1;
        const sy = el.offsetHeight > 0 && rect.height > 0 ? rect.height / el.offsetHeight : 1;

        return { x: (clientX - rect.left) / sx - el.clientLeft, y: (clientY - rect.top) / sy - el.clientTop };
    }

    constructor() {
        super();

        SOURCES.set(this.source, this);
        this.destroyRef.onDestroy(() => SOURCES.delete(this.source));

        HANDLES.set(this.host.nativeElement, this.source);
        let destroyed = false;
        const expire = registerDiagramRenderedSource(this.source, (value, options) =>
            captureRenderedExportScene(
                {
                    element: this.host.nativeElement,
                    alive: () => !destroyed,
                    model: () => this.ctx.model(),
                    geometry: (id) => this.ctx.session().geometry.nodes.get(id),
                    edgeLayer: () => this.edgeLayer()
                },
                value,
                options
            )
        );

        this.destroyRef.onDestroy(() => {
            destroyed = true;
            expire();
        });

        effect((onCleanup) => {
            const session = this.ctx.session();

            onCleanup(session.editor.subscribePolicyChanges(() => this.policyVersion.update((n) => n + 1)));
        });

        // The toolbar and context-menu clipboard actions use the browser Clipboard API, unless the application configured its own transport.
        effect(() => {
            const session = this.ctx.session();

            untracked(() => {
                const browser = createDiagramBrowserClipboardTransport();
                const owned = session.clipboard.availability('copy', undefined, true).diagnostics.every((d) => d.path !== '/transport');

                if (browser && !owned) session.clipboard.configure(browser);
            });
        });

        effect(() => {
            const radius = this.portHitRadius();

            untracked(() => this.ctx.session().configure({ portHitRadius: radius || 0.0001 }));
        });

        // The session knows the size of the canvas, and a new session is framed once the canvas has a size.
        effect(() => {
            const session = this.ctx.session();
            const { width, height } = this.size();

            if (!(width > 0 && height > 0)) return;

            untracked(() => {
                session.resize(width, height);
                this.frameOnce(session, width);
            });
        });

        afterNextRender(() => {
            const el = this.host.nativeElement;
            const measure = () => this.size.set({ width: el.clientWidth, height: el.clientHeight });

            measure();

            if (typeof ResizeObserver !== 'undefined') {
                const observer = new ResizeObserver(measure);

                observer.observe(el);
                this.destroyRef.onDestroy(() => observer.disconnect());
            }

            // A wheel listener has to be active to stop the page from scrolling.
            el.addEventListener('wheel', this.onWheel, { passive: false });
            this.destroyRef.onDestroy(() => el.removeEventListener('wheel', this.onWheel));
            this.destroyRef.onDestroy(this.ctx.measurements.attachViewport(el));
        });
    }

    private frameOnce(session: DiagramSession, width: number): void {
        if (this.framed.has(session)) return;

        const view = session.getSnapshot().viewport;

        // A camera that was already moved is the user's, or the application's, and stays.
        if (view.x !== 0 || view.y !== 0 || view.zoom !== 1) {
            this.framed.add(session);

            return;
        }

        const initial = this.initialFrame();

        if (initial) {
            this.framed.add(session);

            if (width < (initial.detailBelowWidth ?? 600)) session.frame(initial.targetId, { minZoom: initial.minZoom, padding: initial.padding });
            else session.fit();
        } else if (this.autoFit()) {
            this.framed.add(session);
            session.fit();
        }
    }

    // ---- pointer ---------------------------------------------------------------------------------------------------

    private activePointer: number | null = null;
    private press: { point: DiagramPoint; label: { ownerId: string; labelId: string } | null } | null = null;
    private readonly touches = new Map<number, DiagramPoint>();
    private pinch: { distance: number; zoom: number } | null = null;

    private input(e: PointerEvent): DiagramPointerInput {
        return {
            id: e.pointerId,
            type: e.pointerType === 'touch' ? 'touch' : e.pointerType === 'pen' ? 'pen' : 'mouse',
            point: this.localPoint(e.clientX, e.clientY),
            button: e.button,
            additive: e.shiftKey || e.metaKey || e.ctrlKey,
            shift: e.shiftKey,
            alt: e.altKey,
            detail: e.detail
        };
    }

    /** Native fields, buttons, links and application controls keep their pointer input; the controls of the runtime are routed here. */
    private owned(target: EventTarget | null): boolean {
        if (!(target instanceof Element)) return true;

        const host = this.host.nativeElement;

        if (target.closest(RUNTIME_CONTROL_SELECTOR)) return true;

        const control = target.closest(INTERACTIVE_SELECTOR);

        return !control || !host.contains(control) || control === host;
    }

    protected onPointerDown(e: PointerEvent): void {
        if (!this.owned(e.target)) return;

        const session = this.ctx.session();
        const input = this.input(e);

        if (e.pointerType === 'touch') {
            this.touches.set(e.pointerId, input.point);

            if (this.touches.size === 2) {
                // A second finger turns the gesture into a pinch.
                session.cancelPointer();
                this.activePointer = null;

                const [a, b] = [...this.touches.values()];

                this.pinch = { distance: Math.hypot(a.x - b.x, a.y - b.y) || 1, zoom: session.getSnapshot().viewport.zoom };

                return;
            }
        }

        const target = e.target as Element;
        const handle = target.closest<HTMLElement>('[data-diagram-handle]');
        const port = target.closest<HTMLElement>('[data-connection-port]');
        const connectionHandle = target.closest('[data-connection-handle]');
        let started: boolean;

        if (handle) started = session.beginHandle(handle.dataset['diagramHandle']!, input);
        else if (port && port.getAttribute('aria-disabled') !== 'true' && !port.hasAttribute('disabled'))
            started = session.beginConnectionPointer(input, { kind: 'node', nodeId: port.dataset['connectionNode']!, portId: port.dataset['connectionPort']! });
        else if (port) started = false;
        else if (connectionHandle) started = session.beginPointer(input);
        else started = session.beginPointer(input);

        if (!started) return;

        this.activePointer = e.pointerId;
        this.press = { point: input.point, label: null };

        try {
            this.host.nativeElement.setPointerCapture(e.pointerId);
        } catch {
            // A synthetic pointer has nothing to capture.
        }

        this.focus();

        if (!handle && !port && !connectionHandle) {
            const world = session.screenToWorld(input.point);
            const label = session.geometry.pickLabel(world);

            this.press.label = label;

            // A double press on a label opens its editor; a single click selects it when the pointer does not move.
            if (label && e.detail === 2 && session.editor.permission([label.ownerId], 'labels').available) {
                session.cancelPointer(e.pointerId);
                this.activePointer = null;
                this.press = null;
                session.selectLabel(label.ownerId, label.labelId);
                this.editingLabel.set({ ownerId: label.ownerId, labelId: label.labelId });
            }
        }
    }

    protected onPointerMove(e: PointerEvent): void {
        const session = this.ctx.session();

        if (e.pointerType === 'touch' && this.touches.has(e.pointerId)) {
            this.touches.set(e.pointerId, this.localPoint(e.clientX, e.clientY));

            if (this.pinch && this.touches.size >= 2) {
                const [a, b] = [...this.touches.values()];
                const distance = Math.hypot(a.x - b.x, a.y - b.y) || 1;

                session.zoomAt(this.pinch.zoom * (distance / this.pinch.distance), { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

                return;
            }
        }

        if (this.activePointer === e.pointerId || session.connections.active) {
            session.movePointer(this.input(e));

            return;
        }

        if (e.pointerType === 'mouse' && e.buttons === 0 && this.owned(e.target)) {
            const point = this.localPoint(e.clientX, e.clientY);
            const hit = session.geometry.pick(session.screenToWorld(point), 3 / this.zoom());

            this.hovered.set(hit?.kind === 'node' ? hit.id : null);
        }
    }

    protected onPointerUp(e: PointerEvent): void {
        if (e.pointerType === 'touch') {
            this.touches.delete(e.pointerId);

            if (this.touches.size < 2) this.pinch = null;
        }

        if (this.activePointer !== e.pointerId) return;

        const session = this.ctx.session();
        const input = this.input(e);
        const press = this.press;

        this.activePointer = null;
        this.press = null;
        session.endPointer(input);

        try {
            this.host.nativeElement.releasePointerCapture(e.pointerId);
        } catch {
            // Already released.
        }

        // A click on a label, without a drag, selects that exact label of its owner.
        if (press?.label && Math.hypot(input.point.x - press.point.x, input.point.y - press.point.y) < 4) session.selectLabel(press.label.ownerId, press.label.labelId);
    }

    protected onPointerCancel(e: PointerEvent): void {
        this.touches.delete(e.pointerId);

        if (this.touches.size < 2) this.pinch = null;

        if (this.activePointer === e.pointerId) {
            this.activePointer = null;
            this.press = null;
            this.ctx.session().cancelPointer(e.pointerId);
        }
    }

    /** Losing the capture while the pointer is still down ends the gesture without committing it. */
    protected onLostCapture(e: PointerEvent): void {
        if (this.activePointer !== e.pointerId) return;

        this.activePointer = null;
        this.press = null;
        this.ctx.session().cancelPointer(e.pointerId);
    }

    private readonly onWheel = (e: WheelEvent): void => {
        const target = e.target;
        const command = e.ctrlKey || e.metaKey;

        // A field or a scrollable control keeps its own wheel unless the wheel is a zoom.
        if (!command && target instanceof Element && !this.owned(target)) return;

        e.preventDefault();

        const el = this.host.nativeElement;

        this.ctx.session().wheel({
            point: this.localPoint(e.clientX, e.clientY),
            deltaX: normalizeWheelDelta(e.deltaX, e.deltaMode as 0 | 1 | 2, 16, el.clientHeight),
            deltaY: normalizeWheelDelta(e.deltaY, e.deltaMode as 0 | 1 | 2, 16, el.clientHeight),
            command
        });
    };

    protected onContextMenu(e: MouseEvent): void {
        if (!this.owned(e.target) && !(e.target as Element).closest?.('[data-diagram-handle]')) return;

        const session = this.ctx.session();
        const world = session.screenToWorld(this.localPoint(e.clientX, e.clientY));
        const hit = session.geometry.pick(world, 3 / this.zoom());

        if (hit && !this.selectedIds().has(hit.id)) session.select([hit.id], 'replace');

        // Without a menu part the browser keeps its own menu.
        if (this.overlays.openMenu(e.clientX, e.clientY, this.host.nativeElement)) e.preventDefault();
    }

    // ---- keyboard and clipboard ------------------------------------------------------------------------------------------

    protected onKeyDown(e: KeyboardEvent): void {
        const target = e.target;
        const host = this.host.nativeElement;

        // Native fields, buttons and composing text keep their keys; the runtime's own controls bubble the keys they do not use.
        if (target instanceof Element && target !== host && !target.closest(RUNTIME_CONTROL_SELECTOR) && !target.matches('[role="button"][tabindex]') && target.closest(INTERACTIVE_SELECTOR)) return;

        if (e.isComposing || e.keyCode === 229) return;

        if (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) {
            const rect = host.getBoundingClientRect();

            if (this.overlays.openMenu(rect.left + rect.width / 2, rect.top + rect.height / 2, host)) e.preventDefault();

            return;
        }

        if (this.ctx.session().runShortcut({ key: e.key, command: e.metaKey || e.ctrlKey, shift: e.shiftKey, alt: e.altKey })) {
            e.preventDefault();
            e.stopPropagation();
        }
    }

    private nativeText(target: EventTarget | null): boolean {
        return target instanceof Element && !!target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]');
    }

    protected onCopy(e: ClipboardEvent, cut: boolean): void {
        if (this.nativeText(e.target) || !e.clipboardData) return;

        const session = this.ctx.session();
        const capture = session.clipboard.capture();

        if (capture.ok === false) return;

        e.clipboardData.setData('text/plain', capture.text);
        e.preventDefault();

        if (cut && session.editor.availability({ kind: 'delete' }).available) session.edit({ kind: 'delete' });
    }

    protected onPaste(e: ClipboardEvent): void {
        if (this.nativeText(e.target) || !e.clipboardData) return;

        const text = e.clipboardData.getData('text/plain');

        if (!text) return;

        e.preventDefault();
        this.ctx.session().clipboard.pasteText(text);
    }

    // ---- handles by keyboard ---------------------------------------------------------------------------------------------

    protected onHandleKey(e: KeyboardEvent, handle: { available: boolean; command: Parameters<DiagramSession['edit']>[0] }): void {
        if (e.key === 'Escape') {
            e.stopPropagation();
            this.ctx.session().runShortcut({ key: 'Escape' });
            this.focus();

            return;
        }

        if ((e.key === 'Enter' || e.key === ' ') && handle.available) {
            e.preventDefault();
            e.stopPropagation();
            this.ctx.session().edit(handle.command);
        }
    }

    protected onConnectionHandleKey(e: KeyboardEvent, handle: { id: string; kind: string; axis?: 'x' | 'y'; point: DiagramPoint }): void {
        const connections = this.ctx.session().connections;

        if (e.key === 'Escape') {
            e.stopPropagation();
            this.ctx.session().cancelPointer();
            connections.cancel();

            return;
        }

        if ((e.key === 'Enter' || e.key === ' ') && handle.kind === 'insertion') {
            e.preventDefault();
            e.stopPropagation();

            const command = connections.handleCommand(handle.id, handle.point);
            const result = command ? connections.execute(command) : null;
            const index = /:(\d+)$/.exec(handle.id)?.[1];

            if (result?.status === 'committed' && index !== undefined) {
                const next = handle.id.replace(/:insertion:\d+$/, `:waypoint:${index}`);

                // The plus became the bend it inserted: keep the focus on the new square.
                setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>(`[data-connection-handle="${CSS.escape(next)}"]`)?.focus());
            }

            return;
        }

        if ((e.key === 'Delete' || e.key === 'Backspace') && handle.kind === 'waypoint') {
            e.preventDefault();
            e.stopPropagation();
            connections.removeHandle(handle.id);
            this.focus();

            return;
        }

        const step = e.shiftKey ? 10 : 1;
        const delta = e.key === 'ArrowLeft' ? { x: -step, y: 0 } : e.key === 'ArrowRight' ? { x: step, y: 0 } : e.key === 'ArrowUp' ? { x: 0, y: -step } : e.key === 'ArrowDown' ? { x: 0, y: step } : null;

        if (!delta || handle.kind === 'source' || handle.kind === 'target' || handle.kind === 'insertion' || e.altKey || e.metaKey || e.ctrlKey) return;

        e.preventDefault();
        e.stopPropagation();

        // A segment moves only along its axis.
        if ((handle.axis === 'x' && delta.x === 0) || (handle.axis === 'y' && delta.y === 0)) return;

        connections.executeHandle(handle.id, { x: handle.point.x + delta.x, y: handle.point.y + delta.y });
    }
}
