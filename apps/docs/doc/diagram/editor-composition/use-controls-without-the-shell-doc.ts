import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramAidsUI, DiagramCommandGroupUI, DiagramConnectionPathUI, DiagramModule, DiagramOverviewUI, type DiagramRoot, DiagramToolsUI, DiagramZoomControlsUI, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramAidOptions, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'editor-without-shell-demo-document',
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

    if (result.ok === false) throw new Error('Invalid editor-without-shell-demo-document fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-editor-composition-use-controls-without-the-shell-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, ButtonDirective, DiagramToolsUI, DiagramConnectionPathUI, DiagramCommandGroupUI, DiagramZoomControlsUI, DiagramAidsUI, DiagramOverviewUI],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Tools, connection-path choices, command groups, zoom and aids can live directly under the root. This example places editing controls above the canvas and view controls below it. No toolbar or editor shell is required.
                <i>DiagramAidsUI</i> emits aid changes; bind those options back into both the control and root.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')" [aidOptions]="aids()">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Controls without a shell controls">
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <ng-container *pDiagramNodeDef="'task'; let node = node">
                        @if (!node.labels.length) {
                            <strong class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                        }
                    </ng-container>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Choose only the controls your editor needs. Tools, new connections and history sit above this canvas; zoom and alignment aids sit below. Every part shares the same root.</p>
                    <div class="bare-tools px-4 pt-0 pb-4 flex flex-wrap items-center gap-3 min-w-0" role="group" aria-label="Editing controls">
                        <p-diagram-tools-ui /><p-diagram-connection-path-ui /><p-diagram-command-group-ui label="Edit history" [commandIds]="['undo', 'redo']" />
                    </div>

                    <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Editor without shell canvas" [autoFit]="true" />
                    <div class="p-4 flex flex-wrap items-center justify-between gap-3 min-w-0" role="group" aria-label="Canvas view controls">
                        <p-diagram-zoom-controls-ui /><p-diagram-aids-ui [aidOptions]="aids()" (aidOptionsChange)="aids.set($event)" />
                    </div>
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                    <div class="overview-space px-4 pt-0 pb-4 overflow-auto max-h-96"><p-diagram-overview-ui /></div>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>The same approach works for independently placed Pages/Layers and Graph explorer. The overview is a scene preview with zoom/Fit buttons, not a draggable map.</p>
            <p>
                The shell defaults to <i>density="comfortable"</i> and <i>dir="ltr"</i>. Compact changes control/spacing tokens; direction arranges interface regions rather than mirroring world coordinates. See Theming, Locale and RTL and the
                UI-parts reference for exact boundaries.
            </p>
            <p>See Workflow Editor for a service-review composition with a palette, workspace, inspector and application-owned note.</p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EditorCompositionUseControlsWithoutTheShellDoc {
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
    readonly aids = signal<DiagramAidOptions>({});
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
        this.aids.set({});
    }
}
