import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-grid-timeline-serpentine-and-neural-layouts-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Initialize <i>options.structured</i> with a kind and the complete unit membership from one of the examples below. The IDs above match the first runnable example; supply matching saved records or replace them with the IDs of your
                graph. Use <i>structuredDiagramLayout</i> with a discriminated <i>structured</i> option. Each mode needs every visible direct scope unit exactly once, and an unknown, missing or duplicate ID fails before any position is committed. The
                provider keeps the authored edges and never generates the business data of a chart.
            </p>
            <p>
                This skeleton assumes an initialized <i>store</i> with the page <i>page</i>, as built in the first diagram of the architecture page. Expose the provider on the component, for example
                <i>readonly structuredDiagramLayout = structuredDiagramLayout</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class GridTimelineSerpentineAndNeuralLayoutsUsageDoc {
    code = {
        typescript: `import { DiagramLayout, DiagramModule, structuredDiagramLayout } from '@openng/optimus-ui/diagram';
import type { DiagramLayoutOptions } from '@openng/optimus-ui/types/diagram';

const options: DiagramLayoutOptions = {
    direction: 'down',
    structured: {
        kind: 'grid',
        rows: 2,
        columns: 4,
        slots: [
            { id: 'Hydrogen', row: 0, column: 0 },
            { id: 'Helium', row: 0, column: 3 },
            { id: 'Lithium', row: 1, column: 0 },
            { id: 'Beryllium', row: 1, column: 1 }
        ]
    }
};`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page" [diagramLayout]="options" [provider]="structuredDiagramLayout" #layout="diagramLayout">
    <button type="button" (click)="layout.run()">Run layout</button>
    <button type="button" (click)="layout.cancel()">Cancel</button>
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
