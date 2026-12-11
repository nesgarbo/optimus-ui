import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-tasks-hierarchy-author-the-outline-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A task's <i>parentId</i> points to its parent in the same project, or is <i>null</i> for a top-level task. Give siblings distinct nonnegative <i>order</i> values. Keep the optional WBS text separate from the parent and order fields. A
                summary's scheduled bounds derive from its descendants.
            </p>
            <p>Use the <i>move-task</i> command with the project-qualified task reference, the new parent ID, and the new sibling order. The copied toolbar offers outline actions for the selected task.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesTasksHierarchyAuthorTheOutlineDoc {}
