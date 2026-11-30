import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-history-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                History belongs to the store. Session commands also restore the supported interaction state and enforce the current policy. This skeleton assumes an initialized <i>store</i> with the page <i>page</i>, as built in the first diagram of
                the architecture page.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The store records the committed model edits, while selection, focus, pan, zoom and the active tool belong to the session. Use the Undo and Redo commands of the editor for user-facing replay, so that the current permissions apply.</p>
        </app-docsectiontext>
    `
})
export class HistoryUsageDoc {
    code = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <button type="button" pDiagramCommand="undo">Undo</button>
    <button type="button" pDiagramCommand="redo">Redo</button>
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
