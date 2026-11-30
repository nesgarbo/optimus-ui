import { afterRenderEffect, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramModule, type DiagramRoot, type DiagramViewport } from '@openng/optimus-ui/diagram';
import type { DiagramModel, DiagramVirtualizationOptions } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const columns = 25,
        rows = 40;
    const nodes: DiagramModel['nodes'] = Array.from({ length: columns * rows }, (_, i) => ({
        id: 'request-' + i,
        type: 'task',
        pageId: 'page',
        layerId: 'layer',
        bounds: { x: (i % columns) * 200 + 30, y: Math.floor(i / columns) * 130 + 30, width: 140, height: 75 },
        rotation: 0,
        ports: [],
        labels: [],
        data: { title: 'Request ' + (i + 1) }
    }));
    const connectors: DiagramModel['connectors'] = [];

    for (let i = 0; i < nodes.length; i++) {
        const targets: number[] = [];

        if (i % columns < columns - 1) targets.push(i + 1);

        if (i + columns < nodes.length) targets.push(i + columns);

        for (const target of targets)
            connectors.push({
                id: 'link-' + i + '-' + target,
                type: 'straight',
                pageId: 'page',
                layerId: 'layer',
                source: { kind: 'node', nodeId: 'request-' + i },
                target: { kind: 'node', nodeId: 'request-' + target },
                waypoints: [],
                labels: []
            });
    }

    const result = createDiagramStore({ schemaVersion: 1, id: 'large-navigation', pages: [{ id: 'page', name: 'Requests' }], layers: [{ id: 'layer', pageId: 'page', name: 'Content' }], nodes, connectors });

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-virtualization-large-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>This fixture has 1,000 simple nodes and 1,935 local horizontal and vertical connectors. The loop that builds the graph is part of the source below; the page does not run a benchmark.</p>
            <ol>
                <li>Choose <b>Fit all</b> to see the whole graph as aggregate geometry.</li>
                <li>Zoom in over the canvas to inspect rich node content.</li>
                <li>Choose <b>Select remote Request 976</b>, then <b>Reveal Request 976</b> to bring the selected node into view at detail zoom.</li>
                <li>Choose <b>Return to Request 1</b> to go back to the first node.</li>
            </ol>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision)" [navigationOptions]="navigation">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Large diagram navigation controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Large diagram navigation actions">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit all</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().select(['request-975'])">Select remote Request 976</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="detail(root, 'request-975'); viewport.focus()">Reveal Request 976</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="detail(root, 'request-0'); viewport.focus()">Return to Request 1</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="zoom-out">Zoom out</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        A deliberate 1,000-node / 1,935-connector fixture. Fit all uses aggregate geometry at overview zoom; reveal a remote request for rich detail. Selection does not mount every selected item.
                    </p>
                    <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" #viewport="pDiagramViewport" label="Large diagram navigation canvas" [virtualization]="options"></p-diagram-viewport>
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">
                        {{ mounted().nodes }} mounted rich nodes · {{ mounted().connectors }} mounted connector parts · {{ viewport.visible().totalNodes }} queried nodes / {{ snapshot().nodes.length }} model nodes ·
                        {{ viewport.visible().overview ? 'Overview' : 'Detail' }} · {{ root.interaction().selectedIds.length }} selected. Counts describe this view, not a speed guarantee.
                    </p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                The rich caps are 80 nodes and 120 connector parts. The overview zoom is below 0.35, and the root allows a zoom down to 0.01 so that Fit can show this larger graph. The caps bound the rich components, not the size of the saved graph
                or the aggregate path data. A bulk selection does not pin every selected entity. Aggregate geometry keeps the silhouette of the shapes, the routes and the selection outlines, without rich templates and labels.
            </p>
            <p>This aggregate <b>overview rendering</b> is different from <i>DiagramOverviewUI</i>, the node map and view control that the pan and zoom page shows. Neither of them turns the complete model into rich DOM.</p>
        </app-docsectiontext>
    `
})
export class VirtualizationLargeDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    private readonly viewport = viewChild<DiagramViewport>('viewport');
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    readonly mounted = signal({ nodes: 0, connectors: 0 });
    private readonly countMounts = afterRenderEffect(() => {
        const viewport = this.viewport();

        if (!viewport) return;

        viewport.visible();
        this.mounted.set({
            nodes: this.host.nativeElement.querySelectorAll('p-diagram-viewport p-diagram-node').length,
            connectors: this.host.nativeElement.querySelectorAll('p-diagram-viewport p-diagram-connector').length
        });
    });
    readonly options = { maxNodes: 80, maxConnectors: 120, overscan: 0, hysteresis: 48, overviewZoom: 0.35, measureNodes: false } satisfies DiagramVirtualizationOptions;
    readonly navigation = { fitMaxZoom: 1.15, minZoom: 0.01, maxZoom: 4 };
    detail(root: DiagramRoot, id: string): void {
        root.session().zoomAt(1);
        root.session().focus(id);
        root.session().reveal(id);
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
        this.revision.set(0);
    }
}
