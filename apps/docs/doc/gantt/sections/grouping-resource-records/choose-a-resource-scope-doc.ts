import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { ShiftCalendarDemo } from '../../demos/grouping-resource-records-shift-calendar-demo';
import {
    L_GanttDemoControlRow_c3c089,
    L_GanttDemoControls_3507d3,
    L_GanttDemoDialog_b5c412,
    L_GanttDemoDisclosure_f4e2e5,
    L_GanttDemoEditorDialog_d7d32c,
    L_GanttDemoPlanToolbar_05a22c,
    L_GanttDemoPopover_955ee3,
    L_GanttDemoStatus_9bafa8,
    L_GanttScenarioLayout_1e0d32,
    L_GanttWorkflowControls_3257ab
} from '../features-d1-listings';

@Component({
    selector: 'gantt-grouping-resource-records-choose-a-resource-scope-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, ShiftCalendarDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Create a document resource when multiple projects in a document can refer to it. Use a project-scoped resource when it belongs to one project. Include the scope in each assignment reference. A document reference uses
                <i>&#123; scope: 'document', resourceId &#125;</i>. A project reference also supplies <i>projectId</i>.
            </p>
            <p>Assignments have their own IDs and point to both a task and a resource. Preserve an assignment ID when updating effort. More than one assignment can refer to the same task and resource.</p>
        </app-docsectiontext>
        <div class="card">
            <shift-calendar-demo />
        </div>
        <p class="font-semibold mt-4 mb-1">ShiftCalendarDemo.ts</p>
        <app-code [code]="demoMain" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        @for (file of files; track file.name) {
            <p class="font-semibold mt-4 mb-1">{{ file.name }}</p>
            <app-code [code]="file.code" [hideStackBlitz]="true"></app-code>
        }
    `
})
export class GanttGroupingResourceRecordsChooseAResourceScopeDoc {
    readonly demoMain: Code = {
        typescript: `import { GanttDemoPlanToolbar } from '@/doc/gantt/shared/GanttDemoPlanToolbar';
import { GanttDemoDialog } from '@/doc/gantt/shared/GanttDemoDialog';
import { GanttDemoDisclosure } from '@/doc/gantt/shared/GanttDemoDisclosure';
import { GanttDemoEditorDialog, GanttDemoEditorSession } from '@/doc/gantt/shared/GanttDemoEditorDialog';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { GanttModule } from '@openng/optimus-ui/gantt';
import { GanttUIModule } from '@openng/optimus-ui/gantt';
import { GanttDemoControls, GanttDemoScale } from '@/doc/gantt/shared/GanttDemoControls';
import { GanttDemoStatus } from '@/doc/gantt/shared/GanttDemoStatus';
import { ScenarioLayout } from '@/doc/gantt/shared/GanttScenarioLayout';
import { ShiftCalendarPlan, shiftCalendarTemplate } from '@/doc/gantt/shared/ShiftCalendarPlan';

@Component({
    selector: 'shift-calendar-demo',
    imports: [
        GanttDemoPlanToolbar,
        GanttDemoEditorDialog,
        GanttDemoEditorSession,
        GanttDemoDialog,
        GanttDemoDisclosure,
        FormsModule,
        ButtonModule,
        SelectButton,
        GanttModule,
        GanttUIModule,
        GanttDemoControls,
        GanttDemoScale,
        GanttDemoStatus,
        ScenarioLayout
    ],
    standalone: true,
    template: shiftCalendarTemplate,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ShiftCalendarDemo extends ShiftCalendarPlan {}`
    };
    readonly files: { name: string; code: Code }[] = [
        { name: 'GanttDemoPlanToolbar.ts', code: { typescript: L_GanttDemoPlanToolbar_05a22c } },
        { name: 'GanttDemoDialog.ts', code: { typescript: L_GanttDemoDialog_b5c412 } },
        { name: 'GanttWorkflowControls.ts', code: { typescript: L_GanttWorkflowControls_3257ab } },
        { name: 'GanttDemoControls.ts', code: { typescript: L_GanttDemoControls_3507d3 } },
        { name: 'GanttDemoControlRow.ts', code: { typescript: L_GanttDemoControlRow_c3c089 } },
        { name: 'GanttDemoDisclosure.ts', code: { typescript: L_GanttDemoDisclosure_f4e2e5 } },
        { name: 'GanttDemoPopover.ts', code: { typescript: L_GanttDemoPopover_955ee3 } },
        { name: 'GanttDemoEditorDialog.ts', code: { typescript: L_GanttDemoEditorDialog_d7d32c } },
        { name: 'GanttDemoStatus.ts', code: { typescript: L_GanttDemoStatus_9bafa8 } },
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } }
    ];
}
