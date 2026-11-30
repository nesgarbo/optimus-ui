import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramArrangeUI, DiagramCommandButton, DiagramModule, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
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
    selector: 'diagram-arrange-align-and-distribute-several-nodes-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, DiagramArrangeUI],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Select three cards, choose <b>Align vertical centers</b>, then <b>Distribute horizontally</b>. The first action makes a row; the second spaces their world bodies with equal gaps. Use Undo after each action to compare the positions.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision)">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Align and distribute controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Align and distribute actions">
                            <button pButton class="demo-action" type="button" (click)="root.session().select(['review', 'approve', 'archive'])">Select three cards</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().select([])">Clear selection</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Select all three cards. Align vertical centers makes one row; Distribute horizontally gives equal gaps. Undo reverses each accepted operation.</p>
                    <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Align and distribute canvas" [autoFit]="true"></p-diagram-viewport>
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ positionText(root) }}</p>
                    <div class="extra-controls arrange-panel px-4 pt-0 pb-4"><p-diagram-arrange-ui /></div>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                The copied <i>DiagramArrangeUI</i> reads the root's selection inspector model and uses policy-aware editing callbacks. Its center-alignment and distribution controls share the same authority as public edit commands; no separate
                arrange engine is needed. It also offers front/back controls for the same selection.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Command members</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>&#123; kind: 'align', axis: 'x', edge &#125;</i></td>
                            <td>Match left/start, horizontal center or right/end along world X.</td>
                        </tr>
                        <tr>
                            <td><i>&#123; kind: 'align', axis: 'y', edge &#125;</i></td>
                            <td>Match top/start, vertical center or bottom/end along world Y.</td>
                        </tr>
                        <tr>
                            <td><i>&#123; kind: 'distribute', axis &#125;</i></td>
                            <td>Equal gaps between sorted world body bounds along that axis.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                <i>edge</i> is required and accepts <i>start</i>, <i>center</i> or <i>end</i>. Alignment uses the corresponding edge of the selected roots' union, not the first clicked node. It needs at least two independent node roots. Distribution
                needs at least three; first and last extents define the available span, so crowded selections can produce negative gaps. Rotated nodes use world bounding bodies, and deltas are rebased into each parent's local coordinates.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Omitted IDs use the current selection. Selected descendants of selected owners do not receive a second independent transform. Connectors follow node geometry; they are not additional alignable bodies. Move restrictions, descendants
                and owning locks can reject the whole operation. Explicit arrange commands do not run the pointer snapping workflow.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ArrangeAlignAndDistributeSeveralNodesDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    positionText(root: DiagramRoot): string {
        root.interaction();

        return (
            this.snapshot()
                .nodes.map((node) => String(node.data?.['title']) + ': ' + node.bounds.x.toFixed(0) + ', ' + node.bounds.y.toFixed(0))
                .join(' · ') + (root.interaction().editResult?.diagnostics[0]?.message ? ' · ' + root.interaction().editResult?.diagnostics[0]?.message : '')
        );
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

    code = {
        typescript: `root.session().select(['review', 'approve', 'archive']);
root.session().edit({ kind: 'align', axis: 'y', edge: 'center' });
root.session().edit({ kind: 'distribute', axis: 'x' });`
    };
}
