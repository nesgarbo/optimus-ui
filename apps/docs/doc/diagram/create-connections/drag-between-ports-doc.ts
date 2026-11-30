import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, DiagramNodeContentUI, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramConnectionOptions, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function initialModel(): DiagramModel {
    return {
        schemaVersion: 1,
        id: 'connection-drag-create-demo',
        pages: [{ id: 'page', name: 'Connections' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Steps' }],
        nodes: [
            {
                id: 'source',
                type: 'task',
                pageId: 'page',
                layerId: 'layer',
                bounds: { x: 0, y: 0, width: 180, height: 100 },
                rotation: 0,
                ports: [{ id: 'source-out', mode: 'dynamic', position: { x: 1, y: 0.5 }, direction: 'output', connectionType: 'flow', data: { title: 'Output' } }],
                labels: [],
                data: { title: 'Source' }
            },
            {
                id: 'target',
                type: 'task',
                pageId: 'page',
                layerId: 'layer',
                bounds: { x: 340, y: 80, width: 180, height: 100 },
                rotation: 0,
                ports: [{ id: 'target-in', mode: 'dynamic', position: { x: 0, y: 0.5 }, direction: 'input', connectionType: 'flow', data: { title: 'Input' } }],
                labels: [],
                data: { title: 'Target' }
            }
        ],
        connectors: []
    };
}

function createStore() {
    const result = createDiagramStore(initialModel());

    if (result.ok === false) throw new Error('Invalid connection model.');

    return result.value;
}

@Component({
    selector: 'diagram-create-connections-drag-between-ports-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, DiagramNodeContentUI, ButtonDirective],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                This example uses the root's default <b>polyline</b> path. Both ports have the same compatibility tag, <i>flow</i>, and opposite output/input directions. It sets <i>connectionOptions.allowDangling: false</i>, so dropping on empty
                space cannot create an unattached endpoint.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" [connectionOptions]="connectionOptions" (commit)="revision.set($event.revision)">
                    <div class="controls p-4 m-0 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Connection controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full">
                            <button
                                pButton
                                class="demo-action"
                                type="button"
                                [outlined]="root.interaction().activeTool !== 'connect'"
                                [attr.aria-pressed]="root.interaction().activeTool === 'connect'"
                                (click)="root.session().setTool(root.interaction().activeTool === 'connect' ? 'select' : 'connect')"
                            >
                                Connect
                            </button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [disabled]="root.session().connections.getSnapshot().status !== 'preview'" (click)="root.session().cancelPointer()">
                                Cancel preview
                            </button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Hover or select Source to expose its output port. Drag that port to Target’s input port. Escape cancels the preview.</p>
                    <p-diagram-node-content-ui class="text-center" *pDiagramNodeDef="'task'; let node = node"
                        ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong></p-diagram-node-content-ui
                    >
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Port drag creation" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Port positions use <i>mode: 'dynamic'</i> with normalized fractions: <i>(1, .5)</i> is the source's right-center port and <i>(0, .5)</i> is the target's left-center port. They follow node size changes. The source tab contains the
                complete typed model.
            </p>
            <p>You do not need to choose Connect before dragging a port. Choose <b>Undo</b> to remove the last committed connection. <b>Reset</b> removes all created edges and restores the initial Select tool, model, history and fitted view.</p>
            <p>
                Ports use a <i>22</i> client CSS pixel acquisition radius by default. Set <i>DiagramViewport.portHitRadius</i> to change it. The radius is independent of Diagram zoom and device pixel ratio. <i>0</i> disables proximity acquisition,
                keeping direct controls and keyboard activation. Explicit controls take precedence over nearby ports. Diagram acquires the nearest exposed port and validates that candidate; it does not redirect a rejected connection to another nearby
                port.
            </p>
            <p>
                Custom boundary buttons belong in <i>pDiagramNodePortsDef</i>. Mark each native button with <i>pDiagramPort</i> to give it both anchor measurement and the shared connection interaction. The custom button replaces the built-in control
                for its endpoint. See Ports for placement and disabled behavior.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class CreateConnectionsDragBetweenPortsDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly connectionOptions: DiagramConnectionOptions = { allowDangling: false };

    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }

    summary(root: DiagramRoot): string {
        this.revision();
        root.interaction();
        const state = root.session().connections.getSnapshot();
        const count = this.store().getSnapshot().connectors.length;

        return `${count} connection${count === 1 ? '' : 's'} · ${state.status}${state.diagnostics[0] ? ': ' + state.diagnostics[0].message : ''}`;
    }

    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.revision.set(0);
    }
}
