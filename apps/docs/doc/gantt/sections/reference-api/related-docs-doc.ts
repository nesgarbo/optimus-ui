import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-api-related-docs-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <ul>
                <li><a [routerLink]="'/gantt/getting-started/setup'" class="doc-link">Setup</a></li>
                <li><a [routerLink]="'/gantt/getting-started/architecture'" class="doc-link">Architecture</a></li>
                <li><a [routerLink]="'/gantt/features/scheduling/controlled-state'" class="doc-link">Controlled State</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class GanttReferenceApiRelatedDocsDoc {}
