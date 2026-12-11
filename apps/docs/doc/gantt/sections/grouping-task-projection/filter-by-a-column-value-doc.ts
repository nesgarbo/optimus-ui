import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-grouping-task-projection-filter-by-a-column-value-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Use a typed <i>GanttFilter</i> on the projection to include tasks by column value. Combine conditions with <i>and</i> or <i>or</i>. A filter that finds a descendant keeps the ancestor rows needed to show it.</p>
        </app-docsectiontext>
    `
})
export class GanttGroupingTaskProjectionFilterByAColumnValueDoc {}
