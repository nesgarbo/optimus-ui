import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-responsive-behavior-related-docs-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <ul>
                <li><a [routerLink]="'/gantt/views/task-workspace'" class="doc-link">Task Workspace</a></li>
                <li><a [routerLink]="'/gantt/reference/accessibility'" class="doc-link">Accessibility</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class GanttReferenceResponsiveBehaviorRelatedDocsDoc {}
