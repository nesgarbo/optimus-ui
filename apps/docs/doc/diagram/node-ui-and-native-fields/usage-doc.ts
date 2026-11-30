import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-node-ui-and-native-fields-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The node definition owns content presentation; the field directive reads and edits the mounted node’s saved data through the runtime.</p>
            <p>This skeleton assumes an initialized <i>store</i> with page <i>page</i>. Use First Diagram for model creation, style imports and store disposal.</p>
        </app-docsectiontext>
    `
})
export class NodeUiAndNativeFieldsUsageDoc {
    code1 = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <ng-container *pDiagramNodeDef="'task'; let node = node">
        <input pDiagramField="title" aria-label="Task title" />
        <!-- Application node content -->
    </ng-container>
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
