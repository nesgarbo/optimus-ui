import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-pert-bracket-and-family-layouts-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                This skeleton chooses bracket placement. PERT uses <i>layeredDiagramLayout</i>, and family placement uses <i>familyDiagramLayout</i> with authored union junctions. The examples have different input contracts: PERT uses the schedule
                arithmetic of the application with the layered provider, while bracket and family use dedicated built-in providers with explicit advancement and relationship rules.
            </p>
            <p>
                This skeleton assumes an initialized <i>store</i> with the page <i>page</i>, as built in the first diagram of the architecture page. Expose the provider on the component, for example
                <i>readonly bracketDiagramLayout = bracketDiagramLayout</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class PertBracketAndFamilyLayoutsUsageDoc {
    code = {
        typescript: `import { DiagramLayout, DiagramModule, bracketDiagramLayout } from '@openng/optimus-ui/diagram';
import type { DiagramLayoutOptions } from '@openng/optimus-ui/types/diagram';

const options: DiagramLayoutOptions = { direction: 'right', bracket: { leafOrder: ['Falcons', 'Owls', 'Foxes', 'Otters'] } };`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page" [diagramLayout]="options" [provider]="bracketDiagramLayout" #layout="diagramLayout">
    <button type="button" (click)="layout.run()">Run layout</button>
    <button type="button" (click)="layout.cancel()">Cancel</button>
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
