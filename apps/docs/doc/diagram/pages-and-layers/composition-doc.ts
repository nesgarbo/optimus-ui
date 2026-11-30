import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-pages-and-layers-composition-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>DiagramPagesUI</i> and <i>DiagramLayersUI</i> consume the workspace host and present its page and layer choices. Pages have independent coordinate spaces. Layers order, hide and lock content inside a page. Your application owns the
                active page and the insertion layer; the model stores their records and the saved edits.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class PagesAndLayersCompositionDoc {
    code = {
        typescript: `import { DiagramLayersUI, DiagramPagesUI } from '@openng/optimus-ui/diagram';`,
        html: `<p-diagram-root diagramWorkspace [store]="store" [pageId]="pageId" [activeLayerId]="layerId" (pageChange)="pageId = $event" (layerChange)="layerId = $event">
    <p-diagram-pages-ui />
    <p-diagram-layers-ui />
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
