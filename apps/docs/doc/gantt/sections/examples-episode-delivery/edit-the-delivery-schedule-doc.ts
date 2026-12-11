import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-examples-episode-delivery-edit-the-delivery-schedule-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Turn <strong>Show progress labels</strong> off to hide percentages while keeping the grid meters and timeline fills. Drag the finish edge of <strong>Picture edit</strong> and watch its successors move. Connect
                <strong>Cover artwork</strong> to <strong>Master approved</strong> using the link handles, then select <strong>Undo</strong> to reverse the last edit.
            </p>
            <p>
                The grid puts progress next to each track code. The gradient bars show completed work along their bottom edge. <strong>Cover artwork</strong> uses two planned intervals, and the progress fill leaves the gap open. Focus or hover over
                <strong>Master approved</strong> for the distribution handoff. <a [routerLink]="'/gantt/features/customization/taskbar-templates'" class="doc-link">Task bar templates</a>
            </p>
        </app-docsectiontext>
    `
})
export class GanttExamplesEpisodeDeliveryEditTheDeliveryScheduleDoc {}
