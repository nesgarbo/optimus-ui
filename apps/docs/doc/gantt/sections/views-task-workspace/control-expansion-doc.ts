import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-views-task-workspace-control-expansion-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Bind <i>expanded</i> when your application owns the open summaries. Pass project-qualified task references and handle <i>expandedChange</i>, or use two-way binding. An explicit empty array collapses the summaries. Omission initially
                expands them. Changing expansion leaves the authored parent and child records intact.
            </p>
        </app-docsectiontext>
    `
})
export class GanttViewsTaskWorkspaceControlExpansionDoc {}
