import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-getting-started-setup-next-steps-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Review <a [routerLink]="'/gantt/features/scheduling/controlled-state'" class="doc-link">Ownership and saving</a> to choose how your application accepts edits. Then try
                <a [routerLink]="'/gantt/features/scheduling/dependencies'" class="doc-link">Dependencies</a> and <a [routerLink]="'/gantt/features/scheduling/critical-path'" class="doc-link">Critical path</a> to see how edits affect the schedule.
            </p>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedSetupNextStepsDoc {}
