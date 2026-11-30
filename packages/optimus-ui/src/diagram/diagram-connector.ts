import { ChangeDetectionStrategy, Component, computed, inject, input, ViewEncapsulation } from '@angular/core';
import { Bind } from '@openng/optimus-ui/bind';
import type { DiagramPoint, DiagramReadonly, DiagramSceneConnector } from '@openng/optimus-ui/types/diagram';
import { DIAGRAM_CONTEXT } from './context';
import { diagramPathToSvg } from './core/routing-path';
import { DIAGRAM_VIEWPORT } from './diagram-internal';

const poly = (points: readonly DiagramPoint[]): string => points.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');

/**
 * One connector of the scene: its route, the decorators at its ends, the adornment at its midpoint and its dash and cap. The viewport mounts
 * it for the connectors it draws in detail; the labels of a connector are drawn by `DiagramLabel`.
 *
 * @group Components
 */
@Component({
    selector: 'p-diagram-connector',
    standalone: true,
    imports: [Bind],
    template: `
        <svg
            class="p-diagram-connector"
            role="img"
            overflow="visible"
            [class.p-diagram-connector-selected]="selected()"
            [class.p-diagram-connector-focused]="focused()"
            [class.p-diagram-connector-scaling-viewport]="viewport.strokeScaling() === 'viewport'"
            [attr.id]="domId()"
            [attr.data-connector-id]="geometry().id"
            [attr.data-entity-id]="geometry().id"
            [attr.data-layer-id]="geometry().layerId"
            [attr.aria-label]="ariaLabel()"
            [style.clip-path]="clipPath()"
            [pBind]="viewport.ptm('connector')"
        >
            <path class="p-diagram-connector-path" [attr.d]="path()" [attr.stroke-dasharray]="dash()" [attr.stroke-linecap]="geometry().lineCap ?? null" />
            @for (shape of decorations(); track $index) {
                <path class="p-diagram-connector-decoration" [attr.d]="shape.d" [attr.data-fill]="shape.fill" />
            }
            @if (adornment(); as a) {
                <path class="p-diagram-connector-adornment" [attr.d]="a.outline" [attr.data-fill]="a.fill" fill-rule="evenodd" />
                @for (stroke of a.strokes; track $index) {
                    <path class="p-diagram-connector-path p-diagram-connector-adornment-stroke" [attr.d]="stroke" />
                }
            }
        </svg>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: { class: 'p-diagram-connector-host' }
})
export class DiagramConnector {
    /** The projected connector: route, decorations, dash, cap and adornment. */
    readonly geometry = input.required<DiagramReadonly<DiagramSceneConnector>>();

    private readonly ctx = inject(DIAGRAM_CONTEXT);
    protected readonly viewport = inject(DIAGRAM_VIEWPORT);

    protected readonly domId = computed(() => `${this.viewport.uid}-c-${this.geometry().id}`);
    protected readonly selected = computed(() => this.viewport.selectedIds().has(this.geometry().id));
    protected readonly focused = computed(() => this.viewport.focusedId() === this.geometry().id);
    protected readonly path = computed(() => diagramPathToSvg(this.geometry().path));

    /** The world polygon of the clipping container: the svg sits at the world origin, so its points are used as they are. */
    protected readonly clipPath = computed(() => {
        const clip = this.geometry().clip;

        return clip ? `polygon(${clip.map((p) => `${p.x}px ${p.y}px`).join(', ')})` : null;
    });

    /** With viewport scaling the dashes stay in screen pixels like the stroke does, so they are multiplied by the zoom. */
    protected readonly dash = computed(() => {
        const dash = this.geometry().strokeDash;

        if (!dash?.length) return null;

        const zoom = this.viewport.strokeScaling() === 'viewport' ? this.viewport.zoom() : 1;

        return dash.map((d) => d * zoom).join(' ');
    });

    protected readonly decorations = computed(() => {
        const g = this.geometry();

        return g.decorations.map((points, i) => ({ d: poly(points), fill: g.decorationStyles?.[i]?.fill ?? 'solid' }));
    });

    protected readonly adornment = computed(() => {
        const a = this.geometry().midpointAdornment;

        return a ? { outline: poly(a.outline) + ' Z', strokes: a.strokes.map((s) => poly(s)), fill: a.fill } : null;
    });

    protected readonly ariaLabel = computed(() => {
        const g = this.geometry();
        const text = this.ctx.wording();
        const model = this.ctx.model();
        const name = (id: string | undefined) => {
            if (!id) return '';

            const node = model.nodes.find((n) => n.id === id);
            const title = node?.data?.['title'];

            return typeof title === 'string' && title ? title : (node?.labels[0]?.text ?? id);
        };
        const source = name(g.sourceNodeId);
        const target = name(g.targetNodeId);

        return source && target ? text.connector(source, target, this.selected()) : text.connectorFallback(g.id, this.selected());
    });
}
