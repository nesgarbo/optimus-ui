import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-scheduling-critical-path-interpret-slack-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>slack.total</i> measures room against the schedule's bound. <i>slack.free</i> measures room before a successor is affected. Read each value with its sign, bound, and working calendar. <i>targetSlack</i> measures against a deadline
                or project target. Keep it separate in any task inspection panel. A missing value indicates unavailable analysis.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesSchedulingCriticalPathInterpretSlackDoc {}
