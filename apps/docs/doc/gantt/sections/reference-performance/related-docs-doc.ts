import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-performance-related-docs-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <ul>
                <li><a [routerLink]="'/gantt/features/performance/virtualization'" class="doc-link">Virtualization</a></li>
                <li><a [routerLink]="'/gantt/features/performance/worker'" class="doc-link">Worker</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class GanttReferencePerformanceRelatedDocsDoc {}
