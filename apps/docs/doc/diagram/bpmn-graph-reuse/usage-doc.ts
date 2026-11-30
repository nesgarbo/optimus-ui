import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-bpmn-graph-reuse-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Import the diagram module and the BPMN parts from the single <i>&#64;openng/optimus-ui/diagram</i> entry point and the types from <i>&#64;openng/optimus-ui/types/diagram</i>. Install <i>createDiagramBpmnModule()</i> in the store and
                nest <i>p-diagram-bpmn-root</i> under the generic root. The standard copy command works on the selected BPMN graph; the BPMN module prepares and remaps the page metadata that the graph needs.
            </p>
        </app-docsectiontext>
        <app-code [code]="codes[0]" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                This skeleton assumes a valid <i>model</i> and a page with the ID <i>page</i>. Adjust the page ID for your application and add the imported components to its <i>imports</i> array. The inspector parts ship in the library and are built
                with library controls, so there are no files to copy. Keep the inspector inside its matching semantic root; it uses the first selected record unless you supply <i>entityId</i> explicitly. Register referenced BPMN symbols in the
                <i>symbols</i> registry of the generic root (from <i>createDiagramSymbolRegistry()</i>); embedded definitions need no registry entry. Use the complete examples below for model construction, viewport composition and resource cleanup.
            </p>
            <p>
                Reuse a complete semantic fragment rather than rebinding foreign IDs to unrelated destination records. The normal clipboard and palette pipeline captures the graph and asks the installed BPMN module to prepare and remap its required
                page metadata. Select a self-contained BPMN graph before Copy and Paste: both stores need the BPMN module, and the destination must allow the dependencies.
            </p>
        </app-docsectiontext>
    `
})
export class BpmnGraphReuseUsageDoc {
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
        <p-diagram-bpmn-inspector-ui #inspector="pDiagramBpmnInspectorUI" />
        <button type="button" pDiagramCommand="copy">Copy selected graph</button>
        <!-- Diagram viewport and notation controls -->
    </p-diagram-bpmn-root>
</p-diagram-root>`
        }
    ];
}
