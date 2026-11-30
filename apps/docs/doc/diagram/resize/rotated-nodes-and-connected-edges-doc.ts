import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, DiagramNodeContentUI, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramEditingOptions, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function initialModel(): DiagramModel {
    return {
        schemaVersion: 1,
        id: 'node-resize-rotated-demo',
        pages: [{ id: 'page', name: 'Resize' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Nodes' }],
        nodes: [
            {
                id: 'resizable',
                type: 'task',
                pageId: 'page',
                layerId: 'layer',
                bounds: { x: 0, y: 0, width: 180, height: 100 },
                rotation: 25,
                ports: [{ id: 'resize-out', mode: 'dynamic', position: { x: 1, y: 0.5 } }],
                labels: [],
                data: { title: 'Rotated task' }
            },
            { id: 'target', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 380, y: 60, width: 140, height: 80 }, rotation: 0, ports: [], labels: [], data: { title: 'Next step' } }
        ],
        connectors: [{ id: 'resize-edge', type: 'straight', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'resizable', portId: 'resize-out' }, target: { kind: 'node', nodeId: 'target' }, waypoints: [], labels: [] }]
    };
}

function createStore() {
    const result = createDiagramStore(initialModel());

    if (result.ok === false) throw new Error('Invalid resize model.');

    return result.value;
}

@Component({
    selector: 'diagram-resize-rotated-nodes-and-connected-edges-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, DiagramNodeContentUI, FormsModule, ButtonDirective, InputNumber],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                The next node begins at 25 degrees. Drag a corner or apply numeric dimensions, then Undo. Watch its rotated border, clipped content and outgoing connector. The rotation stays unchanged; its dynamic port and attached edge follow the
                new geometry. No separate rotation command is needed for this example.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" [editingOptions]="editingOptions" (commit)="revision.set($event.revision)">
                    <div class="controls p-4 m-0 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Resize controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full">
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="node-resize-rotated-demo-width">Width</label
                                ><p-inputnumber [ngModel]="width()" (ngModelChange)="width.set($event)" [useGrouping]="false" inputId="node-resize-rotated-demo-width" [inputStyle]="{ width: '7rem' }" />
                            </div>
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="node-resize-rotated-demo-height">Height</label
                                ><p-inputnumber [ngModel]="height()" (ngModelChange)="height.set($event)" [useGrouping]="false" inputId="node-resize-rotated-demo-height" [inputStyle]="{ width: '7rem' }" />
                            </div>
                            <button pButton class="demo-action" type="button" (click)="applySize(root)">Apply size</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Select the rotated task and drag a corner. Its opposite corner stays fixed; the border, clipped content and attached connector follow.</p>

                    <p-diagram-node-content-ui class="text-center" *pDiagramNodeDef="'task'; let node = node">
                        <strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong
                        ><span class="text-sm leading-[1.4]" diagramNodeBody>Content stays inside the rotated border when the node becomes smaller.</span>
                    </p-diagram-node-content-ui>

                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Rotated node resize" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ sizeText() }} · {{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Resize axes are local to the rotated node. The corner opposite a dragged handle stays fixed in world space. Numeric resizing here uses the northwest anchor; other anchors include <i>n</i>, <i>ne</i>, <i>e</i>, <i>se</i>, <i>s</i>,
                <i>sw</i>, <i>w</i> and <i>center</i>. A parent resize does not automatically scale children. Intrinsic measured nodes and layout-owned lanes can reject ordinary resize; use their owning APIs.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ResizeRotatedNodesAndConnectedEdgesDoc {
    readonly store = signal(createStore());
    readonly width = signal<number | null>(180);
    readonly height = signal<number | null>(100);
    readonly revision = signal(0);
    readonly feedback = signal('Ready to resize.');
    readonly editingOptions: DiagramEditingOptions = { constraints: new Map([['target', { resize: false }]]) };

    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }

    sizeText(): string {
        this.revision();
        const node = this.store()
            .getSnapshot()
            .nodes.find((node) => node.id === 'resizable')!;

        return `${node.bounds.width.toFixed(0)} × ${node.bounds.height.toFixed(0)} world units`;
    }

    applySize(root: DiagramRoot): void {
        const width = this.width(),
            height = this.height();

        if (width === null || height === null || !Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
            this.feedback.set('Enter positive, finite dimensions.');

            return;
        }

        const node = this.store()
            .getSnapshot()
            .nodes.find((node) => node.id === 'resizable')!;

        root.session().select(['resizable']);
        const result = root.session().edit({ kind: 'resize', scaleX: width / node.bounds.width, scaleY: height / node.bounds.height, anchor: 'nw' });

        this.feedback.set(result.diagnostics[0]?.message ?? `Last numeric resize: ${result.status}.`);
    }

    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.width.set(180);
        this.height.set(100);
        this.revision.set(0);
        this.feedback.set('Reset to the original model.');
    }
}
