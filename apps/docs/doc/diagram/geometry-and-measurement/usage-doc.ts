import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-geometry-and-measurement-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The saved node must have port <i>reply</i>. Measurements describe mounted presentation geometry; saved bounds remain model data.</p>
            <p>This skeleton assumes an initialized <i>store</i> with page <i>page</i>. Use First Diagram for model creation, style imports and store disposal.</p>
            <p>
                Saved <i>bounds</i> and <i>rotation</i> describe portable authored geometry. Rich HTML content, mounted text metrics and preview geometry can change the scene without changing those records. Choose which source you need before reading
                a coordinate.
            </p>
        </app-docsectiontext>
    `
})
export class GeometryAndMeasurementUsageDoc {
    code1 = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <ng-container *pDiagramNodeDef="'measured'; let node = node">
        <strong>{{ node.data?.['title'] }}</strong>
    </ng-container>
    <ng-container *pDiagramNodePortsDef="'measured'; let ports = ports">
        @for (port of ports; track port.id) {
        <button type="button" [pDiagramPort]="port.id" [style.left.px]="port.position.x" [style.top.px]="port.position.y" style="position: absolute; transform: translate(-50%, -50%)" aria-label="Connect reply port">Reply port</button>
        }
    </ng-container>
    <p-diagram-viewport label="Measured nodes" [virtualization]="{ measureNodes: true }" style="height: 24rem">
        <!-- Optional viewport overlays -->
    </p-diagram-viewport>
</p-diagram-root>`
    };
}
