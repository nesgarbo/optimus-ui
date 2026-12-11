import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-customization-ui-parts-styles-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Load the Gantt structural stylesheet and the theme mapping for either preset.</p>
            <ul>
                <li><strong>PrimeOne.</strong> Load the copied <i>gantt/assets/style/components.css</i> after the runtime styles and configure the Optimus UI theme provider.</li>
                <li><strong>Tailwind.</strong> The copied Angular templates contain the utility classes. Add the templates to Tailwind's source scan and configure the app's color tokens and dark variant.</li>
            </ul>
            <p>If you copied an earlier Tailwind preset, delete <i>gantt/assets/style/components.css</i> and its import.</p>
            <p>See <a [routerLink]="'/gantt/getting-started/setup'" fragment="load-styles-and-providers" class="doc-link">Setup</a> and <a [routerLink]="'/gantt/reference/theming'" class="doc-link">Theming</a>.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationUiPartsStylesDoc {}
