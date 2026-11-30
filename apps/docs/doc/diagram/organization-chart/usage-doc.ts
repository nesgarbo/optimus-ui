import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-organization-chart-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Map the directory records with <i>DiagramDataController</i> and stable employee IDs. The saved connectors must form a directed forest before the tree placement runs. Expose the provider on the component, for example
                <i>readonly treeDiagramLayout = treeDiagramLayout</i>. The complete source above supplies the <i>person</i> helper that reads the mapped <i>staff</i> data.
            </p>
            <p>This skeleton assumes an initialized <i>store</i> with the page <i>page</i>, as built in the first diagram of the architecture page, which also covers the style imports and the disposal of the store.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class OrganizationChartUsageDoc {
    code = {
        typescript: `import { DiagramLayout, DiagramModule, treeDiagramLayout } from '@openng/optimus-ui/diagram';`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page" [diagramLayout]="{}" [provider]="treeDiagramLayout" #layout="diagramLayout">
    <button type="button" (click)="layout.run()">Arrange directory</button>

    <strong *pDiagramNodeDef="'employee'; let node = node">{{ person(node)?.name }}</strong>

    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
