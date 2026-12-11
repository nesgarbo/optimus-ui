import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-theming-related-docs-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <ul>
                <li><a [routerLink]="'/gantt/getting-started/setup'" class="doc-link">Setup</a></li>
                <li><a [routerLink]="'/gantt/features/customization/style'" class="doc-link">Style</a></li>
                <li><a [routerLink]="'/gantt/reference/data-attributes'" class="doc-link">Data Attributes</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class GanttReferenceThemingRelatedDocsDoc {}
