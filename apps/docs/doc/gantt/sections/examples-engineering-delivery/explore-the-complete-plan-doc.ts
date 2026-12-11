import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { EngineeringDeliveryDemo } from '../../demos/examples-engineering-delivery-engineering-delivery-demo';
import {
    L_GanttDemoControlRow_c3c089,
    L_GanttDemoControls_3507d3,
    L_GanttDemoEditorDialog_d7d32c,
    L_GanttDemoPlanToolbar_05a22c,
    L_GanttDemoPopover_955ee3,
    L_GanttDemoStatus_9bafa8,
    L_GanttScenarioLayout_1e0d32,
    L_GanttWorkflowControls_3257ab
} from '../features-d4-listings';

@Component({
    selector: 'gantt-examples-engineering-delivery-explore-the-complete-plan-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, EngineeringDeliveryDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Expand the programme through six WBS levels. Approved design has manual dates. The remaining work uses automatic dates, with a lower start bound on verification and an authored interruption in the security audit.</p>
        </app-docsectiontext>
        <div class="card">
            <engineering-delivery-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">EngineeringDeliveryDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
    `
})
export class GanttExamplesEngineeringDeliveryExploreTheCompletePlanDoc {
    readonly demoMain: Code = {
        typescript: `import { GanttDemoPlanToolbar } from '@/doc/gantt/shared/GanttDemoPlanToolbar';
import { GanttDemoEditorDialog, GanttDemoEditorSession } from '@/doc/gantt/shared/GanttDemoEditorDialog';
import { GanttDemoStatus } from '@/doc/gantt/shared/GanttDemoStatus';
import { GanttDemoAction, GanttDemoCheck, GanttDemoWorkflowScale } from '@/doc/gantt/shared/GanttWorkflowControls';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { GanttUIModule } from '@openng/optimus-ui/gantt';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { EngineeringPlan } from '@/doc/gantt/shared/EngineeringPlan';

@Component({
    selector: 'engineering-delivery-demo',
    imports: [GanttDemoPlanToolbar, GanttDemoEditorDialog, GanttDemoEditorSession, GanttDemoAction, GanttDemoCheck, GanttDemoStatus, GanttDemoWorkflowScale, ScenarioLayout, GanttModule, GanttUIModule],
    standalone: true,
    template: \`
        <p-gantt-root
            scenarioLayout
            #layout="scenarioLayout"
            [store]="store"
            projectId="delivery"
            [expanded]="expanded()"
            (expandedChange)="expanded.set($event ?? [])"
            [baselineIds]="showBaselines() ? baselineIds() : []"
            (commit)="acceptCommit($event)"
            style="height: auto"
            [showDefaultDiagnostics]="false"
        >
            <p-gantt-toolbar label="Engineering plan">
                <gantt-demo-plan-toolbar [workflow]="true">
                    <gantt-demo-workflow-scale workflowContext [(scale)]="layout.scale" />
                    <gantt-demo-check workflowContext label="Baselines" [(checked)]="showBaselines" />
                    <gantt-demo-action workflowContext [disabled]="!initialized()" (press)="cascade()">Delay design by one day</gantt-demo-action>
                    <gantt-toolbar-ui [commandIds]="['undo', 'redo', 'edit', 'view']" />
                </gantt-demo-plan-toolbar>
            </p-gantt-toolbar>

            <p-gantt-workspace style="max-height: 32rem; flex: none"><p-gantt-grid /><p-gantt-timeline [scale]="layout.scale()" [cellWidth]="100" /></p-gantt-workspace>
            <p-gantt-resource-panel style="max-height: 24rem; flex: none" />
            <gantt-demo-editor-dialog #taskDialog>
                <p-gantt-editor>
                    <ng-container *pGanttEditorDef="let editor">
                        <ng-template [ganttDemoEditorSession]="editor" (opened)="taskDialog.open($event)" (closed)="taskDialog.close($event)">
                            <gantt-task-editor-ui />
                        </ng-template>
                    </ng-container>
                </p-gantt-editor>
            </gantt-demo-editor-dialog>

            <gantt-demo-status>{{ message() }}<p-gantt-diagnostics /></gantt-demo-status
        ></p-gantt-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EngineeringDeliveryDemo extends EngineeringPlan {}`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'GanttDemoPlanToolbar.ts', code: { typescript: L_GanttDemoPlanToolbar_05a22c } },
        { name: 'GanttDemoEditorDialog.ts', code: { typescript: L_GanttDemoEditorDialog_d7d32c } },
        { name: 'GanttDemoStatus.ts', code: { typescript: L_GanttDemoStatus_9bafa8 } },
        { name: 'GanttDemoPopover.ts', code: { typescript: L_GanttDemoPopover_955ee3 } },
        { name: 'GanttWorkflowControls.ts', code: { typescript: L_GanttWorkflowControls_3257ab } },
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } }
    ];
}
