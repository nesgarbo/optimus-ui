import { ChangeDetectionStrategy, Component } from '@angular/core';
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
export class DefaultResourceWorkloadDemo extends ResourceWorkloadPlan {}
