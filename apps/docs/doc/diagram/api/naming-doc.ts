import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-api-naming-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The primary entry uses <i>DiagramNode</i>, <i>DiagramConnector</i>, <i>DiagramLabel</i> and <i>DiagramPort</i> for the Angular rendering classes. Import their model interfaces from the types entry as <i>DiagramNodeRecord</i>,
                <i>DiagramConnectorRecord</i>, <i>DiagramLabelRecord</i> and <i>DiagramPortRecord</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The <i>DiagramNode</i> import belongs in the <i>imports</i> of an Angular component that uses that rendering part directly. The <i>node</i> value belongs in a model or a store command.</p>
        </app-docsectiontext>
    `
})
export class ApiNamingDoc {
    code = {
        typescript: `import { DiagramNode } from '@openng/optimus-ui/diagram';
import type { DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';

const node: DiagramNodeRecord = {
    id: 'task',
    pageId: 'page',
    layerId: 'layer',
    type: 'rectangle',
    bounds: { x: 40, y: 40, width: 160, height: 80 },
    rotation: 0,
    ports: [],
    labels: []
};`
    };
}
