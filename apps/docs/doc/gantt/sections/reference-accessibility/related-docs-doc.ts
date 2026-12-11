import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-accessibility-related-docs-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <ul>
                <li><a [routerLink]="'/gantt/reference/keyboard'" class="doc-link">Keyboard</a></li>
                <li><a [routerLink]="'/gantt/reference/slots-contexts'" class="doc-link">Definitions and contexts</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class GanttReferenceAccessibilityRelatedDocsDoc {}
