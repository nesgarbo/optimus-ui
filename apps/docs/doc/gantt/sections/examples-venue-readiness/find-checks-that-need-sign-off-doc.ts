import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-examples-venue-readiness-find-checks-that-need-sign-off-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Turn on <strong>Outstanding checks only</strong> to keep checks in review or blocked. The toolbar reports the number of outstanding checks. Look for the <strong>Doors on hold</strong> milestone on doors day. Focus or hover over
                <strong>Inspect rig points</strong> to read the blocker and its sign-off owner.
            </p>
            <p>
                The grid shows the area and sign-off state. The hollow timeline bars show a status icon and, where there is room, the checking team. A dashed outline marks blocked work. The summary totals the checks still open.
                <a [routerLink]="'/gantt/features/customization/cells-headers'" class="doc-link">Customize columns, cells, and headers</a>
            </p>
        </app-docsectiontext>
    `
})
export class GanttExamplesVenueReadinessFindChecksThatNeedSignOffDoc {}
