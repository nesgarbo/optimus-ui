import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-labels-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Include <i>title</i> in a saved node’s <i>labels</i> array, or create a connector label with the path placement described below. The viewport renders them automatically; adding a <i>p-diagram-label</i> for each record would duplicate
                rendering.
            </p>
            <p>This skeleton assumes an initialized <i>store</i> with page <i>page</i>. Use First Diagram for model creation, style imports and store disposal.</p>
            <p>
                A label is saved scene text owned by a node or connector. Each label has its own ID and text, so an owner can carry a title plus several annotations. Label text is separate from <i>node.data.title</i> and from the Angular HTML in a
                node template.
            </p>
        </app-docsectiontext>
    `
})
export class LabelsUsageDoc {
    code1 = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';
import type { DiagramLabelRecord } from '@openng/optimus-ui/types/diagram';`
    };
    code2 = {
        typescript: `const title: DiagramLabelRecord = {
    id: 'review-title',
    text: 'Review request',
    position: { x: 0, y: 0 },
    layout: 'centered-inside'
};`
    };
    code3 = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
