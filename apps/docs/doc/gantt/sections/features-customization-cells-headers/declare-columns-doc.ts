import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-customization-cells-headers-declare-columns-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Set the root's <i>columns</i> input to an array of <i>GanttColumn</i> entries. Give each column a stable ID, a header, and a built-in or custom value. Use the column declaration for width and locking. Use the root's
                <i>projection</i> for view-specific sorting, order, and visibility.
            </p>
            <p>To edit a task, focus its Grid cell and press <strong>F2</strong>. The <a [routerLink]="'/gantt/features/tasks/task-editor-dialog'" class="doc-link">task editor</a> receives the task's draft through <i>pGanttEditorDef</i>.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationCellsHeadersDeclareColumnsDoc {}
