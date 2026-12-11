import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-tasks-task-tooltips-choose-the-tooltip-content-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use <i>pGanttTooltipDef</i> to supply application text. Pass a task kind for an exact match or omit it for a fallback. The <a [routerLink]="'/gantt/features/customization/tooltips'" class="doc-link">custom tooltip demo</a> adds the
                lead and review notes to the task description. Keep editing actions in an editor or toolbar.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesTasksTaskTooltipsChooseTheTooltipContentDoc {}
