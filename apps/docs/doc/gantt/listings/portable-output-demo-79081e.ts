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
import type { GanttExportOptions } from '@openng/optimus-ui/gantt';
import { GanttOutputUI } from '@openng/optimus-ui/gantt';
import { OutputPlan, outputWorkspace, outputFooter } from '@/doc/gantt/shared/OutputPlan';

@Component({
    selector: 'portable-output-demo',
    imports: [GanttDemoDisclosure, FormsModule, Select, ToggleSwitch, GanttDemoFile, GanttDemoStatus, GanttDemoControlRow, GanttDemoScale, ScenarioLayout, ButtonModule, CheckboxModule, GanttModule, GanttOutputUI],
    standalone: true,
    template: outputWorkspace + outputFooter,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortableOutputDemo extends OutputPlan {
    protected override readonly portableContent: Pick<GanttExportOptions, 'content' | 'representations' | 'resourceRepresentations'> = {
        content: {
            cells: [{ columnId: 'name', representationId: 'name' }],
            taskbar: 'bar',
            resource: 'resource'
        },
        representations: [
            { id: 'name', render: ({ task, box }) => ({ ok: true, value: [{ kind: 'text', text: task.name, x: box.x + 6, y: box.y + 16, fontId: 'report', fontSize: 10, color: '#17303d' }], diagnostics: [] }) },
            { id: 'bar', render: ({ task, box }) => ({ ok: true, value: [{ kind: 'rect', ...box, fill: task.mode === 'manual' ? '#9e491c' : '#235aa6' }], diagnostics: [] }) }
        ],
        resourceRepresentations: [
            {
                id: 'resource',
                render: ({ resource, load, box }) => ({
                    ok: true,
                    value: [{ kind: 'text', text: \`\${resource.name} | \${load.buckets.length} load buckets\`, x: box.x + 6, y: box.y + 16, fontId: 'report', fontSize: 10, color: '#17303d' }],
                    diagnostics: []
                })
            }
        ]
    };
}`
};
