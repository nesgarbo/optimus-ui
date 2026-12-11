import { GanttDemoPlanToolbar } from '@/doc/gantt/shared/GanttDemoPlanToolbar';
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
    template: `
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EngineeringDeliveryDemo extends EngineeringPlan {}
