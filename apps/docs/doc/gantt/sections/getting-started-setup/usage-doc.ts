import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { SetupDemo } from '../../demos/getting-started-setup-setup-demo';
import {
    L_GanttDemoControlRow_c3c089,
    L_GanttDemoControls_3507d3,
    L_GanttDemoEditorDialog_d7d32c,
    L_GanttDemoPopover_955ee3,
    L_GanttDemoStatus_9bafa8,
    L_GanttScenarioLayout_1e0d32,
    L_PlanControls_2197dd,
    L_SetupPlan_dfcba6
} from '../features-d1-listings';

@Component({
    selector: 'gantt-getting-started-setup-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, SetupDemo, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Bind the model and an existing project ID, then give the Workspace enough height for the Grid and Timeline. The <a [routerLink]="'/gantt/getting-started/architecture'" fragment="first-gantt-plan" class="doc-link">first plan</a> shows
                the base composition. This editable example adds the task editor part.
            </p>
            <h3 id="edit-a-task">Edit a task</h3>
            <p>
                Select <strong>Edit build</strong>, change <strong>Name</strong> in the task editor, and select <strong>Save task</strong>. The Grid and Timeline update together. <strong>Undo</strong> restores the previous record as one authored
                transaction.
            </p>
        </app-docsectiontext>
        <div class="card">
            <setup-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">SetupDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
        <app-docsectiontext>
            <p>
                The example includes protected completed work, an automatic build task, a milestone, dependencies, a working calendar, and resource assignments. Copy all source tabs when moving it to an application. Put the helper files in the shown
                <i>gantt-setup</i> and <i>gantt-plan</i> folders under your <i>&#64;/</i> alias or adjust the imports.
            </p>
            <h3 id="preserve-accepted-work">Preserve accepted work</h3>
            <p>
                Select <strong>Invalid project</strong> after an edit to see the source error with the accepted plan and history still available. <strong>Restore project</strong> clears the error. <strong>Reload plan</strong> supplies a fresh model
                reference and starts a new history. Use the <i>commit</i> output to observe accepted edits.
            </p>
            <h3 id="customize-content">Customize content</h3>
            <p>
                The example places <i>gantt-task-editor-ui</i> in <i>pGanttEditorDef</i> inside <i>p-gantt-editor</i>. The widget reads the current draft and actions from that Editor. See
                <a [routerLink]="'/gantt/features/customization/toolbar'" class="doc-link">Customize the toolbar</a> for controls that act on the nearest root.
            </p>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedSetupUsageDoc {
    readonly demoMain: Code = {
        typescript: `import { GanttDemoEditorDialog, GanttDemoEditorSession } from '@/doc/gantt/shared/GanttDemoEditorDialog';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GanttTaskEditorUI } from '@openng/optimus-ui/gantt';
import { SetupPlan, setupFooter, setupImports, setupWorkspace } from '@/doc/gantt/shared/gantt-setup/SetupPlan';

@Component({
    selector: 'setup-demo',
    imports: [GanttDemoEditorDialog, GanttDemoEditorSession, ...setupImports, GanttTaskEditorUI],
    standalone: true,
    template:
        setupWorkspace +
        \`
        <gantt-demo-editor-dialog #taskDialog>
            <p-gantt-editor>
                <ng-container *pGanttEditorDef="let editor">
                    <ng-template [ganttDemoEditorSession]="editor" (opened)="taskDialog.open($event)" (closed)="taskDialog.close($event)">
                        <gantt-task-editor-ui />
                    </ng-template>
                </ng-container>
            </p-gantt-editor>
        </gantt-demo-editor-dialog>
        \` +
        setupFooter,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SetupDemo extends SetupPlan {}`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'GanttDemoEditorDialog.ts', code: { typescript: L_GanttDemoEditorDialog_d7d32c } },
        { name: 'SetupPlan.ts', code: { typescript: L_SetupPlan_dfcba6 } },
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } },
        { name: 'PlanControls.ts', code: { typescript: L_PlanControls_2197dd } },
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'GanttDemoStatus.ts', code: { typescript: L_GanttDemoStatus_9bafa8 } },
        { name: 'GanttDemoPopover.ts', code: { typescript: L_GanttDemoPopover_955ee3 } }
    ];
}
