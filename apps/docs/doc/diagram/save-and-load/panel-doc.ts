import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { createDiagramStore, DiagramCanvasUI, DiagramEditorUI, DiagramModule, DiagramPersistenceController, DiagramPersistenceUI } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

const model: DiagramModel = {
    schemaVersion: 1,
    id: 'document-panel',
    pages: [{ id: 'page', name: 'Review' }],
    layers: [{ id: 'layer', pageId: 'page', name: 'Main' }],
    nodes: [
        {
            id: 'request',
            type: 'rectangle',
            pageId: 'page',
            layerId: 'layer',
            bounds: { x: 80, y: 90, width: 180, height: 100 },
            rotation: 0,
            ports: [],
            labels: [{ id: 'request-title', text: 'Review request', position: { x: 0, y: 0 }, layout: 'centered-inside' }]
        }
    ],
    connectors: []
};

@Component({
    selector: 'diagram-save-and-load-panel-doc',
    standalone: true,
    imports: [DiagramModule, DiagramPersistenceUI, DiagramEditorUI, DiagramCanvasUI, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The complete panel keeps Save and Load visible and puts the manual native JSON behind an optional disclosure. Expanding it leaves the editor canvas below it in place.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [store]="store" [pageId]="pageId()" [navigationOptions]="{ fitMaxZoom: 1.15 }">
                <ng-container *pDiagramNodeDef></ng-container>
                <p class="p-4 m-0">Move the shape, then Save. Move it again and Load to restore the saved position. This example stores the saved JSON in memory until the page is reloaded.</p>
                <p-diagram-editor-ui class="border-0! rounded-none!" style="--diagram-editor-height:auto">
                    <p-diagram-persistence-ui [store]="store" [controller]="persistence" [loader]="loader" [saver]="saver" />
                    <p-diagram-canvas-ui><p-diagram-viewport class="min-h-[420px]! text-sm" label="Persistence controls canvas" [autoFit]="true" /></p-diagram-canvas-ui>
                </p-diagram-editor-ui>
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>The loader and the saver of the example use in-memory storage, not a server or the browser storage. Replace them with your own callbacks for durable storage.</p>
            <p>
                To place the controls independently, bind the same inputs to a <i>pDiagramPersistenceHost</i> directive from <i>@openng/optimus-ui/diagram</i>, and compose <i>DiagramPersistenceActionsUI</i>, <i>DiagramPersistenceImportUI</i> and
                <i>DiagramPersistenceStatusUI</i> inside it. All three share one <i>DiagramPersistenceModel</i> and never create separate save and load controllers. <i>DiagramPersistenceUI</i> remains the complete composition, with its own scoped
                model.
            </p>
        </app-docsectiontext>
    `
})
export class SaveAndLoadPanelDoc {
    readonly store = this.createStore();
    readonly persistence = new DiagramPersistenceController(this.store);
    readonly pageId = signal('page');
    private saved = JSON.stringify(model);

    readonly saver = async (text: string) => {
        this.saved = text;
    };

    readonly loader = async () => this.saved;

    private createStore() {
        const result = createDiagramStore(model);

        if (result.ok === false) throw Error('Invalid persistence controls example: ' + JSON.stringify(result.diagnostics));

        return result.value;
    }

    constructor() {
        const unsubscribe = this.store.subscribeCommits(() => {
            const pages = this.store.getSnapshot().pages;

            if (!pages.some((page) => page.id === this.pageId())) this.pageId.set(pages[0]?.id ?? '');
        });

        inject(DestroyRef).onDestroy(() => {
            unsubscribe();
            this.persistence.dispose();
            this.store.dispose();
        });
    }
}
