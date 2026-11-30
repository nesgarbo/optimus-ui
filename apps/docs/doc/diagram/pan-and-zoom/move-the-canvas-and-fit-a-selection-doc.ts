import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'example',
        pages: [{ id: 'page', name: 'Requests' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            { id: 'review', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 40, y: 50, width: 140, height: 80 }, rotation: 0, ports: [], labels: [], data: { title: 'Review request' } },
            { id: 'approve', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 270, y: 140, width: 140, height: 80 }, rotation: 0, ports: [], labels: [], data: { title: 'Approve request' } },
            { id: 'archive', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 510, y: 65, width: 140, height: 80 }, rotation: 0, ports: [], labels: [], data: { title: 'Archive request' } }
        ],
        connectors: [
            { id: 'review-link', type: 'straight', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'review' }, target: { kind: 'node', nodeId: 'approve' }, waypoints: [], labels: [] },
            { id: 'archive-link', type: 'straight', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'approve' }, target: { kind: 'node', nodeId: 'archive' }, waypoints: [], labels: [] }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-pan-and-zoom-move-the-canvas-and-fit-a-selection-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Turn <b>Pan tool on</b>, then drag the canvas. Select Review request and choose <b>Fit selection</b> to frame that card. <b>Fit all</b> restores a view of the graph. <b>Zoom near upper left</b> uses an explicit anchor at 120, 80 in
                viewport-local CSS pixels.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Canvas navigation controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Canvas navigation actions">
                            <button
                                pButton
                                class="demo-action"
                                type="button"
                                [outlined]="root.interaction().activeTool !== 'pan'"
                                [attr.aria-pressed]="root.interaction().activeTool === 'pan'"
                                (click)="root.session().setTool(root.interaction().activeTool === 'pan' ? 'select' : 'pan')"
                            >
                                {{ root.interaction().activeTool === 'pan' ? 'Pan tool on' : 'Pan tool off' }}</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().select(['review'])">Select review card</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit-selection">Fit selection</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="zoom-out">Zoom out</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="zoomCorner(root)">Zoom near upper left</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit all</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Use Pan to drag the canvas. Wheel or trackpad scrolling pans; Ctrl or Command plus wheel zooms at the pointer. Fit selection frames Review request.</p>
                    <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" #viewport="pDiagramViewport" label="Canvas navigation canvas" [autoFit]="true"></p-diagram-viewport>
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ viewText(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>session.panBy(x, y)</i> translates the view by CSS pixels. <i>zoomAt(zoom, anchor?)</i> takes an absolute zoom factor, preserving the world point beneath the anchor. The default anchor is the viewport center. Built-in zoom commands
                multiply or divide the current zoom by 1.2; they use that center anchor.
            </p>
            <p>
                <i>session.fit(ids?, padding?)</i> frames the visible scene, or the visible supplied IDs, with 32 CSS pixels of padding by default. Fit selection uses current selection IDs; an empty selection makes no view change. Fit and reveal
                include projected visual geometry, not just authored node rectangles.
            </p>
            <p>
                <i>[autoFit]="true"</i> fits once when that viewport first measures a nonzero size. Its default is false. Later content edits and viewport resizes do not keep refitting; a resize updates the session size and reapplies view bounds.
                Reset in these examples remounts the viewport, so the new instance performs its initial fit.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PanAndZoomMoveTheCanvasAndFitASelectionDoc {
    readonly store = signal(createStore());
    viewText(root: DiagramRoot): string {
        const v = root.interaction().viewport;

        return 'View: ' + Math.round(v.zoom * 100) + '% · offset ' + v.x.toFixed(0) + ', ' + v.y.toFixed(0) + ' CSS px. Navigation leaves model history unchanged.';
    }
    zoomCorner(root: DiagramRoot): void {
        root.session().zoomAt(root.interaction().viewport.zoom * 1.2, { x: 120, y: 80 });
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => {
            this.store().dispose();
        });
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
    }
}
