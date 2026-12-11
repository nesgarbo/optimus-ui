import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-examples-accessible-large-plan-export-another-plan-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The <a [routerLink]="'/gantt/features/data-export/visual-output'" class="doc-link">Visual output</a> example uses a separate 41-task plan to demonstrate complete-plan SVG, PNG, JPEG, and PDF. It includes collapsed and unmounted rows
                in the export.
            </p>
            <p>
                See <a [routerLink]="'/gantt/reference/accessibility'" class="doc-link">Accessibility</a> for host responsibilities and <a [routerLink]="'/gantt/reference/performance'" class="doc-link">Performance</a> for workload and measurement
                boundaries.
            </p>
        </app-docsectiontext>
    `
})
export class GanttExamplesAccessibleLargePlanExportAnotherPlanDoc {}
