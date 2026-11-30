import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'basic-labels',
        pages: [{ id: 'page', name: 'Example' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            {
                id: 'single',
                type: 'task',
                pageId: 'page',
                layerId: 'layer',
                bounds: { x: 0, y: 0, width: 190, height: 110 },
                rotation: 0,
                ports: [],
                labels: [{ id: 'single-name', text: 'Review', position: { x: 0, y: 0 }, layout: 'centered-inside' }],
                data: { title: 'One label' }
            },
            {
                id: 'multiple',
                type: 'task',
                pageId: 'page',
                layerId: 'layer',
                bounds: { x: 300, y: 0, width: 190, height: 110 },
                rotation: 0,
                ports: [],
                labels: [
                    { id: 'multiple-name', text: 'Approval', position: { x: 0, y: 0 }, layout: 'centered-inside' },
                    { id: 'multiple-state', text: 'Waiting', position: { x: 95, y: 130 }, align: 'center', verticalAlign: 'top' },
                    { id: 'multiple-count', text: '3 reviewers', position: { x: 95, y: -14 }, align: 'center' }
                ],
                data: { title: 'Several labels' }
            }
        ],
        connectors: []
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-labels-basic-and-multiple-labels-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Put labels in the owner's <i>labels</i> array. Use stable label IDs. The <i>position</i> is an anchor in the owner's local coordinate system; a node's rotation and parent transforms place that local point in the scene.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="current" pageId="page">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Basic labels controls">
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">The first node has one centered label. The second has a centered name and two external annotations. Labels belong to the model; data.title is separate HTML-content data.</p>

                    <ng-container *pDiagramNodeDef="'task'"></ng-container>
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] [&_.p-diagram-label-text]:leading-[1.2] max-[600px]:min-h-[420px]!" label="Basic labels canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                The examples register an empty content template for native-label-only node types. This suppresses the node renderer's separate fallback text (<i>data.title</i> or node ID) while preserving accessible node titles and the labels
                rendered by the viewport. The HTML comparison node keeps its own content template.
            </p>
            <p>The first node has one centered title. The second has a centered title and two outside annotations. Outside labels contribute to the scene's visual bounds; they do not enlarge the node body or change its connector docking boundary.</p>
            <p>
                Attach this record to a node's <i>labels</i> array. <i>DiagramLabelRecord</i> is the portable record type; <i>DiagramLabel</i> is the Angular rendering component. With <i>layout: 'centered-inside'</i>, projection centers the label in
                the node and clips its displayed text to the shape instead of using the authored <i>position</i> as its anchor.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class LabelsBasicAndMultipleLabelsDoc {
    readonly store = signal(createStore());

    readonly feedback = signal('Ready.');
    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.feedback.set('Original model, history and view restored.');
    }
}
