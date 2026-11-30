import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-activity-basics-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                An Activity describes actions and the flows between them. Its page is the identity of the Activity, and every node and flow names the owning page and a scope. Diagram draws and validates this model; it does not move tokens or evaluate
                action, guard or datatype text.
            </p>
            <p>
                The skeleton assumes a valid <i>model</i> with a page <i>page</i> created by <i>createDiagramActivityPage</i>. Install the module when you create the store, register the Activity symbols in the symbol registry of the root, and keep
                the inspector inside <i>p-diagram-activity-root</i>. Bind its <i>entityId</i> to the first selected record.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class ActivityBasicsUsageDoc {
    code = {
        typescript: `import { DiagramModule, DiagramActivityInspectorUI, DiagramActivityRoot, createDiagramActivityModule, createDiagramActivitySymbols, createDiagramStore, createDiagramSymbolRegistry } from '@openng/optimus-ui/diagram';

// model is a valid DiagramModel whose page was made with createDiagramActivityPage.
const created = createDiagramStore(model, { notationModules: [createDiagramActivityModule()] });
if (created.ok === false) throw new Error(created.diagnostics.map((item) => item.message).join('; '));
const store = created.value;

const registry = createDiagramSymbolRegistry();
for (const symbol of createDiagramActivitySymbols()) registry.register(symbol);`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page" [symbols]="registry">
    <p-diagram-activity-root>
        <p-diagram-activity-inspector-ui [entityId]="root.interaction().selectedIds[0] ?? null" />
        <!-- Diagram viewport and notation controls -->
    </p-diagram-activity-root>
</p-diagram-root>`
    };
}
