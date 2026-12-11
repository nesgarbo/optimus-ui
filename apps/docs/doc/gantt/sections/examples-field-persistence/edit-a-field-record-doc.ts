import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { FieldPersistenceDemo } from '../../demos/examples-field-persistence-field-persistence-demo';
import {
    L_GanttDemoControlRow_c3c089,
    L_GanttDemoControls_3507d3,
    L_GanttDemoDisclosure_f4e2e5,
    L_GanttDemoEditorDialog_d7d32c,
    L_GanttDemoInlineEditor_6c4ec6,
    L_GanttDemoPopover_955ee3,
    L_GanttDemoStatus_9bafa8,
    L_GanttScenarioLayout_1e0d32,
    L_GanttWorkflowControls_3257ab
} from '../features-d4-listings';

@Component({
    selector: 'gantt-examples-field-persistence-edit-a-field-record-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, FieldPersistenceDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Select <strong>Edit survey</strong> and type a name using your input method. Native text selection and clipboard shortcuts remain available inside the input. Physical completion and work completion remain separate quantities.</p>
        </app-docsectiontext>
        <div class="card">
            <field-persistence-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">FieldPersistenceDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
    `
})
export class GanttExamplesFieldPersistenceEditAFieldRecordDoc {
    readonly demoMain: Code = {
        typescript: `import { GanttDemoEditorDialog, GanttDemoEditorSession } from '@/doc/gantt/shared/GanttDemoEditorDialog';
import { GanttDemoDisclosure } from '@/doc/gantt/shared/GanttDemoDisclosure';
import { GanttDemoInlineEditor } from '@/doc/gantt/shared/GanttDemoInlineEditor';
import { GanttDemoStatus } from '@/doc/gantt/shared/GanttDemoStatus';
import { GanttDemoAction, GanttDemoWorkflowScale } from '@/doc/gantt/shared/GanttWorkflowControls';
import { PercentPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { TextareaModule } from '@openng/optimus-ui/textarea';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { ControlledFieldPlan, fieldPlanStatus } from '@/doc/gantt/shared/ControlledFieldPlan';

const fieldPersistenceTemplate = \`
        <p-gantt-root scenarioLayout #layout="scenarioLayout" [store]="store" projectId="delivery" [columns]="columns" style="height: auto" [showDefaultDiagnostics]="false">
            <p-gantt-toolbar label="Field plan controls">
                <div class="gantt-workflow-toolbar">
                    <gantt-demo-workflow-scale [(scale)]="layout.scale" />
                    <div class="gantt-workflow-group gantt-workflow-commands" role="group" aria-label="Survey actions">
                        <gantt-demo-action #editSurvey appearance="primary" (press)="root().getActions().edit(survey)">Edit survey</gantt-demo-action>
                        <gantt-demo-action [disabled]="!proposal()" (press)="approve($event, editSurvey.element())">Accept remote proposal</gantt-demo-action>
                        <gantt-demo-action [disabled]="!proposal()" (press)="reject($event, editSurvey.element())">Reject remote proposal</gantt-demo-action>
                        <gantt-demo-action appearance="text" [disabled]="!rejectedProposal()" (press)="stale()">Deliver stale acknowledgement</gantt-demo-action>
                        <gantt-demo-disclosure #draftTools label="Draft and paste">
                            <ng-template #panelContent>
                                <div class="grid gap-4">
                                    <section class="grid gap-2" aria-label="Saved survey draft">
                                        <label class="grid gap-1">Recoverable survey name
                                            <input pInputText [ngModel]="draft()" (ngModelChange)="draft.set($event)" />
                                        </label>
                                        <gantt-demo-action [disabled]="!!proposal()" (press)="submitDraft(draftTools)">Propose saved draft</gantt-demo-action>
                                    </section>
                                    <section class="grid gap-2" aria-label="Paste changes">
                                        <label class="grid gap-1">Tab-separated name and duration in hours
                                            <textarea pTextarea rows="3" [ngModel]="pasteText()" (ngModelChange)="replacePaste($event)"></textarea>
                                        </label>
                                        <div class="gantt-workflow-group">
                                            <gantt-demo-action (press)="previewPaste()">Preview paste</gantt-demo-action>
                                            <gantt-demo-action [disabled]="!paste() || !!proposal()" (press)="commitPaste(draftTools)">Propose preview</gantt-demo-action>
                                        </div>
                                    </section>
                                    <section class="gantt-workflow-group" aria-label="Save accepted edits">
                                        <gantt-demo-action (press)="captureSave()">Capture save</gantt-demo-action>
                                        <gantt-demo-action [disabled]="!checkpoint()" (press)="acknowledgeSave()">Acknowledge captured save</gantt-demo-action>
                                        <gantt-demo-action appearance="text" [disabled]="!publication().canUndo" (press)="root().getActions().undo()">Undo</gantt-demo-action>
                                    </section>
                                </div>
                            </ng-template>
                        </gantt-demo-disclosure>
                    </div>
                </div>
            </p-gantt-toolbar>
            <gantt-demo-editor-dialog #editorDialog header="Edit survey name" width="30rem" [dismissible]="!submittingName()">
                <p-gantt-editor>
                    <ng-container *pGanttEditorDef="'name'; let editor">
                        <ng-template [ganttDemoEditorSession]="editor" (opened)="editorDialog.open($event)" (closed)="editorDialog.close($event)">
                            <form ganttDemoInlineEditor [dismissible]="!submittingName()" class="grid w-full max-w-lg gap-3" (submit)="$event.preventDefault(); proposeName(editor)">
                                <label class="grid gap-1">Task name
                                    <input pInputText [ngModel]="editor.draft.name" [ngModelOptions]="{ standalone: true }" (ngModelChange)="updateName(editor, $event)" [readOnly]="submittingName()" />
                                </label>
                                <gantt-demo-status>
                                    @for (diagnostic of editor.diagnostics; track $index) { <p role="alert">{{ diagnostic.message }}</p> }
                                </gantt-demo-status>
                                <div class="flex flex-wrap justify-end gap-2">
                                    <gantt-demo-action (press)="editor.cancel()" [disabled]="submittingName()">Cancel</gantt-demo-action>
                                    <gantt-demo-action appearance="primary" type="submit" [disabled]="submittingName() || !!proposal()">Propose name</gantt-demo-action>
                                </div>
                            </form>
                        </ng-template>
                    </ng-container>
                </p-gantt-editor>
            </gantt-demo-editor-dialog>
            <p-gantt-workspace style="height: 18rem; flex: none"><p-gantt-grid /><p-gantt-timeline [scale]="layout.scale()" [cellWidth]="140" /></p-gantt-workspace>
            <ng-container *pGanttCellDef="'site'; let cell">
                <strong>{{ cell.task.data?.['field:site'] }}</strong
                ><span class="block text-sm">Field record</span>
            </ng-container>
            \${fieldPlanStatus}
        </p-gantt-root>
    \`;

@Component({
    selector: 'field-persistence-demo',
    imports: [
        GanttDemoEditorDialog,
        GanttDemoEditorSession,
        GanttDemoDisclosure,
        GanttDemoInlineEditor,
        GanttDemoStatus,
        GanttDemoAction,
        GanttDemoWorkflowScale,
        ScenarioLayout,
        GanttModule,
        FormsModule,
        InputTextModule,
        TextareaModule,
        PercentPipe
    ],
    standalone: true,
    template: fieldPersistenceTemplate,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FieldPersistenceDemo extends ControlledFieldPlan {}`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'GanttDemoEditorDialog.ts', code: { typescript: L_GanttDemoEditorDialog_d7d32c } },
        { name: 'GanttDemoDisclosure.ts', code: { typescript: L_GanttDemoDisclosure_f4e2e5 } },
        { name: 'GanttDemoPopover.ts', code: { typescript: L_GanttDemoPopover_955ee3 } },
        { name: 'GanttWorkflowControls.ts', code: { typescript: L_GanttWorkflowControls_3257ab } },
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'GanttDemoInlineEditor.ts', code: { typescript: L_GanttDemoInlineEditor_6c4ec6 } },
        { name: 'GanttDemoStatus.ts', code: { typescript: L_GanttDemoStatus_9bafa8 } },
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } }
    ];
}
