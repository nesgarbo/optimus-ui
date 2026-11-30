import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-performance-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Choose virtualization and output budgets for your workload, then measure the actual scene, content and browser conditions. Record counts, mount caps and resource limits describe different boundaries. None of them alone establishes
                sustained frame time, completed paint or retained-heap behavior.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Set the rich-view caps on the viewport. Keep saved content in the store, because node views can be destroyed and mounted again. This skeleton assumes an initialized <i>store</i> with the page <i>page</i>;
                <a routerLink="/diagram" fragment="architecture-first-diagram" class="doc-link">First Diagram</a> shows the model creation and the disposal of a store.
            </p>
            <p>
                Virtualization controls the rich node and connector components that are mounted. It does not remove records from the model, and the other queried geometry is drawn in aggregate SVG runs. Pass the <i>virtualization</i> input a stable
                options object.
            </p>
        </app-docsectiontext>
    `
})
export class PerformanceUsageDoc {
    code = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <!-- Node content definitions -->
    <p-diagram-viewport label="Review workflow" [virtualization]="{ maxNodes: 160, maxConnectors: 300 }" style="height: 24rem">
        <!-- Optional viewport overlays -->
    </p-diagram-viewport>
</p-diagram-root>`
    };
}
