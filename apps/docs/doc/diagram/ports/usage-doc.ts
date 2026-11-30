import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-ports-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The saved node must declare its ports. Inside <i>pDiagramNodePortsDef</i>, <i>pDiagramPort</i> measures the button center and registers the same button as its connection control. It does not create a port record.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>This skeleton assumes an initialized <i>store</i> with page <i>page</i>. Use First Diagram for model creation, style imports and store disposal.</p>
            <p>A port is a named attachment point on a node. Put the port in the node's <i>ports</i> array, then reference its ID in a connector endpoint. Use stable port IDs so connections continue to identify the same attachment after an edit.</p>
        </app-docsectiontext>
    `
})
export class PortsUsageDoc {
    code1 = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <ng-container *pDiagramNodeDef="'task'; let node = node">
        <strong>{{ node.data?.['title'] }}</strong>
    </ng-container>
    <ng-container *pDiagramNodePortsDef="'task'; let ports = ports">
        @for (port of ports; track port.id) {
        <button type="button" class="port-button" [pDiagramPort]="port.id" [style.left.px]="port.position.x" [style.top.px]="port.position.y" [attr.aria-label]="'Connect ' + port.id"></button>
        }
    </ng-container>
    <p-diagram-viewport />
</p-diagram-root>`
    };
    code3 = {
        scss: `.port-button {
    position: absolute;
    width: 10px;
    height: 10px;
    padding: 0;
    transform: translate(-50%, -50%);
    border: 1px solid currentColor;
    border-radius: 50%;
    background: var(--p-diagram-node-background, #fff);
}`
    };
}
