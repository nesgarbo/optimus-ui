import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-create-connections-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Choose the path for the next connection on the root. Node endpoints and any named ports must already exist; the viewport supplies connection gestures.</p>
            <p>This skeleton assumes an initialized <i>store</i> with page <i>page</i>. Create the model, import the styles and dispose the store as shown in the first diagram of the architecture page.</p>
            <p>
                Start in the default Select tool. Hover or select <b>Source</b> to reveal its output port, then drag that port to <b>Target</b>'s input port. The preview follows the pointer; release on the compatible target to commit one connector.
            </p>
        </app-docsectiontext>
    `
})
export class CreateConnectionsUsageDoc {
    code = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page" connectionType="bezier" [connectionOptions]="{ allowDangling: false }">
    <!-- Diagram parts -->
</p-diagram-root>`,
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`
    };
}
