import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-bpmn-xml-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The XML engine writes and reads the supported descriptive BPMN model together with its diagram interchange (DI) geometry. Reading and writing never run a process or evaluate an expression. Import <i>DiagramModule</i> and the export
                part from the single <i>&#64;openng/optimus-ui/diagram</i> entry point, and bind <i>value</i> to a model snapshot.
            </p>
        </app-docsectiontext>
        <app-code [code]="codes[0]" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The store needs <i>createDiagramBpmnModule()</i> for semantic authoring. The import preview and its approval are separate from this export operation; use the lifecycle example below. This skeleton assumes an initialized
                <i>store</i> with a page called <i>page</i>; the first diagram of the architecture page shows how to create the model, load the styles and dispose of the store.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                <i>writeDiagramBpmnXml</i>, <i>readDiagramBpmnXml</i>, <i>DiagramBpmnXmlExport</i> (<i>p-diagram-bpmn-xml-export</i>), <i>DiagramBpmnXmlImport</i> (<i>p-diagram-bpmn-xml-import</i>), <i>DiagramBpmnXmlImportUI</i> and
                <i>DiagramBpmnXmlImportController</i> all come from the same entry point as the rest of the diagram API, so there is no separate import to add.
            </p>
        </app-docsectiontext>
    `
})
export class BpmnXmlUsageDoc {
    readonly codes = [
        {
            typescript: `import { DiagramModule, DiagramBpmnXmlExport } from '@openng/optimus-ui/diagram';`,
            html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <p-diagram-bpmn-xml-export #xml="diagramBpmnXmlExport" [value]="store.getSnapshot()">
        <button type="button" (click)="xml.export()">Create BPMN XML</button>
        <!-- Review diagnostics and the supported interchange profile -->
    </p-diagram-bpmn-xml-export>
    <!-- Diagram parts -->
</p-diagram-root>`
        }
    ];
}
