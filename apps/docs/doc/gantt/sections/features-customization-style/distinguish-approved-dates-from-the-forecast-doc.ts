import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { code as l1Code } from '../../listings/baseline-style-demo-4ebb51';
import { code as l2Code } from '../../listings/gantt-demo-controls-c21ddf';
import { code as l3Code } from '../../listings/gantt-demo-control-row-aceac7';
import { code as l4Code } from '../../listings/gantt-scenario-layout-d95ad5';
import { code as l5Code } from '../../listings/launch-plan-f3e23d';
import { BaselineStyleDemo } from '../../demos/features-customization-style-baseline-style-demo';

@Component({
    selector: 'gantt-features-customization-style-distinguish-approved-dates-from-the-forecast-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode, BaselineStyleDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Set <i>baselineIds</i> to display saved dates beneath the forecast bars. Scope a <i>data-baseline-id</i> selector to the chart and draw the approved plan as a hollow track under each bar in <i>--p-gantt-baseline-color</i>. The legend
                reuses the same variable and shape. The Timeline calculates the position and length of each mark from the saved dates. The <strong>Finish vs plan</strong> column reads the same approved dates in a cell template and compares them with
                the forecast finish.
            </p>
            <p>
                Compare <strong>Ramp survey</strong>, which finishes four hours after its approved date, with <strong>Safety check</strong>, which runs a day ahead. Drag a bar to watch its variance update. Toggle <strong>Approved baseline</strong> to
                hide or restore the saved dates. Scroll horizontally for the full comparison on a narrow screen.
            </p>
        </app-docsectiontext>
        <div class="card">
            <baseline-style-demo />
        </div>
        <p class="doc-section-file"><strong>BaselineStyleDemo.ts</strong></p>
        <app-code [code]="l1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControls.ts</strong></p>
        <app-code [code]="l2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControlRow.ts</strong></p>
        <app-code [code]="l3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttScenarioLayout.ts</strong></p>
        <app-code [code]="l4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>LaunchPlan.ts</strong></p>
        <app-code [code]="l5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>See <a [routerLink]="'/gantt/reference/theming'" class="doc-link">Theming</a> for the CSS variables and <a [routerLink]="'/gantt/reference/data-attributes'" class="doc-link">Data attributes</a> for the elements you can select.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationStyleDistinguishApprovedDatesFromTheForecastDoc {
    readonly l1: Code = l1Code;
    readonly l2: Code = l2Code;
    readonly l3: Code = l3Code;
    readonly l4: Code = l4Code;
    readonly l5: Code = l5Code;
}
