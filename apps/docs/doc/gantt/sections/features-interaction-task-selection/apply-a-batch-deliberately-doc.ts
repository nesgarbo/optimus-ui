import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-interaction-task-selection-apply-a-batch-deliberately-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Read the selected references when building a transaction for bulk progress or another authored change. Selection alone creates no history entry. The
                <a [routerLink]="'/gantt/features/scheduling/task-authoring'" class="doc-link">authoring demo</a> exposes a bulk action for selected tasks. For tabular input,
                <a [routerLink]="'/gantt/features/interaction/clipboard'" class="doc-link">preview a paste</a> before applying it.
            </p>
            <p>For every selection key by part, see <a [routerLink]="'/gantt/reference/keyboard'" fragment="select-tasks" class="doc-link">Keyboard reference</a>.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesInteractionTaskSelectionApplyABatchDeliberatelyDoc {}
