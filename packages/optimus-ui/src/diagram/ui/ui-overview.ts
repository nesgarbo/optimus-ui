import { ChangeDetectionStrategy, Component, computed, ViewEncapsulation } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import type { DiagramBounds, DiagramReadonly, DiagramSceneNode } from '@openng/optimus-ui/types/diagram';
import { DiagramContextPart } from './ui-base';
import { DiagramUIStyle } from './style/diagramuistyle';
import { injectDiagramToolbarModel } from './ui-toolbar-model';

const MAP_WIDTH = 240;
const MAP_HEIGHT = 120;
const MAP_PADDING = 8;

/**
 * A map of the nodes of the page with the current selection, and the zoom out, zoom in and fit actions. The map shows model geometry only:
 * it is not a draggable minimap and renders no rich node content or connectors.
 * @group Components
 */
@Component({
    selector: 'p-diagram-overview-ui',
    exportAs: 'pDiagramOverviewUI',
    standalone: true,
    imports: [ButtonModule, Tooltip],
    template: `
        <div class="p-diagram-overview" role="group" [attr.aria-label]="t().overview">
            <svg class="p-diagram-overview-map" role="img" [attr.viewBox]="'0 0 ' + width + ' ' + height" preserveAspectRatio="xMidYMid meet" [attr.aria-label]="t().overviewMap + ': ' + nodeCount()">
                @for (node of nodes(); track node.id) {
                    @let box = rect(node);
                    <rect class="p-diagram-overview-node" [attr.data-selected]="selected(node) ? '' : null" [attr.x]="box.x" [attr.y]="box.y" [attr.width]="box.width" [attr.height]="box.height" rx="2" />
                }
            </svg>
            <div class="p-diagram-group" role="group" [attr.aria-label]="t().zoomControls">
                <p-button
                    icon="pi pi-search-minus"
                    severity="secondary"
                    size="small"
                    [text]="true"
                    [ariaLabel]="t().zoomOut"
                    [pTooltip]="toolbar.state('zoom-out').available ? t().zoomOut : toolbar.state('zoom-out').reason"
                    tooltipPosition="bottom"
                    [disabled]="!toolbar.state('zoom-out').available"
                    (onClick)="run('zoom-out')"
                />
                <span class="p-diagram-zoom-level" role="status" [attr.aria-label]="fill(t().zoomLevel, { percent: percent() })">{{ percent() }}%</span>
                <p-button
                    icon="pi pi-search-plus"
                    severity="secondary"
                    size="small"
                    [text]="true"
                    [ariaLabel]="t().zoomIn"
                    [pTooltip]="toolbar.state('zoom-in').available ? t().zoomIn : toolbar.state('zoom-in').reason"
                    tooltipPosition="bottom"
                    [disabled]="!toolbar.state('zoom-in').available"
                    (onClick)="run('zoom-in')"
                />
                <p-button
                    icon="pi pi-expand"
                    severity="secondary"
                    size="small"
                    [text]="true"
                    [ariaLabel]="t().fit"
                    [pTooltip]="toolbar.state('fit').available ? t().fit : toolbar.state('fit').reason"
                    tooltipPosition="bottom"
                    [disabled]="!toolbar.state('fit').available"
                    (onClick)="run('fit')"
                />
            </div>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-overview-ui', 'data-scope': 'diagramui', 'data-part': 'overview' }
})
export class DiagramOverviewUI extends DiagramContextPart {
    readonly toolbar = injectDiagramToolbarModel();
    readonly width = MAP_WIDTH;
    readonly height = MAP_HEIGHT;
    /** The visible nodes of the page. */
    readonly nodes = computed<readonly DiagramReadonly<DiagramSceneNode>[]>(() => (this.diagram.scene()?.nodes ?? []).filter((node) => !node.hidden && !node.frame));
    readonly nodeCount = computed(() => this.nodes().length);
    readonly zoom = this.toolbar.zoom;
    readonly percent = computed(() => Math.round(this.zoom() * 100));
    private readonly extent = computed<{ box: DiagramBounds; scale: number; dx: number; dy: number } | null>(() => {
        const nodes = this.nodes();

        if (!nodes.length) return null;

        const x1 = Math.min(...nodes.map((n) => n.worldBounds.x));
        const y1 = Math.min(...nodes.map((n) => n.worldBounds.y));
        const x2 = Math.max(...nodes.map((n) => n.worldBounds.x + n.worldBounds.width));
        const y2 = Math.max(...nodes.map((n) => n.worldBounds.y + n.worldBounds.height));
        const w = Math.max(1, x2 - x1);
        const h = Math.max(1, y2 - y1);
        const scale = Math.min((MAP_WIDTH - MAP_PADDING * 2) / w, (MAP_HEIGHT - MAP_PADDING * 2) / h);

        return { box: { x: x1, y: y1, width: w, height: h }, scale, dx: (MAP_WIDTH - w * scale) / 2, dy: (MAP_HEIGHT - h * scale) / 2 };
    });

    /** The rectangle of a node in the map, in map units. */
    rect(node: DiagramReadonly<DiagramSceneNode>): DiagramBounds {
        const e = this.extent();

        if (!e) return { x: 0, y: 0, width: 0, height: 0 };

        const b = node.worldBounds;

        return { x: e.dx + (b.x - e.box.x) * e.scale, y: e.dy + (b.y - e.box.y) * e.scale, width: Math.max(2, b.width * e.scale), height: Math.max(2, b.height * e.scale) };
    }

    selected(node: DiagramReadonly<DiagramSceneNode>): boolean {
        return this.diagram.interaction().selectedIds.includes(node.id);
    }

    run(id: string): void {
        this.toolbar.run(id);
    }
}
