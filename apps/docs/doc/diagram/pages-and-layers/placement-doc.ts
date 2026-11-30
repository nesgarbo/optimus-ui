import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramLayersUI, DiagramModule, DiagramPagesUI, DiagramWorkspaceHost, type DiagramRoot } from '@openng/optimus-ui/diagram';
import type { DiagramModel, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const node = (id: string, title: string, x: number, y: number, width = 120, height = 64): DiagramNodeRecord => ({
        id,
        type: 'task',
        pageId: 'page',
        layerId: 'layer',
        bounds: { x, y, width, height },
        rotation: 0,
        ports: [],
        labels: [],
        data: { title }
    });
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'pages-layers-demo-document',
        pages: [
            { id: 'page', name: 'Requests' },
            { id: 'archive-page', name: 'Archive' }
        ],
        layers: [
            { id: 'layer', pageId: 'page', name: 'Flow' },
            { id: 'notes-layer', pageId: 'page', name: 'Notes' },
            { id: 'archive-layer', pageId: 'archive-page', name: 'Archive' }
        ],
        nodes: [
            node('request', 'Review request', 60, 90, 140, 70),
            { ...node('note', 'Review note', 360, 160, 140, 70), layerId: 'notes-layer' },
            { ...node('archived', 'Archived request', 100, 100, 160, 70), pageId: 'archive-page', layerId: 'archive-layer' }
        ],
        connectors: []
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid Pages and layers fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-pages-and-layers-placement-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, DiagramWorkspaceHost, DiagramPagesUI, DiagramLayersUI, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Choose a page or an insertion layer in the compact navigation row. Open <b>Manage pages</b> or <b>Manage layers</b> for a focused dialog to add, rename, reorder, hide, lock or remove. Opening or closing a manager leaves the canvas
                where it is. Insert a card to see the chosen layer used by a real drawing command; a hidden or locked owner can reject the insertion.
            </p>
        </app-docsectiontext>
        @for (current of [store()]; track current) {
            <div class="card p-0! overflow-hidden">
                <p-diagram-root
                    [navigationOptions]="{ fitMaxZoom: 1.15 }"
                    #root="pDiagramRoot"
                    [store]="current"
                    diagramWorkspace
                    #workspace="diagramWorkspace"
                    [pageId]="page()"
                    [activeLayerId]="layer()"
                    (pageChange)="page.set($event)"
                    (layerChange)="layer.set($event)"
                    (commit)="revision.set($event.revision); feedback.set('')"
                >
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Pages and layers controls">
                        <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Pages and layers actions">
                            <button pButton class="demo-action" type="button" (click)="insert(root)">Insert card in selected layer</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Choose a page and insertion layer in the independently placed panels. Expand Manage pages or Manage layers to add, rename, reorder, hide, lock or safely remove. Insert uses the selected layer through the drawing editor, which
                        can reject hidden or locked ownership. Undo restores saved edits, not your page choice.
                    </p>
                    <div class="workspace-panels px-4 pt-0 pb-4 grid grid-cols-2 gap-4 max-[600px]:grid-cols-1">
                        <section aria-label="Page navigation"><p-diagram-pages-ui /></section>
                        <section aria-label="Layer management"><p-diagram-layers-ui /></section>
                    </div>
                    <strong *pDiagramNodeDef="'task'; let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>

                    @for (activePage of [page()]; track activePage) {
                        <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Pages and layers canvas" [autoFit]="true" />
                    }
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) + ' · ' + workspace.feedback() }}</p>
                </p-diagram-root>
            </div>
        }
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>DiagramPagesUI</i> and <i>DiagramLayersUI</i> can sit in your own sections without the editor shell. Both inject one surrounding workspace authority: import <i>DiagramWorkspaceHost</i> and attach <i>diagramWorkspace</i> to the
                root, and bind its required <i>activeLayerId</i>, <i>pageChange</i> and <i>layerChange</i> next to the <i>pageId</i> of the root.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Escape or <b>Done</b> closes the manager and returns the focus to its Manage button. Changes apply through the workspace authority as each action is confirmed; closing does not undo a saved action, so use the Undo of the editor to
                reverse a committed edit. Unsubmitted names stay drafts while the same page or layer and the same model are current. The directive provides <i>DIAGRAM_WORKSPACE_CONTEXT</i> and the <i>DiagramWorkspaceModel</i>, so you do not recreate
                its transactions or availability checks; a custom workspace model must provide the same context to its descendants.
            </p>
        </app-docsectiontext>
    `
})
export class PagesAndLayersPlacementDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('');
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    summary(_root: DiagramRoot): string {
        const page = this.snapshot().pages.find((page) => page.id === this.page());
        const layer = this.snapshot().layers.find((layer) => layer.id === this.layer());

        return (
            'Page: ' +
            (page?.name ?? 'unavailable') +
            ' · insertion layer: ' +
            (layer?.name ?? 'unavailable') +
            ' · ' +
            this.snapshot().nodes.filter((node) => node.pageId === this.page()).length +
            ' saved nodes on page' +
            (this.feedback() ? ' · ' + this.feedback() : '')
        );
    }
    readonly page = signal('page');
    readonly layer = signal('layer');
    insert(root: DiagramRoot): void {
        const result = root.session().drawing.execute({ type: 'task', layerId: this.layer(), data: { title: 'New review card' } }, { x: 260, y: 80, width: 140, height: 70 });

        this.feedback.set(result.diagnostics[0]?.message ?? 'Card insertion ' + result.status);
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.revision.set(0);
        this.feedback.set('');
        this.page.set('page');
        this.layer.set('layer');
    }

    code = {
        typescript: `import { DiagramWorkspaceHost } from '@openng/optimus-ui/diagram';
import { DiagramLayersUI, DiagramPagesUI } from '@openng/optimus-ui/diagram';`
    };
}
