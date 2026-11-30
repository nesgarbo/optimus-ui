import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-schema-modeler-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Install the entity-relationship module in the store, then place the ER root and the ER inspector under one Diagram root. The skeleton assumes a valid <i>model</i> with the records of this notation and a page with the ID <i>page</i>;
                adjust both for your application. Keep the inspector inside its matching ER root, and give it the ID of the first selected record through <i>entityId</i>.
            </p>
            <p>These examples use native compartments and row ports, so no symbol library is needed. The complete demo above shows how the model, the viewport and the cleanup are put together.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class SchemaModelerUsageDoc {
    code = {
        typescript: `import { DiagramErInspectorUI, DiagramErRoot, DiagramModule, createDiagramErModule, createDiagramStore } from '@openng/optimus-ui/diagram';

// model is a valid DiagramModel with this notation's records.
const created = createDiagramStore(model, { notationModules: [createDiagramErModule()] });

if (created.ok === false) throw new Error(created.diagnostics.map((item) => item.message).join('; '));

const store = created.value;`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <p-diagram-er-root>
        <p-diagram-er-inspector-ui [entityId]="root.interaction().selectedIds[0] ?? null" />
        <!-- Diagram viewport and notation controls -->
    </p-diagram-er-root>
</p-diagram-root>`
    };
}
