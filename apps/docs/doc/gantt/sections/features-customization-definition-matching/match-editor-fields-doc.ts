import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-customization-definition-matching-match-editor-fields-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The editor renders the exact sections you supply in field order. It uses the general fallback when there are no exact sections. See the
                <a [routerLink]="'/gantt/features/customization/editor'" class="doc-link">custom task editor</a> for a name definition.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationDefinitionMatchingMatchEditorFieldsDoc {}
