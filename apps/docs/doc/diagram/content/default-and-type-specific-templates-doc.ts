import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, DiagramNodeContentUI, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'content-templates',
        pages: [{ id: 'page', name: 'Example' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            { id: 'default', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 0, y: 0, width: 220, height: 140 }, rotation: 0, ports: [], labels: [], data: { title: 'Default template' } },
            { id: 'review', type: 'review', pageId: 'page', layerId: 'layer', bounds: { x: 300, y: 0, width: 220, height: 140 }, rotation: 0, ports: [], labels: [], data: { title: 'Special review', status: 'Awaiting approval' } }
        ],
        connectors: []
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-content-default-and-type-specific-templates-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, DiagramNodeContentUI],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Put <i>*pDiagramNodeDef</i> on your content element or component. Without a type value it is the default renderer. Supply a node type to render only that type. Use <i>ng-container</i> for multiple siblings, text or Angular
                control-flow blocks.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="current" pageId="page">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Content templates controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full">
                            <button pButton class="demo-action" type="button" [attr.aria-pressed]="specific()" [outlined]="!specific()" (click)="specific.set(!specific())">{{ specific() ? 'Use fallback' : 'Use review template' }}</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">The left node uses the default template. Toggle the review template to compare type-specific header/body/footer content with its fallback.</p>
                    <p-diagram-node-content-ui *pDiagramNodeDef="let node = node"
                        ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong
                        ><span class="text-sm leading-[1.4]" diagramNodeBody>Default content for {{ node.type }}</span></p-diagram-node-content-ui
                    >
                    @if (specific()) {
                        <p-diagram-node-content-ui *pDiagramNodeDef="'review'; let node = node" align="start"
                            ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong>
                            <p class="text-sm leading-[1.4]" diagramNodeBody>Check the request and its supporting notes.</p>
                            <small class="text-xs font-normal leading-[1.4]" diagramNodeFooter>{{ node.data?.['status'] }}</small></p-diagram-node-content-ui
                        >
                    }
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Content templates canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Choose <strong>Use fallback</strong>. The review node now uses the default template. Restoring the registration brings back its heading, body and status footer. The saved model stays the same; a renderer choice creates no Undo entry.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Import <i>DiagramModule</i> and <i>DiagramNodeContentUI</i> from <i>&#64;openng/optimus-ui/diagram</i>. The full example includes its store, model, imports and resource cleanup.</p>
            <p>
                The template context exposes readonly <i>node</i>, derived <i>geometry</i> and supported <i>actions</i>. Named <i>let node = node</i> bindings read those properties directly; <i>let context = context</i> and <i>let context</i> expose
                the same property envelope. These are template values, not signals. Never mutate <i>node</i> or its data in place.
            </p>
            <p>
                A matching component registration takes precedence over a matching template. Without one, a type-specific template takes precedence over the default template. The latest registration wins within a matching kind. Registrations belong
                to their Diagram root and disappear when their directives are destroyed. Removing a renderer leaves the node record available to the remaining renderer chain.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ContentDefaultAndTypeSpecificTemplatesDoc {
    code1 = {
        html: `<p-diagram-node-content-ui *pDiagramNodeDef="let node = node; let actions = actions">
    <strong diagramNodeHeader>{{ node.data?.['title'] }}</strong>
    <p diagramNodeBody>Default content for this node.</p>
</p-diagram-node-content-ui>

<p-diagram-node-content-ui *pDiagramNodeDef="'review'; let context = context" align="start">
    <strong diagramNodeHeader>{{ context.node.data?.['title'] }}</strong>
    <p diagramNodeBody>Review-specific content.</p>
    <small diagramNodeFooter>Waiting for review</small>
</p-diagram-node-content-ui>`
    };

    readonly store = signal(createStore());

    readonly feedback = signal('Ready.');
    readonly specific = signal(true);
    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.specific.set(true);
        this.feedback.set('Original model, history and view restored.');
    }
}
