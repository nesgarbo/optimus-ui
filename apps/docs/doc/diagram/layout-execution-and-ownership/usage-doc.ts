import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-layout-execution-and-ownership-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Start with the default cooperative executor that the family demos use. Add a worker when the graphs and the responsiveness your application needs justify the cost of its asset and deployment setup. The provider computes positions; the
                controller owns the input capture, rejects stale results, validates and makes one transaction.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                This skeleton assumes an initialized <i>store</i> with the page <i>page</i>, as built in the first diagram of the architecture page. Expose the provider on the component, for example
                <i>readonly layeredDiagramLayout = layeredDiagramLayout</i>.
            </p>
        </app-docsectiontext>
    `
})
export class LayoutExecutionAndOwnershipUsageDoc {
    code = {
        typescript: `import { DiagramLayout, DiagramModule, layeredDiagramLayout } from '@openng/optimus-ui/diagram';
import type { DiagramLayoutOptions } from '@openng/optimus-ui/types/diagram';

const options: DiagramLayoutOptions = { direction: 'right' };`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page" [diagramLayout]="options" [provider]="layeredDiagramLayout" #layout="diagramLayout">
    <button type="button" (click)="layout.run()">Run layout</button>
    <button type="button" (click)="layout.cancel()">Cancel</button>
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
