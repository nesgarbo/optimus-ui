import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-inspector-composition-keep-notation-fields-in-their-semantic-context-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Optional notation inspectors come from <i>&#64;openng/optimus-ui/diagram/bpmn</i>, <i>/uml</i>, <i>/er</i>, <i>/activity</i> and <i>/sequence</i> entries. Put each under its corresponding semantic root, which itself belongs under a
                Diagram root. Bind inherited <i>entityId</i> to a supported saved node/connector ID; null is not a universal form for the current selection. The BPMN form can also expose page-level catalogs.
            </p>
            <p>
                Import the matching runtime module/root from <i>&#64;openng/optimus-ui/diagram/&lt;family&gt;</i>. A generic inspector cannot infer semantic fields from arbitrary <i>data</i>. A notation form uses its typed model, validation, draft
                reconciliation and feedback. Set the semantic root's <i>showDefaultStatus</i> false only when your composition already provides the relevant status/warnings; it does not suppress policy or diagnostics.
            </p>
            <p>The UI-parts reference lists providers/imports. The BPMN, UML class, ER, Activity and Sequence guides show their typed authoring workflows. Schema Modeler combines the ER form with an application sidebar.</p>
        </app-docsectiontext>
    `
})
export class InspectorCompositionKeepNotationFieldsInTheirSemanticContextDoc {}
