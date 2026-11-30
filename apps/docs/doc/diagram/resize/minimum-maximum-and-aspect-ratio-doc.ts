import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, DiagramNodeContentUI, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramEditConstraints, DiagramEditingOptions, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function initialModel(): DiagramModel {
    return {
        schemaVersion: 1,
        id: 'node-resize-constraints-demo',
        pages: [{ id: 'page', name: 'Resize' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Nodes' }],
        nodes: [
            {
                id: 'resizable',
                type: 'task',
                pageId: 'page',
                layerId: 'layer',
                bounds: { x: 0, y: 0, width: 180, height: 100 },
                rotation: 0,
                ports: [{ id: 'resize-out', mode: 'dynamic', position: { x: 1, y: 0.5 } }],
                labels: [],
                data: { title: 'Resize me' }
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
    selector: 'diagram-resize-minimum-maximum-and-aspect-ratio-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, DiagramNodeContentUI, FormsModule, ButtonDirective, InputNumber],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Use <i>editingOptions.constraints</i>, keyed by node ID, to restrict a node. This example allows width 120–300 and height 60–180, and preserves its initial 1.8:1 aspect ratio. Enter width <b>310</b> to try an out-of-range resize: the
                model stays at its last accepted size and feedback explains the rejection.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" [editingOptions]="editingOptions" (commit)="revision.set($event.revision)">
                    <div class="controls p-4 m-0 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Resize controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full">
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="node-resize-constraints-demo-width">Width</label
                                ><p-inputnumber [ngModel]="width()" (ngModelChange)="width.set($event)" [useGrouping]="false" inputId="node-resize-constraints-demo-width" [inputStyle]="{ width: '7rem' }" />
                            </div>
                            <button pButton class="demo-action" type="button" (click)="applySize(root)">Apply size</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Width 120–300; height 60–180. The initial 1.8:1 aspect ratio is preserved. Try width 310 to see rejection.</p>

                    <p-diagram-node-content-ui class="text-center" *pDiagramNodeDef="'task'; let node = node">
                        <strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong>
                    </p-diagram-node-content-ui>

                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Constrained node resize" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ sizeText() }} · {{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Limits are checked after aspect preservation. They <b>reject</b>, rather than clamp, out-of-range geometry. Constraint values must be positive and finite. A per-node <i>resize: false</i>, a lock or whole-editor <i>readOnly</i> can
                also make the operation unavailable. These are editing policies; host transactions remain application-owned.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ResizeMinimumMaximumAndAspectRatioDoc {
    readonly store = signal(createStore());
    readonly width = signal<number | null>(180);
    readonly revision = signal(0);
    readonly feedback = signal('Ready to resize.');
    readonly editingOptions: DiagramEditingOptions = {
        constraints: new Map<string, DiagramEditConstraints>([
            ['target', { resize: false }],
            ['resizable', { minWidth: 120, minHeight: 60, maxWidth: 300, maxHeight: 180, aspectRatio: true }]
        ])
    };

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
        const width = this.width();

        if (width === null || !Number.isFinite(width) || width <= 0) {
            this.feedback.set('Enter positive, finite dimensions.');

            return;
        }

        const node = this.store()
            .getSnapshot()
            .nodes.find((node) => node.id === 'resizable')!;

        root.session().select(['resizable']);
        const result = root.session().edit({ kind: 'resize', scaleX: width / node.bounds.width, scaleY: width / node.bounds.width, anchor: 'nw' });

        this.feedback.set(result.diagnostics[0]?.message ?? `Last numeric resize: ${result.status}.`);
    }

    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.width.set(180);
        this.revision.set(0);
        this.feedback.set('Reset to the original model.');
    }

    code = {
        typescript: `const editingOptions: DiagramEditingOptions = {
    constraints: new Map([
        [
            'resizable',
            {
                minWidth: 120,
                minHeight: 60,
                maxWidth: 300,
                maxHeight: 180,
                aspectRatio: true
            }
        ]
    ])
};`
    };
}
