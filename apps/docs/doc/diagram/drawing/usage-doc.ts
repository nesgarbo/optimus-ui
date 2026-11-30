import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-drawing-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Drawing creates a node from a type and a destination. The pointer sizes it, and the release asks the drawing editor to commit one history step. Activate the tool from a mounted control with <i>session.setDrawingTool(spec)</i>, then
                draw in the viewport. A preview that is cancelled never reaches the model.
            </p>
            <p>
                This skeleton assumes an initialized <i>store</i> with the page <i>page</i>. The destination layer has to exist on the active page. Create the model, import the styles and dispose the store as shown in the first diagram of the
                architecture page.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>A palette inserts predefined nodes or a captured graph, which is a separate workflow. The drawing tool only creates one node of the chosen type, sized by the user or by explicit bounds.</p>
        </app-docsectiontext>
    `
})
export class DrawingUsageDoc {
    code = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <button type="button" (click)="root.session().setDrawingTool({ type: 'ellipse', layerId: 'layer' })">Draw ellipse</button>
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
