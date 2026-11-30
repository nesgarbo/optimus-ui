import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-inspector-composition-compose-a-notation-inspector-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Notation sections use one explicitly scoped model. Import the matching runtime host and only the sections your application needs. For example, an ER entity editor can omit relationship controls:</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Place this composition under a Diagram root whose Store has the ER module. <i>selectedId</i> identifies the saved entity. All three parts share the host's model, including drafts and read-only/pending feedback. The complete ER
                inspector uses the same sections. BPMN, UML, Activity and Sequence follow this pattern; the UI part catalog lists the coherent groups for each family.
            </p>
        </app-docsectiontext>
    `
})
export class InspectorCompositionComposeANotationInspectorDoc {
    code1 = {
        typescript: `import { DiagramErRoot, DiagramErInspectorHost, DiagramErEntityUI, DiagramErFieldsUI, DiagramErStatusUI } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-er-root [showDefaultStatus]="false">
    <section pDiagramErInspectorHost [entityId]="selectedId" class="grid gap-4 p-4">
        <p-diagram-er-entity-ui />
        <p-diagram-er-fields-ui />
        <p-diagram-er-status-ui />
    </section>
    <!-- Diagram viewport and other ER controls -->
</p-diagram-er-root>`
    };
}
