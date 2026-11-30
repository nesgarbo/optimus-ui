import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-editor-composition-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The viewport and selection inspector share the root’s model/session context. The application owns the surrounding layout and controls.</p>
            <p>This skeleton assumes an initialized <i>store</i> with page <i>page</i>. Use First Diagram for model creation, style imports and store disposal.</p>
        </app-docsectiontext>
    `
})
export class EditorCompositionUsageDoc {
    code1 = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <!-- Application toolbar and panels -->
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
