import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-spiral-funnel-and-fishbone-layouts-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Initialize <i>options.specialized</i> with a kind and the explicit order or relationships it needs. The IDs above match the first runnable example. Use <i>specializedDiagramLayout</i> with explicit <i>specialized</i> mode data: every
                visible scope unit needs one role in that data. The provider positions saved units; it does not resize shapes, calculate conversions or infer causes.
            </p>
            <p>
                This skeleton assumes an initialized <i>store</i> with the page <i>page</i>, as built in the first diagram of the architecture page. Expose the provider on the component, for example
                <i>readonly specializedDiagramLayout = specializedDiagramLayout</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class SpiralFunnelAndFishboneLayoutsUsageDoc {
    code = {
        typescript: `import { DiagramLayout, DiagramModule, specializedDiagramLayout } from '@openng/optimus-ui/diagram';
import type { DiagramLayoutOptions } from '@openng/optimus-ui/types/diagram';

const options: DiagramLayoutOptions = { direction: 'right', specialized: { kind: 'spiral', order: Array.from({ length: 12 }, (_, i) => 'Stage-' + (i + 1)), clockwise: true } };`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page" [diagramLayout]="options" [provider]="specializedDiagramLayout" #layout="diagramLayout">
    <button type="button" (click)="layout.run()">Run layout</button>
    <button type="button" (click)="layout.cancel()">Cancel</button>
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
