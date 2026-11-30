import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, DiagramNodeContentUI, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'node-move',
        pages: [{ id: 'page', name: 'Example' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            { id: 'first', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 0, y: 0, width: 150, height: 80 }, rotation: 0, ports: [], labels: [], data: { title: 'Review request' } },
            { id: 'second', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 310, y: 110, width: 150, height: 80 }, rotation: 0, ports: [], labels: [], data: { title: 'Approve request' } }
        ],
        connectors: [{ id: 'link', type: 'straight', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'first' }, target: { kind: 'node', nodeId: 'second' }, waypoints: [], labels: [] }]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-drag-and-drop-move-one-or-several-nodes-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, DiagramNodeContentUI, ButtonDirective, FormsModule, InputNumber],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Select the first card or both cards, then drag a selected card. Release the selection modifier before dragging. Numeric X and Y values provide an application control for the same public editing gateway.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision)">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Move selected nodes controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Move selected nodes">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().select(['first'])">Select first card</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().select(['first', 'second'])">Select both cards</button>
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="node-move-x">Move X</label
                                ><p-inputnumber class="max-w-full" inputId="node-move-x" [ngModel]="dx()" (ngModelChange)="dx.set($event)" [useGrouping]="false" [inputStyle]="{ width: '7rem' }" />
                            </div>
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="node-move-y">Move Y</label
                                ><p-inputnumber class="max-w-full" inputId="node-move-y" [ngModel]="dy()" (ngModelChange)="dy.set($event)" [useGrouping]="false" [inputStyle]="{ width: '7rem' }" />
                            </div>
                            <button pButton class="demo-action" type="button" (click)="move(root)">Move selection</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Select one or both cards, then drag a selected card with no modifier held. Numeric movement uses world units and the current selection.</p>
                    <p-diagram-node-content-ui class="text-center" *pDiagramNodeDef="let node = node"
                        ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong></p-diagram-node-content-ui
                    >
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Move selected nodes canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ savedText() }} · {{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The default target is the current selection; pass an explicit ID list as the second argument when an application action has its own target. An explicit list does not itself select those records. Movement is a relative delta in world
                units. X increases to the right and Y downward. Both values must be finite. Numeric zero movement can be a no-op; it does not need a new Undo entry.
            </p>
            <p>
                The editor normalizes selected node roots. If a parent and its child are selected, the child travels with the parent rather than receiving the delta twice. Selected connectors are excluded from node transforms. Attached or
                layout-owned geometry may reject independent movement and require its owner's API.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Action</th>
                            <th>Default behavior</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Drag an unselected node</td>
                            <td>Select it, then move after the pointer threshold</td>
                        </tr>
                        <tr>
                            <td>Drag a selected node</td>
                            <td>Move the selected node roots together</td>
                        </tr>
                        <tr>
                            <td>Shift, Command or Ctrl-click</td>
                            <td>Toggle selection; release the modifier before moving</td>
                        </tr>
                        <tr>
                            <td>Alt+Arrow / Alt+Shift+Arrow</td>
                            <td>Move selected nodes by 1 / 10 world units from the canvas</td>
                        </tr>
                        <tr>
                            <td>Plain arrow keys</td>
                            <td>Navigate keyboard focus</td>
                        </tr>
                        <tr>
                            <td>Undo / Command or Ctrl+Z</td>
                            <td>Replay a committed move if current policy permits</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The pointer threshold is 4 viewport CSS pixels. The world delta accounts for viewport zoom and each node's parent transform. A completed move changes authored geometry; selection and viewport navigation do not become model history.</p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DragAndDropMoveOneOrSeveralNodesDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('Ready.');
    savedText(): string {
        this.revision();

        return this.store()
            .getSnapshot()
            .nodes.filter((node) => node.type !== 'container')
            .map((node) => `${node.data?.['title']}: (${node.bounds.x.toFixed(0)}, ${node.bounds.y.toFixed(0)})`)
            .join('; ');
    }
    readonly dx = signal<number | null>(40);
    readonly dy = signal<number | null>(0);
    move(root: DiagramRoot): void {
        const x = this.dx(),
            y = this.dy();

        if (x === null || y === null || !Number.isFinite(x) || !Number.isFinite(y)) {
            this.feedback.set('Enter finite X and Y movement.');

            return;
        }

        const result = root.session().edit({ kind: 'move', delta: { x, y } });

        this.feedback.set(`Last move (${x}, ${y}): ${result.diagnostics[0]?.message ?? result.status}`);
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.dx.set(40);
        this.dy.set(0);
        this.revision.set(0);
        this.feedback.set('Original model, history and view restored.');
    }

    code = {
        typescript: `root.session().select(['first', 'second']);
const result = root.session().edit({ kind: 'move', delta: { x: 40, y: 0 } });`
    };
}
