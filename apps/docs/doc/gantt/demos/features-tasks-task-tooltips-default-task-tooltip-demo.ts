import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { siteDeliveryPlan } from '@/doc/gantt/shared/SiteDeliveryPlan';

@Component({
    selector: 'default-task-tooltip-demo',
    imports: [GanttModule, ScenarioLayout],
    standalone: true,
    template: `
        <p-gantt-root scenarioLayout [value]="model" projectId="delivery" [readOnly]="true" [showDefaultDiagnostics]="false" style="height: auto">
            <p-gantt-workspace style="max-height: 16rem; flex: none"><p-gantt-grid /><p-gantt-timeline [cellWidth]="144" /></p-gantt-workspace>
        </p-gantt-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DefaultTaskTooltipDemo {
    readonly model = siteDeliveryPlan;
}
