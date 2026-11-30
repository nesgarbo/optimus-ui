import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-qualitative-venn-layout-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Initialize <i>options.venn</i> with two or three equal circle sets and the exclusive region membership, as the demos show. The IDs above match the first runnable example. Use <i>vennDiagramLayout</i> for two or three equal-circle sets
                with explicit region labels or members. The area of a circle is qualitative: it does not encode counts, and changing a count does not change an intersection area. The application owns the membership, the exclusive counts and the
                captions.
            </p>
            <p>
                This skeleton assumes an initialized <i>store</i> with the page <i>page</i>, as built in the first diagram of the architecture page. Expose the provider on the component, for example
                <i>readonly vennDiagramLayout = vennDiagramLayout</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class QualitativeVennLayoutUsageDoc {
    code = {
        typescript: `import { DiagramLayout, DiagramModule, vennDiagramLayout } from '@openng/optimus-ui/diagram';
import type { DiagramLayoutOptions } from '@openng/optimus-ui/types/diagram';

const options: DiagramLayoutOptions = {
    direction: 'right',
    nodeGap: 8,
    venn: { sets: ['Design', 'Code'], members: Array.from({ length: 4 }, (_, mask) => ({ id: 'region-' + mask, sets: ['Design', 'Code'].filter((_, i) => mask & (1 << i)) })), padding: 10 }
};`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page" [diagramLayout]="options" [provider]="vennDiagramLayout" #layout="diagramLayout">
    <button type="button" (click)="layout.run()">Run layout</button>
    <button type="button" (click)="layout.cancel()">Cancel</button>
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
