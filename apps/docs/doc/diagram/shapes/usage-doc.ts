import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-shapes-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Include <i>node</i> in the model passed to <i>createDiagramStore</i>. Its <i>type</i> and bounds choose the shape and size. The viewport renders the saved geometry; optional symbol artwork uses a registry or an embedded definition.</p>
            <p>This skeleton assumes an initialized <i>store</i> with page <i>page</i>. Use First Diagram for model creation, style imports and store disposal.</p>
            <p>Use a rectangle, ellipse or diamond for a basic node. Use a symbol when the node needs a flowchart drawing or reusable artwork. The visible drawing and the boundary used for picking and docking are separate choices.</p>
        </app-docsectiontext>
    `
})
export class ShapesUsageDoc {
    code1 = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';
import type { DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';`
    };
    code2 = {
        typescript: `const node: DiagramNodeRecord = {
    id: 'decision',
    type: 'diamond',
    pageId: 'page',
    layerId: 'layer',
    bounds: { x: 0, y: 0, width: 160, height: 120 },
    rotation: 0,
    ports: [],
    labels: []
};`
    };
    code3 = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
