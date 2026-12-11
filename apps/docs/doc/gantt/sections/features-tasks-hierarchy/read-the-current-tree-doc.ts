import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { EngineeringScheduleDemo } from '../../demos/features-tasks-hierarchy-engineering-schedule-demo';
import { L_GanttDemoControlRow_c3c089, L_GanttDemoControls_3507d3, L_GanttDemoEditorDialog_d7d32c, L_GanttDemoPlanToolbar_05a22c, L_GanttDemoPopover_e7cdcf, L_GanttDemoStatus_9bafa8, L_GanttScenarioLayout_1e0d32 } from '../features-d2-listings';

@Component({
    selector: 'gantt-features-tasks-hierarchy-read-the-current-tree-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, EngineeringScheduleDemo, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Expand or collapse the nested summaries in Engineering delivery to inspect linked tasks. Closing a summary changes the view only. Descendant tasks continue to take part in scheduling and project output.</p>
        </app-docsectiontext>
        <div class="card">
            <engineering-schedule-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">EngineeringScheduleDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
        <app-docsectiontext>
            <p>Use <a [routerLink]="'/gantt/grouping/task-projection'" class="doc-link">Group and filter task rows</a> to regroup the view while retaining the authored outline.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesTasksHierarchyReadTheCurrentTreeDoc {
    readonly demoMain: Code = {
        typescript: `import { GanttDemoPlanToolbar } from '@/doc/gantt/shared/GanttDemoPlanToolbar';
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
    template: \`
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EngineeringScheduleDemo extends EngineeringPlan {}`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'GanttDemoPlanToolbar.ts', code: { typescript: L_GanttDemoPlanToolbar_05a22c } },
        { name: 'GanttDemoEditorDialog.ts', code: { typescript: L_GanttDemoEditorDialog_d7d32c } },
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'GanttDemoStatus.ts', code: { typescript: L_GanttDemoStatus_9bafa8 } },
        { name: 'GanttDemoPopover.ts', code: { typescript: L_GanttDemoPopover_e7cdcf } },
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } }
    ];
}
