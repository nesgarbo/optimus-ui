import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { code as l1Code } from '../../listings/task-editor-demo-07c27a';
import { code as l2Code } from '../../listings/gantt-demo-controls-c21ddf';
import { code as l3Code } from '../../listings/gantt-demo-control-row-aceac7';
import { code as l4Code } from '../../listings/gantt-demo-editor-dialog-9f8d01';
import { code as l5Code } from '../../listings/gantt-demo-inline-editor-235035';
import { code as l6Code } from '../../listings/gantt-demo-status-0f73c5';
import { code as l7Code } from '../../listings/gantt-demo-popover-bb1874';
import { code as l8Code } from '../../listings/gantt-scenario-layout-d95ad5';
import { code as l9Code } from '../../listings/gantt-workflow-controls-8373c4';
import { code as l10Code } from '../../listings/launch-plan-f3e23d';
import { TaskEditorDemo } from '../../demos/features-customization-editor-task-editor-demo';

@Component({
    selector: 'gantt-features-customization-editor-edit-a-task-name-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode, TaskEditorDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Mount <i>p-gantt-editor</i> in the root and open a task with <i>actions.edit(taskRef)</i>. The <i>pGanttEditorDef="'name'"</i> template gets the current task, its draft, and the draft actions. Call <i>setName</i> to update the draft.
                Call <i>submit</i> from the form to request a saved edit, or <i>cancel</i> to discard it.
            </p>
            <p>
                Select <strong>Rename survey</strong>. The dialog shows the task's lead, phase, and scheduled dates above the field. Enter <strong>Crew drill</strong> and select <strong>Save name</strong>. The Store rejects the duplicate name, and
                the editor keeps the draft, shows the message in its reserved line, and returns focus to the field. Enter a unique name and save to update the Grid. Select <strong>Cancel</strong> or press <strong>Escape</strong> to discard changes.
                Saving or cancelling returns focus to the control that opened the editor.
            </p>
        </app-docsectiontext>
        <div class="card">
            <task-editor-demo />
        </div>
        <p class="doc-section-file"><strong>TaskEditorDemo.ts</strong></p>
        <app-code [code]="l1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControls.ts</strong></p>
        <app-code [code]="l2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControlRow.ts</strong></p>
        <app-code [code]="l3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoEditorDialog.ts</strong></p>
        <app-code [code]="l4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoInlineEditor.ts</strong></p>
        <app-code [code]="l5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoStatus.ts</strong></p>
        <app-code [code]="l6" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoPopover.ts</strong></p>
        <app-code [code]="l7" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttScenarioLayout.ts</strong></p>
        <app-code [code]="l8" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttWorkflowControls.ts</strong></p>
        <app-code [code]="l9" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>LaunchPlan.ts</strong></p>
        <app-code [code]="l10" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The editor renders transaction diagnostics below the form. The example uses <i>text.formatDiagnostic</i> to give the Store veto an application-specific message. See
                <a [routerLink]="'/gantt/features/customization/definition-matching'" fragment="match-editor-fields" class="doc-link">Template matching</a> for how the editor chooses sections.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationEditorEditATaskNameDoc {
    readonly l1: Code = l1Code;
    readonly l2: Code = l2Code;
    readonly l3: Code = l3Code;
    readonly l4: Code = l4Code;
    readonly l5: Code = l5Code;
    readonly l6: Code = l6Code;
    readonly l7: Code = l7Code;
    readonly l8: Code = l8Code;
    readonly l9: Code = l9Code;
    readonly l10: Code = l10Code;
}
