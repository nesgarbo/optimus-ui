import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-force-layout-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Force placement accepts cyclic graphs; bound the iterations and the node counts for the workload of your application. Use <i>forceDiagramLayout</i> for a connected network whose meaning is not a ranked tree. It uses cooled spring
                placement, bounded spatial repulsion and an exact footprint separation. The edge direction stays saved, but it does not decide a main-axis rank direction.
            </p>
            <p>
                This skeleton assumes an initialized <i>store</i> with the page <i>page</i>, as built in the first diagram of the architecture page. Expose the provider on the component, for example
                <i>readonly forceDiagramLayout = forceDiagramLayout</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class ForceLayoutUsageDoc {
    code = {
        typescript: `import { DiagramLayout, DiagramModule, forceDiagramLayout } from '@openng/optimus-ui/diagram';
import type { DiagramLayoutOptions } from '@openng/optimus-ui/types/diagram';

const options: DiagramLayoutOptions = { force: { seed: 1, iterations: 150, idealLength: 120, convergence: 0.1 }, nodeGap: 32, componentGap: 96 };`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page" [diagramLayout]="options" [provider]="forceDiagramLayout" #layout="diagramLayout">
    <button type="button" (click)="layout.run()">Run layout</button>
    <button type="button" (click)="layout.cancel()">Cancel</button>
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
