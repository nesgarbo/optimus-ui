import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { code as l1Code } from '../../listings/plan-style-demo-d22098';
import { code as l2Code } from '../../listings/gantt-demo-controls-c21ddf';
import { code as l3Code } from '../../listings/gantt-demo-control-row-aceac7';
import { code as l4Code } from '../../listings/gantt-scenario-layout-d95ad5';
import { PlanStyleDemo } from '../../demos/features-customization-style-plan-style-demo';

@Component({
    selector: 'gantt-features-customization-style-apply-an-override-to-one-chart-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, PlanStyleDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Load the structural CSS and theme mapping before your application overrides. Add a class to the Gantt root you want to style and set the Gantt variables under that class. The crane refit example ships two complete themes.
                <strong>Harbor</strong> is a night-shift port palette with teal work bars and signal-orange milestones. <strong>Ledger</strong> is a warm paper planning sheet with terracotta bars and olive milestones. Each theme sets a task radius,
                dependency color, and coordinated colors for the chart.
            </p>
            <p>
                Write each color as a <i>light-dark()</i> pair and set the chart's <i>color-scheme</i> from the showcase's <i>.p-dark</i> class. Pair a darker bar and progress fill with light text in light mode, and lighter fills with dark text in
                dark mode. Set the task fill, progress fill, and task text together so the label stays readable across the progress boundary. A variable can hold any CSS background: Harbor hatches non-working days with a repeating gradient.
            </p>
            <p>
                Choose <strong>Aura</strong>, <strong>Harbor</strong>, or <strong>Ledger</strong> to compare the themes with the PrimeOne mapping. Select a row and tab to the Timeline to check selection and focus. Use the showcase theme switcher to
                compare light and dark.
            </p>
        </app-docsectiontext>
        <div class="card">
            <plan-style-demo />
        </div>
        <p class="doc-section-file"><strong>PlanStyleDemo.ts</strong></p>
        <app-code [code]="l1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControls.ts</strong></p>
        <app-code [code]="l2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControlRow.ts</strong></p>
        <app-code [code]="l3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttScenarioLayout.ts</strong></p>
        <app-code [code]="l4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class GanttFeaturesCustomizationStyleApplyAnOverrideToOneChartDoc {
    readonly l1: Code = l1Code;
    readonly l2: Code = l2Code;
    readonly l3: Code = l3Code;
    readonly l4: Code = l4Code;
}
