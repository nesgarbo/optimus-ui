import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-tree-shaking-optional-entries-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Import the optional operations (<i>queryGanttLoad</i>, the MSPDI and XLSX interchange, the report output, and the Worker runtime) from <i>&#64;openng/optimus-ui/gantt</i> in the feature that uses them. A lazy route keeps them out of
                the initial bundle.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceTreeShakingOptionalEntriesDoc {}
