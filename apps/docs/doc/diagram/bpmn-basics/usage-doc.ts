import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-bpmn-basics-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Import the diagram module and the BPMN parts from the single <i>&#64;openng/optimus-ui/diagram</i> entry point, and the types from <i>&#64;openng/optimus-ui/types/diagram</i>. BPMN is a notation module: install it in the store with
                <i>createDiagramBpmnModule()</i>, then nest <i>p-diagram-bpmn-root</i> under the generic <i>p-diagram-root</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="codes[0]" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                This skeleton assumes a valid <i>model</i> and a page with the ID <i>page</i>. Adjust the page ID for your application and add the imported components to its <i>imports</i> array. The inspector parts ship in the library and are built
                with library controls, so there are no files to copy. Keep the inspector inside its matching semantic root; it uses the first selected record unless you supply <i>entityId</i> explicitly. Register referenced BPMN symbols in the
                <i>symbols</i> registry of the generic root (see <i>createDiagramSymbolRegistry()</i> and <i>createDiagramBpmnLibrary()</i>); embedded definitions need no registry entry. Use the complete examples below for model construction,
                viewport composition and resource cleanup.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>Start with a Message Start, a User Task and an End. BPMN adds meaning and validation to the same nodes, connectors, selection and history used by the generic canvas.</p>
        </app-docsectiontext>
    `
})
export class BpmnBasicsUsageDoc {
    readonly codes = [
        {
            typescript: `import { DiagramModule, DiagramBpmnRoot, DiagramBpmnInspectorUI, createDiagramStore, createDiagramBpmnModule } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';

// model is a valid DiagramModel with this notation's records.
const created = createDiagramStore(model, { notationModules: [createDiagramBpmnModule()] });
if (!created.ok) throw new Error(created.diagnostics.map((item) => item.message).join('; '));
const store = created.value;`,
            html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <p-diagram-bpmn-root>
        <p-diagram-bpmn-inspector-ui />
        <!-- Diagram viewport and notation controls -->
    </p-diagram-bpmn-root>
</p-diagram-root>`
        }
    ];
}
