import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-interaction-task-selection-collapsed-and-filtered-tasks-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Selection is application state, so collapsing a summary or filtering rows doesn't deselect the tasks it hides. A range, Shift+Up or Shift+Down, and Ctrl or Cmd+A add only rows in the current row list. Rows that virtualization hasn't
                mounted yet count as part of the list.
            </p>
            <p>
                Keys and toolbar commands act only on selected tasks in the current row list. The link and row action keys, <strong>Link tasks</strong>, <strong>Unlink tasks</strong>, the copied toolbar's outline and clipboard commands, and the
                <strong>Plan tools</strong> skip hidden tasks. The keys and link commands say in the root's live region how many tasks they skipped. Deleting a visible summary still deletes its collapsed children, because they belong to its subtree.
            </p>
            <p>In Timeline link mode, a click still completes the link, with or without a modifier. Escape first cancels a running drag or link mode. Only a free Escape clears the selection.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesInteractionTaskSelectionCollapsedAndFilteredTasksDoc {}
