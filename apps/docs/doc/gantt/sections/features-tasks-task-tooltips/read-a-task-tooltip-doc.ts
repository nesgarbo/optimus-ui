import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DefaultTaskTooltipDemo } from '../../demos/features-tasks-task-tooltips-default-task-tooltip-demo';
import { L_GanttScenarioLayout_1e0d32, L_SiteDeliveryPlan_5e2457 } from '../features-d2-listings';

@Component({
    selector: 'gantt-features-tasks-task-tooltips-read-a-task-tooltip-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, DefaultTaskTooltipDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Hover over or focus <strong>Handover</strong> in the Timeline to see its built-in tooltip. The task bar references the same text in its accessible description. Try <strong>Survey site</strong> to compare a scheduled task with the
                milestone.
            </p>
        </app-docsectiontext>
        <div class="card">
            <default-task-tooltip-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">DefaultTaskTooltipDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
    `
})
export class GanttFeaturesTasksTaskTooltipsReadATaskTooltipDoc {
    readonly demoMain: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { siteDeliveryPlan } from '@/doc/gantt/shared/SiteDeliveryPlan';

@Component({
    selector: 'default-task-tooltip-demo',
    imports: [GanttModule, ScenarioLayout],
    standalone: true,
    template: \`
        <p-gantt-root scenarioLayout [value]="model" projectId="delivery" [readOnly]="true" [showDefaultDiagnostics]="false" style="height: auto">
            <p-gantt-workspace style="max-height: 16rem; flex: none"><p-gantt-grid /><p-gantt-timeline [cellWidth]="144" /></p-gantt-workspace>
        </p-gantt-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DefaultTaskTooltipDemo {
    readonly model = siteDeliveryPlan;
}`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } },
        { name: 'SiteDeliveryPlan.ts', code: { typescript: L_SiteDeliveryPlan_5e2457 } }
    ];
}
