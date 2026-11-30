import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, DiagramNodeContentUI, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'port-placement',
        pages: [{ id: 'page', name: 'Ports' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Placement' }],
        nodes: [
            {
                id: 'fixed',
                type: 'task',
                pageId: 'page',
                layerId: 'layer',
                bounds: { x: 0, y: 0, width: 160, height: 90 },
                rotation: 0,
                ports: [{ id: 'fixed-out', position: { x: 160, y: 45 }, direction: 'output', data: { title: 'Fixed output' } }],
                labels: [],
                data: { title: 'Fixed coordinates' }
            },
            {
                id: 'dynamic',
                type: 'task',
                pageId: 'page',
                layerId: 'layer',
                bounds: { x: 0, y: 150, width: 160, height: 90 },
                rotation: 0,
                ports: [{ id: 'dynamic-out', mode: 'dynamic', position: { x: 1, y: 0.5 }, direction: 'output', data: { title: 'Dynamic output' } }],
                labels: [],
                data: { title: 'Normalized fractions' }
            },
            { id: 'target-fixed', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 380, y: 0, width: 160, height: 90 }, rotation: 0, ports: [], labels: [], data: { title: 'Fixed destination' } },
            { id: 'target-dynamic', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 380, y: 150, width: 160, height: 90 }, rotation: 0, ports: [], labels: [], data: { title: 'Dynamic destination' } }
        ],
        connectors: [
            { id: 'fixed-edge', type: 'straight', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'fixed', portId: 'fixed-out' }, target: { kind: 'node', nodeId: 'target-fixed' }, waypoints: [], labels: [] },
            { id: 'dynamic-edge', type: 'straight', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'dynamic', portId: 'dynamic-out' }, target: { kind: 'node', nodeId: 'target-dynamic' }, waypoints: [], labels: [] }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid port placement model.');

    return result.value;
}

@Component({
    selector: 'diagram-ports-fixed-and-proportional-positions-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, DiagramNodeContentUI],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Choose <strong>Grow width 50%</strong>. The upper source's fixed port keeps its authored local point. The lower source's dynamic port follows the right-center of its effective bounds. Both attached connectors follow their respective
                ports. <strong>Undo</strong> restores the source widths.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page">
                    <div class="controls p-4 m-0 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Fixed and dynamic ports controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full"><button pButton class="demo-action" type="button" (click)="grow(root)">Grow width 50%</button></div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Grow both source nodes. The fixed port retains its authored local point; the dynamic port follows the effective right-center border. Undo restores both widths.</p>
                    <p-diagram-node-content-ui class="text-center" *pDiagramNodeDef="'task'; let node = node"
                        ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong></p-diagram-node-content-ui
                    >
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Fixed and dynamic ports" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>These are port records; attach them to a node as shown in the demo's complete source.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Placement</th>
                            <th>Position</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Omitted <i>mode</i> or <i>mode: 'fixed'</i></td>
                            <td>Node-local world units; the point does not scale when the node resizes</td>
                        </tr>
                        <tr>
                            <td><i>mode: 'dynamic'</i></td>
                            <td>Normalized fractions of effective width and height: <i>(0, 0)</i> is top-left, <i>(1, 0.5)</i> is right-center</td>
                        </tr>
                        <tr>
                            <td>Measured point</td>
                            <td>An HTML marker's center converted to node-local coordinates; overrides either declared mode</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Node transforms place the local point in the scene, including rotation and parent transforms. A connector endpoint such as <i>&#123; kind: 'node', nodeId: 'source', portId: 'dynamic-out' &#125;</i> stays attached to that port. Omit
                <i>portId</i> to dock to the node body instead. Body docking uses the node's picking boundary; a custom symbol path does not supply arbitrary exact-outline docking. See Shapes.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortsFixedAndProportionalPositionsDoc {
    code1 = {
        typescript: `import type { DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';

type PortRecord = DiagramNodeRecord['ports'][number];

const fixed: PortRecord = {
    id: 'fixed-out',
    position: { x: 160, y: 45 },
    direction: 'output'
};
const proportional: PortRecord = {
    id: 'dynamic-out',
    mode: 'dynamic',
    position: { x: 1, y: 0.5 },
    direction: 'output'
};`
    };

    readonly store = signal(createStore());
    readonly feedback = signal('Ready.');

    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }

    grow(root: DiagramRoot): void {
        const result = root.session().edit({ kind: 'resize', scaleX: 1.5, scaleY: 1, anchor: 'nw' }, ['fixed', 'dynamic']);

        this.feedback.set(result.diagnostics[0]?.message ?? `Width change: ${result.status}. Fixed stays at local x=160; dynamic follows the right edge.`);
    }

    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.feedback.set('Original model, history and view restored.');
    }
}
