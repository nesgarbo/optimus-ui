import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-toolbar-and-actions-place-individual-controls-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use the complete <i>DiagramToolbarUI</i> for its supplied composition, or choose the groups your application needs. The independent groups share the surrounding root's <i>DiagramToolbarModel</i>; mounting a second control does not
                create another editor or command registry.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>DiagramToolsUI</i> provides Select/Pan/Connect. <i>DiagramConnectionPathUI</i> chooses the path of future connections. <i>DiagramDrawingUI</i> requires installed shape types in its supplied choices and renders no control when the
                list is empty. Zoom/Fit and aids are separate so they can live in a status bar or another application region. See the controls without a shell example.
            </p>
        </app-docsectiontext>
    `
})
export class ToolbarAndActionsPlaceIndividualControlsDoc {
    code1 = {
        typescript: `import { DiagramToolsUI, DiagramConnectionPathUI, DiagramDrawingUI, DiagramCommandGroupUI, DiagramZoomControlsUI, DiagramAidsUI } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root [store]="store" pageId="page" [aidOptions]="aids()">
    <div class="flex flex-wrap items-center gap-3">
        <p-diagram-tools-ui />
        <p-diagram-connection-path-ui />
        <p-diagram-drawing-ui [drawingOptions]="drawingOptions" />
        <p-diagram-command-group-ui label="History" [commandIds]="['undo', 'redo']" />
    </div>
    <p-diagram-viewport label="Review workflow" style="height: 24rem">
        <!-- Optional viewport overlays -->
    </p-diagram-viewport>
    <div class="flex flex-wrap items-center justify-between gap-3">
        <p-diagram-zoom-controls-ui />
        <p-diagram-aids-ui [aidOptions]="aids()" (aidOptionsChange)="aids.set($event)" />
    </div>
</p-diagram-root>`
    };
}
