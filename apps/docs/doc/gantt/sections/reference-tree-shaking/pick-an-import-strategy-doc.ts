import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-tree-shaking-pick-an-import-strategy-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Use <i>GanttModule</i> for the complete Gantt composition. For a feature that uses a subset of Gantt, import the standalone parts its template uses. A lazy route can use either approach.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceTreeShakingPickAnImportStrategyDoc {}
