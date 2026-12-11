import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { ControlledFieldDemo } from '../../demos/features-tasks-actuals-and-progress-controlled-field-demo';
import {
    L_GanttDemoControlRow_c3c089,
    L_GanttDemoControls_3507d3,
    L_GanttDemoDisclosure_a7b94a,
    L_GanttDemoEditorDialog_d7d32c,
    L_GanttDemoInlineEditor_6c4ec6,
    L_GanttDemoPopover_e7cdcf,
    L_GanttDemoStatus_9bafa8,
    L_GanttScenarioLayout_1e0d32,
    L_GanttWorkflowControls_3257ab
} from '../features-d2-listings';

@Component({
    selector: 'gantt-features-tasks-actuals-and-progress-choose-a-progress-measure-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, ControlledFieldDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Duration, work, and physical completion are separate measures. Use decimal fractions for completion where the record requires them. A task may be 75% physically complete while reporting 25% work completion. The field plan shows
                physical and work completion for <strong>Survey site</strong> below the chart. Scroll the grid to see the saved work quantity and physical completion column.
            </p>
        </app-docsectiontext>
        <div class="card">
            <controlled-field-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">ControlledFieldDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
    `
})
export class GanttFeaturesTasksActualsAndProgressChooseAProgressMeasureDoc {
    readonly demoMain: Code = {
        typescript: `import { GanttDemoEditorDialog, GanttDemoEditorSession } from '@/doc/gantt/shared/GanttDemoEditorDialog';
import { GanttDemoDisclosure } from '@/doc/gantt/shared/GanttDemoDisclosure';
import { GanttDemoInlineEditor } from '@/doc/gantt/shared/GanttDemoInlineEditor';
import { PercentPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { TextareaModule } from '@openng/optimus-ui/textarea';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { GanttDemoControls, GanttDemoScale } from '@/doc/gantt/shared/GanttDemoControls';
import { GanttDemoStatus } from '@/doc/gantt/shared/GanttDemoStatus';
import { ControlledFieldPlan, fieldPlanControls, fieldPlanEditor, fieldPlanStatus } from '@/doc/gantt/shared/ControlledFieldPlan';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';

const controlledFieldTemplate = \`
        \${fieldPlanControls}
        <p-gantt-root scenarioLayout #layout="scenarioLayout" [store]="store" projectId="delivery" [columns]="columns" style="height: auto" [showDefaultDiagnostics]="false">
            \${fieldPlanEditor}
            <p-gantt-workspace style="height: 18rem; flex: none"><p-gantt-grid /><p-gantt-timeline [scale]="layout.scale()" [cellWidth]="140" /></p-gantt-workspace>
            \${fieldPlanStatus}
        </p-gantt-root>
    \`;

@Component({
    selector: 'controlled-field-demo',
    imports: [
        GanttDemoEditorDialog,
        GanttDemoEditorSession,
        GanttDemoDisclosure,
        GanttDemoInlineEditor,
        PercentPipe,
        FormsModule,
        ButtonModule,
        InputTextModule,
        TextareaModule,
        GanttModule,
        GanttDemoControls,
        GanttDemoScale,
        GanttDemoStatus,
        ScenarioLayout
    ],
    standalone: true,
    template: controlledFieldTemplate,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ControlledFieldDemo extends ControlledFieldPlan {}`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'GanttDemoEditorDialog.ts', code: { typescript: L_GanttDemoEditorDialog_d7d32c } },
        { name: 'GanttDemoDisclosure.ts', code: { typescript: L_GanttDemoDisclosure_a7b94a } },
        { name: 'GanttDemoPopover.ts', code: { typescript: L_GanttDemoPopover_e7cdcf } },
        { name: 'GanttWorkflowControls.ts', code: { typescript: L_GanttWorkflowControls_3257ab } },
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'GanttDemoInlineEditor.ts', code: { typescript: L_GanttDemoInlineEditor_6c4ec6 } },
        { name: 'GanttDemoStatus.ts', code: { typescript: L_GanttDemoStatus_9bafa8 } },
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } }
    ];
}
