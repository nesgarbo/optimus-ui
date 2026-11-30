import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-entity-relationship-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The ER module describes entities, fields, keys and relationships. An entity is one node whose header and field rows are content of that node. Datatypes and defaults are inert text: nothing evaluates SQL or checks a key.</p>
            <p>
                Install the module when you create the store, nest <i>p-diagram-er-root</i> under <i>p-diagram-root</i> and keep the inspector inside it. Bind <i>entityId</i> to the first selected record. These examples use native compartments and
                row ports, so they need no symbol library.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class EntityRelationshipUsageDoc {
    code = {
        typescript: `import { DiagramModule, DiagramErInspectorUI, DiagramErRoot, createDiagramErModule, createDiagramStore } from '@openng/optimus-ui/diagram';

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
