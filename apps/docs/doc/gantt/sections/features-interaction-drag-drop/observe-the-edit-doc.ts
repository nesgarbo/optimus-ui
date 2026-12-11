import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-interaction-drag-drop-observe-the-edit-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The root publishes <i>taskDragStart</i>, <i>taskDrag</i>, and <i>taskDragStop</i> with readonly task data and candidate bounds. Resize emits <i>taskResizeStart</i>, <i>taskResize</i>, and <i>taskResizeStop</i>. Observe
                <i>commit</i> for an accepted authored edit. In controlled mode, the host still needs to accept the proposed revision. See <a [routerLink]="'/gantt/reference/events'" class="doc-link">Events</a> for the root outputs.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesInteractionDragDropObserveTheEditDoc {}
