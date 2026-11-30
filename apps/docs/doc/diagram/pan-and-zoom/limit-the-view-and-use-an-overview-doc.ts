import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramModule, DiagramOverviewUI, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel, DiagramNavigationOptions } from '@openng/optimus-ui/types/diagram';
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
    selector: 'diagram-pan-and-zoom-limit-the-view-and-use-an-overview-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, ButtonDirective, DiagramOverviewUI],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Reveal Archive request, then try <b>Pan 600 px</b> and the zoom controls. The view obeys a finite world rectangle and zoom range. The copied overview shows node rectangles and selection, with Fit and zoom actions; its map is not a
                draggable minimap or a rendering of rich node content and connectors.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root #root="pDiagramRoot" [store]="current" pageId="page" [navigationOptions]="navigation">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Constrained view controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Constrained view actions">
                            <button pButton class="demo-action" type="button" (click)="root.session().reveal('archive')">Reveal archive</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().panBy(-600, 0)">Pan 600 px</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Reveal Archive request, then pan or zoom toward the view limits. The overview shows model nodes; its Fit and zoom controls use this same session.</p>
                    <div class="extra-controls px-4 pt-0 pb-4"><p-diagram-overview-ui /></div>
                    <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" #viewport="pDiagramViewport" label="Constrained view canvas" [autoFit]="true"></p-diagram-viewport>
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">
                        Zoom {{ (root.interaction().viewport.zoom * 100).toFixed(0) }}% · allowed 40–180%. Panning centers a smaller extent and clamps the edges of a larger one.
                    </p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Bind this object to root <i>navigationOptions</i>. Keep its identity stable; changing navigation options cancels an active pointer gesture and reapplies the limits. The root's empty options object uses these session defaults:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Option</th>
                            <th>Default and units</th>
                            <th>Requirement</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>minZoom</i></td>
                            <td>0.1, dimensionless</td>
                            <td>Finite and greater than zero.</td>
                        </tr>
                        <tr>
                            <td><i>maxZoom</i></td>
                            <td>4, dimensionless</td>
                            <td>Finite and at least minZoom.</td>
                        </tr>
                        <tr>
                            <td><i>fitMaxZoom</i></td>
                            <td>Omitted; uses maxZoom</td>
                            <td>Finite and greater than zero; clamped to minZoom/maxZoom.</td>
                        </tr>
                        <tr>
                            <td><i>scrollBounds</i></td>
                            <td>Unbounded when omitted; world units</td>
                            <td>Finite rectangle with positive width and height.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>An extent smaller than the viewport is centered on that axis. A larger extent clamps its edges. Fit, zoom and reveal all obey these limits, so a restrictive rectangle can prevent the requested framing.</p>
            <p>
                Set <i>fitMaxZoom</i> when fitting a sparse graph should leave it at a readable scale instead of enlarging it to fill the canvas. It applies to <i>session.fit()</i>, Fit selection, the built-in Fit commands, keyboard Home/End and
                viewport auto-fit. It leaves deliberate zoom and reveal unchanged. These demos set <i>fitMaxZoom: 1.15</i> while retaining their manual zoom limits. In your application, set <i>fitMaxZoom</i> alongside your other navigation limits.
                Omitting the option preserves the default Fit behavior.
            </p>
            <p>
                <i>session.reveal(id)</i> centers visible node/connector geometry at the existing zoom. A collapsed child may reveal its visible collapsed owner; otherwise a hidden or unknown target has no effect. Reveal does not select or focus the
                target. Use the Selection guide when those states should change too.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PanAndZoomLimitTheViewAndUseAnOverviewDoc {
    readonly store = signal(createStore());
    readonly navigation = { fitMaxZoom: 1.15, minZoom: 0.4, maxZoom: 1.8, scrollBounds: { x: -40, y: -40, width: 760, height: 360 } } satisfies DiagramNavigationOptions;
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

    code = {
        typescript: `import type { DiagramNavigationOptions } from '@openng/optimus-ui/diagram';

const navigation: DiagramNavigationOptions = {
    minZoom: 0.4,
    maxZoom: 1.8,
    scrollBounds: { x: -40, y: -40, width: 760, height: 360 }
};`
    };
}
