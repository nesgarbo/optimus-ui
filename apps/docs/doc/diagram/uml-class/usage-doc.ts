import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-uml-class-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The UML Class module describes a class model. A classifier is one Diagram node; its compartments and rows are content of that node. Types, defaults and operation signatures are inert text: nothing resolves a type or evaluates an
                expression.
            </p>
            <p>
                The skeleton assumes a valid <i>model</i> with a page <i>page</i>. Install the module when you create the store, nest <i>p-diagram-uml-root</i> under <i>p-diagram-root</i>, and keep the inspector inside the semantic root. Bind
                <i>entityId</i> to the first selected record. These examples use native compartments and row ports, so they need no symbol library.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class UmlClassUsageDoc {
    code = {
        typescript: `import { DiagramModule, DiagramUmlInspectorUI, DiagramUmlRoot, createDiagramUmlModule, createDiagramStore } from '@openng/optimus-ui/diagram';

// model is a valid DiagramModel with this notation's records.
const created = createDiagramStore(model, { notationModules: [createDiagramUmlModule()] });
if (created.ok === false) throw new Error(created.diagnostics.map((item) => item.message).join('; '));
const store = created.value;`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <p-diagram-uml-root>
        <p-diagram-uml-inspector-ui [entityId]="root.interaction().selectedIds[0] ?? null" />
        <!-- Diagram viewport and notation controls -->
    </p-diagram-uml-root>
</p-diagram-root>`
    };
}
