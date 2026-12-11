import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-views-timeline-scales-find-a-task-outside-the-visible-time-window-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use <i>GanttTimeline.reveal(task)</i> or the root's <i>reveal(task)</i> action with the project and task IDs. The Timeline controls which time cells to render around the viewport. If you need a fixed reporting range, set the scope on
                <a [routerLink]="'/gantt/features/data-export/visual-output'" class="doc-link">visual output</a>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttViewsTimelineScalesFindATaskOutsideTheVisibleTimeWindowDoc {}
