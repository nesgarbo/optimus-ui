import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-grouping-task-projection-preserve-a-valid-layout-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Projection column IDs refer to configured root columns. Column orders are distinct nonnegative integers, and explicit widths are positive finite pixels that satisfy a declared minimum. An empty root columns array shows no grid
                columns.
            </p>
            <p>
                Unsupported filters, invalid column state, and invalid row heights produce diagnostics and retain the previous valid presentation. Text sorting and search use the root locale. Projection never changes the complete graph supplied to
                the Store.
            </p>
        </app-docsectiontext>
    `
})
export class GanttGroupingTaskProjectionPreserveAValidLayoutDoc {}
