import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DefaultResourceWorkloadDemo } from '../../demos/views-resource-workload-default-resource-workload-demo';
import { L_GanttDemoControlRow_c3c089, L_GanttDemoControls_3507d3, L_GanttScenarioLayout_1e0d32, L_ResourceWorkloadPlan_c3efd5 } from '../features-d1-listings';

@Component({
    selector: 'gantt-views-resource-workload-read-the-workload-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, DefaultResourceWorkloadDemo, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Add <i>&lt;p-gantt-histogram&gt;</i> to see workload. Give it a report time zone, a range of instants, and a day, week, or month bucket. If you omit <i>resources</i>, it uses all work resources. The zone sets the bucket boundaries.
                The project and resource calendars govern the available effort inside each bucket.
            </p>
            <p>
                The histogram lists each resource once, with a row for each interval. Day labels use the report time zone and the root locale, for example <i>Mon, Nov 16</i>. Hover over a day to see its exact start and end. Week and month rows show
                their ranges in the table. The bar shows assigned work and the vertical marker shows capacity. An overload can occur within an interval even when total work fits within its total capacity. Activate <strong>Overload</strong> to select
                the tasks contributing to that resource's overload in the interval. A partial calculation shows diagnostics alongside the available data.
            </p>
            <p>
                Switch <strong>Load interval</strong> from <strong>Day</strong> to <strong>Week</strong> or <strong>Month</strong> to aggregate effort. Choose <strong>Europe/Berlin</strong> to see the day boundaries move to Berlin midnight. These
                controls change the workload report and preserve the accepted task schedule.
            </p>
        </app-docsectiontext>
        <div class="card">
            <default-resource-workload-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">DefaultResourceWorkloadDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
        <app-docsectiontext>
            <p>
                Use <a [routerLink]="'/gantt/features/customization/resource-ui'" class="doc-link">Resource UI</a> to supply resource-specific content. For a custom report, use <i>queryGanttLoad</i> with the accepted Store snapshot. The result
                includes the source revision and calculation diagnostics. Check <a [routerLink]="'/gantt/grouping/resource-records'" class="doc-link">Resource records</a> before combining assignments from different scopes.
            </p>
        </app-docsectiontext>
    `
})
export class GanttViewsResourceWorkloadReadTheWorkloadDoc {
    readonly demoMain: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { GanttDemoControls } from '@/doc/gantt/shared/GanttDemoControls';

import { ResourceWorkloadPlan, workloadWorkspace, workloadFooter } from '@/doc/gantt/shared/ResourceWorkloadPlan';

@Component({
    selector: 'default-resource-workload-demo',
    imports: [FormsModule, Select, SelectButton, GanttModule, ScenarioLayout, GanttDemoControls],
    standalone: true,
    template: workloadWorkspace + '<p-gantt-resource-panel />' + workloadFooter,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DefaultResourceWorkloadDemo extends ResourceWorkloadPlan {}`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } },
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'ResourceWorkloadPlan.ts', code: { typescript: L_ResourceWorkloadPlan_c3efd5 } }
    ];
}
