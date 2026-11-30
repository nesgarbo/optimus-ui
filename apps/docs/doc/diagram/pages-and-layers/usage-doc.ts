import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-pages-and-layers-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Attach the <i>diagramWorkspace</i> directive to the root to provide the workspace to independently placed controls. Initialize <i>pageId</i> and <i>layerId</i> to existing records on the same page. <i>DiagramModule</i> does not
                include the workspace host; import <i>DiagramWorkspaceHost</i> from the diagram entry.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>This skeleton assumes an initialized <i>store</i> with a page called <i>page</i>; the first diagram of the architecture page shows how to create the model, load the styles and dispose of the store.</p>
        </app-docsectiontext>
    `
})
export class PagesAndLayersUsageDoc {
    code = {
        typescript: `import { DiagramModule, DiagramWorkspaceHost } from '@openng/optimus-ui/diagram';`,
        html: `<p-diagram-root diagramWorkspace [store]="store" [pageId]="pageId" [activeLayerId]="layerId" (pageChange)="pageId = $event" (layerChange)="layerId = $event">
    <!-- Application page and layer controls -->
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
