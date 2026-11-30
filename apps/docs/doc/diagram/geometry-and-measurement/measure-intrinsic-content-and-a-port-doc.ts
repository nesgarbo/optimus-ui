import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { DiagramCommandButton, DiagramModule, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'geometry-measurement-demo-document',
        pages: [{ id: 'page', name: 'Request review' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Workflow' }],
        nodes: [
            {
                id: 'request',
                type: 'measured',
                pageId: 'page',
                layerId: 'layer',
                bounds: { x: 45, y: 90, width: 170, height: 96 },
                rotation: 15,
                ports: [{ id: 'reply', mode: 'dynamic', position: { x: 1, y: 0.5 } }],
                labels: [],
                data: { title: 'Review request', detail: 'Confirm scope' }
            },
            { id: 'decision', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 500, y: 90, width: 170, height: 96 }, rotation: 0, ports: [], labels: [], data: { title: 'Approve request', detail: 'Share the outcome' } }
        ],
        connectors: [
            {
                id: 'review-flow',
                type: 'polyline',
                pageId: 'page',
                layerId: 'layer',
                source: { kind: 'node', nodeId: 'request', portId: 'reply' },
                target: { kind: 'node', nodeId: 'decision' },
                waypoints: [],
                labels: [],
                targetDecorator: { kind: 'arrow', size: 10 }
            }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid geometry-measurement-demo-document fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-geometry-and-measurement-measure-intrinsic-content-and-a-port-doc',
    imports: [AppCode, AppDocSectionText, DiagramDemoControlRow, DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Select],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Change Content size, then Fit. The scene follows the intrinsic card while saved bounds stay 170 × 96. Reply port is a separate boundary control. The connector uses that saved port ID and follows the control's measured local position.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Measured presentation controls">
                        <diagram-demo-control-row class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Measured presentation choices">
                            <label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="measuredcontent-control-1"
                                ><span id="measuredcontent-control-1-label">Content size</span
                                ><p-select
                                    ariaLabelledBy="measuredcontent-control-1-label"
                                    inputId="measuredcontent-control-1"
                                    class="w-44 max-w-full"
                                    ariaLabel="Measured content size"
                                    [options]="sizes"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="size()"
                                    (ngModelChange)="size.set($event)"
                                    appendTo="body" /></label
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.measurements.invalidate(['request'])">Invalidate measurement</button>
                        </diagram-demo-control-row>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit all</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <div *pDiagramNodeDef="'measured'; let node = node" class="measured-card p-3 grid gap-2" [style.width.px]="size() === 'long' ? 300 : 220">
                        <strong class="text-sm font-semibold leading-[1.35] wrap-anywhere">{{ node.data?.['title'] }}</strong>
                        <p class="m-0">{{ size() === 'long' ? 'Confirm the scope, delivery date and owner before approving this request.' : 'Confirm scope.' }}</p>
                    </div>
                    <ng-container *pDiagramNodePortsDef="'measured'; let ports = ports">
                        @for (port of ports; track port.id) {
                            <button class="reply-port" pButton type="button" size="small" [pDiagramPort]="port.id" [style.left.px]="port.position.x" [style.top.px]="port.position.y" aria-label="Connect reply port">Reply port</button>
                        }
                    </ng-container>
                    <ng-container *pDiagramNodeDef="'task'; let node = node">
                        @if (!node.labels.length) {
                            <strong class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                        }
                    </ng-container>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Change the intrinsic card size. Runtime geometry measures the body and its separate Reply port control, while authored bounds remain 170 × 96. The card is rotated; DOM port coordinates are converted back through the viewport
                        and node transform. Fit after a size change.
                    </p>
                    <div class="px-4 pb-3 flex flex-wrap gap-2" role="group" aria-label="Canvas detail views">
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="view.frame('request')">Measured card</button
                        ><button pButton type="button" severity="secondary" [outlined]="true" (click)="view.frame('decision')">Approval node</button>
                    </div>
                    <p-diagram-viewport
                        [initialFrame]="{ targetId: 'request' }"
                        #view="pDiagramViewport"
                        class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                        label="Measured content canvas"
                        [virtualization]="measurementOptions"
                    />
                    <p class="geometry-summary px-4 py-3 m-0 wrap-anywhere">{{ measuredSummary(root) }}</p>
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                The viewport's <i>virtualization.measureNodes</i> defaults false. Enabling it measures the first content element of mounted ordinary nodes. Containers and symbol nodes do not use intrinsic HTML body sizing. Custom content must have a
                stable, intentional intrinsic size; a width derived from its own measured bounds can create feedback. The runtime keeps a bounded convergence epoch and exposes <i>root.measurements.pausedIds</i> for entries it has paused.
            </p>
            <p>
                Inside <i>pDiagramNodePortsDef</i>, <i>pDiagramPort</i> measures an existing port's anchor and makes the same host its connection control. Outside this region, the directive only measures an anchor. Neither use creates a saved port.
                Measurements invert viewport CSS scaling and the node transform, including rotation, to produce a node-local point.
            </p>
            <p>
                The ports slot supplies configured local positions before measured overrides. Use these positions to place controls without feeding a measured anchor back into its own layout. The ports region bypasses the body-shape clip and follows
                node rotation. Its controls do not enlarge intrinsic body size, model bounds, or Fit bounds. The same measurement owner observes both regions and deduplicates stable values. Normal connection policy still applies to the saved port.
            </p>
        </app-docsectiontext>
    `,
    styles: [
        `
            .reply-port {
                position: absolute;
                transform: translate(-50%, -50%);
            }
        `
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GeometryAndMeasurementMeasureIntrinsicContentAndAPortDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('');
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    summary(root: DiagramRoot): string {
        const state = root.interaction();

        return state.selectedIds.length + ' selected · ' + (this.feedback() || 'Changes use the shared model and history.');
    }
    readonly size = signal('short');
    readonly sizes = [
        { label: 'Short summary', value: 'short' },
        { label: 'Expanded summary', value: 'long' }
    ];
    readonly measurementOptions = { measureNodes: true };
    measuredSummary(root: DiagramRoot): string {
        const node = root.scene()?.nodes.find((node) => node.id === 'request');
        const saved = this.snapshot().nodes.find((node) => node.id === 'request');

        return node && saved
            ? 'Authored ' + saved.bounds.width + ' × ' + saved.bounds.height + ' · scene ' + Math.round(node.localBounds.width) + ' × ' + Math.round(node.localBounds.height) + ' · size source ' + node.sizeSource
            : 'Reset to restore the measured card.';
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
        this.feedback.set('');
        this.size.set('short');
    }
}
