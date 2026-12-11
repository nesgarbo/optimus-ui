import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { AuthoringDemo } from '../../demos/features-scheduling-task-authoring-authoring-demo';
import {
    L_GanttDemoControlRow_c3c089,
    L_GanttDemoControls_3507d3,
    L_GanttDemoDialog_b5c412,
    L_GanttDemoDisclosure_a7b94a,
    L_GanttDemoEditorDialog_d7d32c,
    L_GanttDemoPlanToolbar_05a22c,
    L_GanttDemoPopover_e7cdcf,
    L_GanttDemoStatus_9bafa8,
    L_GanttScenarioLayout_1e0d32,
    L_GanttWorkflowControls_3257ab
} from '../features-d2-listings';

@Component({
    selector: 'gantt-features-scheduling-task-authoring-try-task-authoring-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, AuthoringDemo, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <authoring-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">AuthoringDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
        <app-docsectiontext>
            <p>
                Select a task and open <strong>More actions</strong>. The <strong>Outline</strong> group includes <strong>Insert task</strong>, <strong>Indent</strong>, and <strong>Duplicate subtree</strong>. On a Grid cell, Insert, Delete, and
                Alt+Shift+Left or Right do the same from the keyboard. See <a [routerLink]="'/gantt/reference/keyboard'" fragment="insert-delete-and-move-rows" class="doc-link">Insert, delete, and move rows</a>. Choose <strong>Move under…</strong>,
                <strong>Set progress…</strong>, <strong>Reschedule remaining…</strong>, <strong>Baselines…</strong>, or <strong>Duplication links…</strong> under <strong>Plan tools</strong> to open that tab in the dialog. To configure external links,
                use <strong>Duplication links…</strong> before running <strong>Duplicate subtree</strong>. Toggle <strong>Read only</strong> under <strong>Options</strong> to keep the plan navigable without authoring. The toolbar then keeps only the
                plan view and <strong>Copy cells</strong>.
            </p>
            <p>Use <a [routerLink]="'/gantt/features/scheduling/controlled-state'" class="doc-link">Ownership and saving</a> if the application must review proposals before accepting edits.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesSchedulingTaskAuthoringTryTaskAuthoringDoc {
    readonly demoMain: Code = {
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
    readonly files: { name: string; code: Code }[] = [
        { name: 'GanttDemoStatus.ts', code: { typescript: L_GanttDemoStatus_9bafa8 } },
        { name: 'GanttDemoPopover.ts', code: { typescript: L_GanttDemoPopover_e7cdcf } },
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'GanttWorkflowControls.ts', code: { typescript: L_GanttWorkflowControls_3257ab } },
        { name: 'GanttDemoPlanToolbar.ts', code: { typescript: L_GanttDemoPlanToolbar_05a22c } },
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } },
        { name: 'GanttDemoDialog.ts', code: { typescript: L_GanttDemoDialog_b5c412 } },
        { name: 'GanttDemoDisclosure.ts', code: { typescript: L_GanttDemoDisclosure_a7b94a } },
        { name: 'GanttDemoEditorDialog.ts', code: { typescript: L_GanttDemoEditorDialog_d7d32c } }
    ];
}
