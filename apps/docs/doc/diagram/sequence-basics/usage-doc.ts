import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-sequence-basics-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use the Sequence profile to describe an exchange between participants. The <i>sd</i> frame is the Interaction authority, separate from the page. Positions and heights are drawing coordinates, not elapsed time: every lifeline holds its
                own explicit order of occurrences, and there is no total order across the Interaction and no execution engine.
            </p>
            <p>
                The skeleton assumes a valid <i>model</i>, a page with the ID <i>page</i> and a <i>registry</i> that holds the symbols of <i>createDiagramSequenceSymbols()</i>. Keep the inspector inside its matching semantic root; its
                <i>entityId</i> follows the first selected record. The complete examples below show model construction, viewport composition and the release of resources.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class SequenceBasicsUsageDoc {
    code = {
        typescript: `import { DiagramModule, DiagramSequenceInspectorUI, DiagramSequenceRoot, createDiagramSequenceModule, createDiagramStore } from '@openng/optimus-ui/diagram';

// model is a valid DiagramModel with this notation's records.
const created = createDiagramStore(model, { notationModules: [createDiagramSequenceModule()] });
if (created.ok === false) throw new Error(created.diagnostics.map((item) => item.message).join('; '));
const store = created.value;`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page" [symbols]="registry">
    <p-diagram-sequence-root>
        <p-diagram-sequence-inspector-ui [entityId]="root.interaction().selectedIds[0] ?? null" />
        <!-- Diagram viewport and notation controls -->
    </p-diagram-sequence-root>
</p-diagram-root>`
    };
}
