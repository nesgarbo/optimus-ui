import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-virtualization-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Virtualization controls how many rich node and connector components are mounted. It never removes records from the model. Everything else that the query finds is drawn in aggregate SVG runs. Use the
                <i>virtualization</i> input of the viewport with a stable options object.
            </p>
            <p>
                This skeleton assumes an initialized <i>store</i> with the page <i>page</i>. Create the model, import the styles and dispose the store as shown in the first diagram of the architecture page. Fit a large graph into the viewport, zoom
                in for rich node content, and reveal offscreen records without taking them out of the model.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class VirtualizationUsageDoc {
    code = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <!-- Node content definitions -->
    <p-diagram-viewport label="Review workflow" [virtualization]="{ maxNodes: 160, maxConnectors: 300 }" style="height: 24rem">
        <!-- Optional viewport overlays -->
    </p-diagram-viewport>
</p-diagram-root>`
    };
}
