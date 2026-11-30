import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-hierarchical-layout-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Choose a direction and the spacing for a saved directed graph. Placement and connector routing are separate pieces of work. Use <i>layeredDiagramLayout</i> for directed graphs with branches, joins, several roots or cycles: it ranks
                the graph, orders the nodes inside each rank and assigns positions. It keeps the direction, path type and waypoints of every saved connector, the rendered endpoints follow the moved nodes, and the geometry local to a container follows
                its owner.
            </p>
            <p>
                This skeleton assumes an initialized <i>store</i> with the page <i>page</i>, as built in the first diagram of the architecture page. Expose the provider on the component, for example
                <i>readonly layeredDiagramLayout = layeredDiagramLayout</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class HierarchicalLayoutUsageDoc {
    code = {
        typescript: `import { DiagramLayout, DiagramModule, layeredDiagramLayout } from '@openng/optimus-ui/diagram';
import type { DiagramLayoutOptions } from '@openng/optimus-ui/types/diagram';

const options: DiagramLayoutOptions = { direction: 'right', rankGap: 64, nodeGap: 32, componentGap: 96 };`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page" [diagramLayout]="options" [provider]="layeredDiagramLayout" #layout="diagramLayout">
    <button type="button" (click)="layout.run()">Run layout</button>
    <button type="button" (click)="layout.cancel()">Cancel</button>
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
