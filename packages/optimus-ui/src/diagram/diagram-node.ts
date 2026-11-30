import { NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, InjectionToken, Injector, input, untracked, viewChild, ViewEncapsulation } from '@angular/core';
import { Bind } from '@openng/optimus-ui/bind';
import type { DiagramContentCommand, DiagramEditCommand, DiagramMatrix, DiagramNodeRecord, DiagramPoint, DiagramReadonly, DiagramSceneNode, DiagramSession, DiagramShape, DiagramSymbolGraphic } from '@openng/optimus-ui/types/diagram';
import { DIAGRAM_CONTEXT, DIAGRAM_NODE_CONTEXT, type DiagramNodeActions, type DiagramNodeContext } from './context';
import { applyMatrix, invertMatrix } from './core/geometry';
import { layoutDiagramPool, phaseHeaderRect } from './core/swimlane-layout';
import { diagramShapePath } from './core/shapes';
import { isDiagramNodeContentUnavailable } from './core/state-recovery';
import { resolveDiagramNodeSymbol } from './core/symbols-scene';
import type { DiagramNodePortsSlotProps } from './diagram-defs';
import { DIAGRAM_REGISTRY, DIAGRAM_VIEWPORT } from './diagram-internal';

/** What the controls inside a mounted node share: the elements that mark a port and whether they sit in the ports region. */
export interface DiagramNodeInternal {
    readonly nodeId: string;
    readonly ports: Map<string, HTMLElement>;
    /** Asks the measurements to read the ports of this node again. */
    remeasure(): void;
}

export const DIAGRAM_NODE_INTERNAL = new InjectionToken<DiagramNodeInternal>('DIAGRAM_NODE_INTERNAL');
/** Provided with `true` inside the ports region of a node. */
export const DIAGRAM_PORTS_REGION = new InjectionToken<boolean>('DIAGRAM_PORTS_REGION');

export const matrixCss = (m: DiagramMatrix): string => `matrix(${m.a}, ${m.b}, ${m.c}, ${m.d}, ${m.e}, ${m.f})`;

const TOKEN_PAINT: Record<string, string> = {
    nodeFill: 'var(--p-diagram-node-background)',
    currentColor: 'var(--p-diagram-connector-color)'
};

/**
 * One node of the scene: its shape (or its symbol artwork), its content, and its ports. The viewport mounts it for the nodes it draws in detail.
 * Labels are drawn apart, by `DiagramLabel`, so they can paint above their owner.
 *
 * @group Components
 */
