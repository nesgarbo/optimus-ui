import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-connector-paths-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>connectionType</i> chooses the path for newly created connections. Change an existing connector through a <i>path</i> command, as shown below.</p>
            <p>This skeleton assumes an initialized <i>store</i> with page <i>page</i>. Create the model, import the styles and dispose the store as shown in the first diagram of the architecture page.</p>
            <p>A connector stores its endpoints and authored geometry. Its path type controls how that geometry becomes a visible route. Start with Create connections for pointer and keyboard creation; this guide compares saved paths.</p>
        </app-docsectiontext>
    `
})
export class ConnectorPathsUsageDoc {
    code = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page" connectionType="orthogonal">
    <!-- Diagram parts -->
</p-diagram-root>`,
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`
    };
}
