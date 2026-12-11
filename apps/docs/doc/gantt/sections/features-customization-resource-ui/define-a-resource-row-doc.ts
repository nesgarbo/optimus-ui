import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { code as l1Code } from '../../listings/resource-workload-demo-cb95b2';
import { code as l2Code } from '../../listings/gantt-scenario-layout-d95ad5';
import { code as l3Code } from '../../listings/gantt-demo-controls-c21ddf';
import { code as l4Code } from '../../listings/gantt-demo-control-row-aceac7';
import { code as l5Code } from '../../listings/resource-workload-plan-7985b7';
import { ResourceWorkloadDemo } from '../../demos/features-customization-resource-ui-resource-workload-demo';

@Component({
    selector: 'gantt-features-customization-resource-ui-define-a-resource-row-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, ResourceWorkloadDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Import <i>GanttModule</i> from <i>&#64;openng/optimus-ui/gantt</i> to use the resource panel and its templates. Place a <i>pGanttResourceDef</i> template inside <i>&lt;p-gantt-resource-panel&gt;</i>. Match a resource kind or omit the
                kind for a fallback.
            </p>
            <p>
                The <strong>Field crew</strong> can supply one unit of work. <strong>Survey site</strong> and <strong>Install equipment</strong> both assign that crew during the same hours. The row reads <i>row.load.buckets</i> to count overloads for
                the crew's project-qualified resource ID. The Inspection crew provides a within-capacity comparison.
            </p>
            <p>
                Switch between <strong>Resources</strong> and <strong>Assignments</strong> to see the stock badge beside both levels of detail. The badge summarizes the project horizon in the Gantt display zone. <strong>Load interval</strong> and
                <strong>Report time zone</strong> change the separate histogram. <strong>Tasks</strong> returns to the task chart.
            </p>
        </app-docsectiontext>
        <div class="card">
            <resource-workload-demo />
        </div>
        <p class="doc-section-file"><strong>ResourceWorkloadDemo.ts</strong></p>
        <app-code [code]="l1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttScenarioLayout.ts</strong></p>
        <app-code [code]="l2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControls.ts</strong></p>
        <app-code [code]="l3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControlRow.ts</strong></p>
        <app-code [code]="l4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>ResourceWorkloadPlan.ts</strong></p>
        <app-code [code]="l5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class GanttFeaturesCustomizationResourceUiDefineAResourceRowDoc {
    readonly l1: Code = l1Code;
    readonly l2: Code = l2Code;
    readonly l3: Code = l3Code;
    readonly l4: Code = l4Code;
    readonly l5: Code = l5Code;
}
