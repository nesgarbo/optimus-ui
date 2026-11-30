import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-inspector-composition-ui-composition-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Each section injects the nearest <i>DiagramSelectionInspectorModel</i>: the one provided by <i>DiagramInspectorUI</i>, or by your own host component with <i>providers: [DiagramSelectionInspectorModel]</i>. Compose these sections for
                replacement UI; content inside <i>DiagramInspectorUI</i> appends to its generic controls.
            </p>
            <p>The generic inspector edits a selected shape or connector using its own <i>DiagramSelectionInspectorModel</i>. It follows the current selection and policy; selecting a locked item does not make its saved fields editable.</p>
        </app-docsectiontext>
    `
})
export class InspectorCompositionUiCompositionDoc {
    code1 = {
        typescript: `import { DiagramLabelUI, DiagramTransformUI, DiagramArrangeUI, DiagramConnectorPropertiesUI } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <aside aria-label="Selection properties">
        <p-diagram-label-ui />
        <p-diagram-transform-ui />
        <p-diagram-arrange-ui />
        <p-diagram-connector-properties-ui />
    </aside>
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
