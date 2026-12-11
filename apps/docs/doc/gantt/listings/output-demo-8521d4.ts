import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { GanttDemoDisclosure } from '@/doc/gantt/shared/GanttDemoDisclosure';
import { GanttDemoFile } from '@/doc/gantt/shared/GanttDemoFile';
import { GanttDemoStatus } from '@/doc/gantt/shared/GanttDemoStatus';
import { GanttDemoControlRow } from '@/doc/gantt/shared/GanttDemoControlRow';
import { GanttDemoScale } from '@/doc/gantt/shared/GanttDemoControls';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { ButtonModule } from '@openng/optimus-ui/button';
import { CheckboxModule } from '@openng/optimus-ui/checkbox';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { GanttOutputUI } from '@openng/optimus-ui/gantt';
import { OutputPlan, outputWorkspace, outputFooter } from '@/doc/gantt/shared/OutputPlan';

@Component({
    selector: 'output-demo',
    imports: [GanttDemoDisclosure, FormsModule, Select, ToggleSwitch, GanttDemoFile, GanttDemoStatus, GanttDemoControlRow, GanttDemoScale, ScenarioLayout, ButtonModule, CheckboxModule, GanttModule, GanttOutputUI],
    standalone: true,
    template: outputWorkspace + '<p-gantt-resource-panel />' + outputFooter,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class OutputDemo extends OutputPlan {}`
};
