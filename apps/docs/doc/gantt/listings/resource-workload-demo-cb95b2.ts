import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { TagModule } from '@openng/optimus-ui/tag';
import { type GanttLoadResult } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { GanttDemoControls } from '@/doc/gantt/shared/GanttDemoControls';

import { ResourceWorkloadPlan, workloadWorkspace, workloadFooter } from '@/doc/gantt/shared/ResourceWorkloadPlan';

@Component({
    selector: 'resource-workload-demo',
    imports: [FormsModule, Select, SelectButton, TagModule, GanttModule, ScenarioLayout, GanttDemoControls],
    standalone: true,
    template:
        workloadWorkspace +
        \`
        <p-gantt-resource-panel>
            <ng-container *pGanttResourceDef="'work'; let row">
                @let count = overloadCount(row.load, row.resource.id);
                <span class="capacity">
                    <p-tag [severity]="count ? 'warn' : 'success'" [value]="count ? 'Over capacity' : 'Within capacity'" />
                    <span>{{ count }} {{ count === 1 ? 'overloaded interval' : 'overloaded intervals' }} in the plan</span>
                </span>
            </ng-container>
        </p-gantt-resource-panel>
        \` +
        workloadFooter,
    styles: \`
        .capacity {
            display: inline-flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.375rem;
            padding: 0.25rem 0.625rem;
            font-size: 0.75rem;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ResourceWorkloadDemo extends ResourceWorkloadPlan {
    overloadCount(load: GanttLoadResult, resourceId: string): number {
        return load.buckets.filter(({ resource }) => resource.scope === 'project' && resource.projectId === 'field' && resource.resourceId === resourceId).reduce((count, { overloads }) => count + overloads.length, 0);
    }
}`
};
