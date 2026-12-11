import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-examples-museum-installation-review-crew-assignments-and-object-checks-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <strong>Mount works</strong> starts selected. Use the arrow keys to move through the grid and compare crew assignments. Turn on <strong>Object checklist</strong> to see what to verify for each object. Choose
                <strong>Find inspection</strong> to jump to the registrar’s milestone.
            </p>
            <p>
                The crew pills show initials on short bars and add the crew member and role when there is room. In checklist mode, short bars show a dot. The grid keeps the work item and object visible in both modes. Hover over or focus a bar to read
                its full checklist. <a [routerLink]="'/gantt/features/customization/taskbar-templates'" class="doc-link">Task bar templates</a>
            </p>
        </app-docsectiontext>
    `
})
export class GanttExamplesMuseumInstallationReviewCrewAssignmentsAndObjectChecksDoc {}