@Component({
    selector: 'p-diagram-node',
    standalone: true,
    imports: [NgTemplateOutlet, NgComponentOutlet],
    template: `
        @if (geometry(); as g) {
            <svg class="p-diagram-node-shape" aria-hidden="true" [attr.width]="g.localBounds.width" [attr.height]="g.localBounds.height" [attr.viewBox]="symbolViewBox()" preserveAspectRatio="none">
                @if (symbol(); as art) {
                    <g class="p-diagram-node-symbol" [attr.data-symbol]="art.id">
                        @for (graphic of art.graphics; track graphic.key) {
                            @switch (graphic.kind) {
                                @case ('path') {
                                    <path
                                        [attr.d]="$any(graphic).d"
                                        [attr.transform]="graphicTransform(graphic)"
                                        [style.fill]="paint(graphic.fill)"
                                        [style.stroke]="paint(graphic.stroke)"
                                        [attr.stroke-width]="graphic.strokeWidth ?? 1"
                                        [attr.stroke-dasharray]="graphic.strokeDash?.join(' ')"
                                        [attr.opacity]="graphic.opacity"
                                    />
                                }
                                @case ('rect') {
                                    <rect
                                        [attr.x]="$any(graphic).x"
                                        [attr.y]="$any(graphic).y"
                                        [attr.width]="$any(graphic).width"
                                        [attr.height]="$any(graphic).height"
                                        [attr.rx]="$any(graphic).rx"
                                        [attr.transform]="graphicTransform(graphic)"
                                        [style.fill]="paint(graphic.fill)"
                                        [style.stroke]="paint(graphic.stroke)"
                                        [attr.stroke-width]="graphic.strokeWidth ?? 1"
                                        [attr.stroke-dasharray]="graphic.strokeDash?.join(' ')"
                                        [attr.opacity]="graphic.opacity"
                                    />
                                }
                                @case ('ellipse') {
                                    <ellipse
                                        [attr.cx]="$any(graphic).cx"
                                        [attr.cy]="$any(graphic).cy"
                                        [attr.rx]="$any(graphic).rx"
                                        [attr.ry]="$any(graphic).ry"
                                        [attr.transform]="graphicTransform(graphic)"
                                        [style.fill]="paint(graphic.fill)"
                                        [style.stroke]="paint(graphic.stroke)"
                                        [attr.stroke-width]="graphic.strokeWidth ?? 1"
                                        [attr.stroke-dasharray]="graphic.strokeDash?.join(' ')"
                                        [attr.opacity]="graphic.opacity"
                                    />
                                }
                                @case ('text') {
                                    <text
                                        [attr.x]="$any(graphic).x"
                                        [attr.y]="$any(graphic).y"
                                        [attr.font-size]="$any(graphic).fontSize"
                                        [attr.text-anchor]="$any(graphic).anchor ?? 'start'"
                                        [attr.transform]="graphicTransform(graphic)"
                                        [style.fill]="paint(graphic.fill)"
                                        [style.stroke]="paint(graphic.stroke)"
                                        [attr.opacity]="graphic.opacity"
                                    >
                                        {{ $any(graphic).text }}
                                    </text>
                                }
                                @case ('image') {
                                    <image
                                        [attr.href]="$any(graphic).source"
                                        [attr.x]="$any(graphic).x"
                                        [attr.y]="$any(graphic).y"
                                        [attr.width]="$any(graphic).width"
                                        [attr.height]="$any(graphic).height"
                                        [attr.transform]="graphicTransform(graphic)"
                                        [attr.opacity]="graphic.opacity"
                                    />
                                }
                            }
                        }
                    </g>
                    <path class="p-diagram-node-shape-path p-diagram-node-hit" fill="none" stroke="none" [attr.d]="outline()" />
                } @else {
                    @if (card()) {
                        <rect class="p-diagram-node-shape-path p-diagram-node-card" x="0" y="0" [attr.width]="g.localBounds.width" [attr.height]="g.localBounds.height" />
                    } @else {
                        <path class="p-diagram-node-shape-path" [attr.d]="outline()" />
                    }
                }
                @if (poolArt(); as art) {
                    <g class="p-diagram-pool" data-diagram-pool>
                        @if (art.header; as h) {
                            <rect class="p-diagram-pool-header" [attr.x]="h.x" [attr.y]="h.y" [attr.width]="h.width" [attr.height]="h.height" />
                            <text class="p-diagram-pool-title" [attr.transform]="h.transform" text-anchor="middle" dominant-baseline="central">{{ h.text }}</text>
                        }
                        @for (cell of art.cells; track cell.key) {
                            <rect [class]="cell.cls" [attr.x]="cell.x" [attr.y]="cell.y" [attr.width]="cell.width" [attr.height]="cell.height" />
                            <text class="p-diagram-pool-name" [attr.transform]="cell.transform" text-anchor="middle" dominant-baseline="central">{{ cell.text }}</text>
                        }
                        @for (line of art.lines; track $index) {
                            <line class="p-diagram-pool-divider" [attr.x1]="line.x1" [attr.y1]="line.y1" [attr.x2]="line.x2" [attr.y2]="line.y2" />
                        }
                    </g>
                }
                @if (g.compartments; as compartments) {
                    <g class="p-diagram-node-compartments">
                        @for (y of compartments.separators; track y) {
                            <line class="p-diagram-node-compartment-separator" x1="0" [attr.x2]="g.localBounds.width" [attr.y1]="y" [attr.y2]="y" />
                        }
                        @for (row of compartments.rows; track row.id) {
                            <text
                                class="p-diagram-node-compartment-row"
                                [attr.data-compartment-row]="row.id"
                                [attr.x]="row.baseline.x"
                                [attr.y]="row.baseline.y"
                                [attr.text-anchor]="row.align === 'center' ? 'middle' : 'start'"
                                [attr.font-size]="row.fontSize"
                                [attr.font-weight]="row.bold ? 700 : null"
                                [attr.font-style]="row.italic ? 'italic' : null"
                                [attr.text-decoration]="row.underline ? 'underline' : null"
                            >
                                {{ row.text }}
                            </text>
                        }
                    </g>
                }
            </svg>
            @if (body(); as body) {
                <div
                    #content
                    class="p-diagram-node-content"
                    [class.p-diagram-node-content-card]="card()"
                    [class.p-diagram-node-content-measured]="measureContent() && !symbol()"
                    [style.clip-path]="clip()"
                    [attr.data-diagram-unavailable]="body.kind === 'unavailable' ? '' : null"
                >
                    @switch (body.kind) {
                        @case ('component') {
                            <ng-container *ngComponentOutlet="body.component; injector: contentInjector" />
                        }
                        @case ('template') {
                            <ng-container *ngTemplateOutlet="body.template; context: templateContext(); injector: contentInjector" />
                        }
                        @case ('unavailable') {
                            <div class="p-diagram-node-unavailable">{{ unavailableText() }}</div>
                        }
                        @default {
                            <div class="p-diagram-node-default-content">{{ title() }}</div>
                        }
                    }
                </div>
            }
            @if (node()?.link) {
                <span class="p-diagram-node-link pi pi-external-link" aria-hidden="true" [attr.data-link-page]="node()?.link?.pageId"></span>
            }
            @if (canConnect()) {
                <div class="p-diagram-node-ports">
                    @if (portsTemplate(); as template) {
                        <ng-container *ngTemplateOutlet="template; context: portsContext(); injector: portsInjector" />
                    } @else {
                        @for (port of builtinPorts(); track port.id) {
                            <button
                                type="button"
                                class="p-diagram-port"
                                [attr.data-port-id]="port.id"
                                [attr.data-connection-port]="port.id"
                                [attr.data-connection-node]="nodeId()"
                                [attr.aria-label]="portName(port.id)"
                                [attr.tabindex]="exposed() ? 0 : -1"
                                [style.left.px]="port.x"
                                [style.top.px]="port.y"
                                (keydown)="portKey($event, port.id)"
                            ></button>
                        }
                    }
                </div>
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'p-diagram-node',
        role: 'group',
        '[attr.id]': 'domId',
        '[attr.data-node-id]': 'nodeId()',
        '[attr.data-entity-id]': 'nodeId()',
        '[attr.data-node-type]': 'node()?.type',
        '[attr.data-layer-id]': 'node()?.layerId',
        '[attr.data-linked]': 'node()?.link ? "" : null',
        '[attr.data-pool]': 'node()?.pool ? "" : null',
        '[attr.data-lane]': 'node()?.laneOf !== undefined ? "" : null',
        '[attr.data-selected]': 'selected() ? "true" : "false"',
        '[attr.aria-label]': 'ariaLabel()',
        '[class.p-diagram-node-focused]': 'focused()',
        '[class.p-diagram-node-exposed]': 'exposed()',
        '[class.p-diagram-node-frame]': 'geometry()?.frame',
        '[style.width.px]': 'geometry()?.localBounds?.width',
        '[style.height.px]': 'geometry()?.localBounds?.height',
        '[style.transform]': 'transformCss()',
        '[style.clip-path]': 'hostClip()'
    },
    hostDirectives: [Bind]
})
export class DiagramNode {
    /** The ID of the node this part draws. */
    readonly nodeId = input.required<string>();
    /** Measures the content of the node. The viewport turns it on with `virtualization.measureNodes`. */
    readonly measureContent = input(false);

    private readonly ctx = inject(DIAGRAM_CONTEXT);
    private readonly registry = inject(DIAGRAM_REGISTRY);
    private readonly viewport = inject(DIAGRAM_VIEWPORT);
    private readonly injector = inject(Injector);
    private readonly bind = inject(Bind, { self: true });
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly content = viewChild<ElementRef<HTMLElement>>('content');

    /** @internal */
    protected get domId(): string {
        return `${this.viewport.uid}-n-${this.nodeId()}`;
    }

    /** The saved record, as a signal. */
    readonly node = computed<DiagramReadonly<DiagramNodeRecord>>(() => {
        this.ctx.model();

        return this.ctx.store().getRecord('nodes', this.nodeId())!;
    });

    /** The projected scene node, as a signal. It keeps its identity while nothing about the node changes. */
    readonly geometry = computed<DiagramReadonly<DiagramSceneNode>>(() => {
        this.ctx.geometryVersion();

        return this.ctx.session().geometry.nodes.get(this.nodeId())!;
    });

    readonly actions: DiagramNodeActions = {
        setData: (changes) => this.ctx.session().content.execute({ kind: 'data', ownerId: this.nodeId(), changes: changes as never }),
        content: (command) => this.ctx.session().content.execute(command as DiagramContentCommand),
        rotate: (degrees) => this.ctx.session().edit({ kind: 'rotate', degrees }, [this.nodeId()]),
        edit: (command) => this.ctx.session().edit(command as DiagramEditCommand, [this.nodeId()]),
        availability: (command) => this.ctx.session().availability(command as DiagramEditCommand, [this.nodeId()])
    };

    private readonly nodeContext: DiagramNodeContext = { node: this.node, geometry: this.geometry, actions: this.actions };
    private readonly internal: DiagramNodeInternal = ((node: DiagramNode): DiagramNodeInternal => ({
        get nodeId() {
            return node.nodeId();
        },
        ports: new Map(),
        remeasure: () => node.ctx.measurements.invalidate([node.nodeId()])
    }))(this);

    /** The injector the content is created in: component content injects `DIAGRAM_NODE_CONTEXT` from it. */
    protected readonly contentInjector = Injector.create({
        providers: [
            { provide: DIAGRAM_NODE_CONTEXT, useValue: this.nodeContext },
            { provide: DIAGRAM_NODE_INTERNAL, useValue: this.internal }
        ],
        parent: this.injector
    });

    /** The injector of the ports region. */
    protected readonly portsInjector = Injector.create({
        providers: [
            { provide: DIAGRAM_NODE_CONTEXT, useValue: this.nodeContext },
            { provide: DIAGRAM_NODE_INTERNAL, useValue: this.internal },
            { provide: DIAGRAM_PORTS_REGION, useValue: true }
        ],
        parent: this.injector
    });

    protected readonly selected = computed(() => this.viewport.selectedIds().has(this.nodeId()));
    protected readonly focused = computed(() => this.viewport.focusedId() === this.nodeId());
    protected readonly exposed = computed(() => this.viewport.exposedNodeIds().has(this.nodeId()));

    protected readonly transformCss = computed(() => {
        const g = this.geometry();

        return g ? matrixCss(g.transform) : null;
    });

    /** The polygon of the clipping container, in this node's own coordinates, so overflow past it is not painted. */
    protected readonly hostClip = computed(() => {
        const g = this.geometry();
        const inverse = g?.clip ? invertMatrix(g.transform) : null;

        if (!g?.clip || !inverse) return null;

        return `polygon(${g.clip
            .map((p) => applyMatrix(inverse, p))
            .map((p) => `${p.x}px ${p.y}px`)
            .join(', ')})`;
    });

    /** The default drawing of a pool: participant header, lane headers, phase strip and dividers. A registered node definition replaces it. */
    protected readonly poolArt = computed(() => {
        const n = this.node();

        if (!n?.pool || this.registry.resolveNode(n.type, false)) return null;

        const pool = n.pool;
        const layout = layoutDiagramPool(pool);
        const cell = (r: { x: number; y: number; width: number; height: number }, text: string) => ({
            ...r,
            text,
            transform: `translate(${r.x + r.width / 2} ${r.y + r.height / 2})${r.height > r.width * 1.2 ? ' rotate(-90)' : ''}`
        });
        const title = typeof n.data?.['title'] === 'string' ? (n.data['title'] as string) : n.id;
        const cells: { key: string; cls: string; x: number; y: number; width: number; height: number; text: string; transform: string }[] = [];

        pool.lanes.forEach((lane, i) => {
            const h = layout.lanes[i].header;

            if (h.width > 0 && h.height > 0) cells.push({ key: 'l:' + lane.id, cls: 'p-diagram-pool-lane-header', ...cell(h, lane.name) });
        });

        // The corner where the lane header strip meets the phase strip is a header cell of its own.
        const firstPhase = pool.phases.length ? phaseHeaderRect(pool, pool.phases[0].id) : null;
        const firstLane = layout.lanes[0]?.header;

        if (firstPhase && firstLane && firstPhase.width > 0 && firstPhase.height > 0 && firstLane.width > 0 && firstLane.height > 0) {
            const horizontal = pool.orientation !== 'vertical';

            cells.push({
                key: 'corner',
                cls: 'p-diagram-pool-phase-header',
                x: horizontal ? firstLane.x : firstPhase.x,
                y: horizontal ? firstPhase.y : firstLane.y,
                width: horizontal ? firstLane.width : firstPhase.width,
                height: horizontal ? firstPhase.height : firstLane.height,
                text: '',
                transform: ''
            });
        }

        for (const phase of pool.phases) {
            const h = phaseHeaderRect(pool, phase.id);

            if (h && h.width > 0 && h.height > 0) cells.push({ key: 'p:' + phase.id, cls: 'p-diagram-pool-phase-header', ...cell(h, phase.name) });
        }

        const lines = [...layout.lanes.map((l) => l.divider), ...layout.phases.map((p) => p.divider)].map(([a, b]) => ({ x1: a.x, y1: a.y, x2: b.x, y2: b.y }));
        const header = layout.header.width > 0 && layout.header.height > 0 ? cell(layout.header, title) : null;

        return { header, cells, lines };
    });

    protected readonly title = computed(() => {
        const n = this.node();
        const title = n.data?.['title'];

        if (typeof title === 'string' && title) return title;

        return n.labels[0]?.text || n.id;
    });

    protected readonly ariaLabel = computed(() => this.ctx.wording().node(this.title(), this.selected()));

    protected readonly symbolResolution = computed(() => {
        const n = this.node();

        return resolveDiagramNodeSymbol(n, this.ctx.symbols());
    });

    protected readonly symbol = computed(() => {
        const r = this.symbolResolution();

        return r?.status === 'ready' ? r.symbol : null;
    });

    protected readonly symbolViewBox = computed(() => {
        const s = this.symbol();

        return s ? `0 0 ${s.width} ${s.height}` : null;
    });

    protected readonly outline = computed(() => {
        const g = this.geometry();

        return g ? diagramShapePath(g.shape as DiagramShape, g.localBounds.width, g.localBounds.height) : '';
    });

    /** An ordinary rectangular card: the one shape that takes the corner radius of the theme. */
    protected readonly card = computed(() => {
        const g = this.geometry();

        return !!g && g.shape === 'rectangle' && !this.symbolResolution() && !g.frame && !g.container;
    });

    protected readonly clip = computed(() => {
        const g = this.geometry();

        if (!g || g.shape === 'rectangle') return null;

        return `path("${diagramShapePath(g.shape as DiagramShape, g.localBounds.width, g.localBounds.height)}")`;
    });

    protected readonly body = computed<{ kind: 'component'; component: any } | { kind: 'template'; template: any } | { kind: 'unavailable' } | { kind: 'default' } | null>(() => {
        const n = this.node();
        const resolution = this.symbolResolution();
        const available = this.ctx.contentAvailability();

        if (resolution?.status === 'unavailable' || (available && isDiagramNodeContentUnavailable(n, available))) return { kind: 'unavailable' };

        // A symbol is drawn by its artwork; only a definition for its exact type adds HTML on top of it.
        const registered = this.registry.resolveNode(n.type, !!resolution);

        if (resolution) {
            if (!registered) return null;

            return registered.kind === 'component' ? { kind: 'component', component: registered.component } : { kind: 'template', template: registered.template };
        }

        if (registered) return registered.kind === 'component' ? { kind: 'component', component: registered.component } : { kind: 'template', template: registered.template };

        // Containers, frames and nodes whose text is a label draw no text of their own.
        const g = this.geometry();

        if (g?.container || g?.frame || g?.compartments || n.labels.length) return null;

        return { kind: 'default' };
    });

    protected readonly unavailableText = computed(() => this.ctx.wording().unavailableNode(this.node().type));

    protected readonly templateContext = computed(() => {
        const props = { node: this.node(), geometry: this.geometry(), actions: this.actions };

        return { ...props, $implicit: props, context: props };
    });

    protected readonly portsTemplate = computed(() => this.registry.resolvePorts(this.node().type));

    protected readonly portsContext = computed(() => {
        const g = this.geometry();
        const ports = g.ports.map((p) => ({ id: p.id, position: p.layoutPosition }));
        const props: DiagramNodePortsSlotProps = { node: this.node(), geometry: g, actions: this.actions, ports };

        return { ...props, $implicit: props, context: props };
    });

    protected readonly canConnect = computed(() => {
        this.viewport.policyVersion();
        this.ctx.interaction();

        const session = this.ctx.session();

        return !this.ctx.readOnly() && session.editor.connectionPermission([this.nodeId()], 'connect').available;
    });

    /** Port controls at their effective local position: measured when the DOM said where they are, configured otherwise. */
    protected readonly builtinPorts = computed(() => {
        const g = this.geometry();
        const inverse = invertMatrix(g.transform);

        return g.ports.map((p) => {
            const local: DiagramPoint = inverse ? applyMatrix(inverse, p.position) : p.layoutPosition;

            return { id: p.id, x: local.x, y: local.y };
        });
    });

    constructor() {
        // The pass-through of the host: the node as the viewport's `pt` describes it.
        effect(() => this.bind.setAttrs(this.viewport.ptm('node') as Record<string, unknown>));

        // The measurements read the content, when asked to, and the anchors of the port controls.
        effect((onCleanup) => {
            const element = this.content()?.nativeElement;
            const measure = this.measureContent() && !this.symbolResolution();
            const custom = !!this.portsTemplate();

            if (!element || (!measure && !custom)) return;

            untracked(() => {
                onCleanup(this.ctx.measurements.registerNode(this.nodeId(), element, { ports: () => this.internal.ports, size: measure }));
            });
        });

        // A node without a content element still registers its ports.
        effect((onCleanup) => {
            if (this.content() || !this.portsTemplate()) return;

            onCleanup(this.ctx.measurements.registerNode(this.nodeId(), this.host.nativeElement, { ports: () => this.internal.ports, size: false }));
        });
    }

    protected paint(value: string | undefined): string {
        if (value === undefined) return 'none';

        return TOKEN_PAINT[value] ?? value;
    }

    protected graphicTransform(graphic: DiagramReadonly<DiagramSymbolGraphic>): string | null {
        return graphic.transform ? matrixCss(graphic.transform as DiagramMatrix) : null;
    }

    protected portName(portId: string): string {
        return this.ctx.wording().connectPort(portId, this.title());
    }

    protected portKey(event: KeyboardEvent, portId: string): void {
        activatePortKey(event, this.ctx.session(), this.nodeId(), portId);
    }
}

/** Enter or Space on a port control starts (or finishes) a connection at it; Escape cancels. */
export function activatePortKey(event: KeyboardEvent, session: DiagramSession, nodeId: string, portId: string): void {
    if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        event.stopPropagation();
        session.activateConnection({ kind: 'node', nodeId, portId });
    } else if (event.key === 'Escape') {
        event.stopPropagation();
        session.runShortcut({ key: 'Escape' });
    }
}
