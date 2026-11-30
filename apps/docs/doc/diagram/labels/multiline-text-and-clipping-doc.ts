import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, DiagramNodeContentUI, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'multiline-labels',
        pages: [{ id: 'page', name: 'Example' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            {
                id: 'clipped',
                type: 'diamond',
                pageId: 'page',
                layerId: 'layer',
                bounds: { x: 0, y: 0, width: 200, height: 130 },
                rotation: 0,
                ports: [],
                labels: [{ id: 'long-label', text: 'First line\nA deliberately long second line', position: { x: 0, y: 0 }, layout: 'centered-inside' }],
                data: { title: 'Review request' }
            },
            {
                id: 'html',
                type: 'task',
                pageId: 'page',
                layerId: 'layer',
                bounds: { x: 320, y: 0, width: 200, height: 130 },
                rotation: 0,
                ports: [],
                labels: [],
                data: { title: 'HTML wrapping', text: 'This paragraph wraps at spaces to fit the available content width.' }
            }
        ],
        connectors: []
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-labels-multiline-text-and-clipping-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, DiagramNodeContentUI],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Labels preserve newlines and spaces. They do not automatically wrap long lines to the node width. A centered-inside label clips at the node shape while outside labels can extend beyond it. The inline editor exposes the text for
                editing.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Multiline labels controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full"><button pButton class="demo-action" type="button" (click)="grow(root)">Grow label node 25%</button></div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Native label newlines are preserved; a long line does not auto-wrap and is clipped by the centered-inside diamond. The HTML paragraph on the right wraps normally.</p>
                    <p-diagram-node-content-ui *pDiagramNodeDef="'task'; let node = node"
                        ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong>
                        <p diagramNodeBody class="wrapping-copy m-0 wrap-anywhere text-sm leading-[1.4]">{{ node.data?.['text'] }}</p></p-diagram-node-content-ui
                    >
                    <ng-container *pDiagramNodeDef="'diamond'"></ng-container>
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Multiline labels canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Compare the diamond's preformatted multiline label with the right node's wrapping HTML paragraph. <strong>Grow label node 25%</strong> changes the diamond's bounds and reveals more of its clipped text; it does not rewrite or wrap the
                label. <strong>Undo</strong> restores the bounds.
            </p>
            <p>
                Use Content for a wrapping paragraph, form or component. Use labels when saved text needs scene identity, path placement and label editing. Neither choice turns arbitrary HTML into exportable scene text; see the Geometry and
                measurement.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class LabelsMultilineTextAndClippingDoc {
    readonly store = signal(createStore());

    readonly feedback = signal('Ready.');
    grow(root: DiagramRoot): void {
        const result = root.session().edit({ kind: 'resize', scaleX: 1.25, scaleY: 1.25, anchor: 'center' }, ['clipped']);

        this.feedback.set(result.diagnostics[0]?.message ?? `Resize: ${result.status}.`);
    }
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
