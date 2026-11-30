import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-sequence-fragments-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A combined fragment draws a frame over the lifelines it covers and divides it into ordered operands. Each operand has a guard and a height, and it is a scope: a message, occurrence, execution or nested fragment belongs to an operand
                through its <i>scopeId</i>, whatever its drawing position suggests.
            </p>
            <p>Set the module, the symbols and the semantic root up as on the <i>basics page</i>; fragments need no further setup.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class SequenceFragmentsUsageDoc {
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
