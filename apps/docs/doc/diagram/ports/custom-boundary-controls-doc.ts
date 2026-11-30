import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, viewChild, afterRenderEffect } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, DiagramNodeContentUI, DiagramPort, DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'measured-port',
        pages: [{ id: 'page', name: 'Measured port' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            {
                id: 'source',
                type: 'measured',
                pageId: 'page',
                layerId: 'layer',
                bounds: { x: 0, y: 0, width: 200, height: 140 },
                rotation: 0,
                ports: [{ id: 'measured-out', position: { x: 200, y: 70 }, direction: 'output', data: { title: 'Content output' } }],
                labels: [],
                data: { title: 'Custom content' }
            },
            { id: 'target', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 340, y: 40, width: 160, height: 90 }, rotation: 0, ports: [], labels: [], data: { title: 'Destination' } }
        ],
        connectors: [{ id: 'measured-edge', type: 'straight', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'source', portId: 'measured-out' }, target: { kind: 'node', nodeId: 'target' }, waypoints: [], labels: [] }]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid measured-port model.');

    return result.value;
}

@Component({
    selector: 'diagram-ports-custom-boundary-controls-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, DiagramNodeContentUI, DiagramPort],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Put interactive boundary controls in <i>pDiagramNodePortsDef</i>. This region is a sibling of the clipped node body, so circles remain complete at an ellipse or diamond boundary. Viewport and ancestor-container clips still apply.</p>
            <p>
                The slot receives <i>node</i>, <i>geometry</i>, <i>actions</i>, and <i>ports</i>. Each port has its saved <i>id</i> and configured node-local <i>position</i>, before DOM measurement overrides. Position the control from this value. Do
                not position it from its own measured scene anchor. The region shares the node's local origin and follows its rotation.
            </p>
            <p>
                A matching ports definition replaces the native decorative dots. A native button marked <i>pDiagramPort</i> supplies its measured anchor and connection interaction. The viewport removes that endpoint's built-in connection button,
                leaving one focusable control. Ports without a custom control keep the built-in control.
            </p>
            <p>
                Use a native button when possible. For a non-native host, Diagram supplies <i>role="button"</i> and <i>tabindex="0"</i> when those attributes are absent. Explicit author values remain in place. Disabling a port that owns an active
                connection cancels that interaction before it can commit.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page">
                    <div class="controls p-4 m-0 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Measured content port controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full">
                            <button pButton class="demo-action" type="button" [outlined]="!raised()" [attr.aria-pressed]="raised()" (click)="raised.set(!raised())">{{ raised() ? 'Center output' : 'Raise output' }}</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        The boundary button names an existing model port. Its measured center supplies the anchor, and the same button starts or completes a connection. Raising it creates no model edit or Undo step.
                    </p>

                    <div *pDiagramNodeDef="'measured'; let node = node" class="p-4 h-full flex items-center justify-center gap-2">
                        <strong class="text-sm font-semibold leading-[1.35] wrap-anywhere">{{ node.data?.['title'] }}</strong>
                    </div>
                    <ng-container *pDiagramNodePortsDef="'measured'; let ports = ports">
                        @for (port of ports; track port.id) {
                            <button type="button" class="port-marker" [pDiagramPort]="port.id" [style.left.px]="port.position.x" [style.top.px]="port.position.y - (raised() ? 40 : 0)" aria-label="Connect content output"></button>
                        }
                    </ng-container>
                    <p-diagram-node-content-ui class="text-center" *pDiagramNodeDef="'task'; let node = node"
                        ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong></p-diagram-node-content-ui
                    >
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Measured content port" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ portPosition(root) }} · {{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Choose <strong>Raise output</strong> and watch the attached connector follow the button. <strong>Center output</strong> restores its position. This presentation change creates no model edit or Undo step. The measurement owner observes
                both body and ports, but only the body supplies intrinsic node size. Stable measurements do not rewrite the saved port position.
            </p>
            <p>
                Outside a ports definition, <i>pDiagramPort</i> only measures an anchor in node content. It does not make the host interactive. Keep one marker per endpoint. The configured point remains the fallback before measurement and after the
                marker is removed. Port measurement does not require intrinsic node sizing. Custom HTML controls are not automatically included in portable exports.
            </p>
        </app-docsectiontext>
    `,
    styles: [
        `
            .port-marker {
                position: absolute;
                width: 12px;
                height: 12px;
                padding: 0;
                transform: translate(-50%, -50%);
                border: 2px solid currentColor;
                border-radius: 50%;
                background: var(--p-diagram-node-background);
            }
        `
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortsCustomBoundaryControlsDoc {
    readonly store = signal(createStore());
    readonly feedback = signal('Ready.');
    readonly raised = signal(false);
    readonly root = viewChild(DiagramRoot);
    readonly geometryRevision = signal(0);

    constructor() {
        afterRenderEffect((onCleanup) => {
            const root = this.root();

            if (!root) return;

            onCleanup(root.session().geometry.subscribe(() => this.geometryRevision.update((value) => value + 1)));
        });
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }

    portPosition(root: DiagramRoot): string {
        this.geometryRevision();
        const port = root
            .session()
            .geometry.nodes.get('source')
            ?.ports.find((port) => port.id === 'measured-out');

        return port ? `Measured scene point: ${port.position.x.toFixed(1)}, ${port.position.y.toFixed(1)} world units.` : 'Waiting for content measurement.';
    }

    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.raised.set(false);
        this.feedback.set('Content position and view restored.');
    }
}
