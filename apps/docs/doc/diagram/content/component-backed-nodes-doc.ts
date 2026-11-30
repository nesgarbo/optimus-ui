import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DIAGRAM_CONTEXT, DIAGRAM_NODE_CONTEXT, DiagramModule, DiagramNodeContentUI, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'content-counter-node',
    imports: [DiagramNodeContentUI, ButtonDirective],
    standalone: true,
    template: `<p-diagram-node-content-ui align="start"
        ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ context.node().data?.['title'] }}</strong>
        <p class="text-sm leading-[1.4]" diagramNodeBody>Saved count: {{ context.node().data?.['count'] }}</p>
        <button pButton type="button" size="small" diagramNodeFooter [disabled]="!canEdit()" (click)="increment()">Increase count</button></p-diagram-node-content-ui
    >`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'text-sm leading-[1.4]' }
})
class ContentCounterNode {
    readonly context = inject(DIAGRAM_NODE_CONTEXT);
    readonly diagram = inject(DIAGRAM_CONTEXT);
    canEdit(): boolean {
        this.diagram.interaction();

        return this.diagram.session().content.availability({ kind: 'data', ownerId: this.context.node().id, changes: { count: 0 } }).available;
    }
    increment(): void {
        const count = Number(this.context.node().data?.['count'] ?? 0);

        this.context.actions.setData({ count: count + 1 });
    }
}

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'component-content',
        pages: [{ id: 'page', name: 'Example' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            { id: 'first', type: 'counter', pageId: 'page', layerId: 'layer', bounds: { x: 0, y: 0, width: 220, height: 180 }, rotation: 0, ports: [], labels: [], data: { title: 'First counter', count: 0 } },
            { id: 'second', type: 'counter', pageId: 'page', layerId: 'layer', bounds: { x: 300, y: 0, width: 220, height: 180 }, rotation: 0, ports: [], labels: [], data: { title: 'Second counter', count: 10 } }
        ],
        connectors: []
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-content-component-backed-nodes-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, ButtonDirective, DiagramNodeContentUI],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Register a component with <i>[pDiagramNodeComponent]</i> and a required <i>nodeType</i>. The component receives <i>DIAGRAM_NODE_CONTEXT</i> through dependency injection. Its <i>node</i> and <i>geometry</i> properties are signals; its
                actions use the same content and editing gateways as template actions.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="current" pageId="page">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Component content controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full">
                            <button pButton class="demo-action" type="button" [attr.aria-pressed]="mounted()" [outlined]="!mounted()" (click)="mounted.set(!mounted())">
                                {{ mounted() ? 'Remove component renderer' : 'Restore component renderer' }}
                            </button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit all</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Each component receives its own node context. Increase either count, then Undo. Removing the component registration reveals the fallback template; saved counts stay intact.</p>
                    @if (mounted()) {
                        <ng-container [pDiagramNodeComponent]="counter" nodeType="counter" />
                    }
                    <p-diagram-node-content-ui *pDiagramNodeDef="'counter'; let node = node"
                        ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong
                        ><span class="text-sm leading-[1.4]" diagramNodeBody>Template fallback: {{ node.data?.['count'] }}</span></p-diagram-node-content-ui
                    >
                    <div class="px-4 pb-3 flex flex-wrap gap-2" role="group" aria-label="Canvas detail views">
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="view.frame('first')">First counter</button
                        ><button pButton type="button" severity="secondary" [outlined]="true" (click)="view.frame('second')">Second counter</button>
                    </div>
                    <p-diagram-viewport [initialFrame]="{ targetId: 'first' }" #view="pDiagramViewport" class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Component content canvas" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Increase either counter, then choose <strong>Undo</strong>. Each component instance reads its own node ID and saved count. <strong>Remove component renderer</strong> shows the template fallback with those counts intact. Restore the
                component to continue editing. The complete source defines the counter component in the same file.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Register the component on <i>ng-container</i> with the ordinary <i>[pDiagramNodeComponent]</i> attribute; it is not a structural directive. The component class must be registered in the application; its constructor, HTML and local
                signals are not part of the persistent model. Save values that must survive remounts through the node actions. Dispose subscriptions and resources owned by the component when Angular destroys it.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ContentComponentBackedNodesDoc {
    code1 = {
        html: `<ng-container [pDiagramNodeComponent]="counterComponent" nodeType="counter" />`
    };

    readonly store = signal(createStore());

    readonly feedback = signal('Ready.');
    readonly counter = ContentCounterNode;
    readonly mounted = signal(true);
    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.mounted.set(true);
        this.feedback.set('Original model, history and view restored.');
    }
}
