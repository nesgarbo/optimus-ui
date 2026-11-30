import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, DiagramNodeContentUI, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramConnectionOptions, DiagramConnectionPathType, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function initialModel(): DiagramModel {
    return {
        schemaVersion: 1,
        id: 'connection-bezier-create-demo',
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
    selector: 'diagram-create-connections-choose-bezier-for-the-next-connection-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, DiagramNodeContentUI, ButtonDirective],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Set the root's <i>connectionType</i> to choose newly created paths. This example starts with <i>'bezier'</i>; drag the same pair of ports to see a curved connection. Choose Polyline or Bézier to change the preference for the next
                creation.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root
                    [navigationOptions]="{ fitMaxZoom: 1.15 }"
                    #root="pDiagramRoot"
                    [store]="current"
                    pageId="page"
                    [connectionOptions]="connectionOptions"
                    [connectionType]="connectionType()"
                    (connectionTypeChange)="connectionType.set($event)"
                    (commit)="revision.set($event.revision)"
                >
                    <div class="controls p-4 m-0 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Connection controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full">
                            <button pButton class="demo-action" type="button" [outlined]="connectionType() !== 'polyline'" [attr.aria-pressed]="connectionType() === 'polyline'" (click)="connectionType.set('polyline')">Polyline</button>
                            <button pButton class="demo-action" type="button" [outlined]="connectionType() !== 'bezier'" [attr.aria-pressed]="connectionType() === 'bezier'" (click)="connectionType.set('bezier')">Bézier</button>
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
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        {{ connectionType() === 'bezier' ? 'Bézier' : 'Polyline' }} is selected for the next connection. Hover or select Source to expose its output port. Drag that port to Target’s input port. Escape cancels the preview.
                    </p>
                    <p-diagram-node-content-ui class="text-center" *pDiagramNodeDef="'task'; let node = node"
                        ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong></p-diagram-node-content-ui
                    >
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Bézier creation" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The root defaults to <i>'polyline'</i>; supported creation preferences are <i>'straight'</i>, <i>'polyline'</i>, <i>'orthogonal'</i> and <i>'bezier'</i>. This guide demonstrates polyline and Bézier. A preference change cancels an
                unfinished creation preview, leaves existing connectors unchanged and does not enter model history. Bézier Reset restores the example's Bézier preference as well as its model and controls.
            </p>
            <p><b>Path type and port compatibility are different values.</b> Root <i>connectionType</i> selects path geometry. Port <i>connectionType: 'flow'</i> is a free-form compatibility tag; it does not request a path named <i>flow</i>.</p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class CreateConnectionsChooseBZierForTheNextConnectionDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly connectionOptions: DiagramConnectionOptions = { allowDangling: false };
    readonly connectionType = signal<DiagramConnectionPathType>('bezier');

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
        this.connectionType.set('bezier');
    }

    code = {
        html: `<p-diagram-root [store]="store" pageId="page" [connectionType]="connectionType()" (connectionTypeChange)="connectionType.set($event)">
    <p-diagram-viewport label="Connections" [autoFit]="true">
        <!-- Optional viewport overlays -->
    </p-diagram-viewport>
</p-diagram-root>`
    };
}
