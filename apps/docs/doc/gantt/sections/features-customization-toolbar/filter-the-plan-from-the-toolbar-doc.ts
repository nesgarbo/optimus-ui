import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { code as l1Code } from '../../listings/review-filter-toolbar-demo-fe1270';
import { code as l2Code } from '../../listings/gantt-scenario-layout-d95ad5';
import { code as l3Code } from '../../listings/launch-plan-f3e23d';
import { ReviewFilterToolbarDemo } from '../../demos/features-customization-toolbar-review-filter-toolbar-demo';

@Component({
    selector: 'gantt-features-customization-toolbar-filter-the-plan-from-the-toolbar-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode, ReviewFilterToolbarDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use <i>toolbar.actions.setProjection</i> to update the Grid and Timeline together. Start with the current projection so the toolbar preserves column settings and sorting. This example uses a condition on the declared Status column and
                a separate search term. The status choices show how many work items each one matches, and a cell template turns the Status column into tags. Projection changes leave the authored plan and its history intact.
            </p>
            <p>
                Select <strong>In review</strong> to show <strong>Ramp survey</strong> in its phase. Select <strong>All work</strong>, then enter <i>safety</i> in <strong>Find work</strong> to locate <strong>Safety check</strong>. Clear the search to
                restore all rows.
            </p>
        </app-docsectiontext>
        <div class="card">
            <review-filter-toolbar-demo />
        </div>
        <p class="doc-section-file"><strong>ReviewFilterToolbarDemo.ts</strong></p>
        <app-code [code]="l1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttScenarioLayout.ts</strong></p>
        <app-code [code]="l2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>LaunchPlan.ts</strong></p>
        <app-code [code]="l3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>See <a [routerLink]="'/gantt/reference/slots-contexts'" class="doc-link">Slots and contexts</a> for the toolbar payload.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationToolbarFilterThePlanFromTheToolbarDoc {
    readonly l1: Code = l1Code;
    readonly l2: Code = l2Code;
    readonly l3: Code = l3Code;
}
