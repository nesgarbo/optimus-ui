import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-activity-profiles-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The profiles add descriptive event and ownership rules to the Activity basics, through the same store, semantic root, inspector and history. Start with Activity basics for the module setup, actions, flows and pins.</p>
            <p>
                The skeleton is the one of the basics page. The artwork is drawn with the connector colour, so the surface and the primary palette stay the same in light and dark themes. Interior titles wrap inside the usable area of their shape
                while the saved text stays intact. Use Fit selected to inspect a node on a narrow screen.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class ActivityProfilesUsageDoc {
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
