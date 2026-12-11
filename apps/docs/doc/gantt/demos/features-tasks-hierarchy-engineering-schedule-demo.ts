import { GanttDemoPlanToolbar } from '@/doc/gantt/shared/GanttDemoPlanToolbar';
import { GanttDemoEditorDialog, GanttDemoEditorSession } from '@/doc/gantt/shared/GanttDemoEditorDialog';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { GanttUIModule } from '@openng/optimus-ui/gantt';
import { GanttDemoControls, GanttDemoScale } from '@/doc/gantt/shared/GanttDemoControls';
import { GanttDemoStatus } from '@/doc/gantt/shared/GanttDemoStatus';
import { EngineeringPlan } from '@/doc/gantt/shared/EngineeringPlan';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';

@Component({
    selector: 'engineering-schedule-demo',
    imports: [GanttDemoPlanToolbar, GanttDemoEditorDialog, GanttDemoEditorSession, FormsModule, ButtonModule, ToggleSwitch, GanttModule, GanttUIModule, GanttDemoControls, GanttDemoScale, GanttDemoStatus, ScenarioLayout],
    standalone: true,
    template: `
        <gantt-demo-controls label="Plan controls">
            <label><p-toggleswitch ariaLabel="Show baselines" [ngModel]="showBaselines()" (ngModelChange)="showBaselines.set($event)" />Baselines</label>
            <gantt-demo-scale [(scale)]="layout.scale" />
            <button pButton severity="secondary" type="button" [disabled]="!initialized()" (click)="cascade()" [outlined]="true">Delay design by one day</button>
        </gantt-demo-controls>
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
            <p-gantt-toolbar
                ><gantt-demo-plan-toolbar><gantt-toolbar-ui [commandIds]="['undo', 'redo', 'edit', 'view', 'insert-task', 'add-summary', 'indent', 'outdent', 'move-task']" /></gantt-demo-plan-toolbar
            ></p-gantt-toolbar>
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
            <gantt-demo-status>{{ message() }}<p-gantt-diagnostics /></gantt-demo-status>
        </p-gantt-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EngineeringScheduleDemo extends EngineeringPlan {}
