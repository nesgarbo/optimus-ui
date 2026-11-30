import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramModule, DiagramOutputActionsUI, DiagramOutputExportSettingsUI, DiagramOutputFormatScopeUI, DiagramOutputHost, DiagramOutputPrintSettingsUI, DiagramOutputStatusUI, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';

const model: DiagramModel = {
    schemaVersion: 1,
    id: 'image-document',
    pages: [{ id: 'page', name: 'Review' }],
    layers: [{ id: 'layer', pageId: 'page', name: 'Main' }],
    nodes: [
        {
            id: 'review',
            type: 'rectangle',
            pageId: 'page',
            layerId: 'layer',
            bounds: { x: 40, y: 40, width: 160, height: 80 },
            rotation: 0,
            ports: [],
            labels: [{ id: 'caption', text: 'Review order', position: { x: 0, y: 0 }, layout: 'centered-inside' }]
        }
    ],
    connectors: []
};

@Component({
    selector: 'diagram-export-output-panel-doc',
    standalone: true,
    imports: [DiagramModule, DiagramOutputHost, DiagramOutputFormatScopeUI, DiagramOutputExportSettingsUI, DiagramOutputPrintSettingsUI, DiagramOutputActionsUI, DiagramOutputStatusUI, ButtonDirective, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                The example takes the output host from <i>@openng/optimus-ui/diagram</i> and five presentation parts: format and scope, export settings, print settings, actions and status. One host owns the SVG, raster and print transports, and its
                children share <i>DiagramOutputModel</i>. Place the host inside the destination Diagram root; the root supplies the current model, page and selection. The demo selects the review shape through the public session so that
                <b>Selection</b> has an explicit source.
            </p>
            <p>For a complete starter panel use <i>DiagramOutputUI</i>, which composes the same parts and the transports with optional settings and diagnostics disclosures. Do not nest an additional host around it.</p>
        </app-docsectiontext>
        <div class="card">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="store" pageId="page" [editingOptions]="{ readOnly: true }">
                <ng-container *pDiagramNodeDef></ng-container>
                <div class="controls p-4 flex flex-wrap gap-3 items-end min-w-0"><button pButton type="button" (click)="root.session().select(['review'])">Select review for output</button></div>
                <p-diagram-output-host #output="pDiagramOutputHost" filename="review" [baseOptions]="outputOptions" class="block px-4 pb-4">
                    <div class="grid gap-4 min-w-0">
                        <div class="flex flex-wrap items-end gap-3 min-w-0"><p-diagram-output-format-scope-ui /><p-diagram-output-actions-ui /></div>
                        <p-diagram-output-export-settings-ui />
                        <p-diagram-output-print-settings-ui />
                        <p-diagram-output-status-ui />
                    </div>
                </p-diagram-output-host>
                <p-diagram-viewport
                    style="background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                    class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                    label="Read-only diagram with copied output panel"
                    [autoFit]="true"
                />
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                The panel offers SVG, PNG, JPEG and fit-mode browser print. SVG and print can include all pages; a single raster image uses the current page or the selection. SVG page downloads and print requests are separate user actions.
                <i>baseOptions</i> supplies the supported export settings such as <i>padding</i> and <i>colorScheme</i>; the model owns scope and scale. Background starts unset: <b>Canvas default</b> keeps <i>baseOptions.background</i> or the themed
                canvas, and a chosen background overrides it.
            </p>
            <p>
                <b>Color scheme</b> offers <b>Follow app</b>, <b>Light</b> and <b>Dark</b>. Follow app omits <i>colorScheme</i>, including an earlier explicit base value. Later <i>baseOptions.colorScheme</i> inputs synchronize the model and the
                picker, including removal. A selection change cancels preparation and invalidates prepared output. The picker never changes the portable <i>theme</i> object, and JPEG needs an opaque background. Use the focused transports when you
                need fixed bounds, explicit JPEG quality, tile streaming or actual-scale print pagination.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ExportOutputPanelDoc {
    readonly outputOptions = { padding: 16 };
    readonly store = this.create();
    private create() {
        const made = createDiagramStore(model);

        if (made.ok === false) throw Error('Invalid example model.');

        return made.value;
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => this.store.dispose());
    }
}
