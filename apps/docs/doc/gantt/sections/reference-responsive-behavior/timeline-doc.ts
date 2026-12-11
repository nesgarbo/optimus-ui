import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-responsive-behavior-timeline-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Timeline <i>scale</i> and <i>cellWidth</i> determine the time intervals and their horizontal size. The workspace splitter changes the visible portion of the Timeline. See
                <a [routerLink]="'/gantt/views/timeline-scales'" class="doc-link">Timeline Scales</a> and <a [routerLink]="'/gantt/features/performance/virtualization'" class="doc-link">Configure virtualization</a>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceResponsiveBehaviorTimelineDoc {}
