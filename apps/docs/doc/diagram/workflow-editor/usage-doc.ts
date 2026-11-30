import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-workflow-editor-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The application composes its workflow controls around one store and one root: a workspace, a palette and a toolbar around the viewport, and the selection controls inside the inspector.</p>
            <p>The skeleton assumes an initialized <i>store</i> with the page <i>page</i>, built as in the first diagram of the architecture page.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class WorkflowEditorUsageDoc {
    code = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <!-- Application workspace, palette and toolbar -->
    <p-diagram-viewport label="Workflow editor" style="height: 24rem">
        <!-- Optional viewport overlays -->
    </p-diagram-viewport>
    <p-diagram-inspector>
        <ng-container *pDiagramInspectorDef="let inspector">
            <!-- Application selection controls -->
        </ng-container>
    </p-diagram-inspector>
</p-diagram-root>`
    };
}
