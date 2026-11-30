import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-workshop-board-adapt-the-example-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The page component configures the shared drawing board component with its own model, title and section links, through an injection token. Replace the synthetic fixture with your own scenario. Each mounted board owns its store and
                disposes it when destroyed.
            </p>
            <p>
                Drawing uses <i>session.drawing</i>, text and styling use <i>session.content</i> and the arrangement buttons use <i>pDiagramCommand</i>. Group and Ungroup call <i>session.structure</i>, which keeps world positions while it changes
                ownership. The example adds no alternative geometry, history or selection engine.
            </p>
            <p>Notes are rectangular nodes with custom content and a paper treatment, and their color implies no workflow state. The board has no collaboration, network storage, freehand pen or application execution.</p>
        </app-docsectiontext>
    `
})
export class WorkshopBoardAdaptTheExampleDoc {}
