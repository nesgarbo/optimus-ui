import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-responsive-behavior-mobile-guidance-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Keep custom controls and cell content inside the allocated rows and columns. Check the app at narrow widths and with RTL enabled. See
                <a [routerLink]="'/gantt/grouping/task-projection'" class="doc-link">Group and filter task rows</a> for a compact column layout.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceResponsiveBehaviorMobileGuidanceDoc {}
