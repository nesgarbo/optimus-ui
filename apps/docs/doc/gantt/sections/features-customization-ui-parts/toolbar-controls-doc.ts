import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-customization-ui-parts-toolbar-controls-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>gantt-toolbar-ui</i> renders every control by default. Set <i>commandIds</i> to the ids of the controls to keep. A read-only Gantt also drops every control that changes the plan. See
                <a [routerLink]="'/gantt/features/customization/toolbar'" fragment="choose-the-controls" class="doc-link">Choose the controls</a>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationUiPartsToolbarControlsDoc {}
