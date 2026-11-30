import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-node-ui-and-native-fields-ui-composition-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The content shell controls presentation. Node definitions and fields retain their runtime context and saved-data ownership.</p>
            <p>Use a node template for application content that fits an existing node type. Use a component when that content needs its own Angular class. Both keep the Diagram node's geometry, selection, clipping and saved data in the runtime.</p>
        </app-docsectiontext>
    `
})
export class NodeUiAndNativeFieldsUiCompositionDoc {
    code1 = {
        typescript: `import { DiagramNodeContentUI } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <p-diagram-node-content-ui *pDiagramNodeDef="'task'; let node = node" align="start">
        <strong diagramNodeHeader>{{ node.data?.['title'] }}</strong>
        <label diagramNodeBody>Title <input pDiagramField="title" aria-label="Task title" /></label>
        <small diagramNodeFooter>Enter applies; Escape cancels</small>
    </p-diagram-node-content-ui>

    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
