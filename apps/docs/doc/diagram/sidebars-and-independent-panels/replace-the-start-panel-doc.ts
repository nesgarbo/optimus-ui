import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { DiagramCanvasUI, DiagramCommandGroupUI, DiagramEditorUI, DiagramLabelUI, DiagramModule, type DiagramRoot, DiagramSelectionInspectorModel, DiagramSidebarUI, DiagramTransformUI, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'editor-custom-sidebar-demo-document',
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

    if (result.ok === false) throw new Error('Invalid editor-custom-sidebar-demo-document fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'chosen-inspector',
    imports: [DiagramLabelUI, DiagramTransformUI],
    providers: [DiagramSelectionInspectorModel],
    standalone: true,
    template: `@if (!inspector.node() && !inspector.connector()) {
            <p class="hint p-4 m-0 text-sm leading-relaxed text-muted-color">Select one shape or connector to edit its label; Transform applies to shapes.</p>
        }
        <div class="diagram-inspector-body"><p-diagram-label-ui /><p-diagram-transform-ui /></div>
        <p class="status p-4 m-0 max-h-24 overflow-auto wrap-anywhere" role="status" aria-live="polite">{{ inspector.status() }}</p>`,
    styles: [
        `
            .diagram-inspector-body:has(> p-diagram-label-ui:empty) {
                display: none;
            }
        `
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
class ChosenInspector {
    readonly inspector = inject(DiagramSelectionInspectorModel);
}

@Component({
    selector: 'diagram-sidebars-and-independent-panels-replace-the-start-panel-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, ButtonDirective, DiagramEditorUI, DiagramSidebarUI, DiagramCanvasUI, DiagramCommandGroupUI, InputText, ChosenInspector],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Type a local note, collapse the panel with its chevron, then reopen it from the canvas edge. Collapsible panels overlay the canvas at every width, so opening or closing them preserves the drawing area and camera. Only the icon remains
                when collapsed. Non-collapsible panels retain the docked responsive layout. Both panels in this example can collapse. The Clear review note icon is projected into the heading's actions region.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Replaced sidebar controls">
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <ng-container *pDiagramNodeDef="'task'; let node = node">
                        @if (!node.labels.length) {
                            <strong class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                        }
                    </ng-container>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Review notes replaces the palette; Inspector contains Name and Transform. On a narrow canvas, use Expand Review notes or Expand Inspector at the canvas edge. Only one panel opens at a time; collapsing it keeps your note.
                    </p>
                    <p-diagram-editor-ui style="--diagram-editor-height: auto; --diagram-editor-canvas-height: auto" class="demo-editor min-h-0! border-0! rounded-none!">
                        <p-diagram-command-group-ui class="p-4!" diagramEditorToolbar [commandIds]="commands" label="Review commands" />
                        <p-diagram-sidebar-ui diagramEditorStart title="Review notes" [collapsible]="true" [collapsed]="collapsed()" (collapsedChange)="setPanel('notes', $event)">
                            <button diagramSidebarActions pButton severity="secondary" type="button" [text]="true" [iconOnly]="true" [disabled]="!note()" (click)="note.set('')" aria-label="Clear review note" title="Clear review note">
                                <i class="pi pi-trash" aria-hidden="true"></i>
                            </button>
                            <div class="task-copy p-4">
                                <label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">Local review note<input pInputText aria-label="Local review note" [value]="note()" (input)="setNote($event)" /></label>
                                <p class="mx-0 mt-3 mb-0 text-sm leading-relaxed text-muted-color">Panel state is local. It does not write to a node.</p>
                            </div>
                        </p-diagram-sidebar-ui>
                        <p-diagram-canvas-ui><p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Custom sidebar canvas" [autoFit]="true" [style.height.px]="360" /></p-diagram-canvas-ui>
                        <p-diagram-sidebar-ui diagramEditorEnd title="Inspector" [collapsible]="true" [collapsed]="inspectorCollapsed()" (collapsedChange)="setPanel('inspector', $event)"><chosen-inspector /></p-diagram-sidebar-ui>
                    </p-diagram-editor-ui>
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>DiagramSidebarUI</i> comes from the diagram entry. <i>title</i> is required; <i>collapsible</i> defaults false and <i>collapsed</i> is a two-way model, initially false. Bind <i>[(collapsed)]</i> when the host also needs that local
                state. Collapse hides content with <i>hidden</i>; it does not destroy components or cancel their owned work. Use a structural condition if you intend to unmount the panel instead.
            </p>
            <p>
                Each icon button has an accessible action name, a native hover title, <i>aria-expanded</i> and <i>aria-controls</i>. Tab reaches the control; Enter or Space toggles it. The same button stays mounted and keeps focus. If a host
                collapses a panel while a field or header action has focus, focus returns to its toggle. The toggle is an Optimus UI button.
            </p>
            <p>
                Collapsed controls sit at the logical start/end corners of the canvas, including in RTL and at narrower widths. The shared canvas hint reserves space for them. Position your own canvas overlays clear of these corners. Open panels keep
                their header visible while their body scrolls.
            </p>
            <p>
                <i>diagramSidebarActions</i> selects heading actions. Ordinary projected content goes into the body. On the editor shell, add <i>diagramEditorStart</i> or <i>diagramEditorEnd</i> to the sidebar itself. A standalone sidebar needs your
                own sizing/placement. Its hidden controls must not be used as the application's only required action.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SidebarsAndIndependentPanelsReplaceTheStartPanelDoc {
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
    readonly commands = ['undo', 'redo', 'fit'];
    private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
    readonly collapsed = signal(true);
    readonly inspectorCollapsed = signal(true);
    readonly note = signal('Check the request scope.');
    setNote(event: Event): void {
        this.note.set((event.target as HTMLInputElement).value);
    }
    constructor() {
        afterNextRender(() => this.resetPanels());
        inject(DestroyRef).onDestroy(() => {
            this.store().dispose();
        });
    }
    private narrow(): boolean {
        return this.element.nativeElement.clientWidth <= 600;
    }
    private resetPanels(): void {
        this.collapsed.set(this.narrow());
        this.inspectorCollapsed.set(this.narrow());
    }
    setPanel(panel: 'notes' | 'inspector', collapsed: boolean): void {
        (panel === 'notes' ? this.collapsed : this.inspectorCollapsed).set(collapsed);
        if (!collapsed && this.narrow()) (panel === 'notes' ? this.inspectorCollapsed : this.collapsed).set(true);
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.revision.set(0);
        this.feedback.set('');
        this.resetPanels();
        this.note.set('Check the request scope.');
    }
}
