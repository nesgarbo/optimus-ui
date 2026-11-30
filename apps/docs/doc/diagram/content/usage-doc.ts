import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-content-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Declare content under the root; the viewport instantiates it with node context. <i>pDiagramField</i> edits saved data through the content editor.</p>
            <p>This skeleton assumes an initialized <i>store</i> with page <i>page</i>. Use First Diagram for model creation, style imports and store disposal.</p>
            <p>
                Use node content for application UI inside a node: a heading, status, form or component. The model supplies the node's geometry and saved <i>data</i>; an Angular template or component supplies its HTML. Use Labels for text that
                belongs to the diagram scene, including text attached to connectors.
            </p>
        </app-docsectiontext>
    `
})
export class ContentUsageDoc {
    code1 = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <ng-container *pDiagramNodeDef="'task'; let node = node">
        <strong>{{ node.data?.['title'] }}</strong>
        <input pDiagramField="title" aria-label="Task title" />
    </ng-container>
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
