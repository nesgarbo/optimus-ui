import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { DIAGRAM_NODE_CONTEXT, DiagramCommandButton, DiagramModule, DiagramNodeComponentDef, DiagramNodeContentUI, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'review-card-content',
    imports: [DiagramNodeContentUI, DiagramModule, InputText],
    standalone: true,
    template: `<p-diagram-node-content-ui align="start"
        ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ context.node().data?.['title'] }}</strong
        ><label class="grid gap-1 text-sm leading-[1.4]" diagramNodeBody>Saved title<input class="w-full min-w-0" pInputText pDiagramField="title" aria-label="Component task title" /></label
        ><small class="text-xs font-normal leading-[1.4]" diagramNodeFooter>Enter applies · Escape cancels</small></p-diagram-node-content-ui
    >`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'p-3 block w-[220px] box-border text-sm leading-[1.4]' }
})
class ReviewCardContent {
    readonly context = inject(DIAGRAM_NODE_CONTEXT);
}

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'node-content-slots-demo-document',
        pages: [{ id: 'page', name: 'Request review' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Workflow' }],
        nodes: [
            { id: 'request', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 45, y: 90, width: 220, height: 150 }, rotation: 0, ports: [], labels: [], data: { title: 'Review request', detail: 'Confirm scope' } },
            { id: 'decision', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 340, y: 90, width: 220, height: 150 }, rotation: 0, ports: [], labels: [], data: { title: 'Approve request', detail: 'Share the outcome' } }
        ],
        connectors: [
            { id: 'review-flow', type: 'polyline', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'request' }, target: { kind: 'node', nodeId: 'decision' }, waypoints: [], labels: [], targetDecorator: { kind: 'arrow', size: 10 } }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid node-content-slots-demo-document fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-node-ui-and-native-fields-switch-a-template-and-a-registered-component-doc',
    imports: [AppCode, AppDocSectionText, DiagramDemoControlRow, DiagramModule, DiagramCommandButton, ButtonDirective, DiagramNodeContentUI, DiagramNodeComponentDef, InputText, FormsModule, Select],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Edit Saved title, then Enter to apply or Escape to cancel. Switch Renderer and Undo: the saved value belongs to the model, while registration belongs to the root and the mounted view.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Node content registration controls">
                        <diagram-demo-control-row class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Node content registration choices">
                            <label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="nodecontentslots-control-1"
                                ><span id="nodecontentslots-control-1-label">Renderer</span
                                ><p-select
                                    ariaLabelledBy="nodecontentslots-control-1-label"
                                    inputId="nodecontentslots-control-1"
                                    class="w-44 max-w-full"
                                    ariaLabel="Node renderer"
                                    [options]="renderers"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="renderer()"
                                    (ngModelChange)="renderer.set($event)"
                                    appendTo="body"
                            /></label>
                        </diagram-demo-control-row>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit all</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    @if (renderer() === 'template') {
                        <p-diagram-node-content-ui style="width: 220px" *pDiagramNodeDef="'task'; let node = node" class="template-card p-3!" align="start"
                            ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong
                            ><label class="grid gap-1 text-sm leading-[1.4]" diagramNodeBody>Saved title<input class="w-full min-w-0" pInputText pDiagramField="title" aria-label="Template task title" /></label
                            ><small class="text-xs font-normal leading-[1.4]" diagramNodeFooter>Enter applies · Escape cancels</small></p-diagram-node-content-ui
                        >
                    } @else {
                        <ng-container nodeType="task" [pDiagramNodeComponent]="cardType" />
                    }
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Switch between a typed template and a registered component. Both edit the same saved title through pDiagramField. Focus the field, type, then Enter to apply or Escape to cancel. Undo restores the prior saved title.
                    </p>
                    <div class="px-4 pb-3 flex flex-wrap gap-2" role="group" aria-label="Canvas detail views">
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="view.frame('request')">Review request</button
                        ><button pButton type="button" severity="secondary" [outlined]="true" (click)="view.frame('decision')">Approve request</button>
                    </div>
                    <p-diagram-viewport [initialFrame]="{ targetId: 'request' }" #view="pDiagramViewport" class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Node content slots canvas" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>*pDiagramNodeDef="'task'; let node = node"</i> registers a type-specific template on your content element or component. Omitting the type registers a fallback. The context exposes <i>node</i>, <i>geometry</i>, <i>actions</i>,
                <i>$implicit</i> and <i>context</i>; the two latter values contain the same slot props. <i>node</i> is the saved record; <i>geometry</i> is its projected scene node.
            </p>
            <p>
                <i>[pDiagramNodeComponent]="ComponentType" nodeType="task"</i> on <i>ng-container</i> registers a component. This is an ordinary attribute, not a structural directive. It injects <i>DIAGRAM_NODE_CONTEXT</i>, with live
                <i>node()</i> and <i>geometry()</i> signals and the same actions. A matching component takes precedence over a template; a type-specific template precedes the fallback template. Within each registration kind the latest matching
                declaration wins. Removing a declaration unregisters it; an independent root has its own registrations.
            </p>
            <p>
                Registration replaces the default content, including generated pool/lane headers. It does not replace the runtime shape or create a special header slot. Lay out your content within the intended bounds. Do not use an unrestricted
                fallback card template for notation/pool types whose own content you need.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class NodeUiAndNativeFieldsSwitchATemplateAndARegisteredComponentDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('');
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    summary(root: DiagramRoot): string {
        const state = root.interaction();

        return state.selectedIds.length + ' selected · ' + (this.feedback() || 'Changes use the shared model and history.');
    }
    readonly renderer = signal('template');
    readonly renderers = [
        { label: 'Typed template', value: 'template' },
        { label: 'Registered component', value: 'component' }
    ];
    readonly cardType = ReviewCardContent;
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
        this.feedback.set('');
        this.renderer.set('template');
    }
}
