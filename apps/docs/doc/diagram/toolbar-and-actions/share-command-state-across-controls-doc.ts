import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramCommandGroupUI, DiagramContextActionsUI, DiagramModule, type DiagramRoot, DiagramSelectionActionsUI, DiagramToolbarUI, DiagramViewControlsUI, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramAidOptions, DiagramDrawingSpec, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'toolbar-actions-demo-document',
        pages: [{ id: 'page', name: 'Request review' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Workflow' }],
        nodes: [
            { id: 'request', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 45, y: 90, width: 170, height: 96 }, rotation: 0, ports: [], labels: [], data: { title: 'Review request', detail: 'Confirm scope' } },
            { id: 'decision', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 340, y: 90, width: 170, height: 96 }, rotation: 0, ports: [], labels: [], data: { title: 'Approve request', detail: 'Share the outcome' } }
        ],
        connectors: [
            { id: 'review-flow', type: 'polyline', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'request' }, target: { kind: 'node', nodeId: 'decision' }, waypoints: [], labels: [], targetDecorator: { kind: 'arrow', size: 10 } }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid toolbar-actions-demo-document fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-toolbar-and-actions-share-command-state-across-controls-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, DiagramToolbarUI, DiagramCommandGroupUI, DiagramSelectionActionsUI, DiagramContextActionsUI, DiagramViewControlsUI],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Select Request and compare Duplicate in the toolbar, selected-node handle and context menu. Enable Read only: editing actions become unavailable while view commands remain useful. New link chooses the path for future connections.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')" [editingOptions]="editingOptions()" [aidOptions]="aids()">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Shared command surfaces controls">
                        <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Shared command surfaces choices">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().select(['request'])">Select request</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [attr.aria-pressed]="readOnly()" (click)="readOnly.set(!readOnly())">{{ readOnly() ? 'Enable editing' : 'Read only' }}</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <ng-container *pDiagramNodeDef="'task'; let node = node">
                        @if (!node.labels.length) {
                            <strong class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                        }
                    </ng-container>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Select a task. The toolbar, compact command row, selected-node action and context menu share command availability. Right-click the canvas, or use the keyboard Context Menu key. Read only disables saved edits while view actions
                        remain.
                    </p>
                    <div class="bare-tools px-4 pt-0 pb-4">
                        <p-diagram-toolbar-ui title="Review actions" [drawingOptions]="drawingOptions" /><p-diagram-view-controls-ui [aidOptions]="aids()" (aidOptionsChange)="aids.set($event)" /><p-diagram-command-group-ui
                            label="Arrange selected task"
                            [commandIds]="commands"
                        />
                    </div>
                    <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Toolbar and actions canvas" [autoFit]="true"
                        ><p-diagram-selection-actions-ui [commandIds]="selectionCommands" /><p-diagram-context-actions-ui [commandIds]="menuCommands"
                    /></p-diagram-viewport>
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>DiagramToolbarUI</i> consumes the surrounding root. Its <i>title</i> defaults to Workflow editor; <i>drawingOptions</i> defaults to an empty array. Each drawing option is <i>&#123; label, spec: DiagramDrawingSpec &#125;</i>. Supply
                unique spec types for the choices; the part resolves its active drawing choice by type. Draw uses the current runtime preview/commit flow, not an application-created rectangle transaction.
            </p>
            <p>
                Projected toolbar content appends to its own controls. To replace the toolbar, use a section with <i>diagramEditorToolbar</i> and your chosen command buttons/groups. <i>DiagramCommandButton</i> on a native button reads the root
                command's label, reason and availability through its <i>context()</i> and executes the same gateway.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ToolbarAndActionsShareCommandStateAcrossControlsDoc {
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
    readonly readOnly = signal(false);
    readonly editingOptions = computed(() => ({ readOnly: this.readOnly() }));
    readonly aids = signal<DiagramAidOptions>({});
    readonly drawingOptions: { label: string; spec: DiagramDrawingSpec }[] = [{ label: 'Review task', spec: { type: 'task', layerId: 'layer', data: { title: 'Review task' } } }];
    readonly commands = ['front', 'back'];
    readonly selectionCommands = ['duplicate'];
    readonly menuCommands = ['duplicate', 'delete', 'undo', 'fit'];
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
        this.readOnly.set(false);
        this.aids.set({});
    }
}
