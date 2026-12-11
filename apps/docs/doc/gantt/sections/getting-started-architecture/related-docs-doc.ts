import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-getting-started-architecture-related-docs-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <ul>
                <li><a [routerLink]="'/gantt/getting-started/setup'" class="doc-link">Setup</a></li>
                <li><a [routerLink]="'/gantt/getting-started/llms'" class="doc-link">LLMs</a></li>
                <li><a [routerLink]="'/gantt/reference/slots-contexts'" class="doc-link">Slots and contexts</a></li>
                <li><a [routerLink]="'/gantt/reference/api'" class="doc-link">API</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedArchitectureRelatedDocsDoc {}
