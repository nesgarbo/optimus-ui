import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { GanttDemoStatus } from '@/doc/gantt/shared/GanttDemoStatus';
import { GanttDemoControls, GanttDemoScale } from '@/doc/gantt/shared/GanttDemoControls';
import { GanttDemoAction } from '@/doc/gantt/shared/GanttWorkflowControls';
import { GanttDemoPlanToolbar } from '@/doc/gantt/shared/GanttDemoPlanToolbar';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GanttDemoDialog } from '@/doc/gantt/shared/GanttDemoDialog';
import { GanttDemoDisclosure } from '@/doc/gantt/shared/GanttDemoDisclosure';
import { GanttDemoEditorDialog, GanttDemoEditorSession } from '@/doc/gantt/shared/GanttDemoEditorDialog';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { GanttUIModule } from '@openng/optimus-ui/gantt';
import { AuthoringPlan } from '@/doc/gantt/shared/AuthoringPlan';

@Component({
    selector: 'authoring-demo',
    imports: [
        GanttDemoStatus,
        GanttDemoControls,
        GanttDemoAction,
        GanttDemoPlanToolbar,
        GanttDemoScale,
        ScenarioLayout,
        FormsModule,
        GanttDemoDialog,
        GanttDemoDisclosure,
        GanttDemoEditorDialog,
        GanttDemoEditorSession,
        SelectButton,
        ToggleSwitch,
        GanttModule,
        GanttUIModule
    ],
    standalone: true,
    template: \` <gantt-demo-controls label="Plan authoring">
            <gantt-demo-scale [(scale)]="layout.scale" />
            <gantt-demo-dialog label="Manage resources" header="Delivery team and assignments" [fixedSize]="true">
                <ng-template #dialogContent>
                    <p-gantt-root class="flex-1" [store]="store" projectId="delivery" [readOnly]="readOnly()" [showDefaultDiagnostics]="false">
                        <gantt-resource-editor-ui [resource]="resource" />
                    </p-gantt-root>
                </ng-template>
            </gantt-demo-dialog>
            <gantt-demo-disclosure label="Resource load">
                <ng-template #panelContent>
                    <div class="grid w-[28rem] max-w-full min-w-0 gap-3">
                        <p-selectbutton class="max-w-full flex-wrap" ariaLabel="Load interval" [options]="['day', 'week', 'month']" [allowEmpty]="false" [ngModel]="bucket()" (ngModelChange)="bucket.set($event)" />
                        <p-gantt-root [store]="store" projectId="delivery" [(selection)]="selection" [showDefaultDiagnostics]="false"><p-gantt-histogram zone="UTC" [range]="range" [bucket]="bucket()" /></p-gantt-root>
                    </div>
                </ng-template>
            </gantt-demo-disclosure>
            <gantt-demo-disclosure label="Options">
                <div class="grid gap-3">
                    <label class="flex items-center gap-2"><p-toggleswitch size="small" [ngModel]="readOnly()" (ngModelChange)="readOnly.set($event)" ariaLabel="Read only" />Read only</label>
                    <label class="flex items-center gap-2"
                        ><p-toggleswitch size="small" [ngModel]="pauseDependencies()" (ngModelChange)="pauseDependencies.set($event); diagnostics.set([])" ariaLabel="Pause new dependencies" />Pause new dependencies</label
                    >
                </div>
            </gantt-demo-disclosure>
        </gantt-demo-controls>
        <p-gantt-root
            scenarioLayout
            #layout="scenarioLayout"
            [store]="store"
            projectId="delivery"
            [(selection)]="selection"
            [expanded]="expanded()"
            (expandedChange)="expanded.set($event ?? [])"
            [readOnly]="readOnly()"
            (operationError)="diagnostics.set($event)"
            (linkCreate)="reviewDependency($event)"
            (commit)="acceptCommit($event)"
            style="height: auto"
            [showDefaultDiagnostics]="false"
        >
            <p-gantt-toolbar>
                <gantt-demo-plan-toolbar>
                    <gantt-toolbar-ui />
                    <gantt-demo-disclosure label="Diagnostics">
                        <ng-template #panelContent><gantt-conflict-ui [diagnostics]="diagnostics()" /><p-gantt-diagnostics /></ng-template>
                    </gantt-demo-disclosure>
                </gantt-demo-plan-toolbar>
            </p-gantt-toolbar>
            <p-gantt-workspace style="max-height: 28rem; flex: none"><p-gantt-grid /><p-gantt-timeline [scale]="layout.scale()" [cellWidth]="192" /></p-gantt-workspace><p-gantt-resource-panel style="max-height: 24rem; flex: none" />
            <gantt-demo-editor-dialog #taskDialog>
                <p-gantt-editor>
                    <ng-container *pGanttEditorDef="let editor">
                        <ng-template [ganttDemoEditorSession]="editor" (opened)="taskDialog.open($event)" (closed)="taskDialog.close($event)">
                            <gantt-task-editor-ui>
                                <gantt-demo-status ganttDependencyNote>
                                    @if (dependencyReview(); as review) {
                                        <p>{{ pauseDependencies() ? review.message : 'Dependency creation is enabled. Retry your draft.' }}</p>
                                    }
                                    @if (dependencyReview()) {
                                        <div ganttDemoStatusActions>
                                            <gantt-demo-action appearance="text" [ariaDisabled]="!pauseDependencies()" (press)="pauseDependencies.set(false)">Resume dependency creation</gantt-demo-action>
                                        </div>
                                    }
                                </gantt-demo-status>
                            </gantt-task-editor-ui>
                        </ng-template>
                    </ng-container>
                </p-gantt-editor>
            </gantt-demo-editor-dialog>
            <gantt-demo-status>
                Dependencies: {{ dependencyCount() }} · Select a task and press F2 to edit.
                <p-gantt-diagnostics />
            </gantt-demo-status>
        </p-gantt-root>\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AuthoringDemo extends AuthoringPlan {}`
};
