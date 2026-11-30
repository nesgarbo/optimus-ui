import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramModule, type DiagramRoot } from '@openng/optimus-ui/diagram';
import { Select } from '@openng/optimus-ui/select';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'example',
        pages: [{ id: 'page', name: 'Requests' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [{ id: 'existing-shape', type: 'rectangle', pageId: 'page', layerId: 'layer', bounds: { x: 60, y: 70, width: 120, height: 80 }, rotation: 0, ports: [], labels: [], data: { title: 'Existing shape' } }],
        connectors: []
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-drawing-shapes-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Select, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Choose Rectangle, Ellipse or Diamond and press <b>Draw on canvas</b>, then drag on empty canvas and release. Press Escape before the release to discard the preview. <b>Insert 120 × 80 shape</b> is the keyboard and control alternative:
                it gives explicit bounds to the same drawing editor. World and local coordinates coincide here because the example has no owner.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision)">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Shape drawing controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Shape drawing actions">
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="drawing-shape">Shape to draw</label>
                                <p-select class="w-44 max-w-full" inputId="drawing-shape" [options]="shapes" optionLabel="label" optionValue="value" [ngModel]="shape()" (ngModelChange)="shape.set($event)" appendTo="body" />
                            </div>
                            <button pButton class="demo-action" type="button" (click)="startDrawing(root)">Draw on canvas</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="select">Select tool</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="insert(root)">Insert 120 × 80 shape</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Choose a shape, start drawing, then drag empty canvas to size it. Release commits one shape; Escape cancels the preview. Insert supplies explicit bounds without dragging.</p>
                    <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Shape drawing canvas" [autoFit]="true"></p-diagram-viewport>
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ drawingText(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Drawing stays the active tool, so you can create several shapes in a row. Choosing Select or Pan, or calling <i>setDrawingTool(null)</i>, leaves drawing mode. Changing the shape field in this example applies the next time you press
                Draw; it never mutates a preview that is already running.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The base root and viewport need no drawing module. Rectangle, ellipse and diamond are primitives. Any other type uses a registered node template, with the usual fallback when none exists. A type name alone does not register artwork or
                the semantics of a notation.
            </p>
        </app-docsectiontext>
    `
})
export class DrawingShapesDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    readonly shape = signal('rectangle');
    readonly shapes = [
        { label: 'Rectangle', value: 'rectangle' },
        { label: 'Ellipse', value: 'ellipse' },
        { label: 'Diamond', value: 'diamond' }
    ];
    readonly feedback = signal('Choose a shape, then Draw on canvas.');
    startDrawing(root: DiagramRoot): void {
        root.session().setDrawingTool({ type: this.shape(), layerId: 'layer', data: { title: 'Drawn ' + this.shape() } });
        this.feedback.set('Drag on empty canvas. Escape cancels.');
    }
    insert(root: DiagramRoot): void {
        const result = root.session().drawing.execute({ type: this.shape(), layerId: 'layer', data: { title: 'Inserted ' + this.shape() } }, { x: 210, y: 130, width: 120, height: 80 });

        this.feedback.set(result.diagnostics[0]?.message ?? 'Insert ' + result.status + '.');
    }
    drawingText(root: DiagramRoot): string {
        root.interaction();
        this.snapshot();
        const drawing = root.session().drawing.getSnapshot();

        return this.snapshot().nodes.length + ' saved shapes · tool ' + root.interaction().activeTool + ' · drawing ' + drawing.status + (drawing.reason ? ': ' + drawing.reason : '') + ' · ' + this.feedback();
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
        this.shape.set('rectangle');
        this.feedback.set('Choose a shape, then Draw on canvas.');
    }

    code = {
        typescript: `root.session().setDrawingTool({
    type: 'ellipse',
    layerId: 'layer',
    data: { title: 'Request' }
});`
    };
}
