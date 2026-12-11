import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-customization-ui-parts-related-docs-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <ul>
                <li><a [routerLink]="'/gantt/features/customization/toolbar'" class="doc-link">Toolbar</a></li>
                <li><a [routerLink]="'/gantt/features/customization/editor'" class="doc-link">Editor</a></li>
                <li><a [routerLink]="'/gantt/features/customization/resource-ui'" class="doc-link">Resource UI</a></li>
                <li><a [routerLink]="'/gantt/features/data-export/visual-output'" class="doc-link">Visual Output</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationUiPartsRelatedDocsDoc {}
