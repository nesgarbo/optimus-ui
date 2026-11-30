import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-connection-rules-and-approval-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Set creation and editing rules on the root. Port policies, application approval and controlled-store acknowledgement remain separate checks.</p>
            <p>This skeleton assumes an initialized <i>store</i> with page <i>page</i>. Create the model, import the styles and dispose the store as shown in the first diagram of the architecture page.</p>
            <p>
                Connection rules apply when an editor creates or reconnects a connector. The saved model describes endpoints; runtime <i>connectionOptions</i> supplies the application's current topology and approval policy. Start with Create
                connections for the gesture itself.
            </p>
        </app-docsectiontext>
    `
})
export class ConnectionRulesAndApprovalUsageDoc {
    code = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page" [connectionOptions]="{ allowDangling: false, allowSelfLoops: false, allowCycles: false }">
    <!-- Diagram parts -->
</p-diagram-root>`,
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`
    };
}
