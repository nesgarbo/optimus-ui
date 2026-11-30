import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { DiagramCommandButton, DiagramModule, DiagramNodeContentUI, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'content-layout',
        pages: [{ id: 'page', name: 'Example' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            { id: 'card', type: 'rectangle', pageId: 'page', layerId: 'layer', bounds: { x: 0, y: 0, width: 210, height: 160 }, rotation: 0, ports: [], labels: [], data: { title: 'Rectangle' } },
            { id: 'clipped', type: 'diamond', pageId: 'page', layerId: 'layer', bounds: { x: 300, y: 0, width: 210, height: 160 }, rotation: 0, ports: [], labels: [], data: { title: 'Diamond clipping' } }
        ],
        connectors: []
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-content-sizing-centering-and-clipping-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, DiagramNodeContentUI, FormsModule, Select],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                <i>DiagramNodeContentUI</i> projects marked header, body and footer content. Its default <i>align="center"</i> centers the stack vertically; <i>align="start"</i> starts it at the top. Horizontal layout and wrapping come from your
                HTML/CSS. This does not change label alignment or the node's geometry.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Content layout controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full">
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="content-layout-align">Alignment</label
                                ><p-select
                                    class="w-44 max-w-full"
                                    inputId="content-layout-align"
                                    ariaLabel="Content alignment"
                                    [options]="alignOptions"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="align()"
                                    (ngModelChange)="align.set($event)"
                                    appendTo="body"
                                />
                            </div>
                            <button pButton class="demo-action" type="button" (click)="grow(root)">Grow width 25%</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit all</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Choose centered or start alignment. Both cards have fixed authored bounds; the diamond clips content at its shape. Grow changes bounds, while the alignment choice stays local.
                    </p>
                    <p-diagram-node-content-ui *pDiagramNodeDef="let node = node" [align]="align()"
                        ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong>
                        <p diagramNodeBody class="wrapping-copy m-0 wrap-anywhere text-sm leading-[1.4]">This ordinary HTML paragraph wraps to the space provided by the node.</p>
                        <small class="text-xs font-normal leading-[1.4]" diagramNodeFooter>Fixed bounds, clipped content</small></p-diagram-node-content-ui
                    >
                    <div class="px-4 pb-3 flex flex-wrap gap-2" role="group" aria-label="Canvas detail views">
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="view.frame('card')">Focus card</button
                        ><button pButton type="button" severity="secondary" [outlined]="true" (click)="view.frame('clipped')">Focus diamond</button>
                    </div>
                    <p-diagram-viewport [initialFrame]="{ targetId: 'card' }" #view="pDiagramViewport" class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Content layout canvas" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Compare the same content in a rectangle and diamond. Choose <strong>Start</strong> or <strong>Centered</strong> and observe the local layout. <strong>Grow width 25%</strong> saves a geometry edit; <strong>Undo</strong> restores the
                width while the alignment choice stays local.
            </p>
            <p>
                These examples author explicit world-unit bounds and wrap paragraphs inside them. Content is clipped to the node shape; putting a large form inside a small node does not automatically grow its saved bounds. Choose bounds that fit the
                intended UI. Measured intrinsic sizing, geometry invalidation, convergence and offscreen retention use a separate measurement contract. See Geometry and measurement and measured ports.
            </p>
            <p>
                Server rendering begins from authored bounds/estimated text metrics; browser measurement supplies later geometry. HTML content also needs a content adapter for detached scene export. Source-backed controls capture the selected
                viewport's rendered templates without a per-template export adapter. Read the Geometry and measurement and Export adapters for those integrations.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ContentSizingCenteringAndClippingDoc {
    readonly store = signal(createStore());

    readonly feedback = signal('Ready.');
    readonly align = signal<'center' | 'start'>('center');
    readonly alignOptions = [
        { label: 'Centered', value: 'center' },
        { label: 'Start', value: 'start' }
    ];
    grow(root: DiagramRoot): void {
        const result = root.session().edit({ kind: 'resize', scaleX: 1.25, scaleY: 1, anchor: 'nw' }, ['card', 'clipped']);

        this.feedback.set(result.diagnostics[0]?.message ?? `Resize: ${result.status}.`);
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.align.set('center');
        this.feedback.set('Original model, history and view restored.');
    }
}
