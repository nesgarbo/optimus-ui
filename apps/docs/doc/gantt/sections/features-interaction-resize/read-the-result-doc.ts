import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-interaction-resize-read-the-result-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>taskResizeStart</i>, <i>taskResize</i>, and <i>taskResizeStop</i> report the resize phase and the <i>start</i> or <i>finish</i> edge. Read accepted dates after the <i>commit</i> notification. An invalid resize can end without a
                commit. See <a [routerLink]="'/gantt/features/scheduling/task-authoring'" class="doc-link">Add and edit tasks</a> for the editor alternative.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesInteractionResizeReadTheResultDoc {}
