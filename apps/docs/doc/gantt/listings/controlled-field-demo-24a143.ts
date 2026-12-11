import { Code } from '@/domain/code';

export const code: Code = {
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
