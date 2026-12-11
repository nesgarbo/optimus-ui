import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { ShiftCalendarDemo } from '../../demos/features-availability-shifts-and-working-time-shift-calendar-demo';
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
    selector: 'gantt-features-availability-shifts-and-working-time-read-the-quantities-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, ShiftCalendarDemo, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Working duration counts available time in the scheduling calendar. The default basis for a duration entered without one is <i>working</i>. Elapsed duration is continuous. Work measures effort and can differ from duration when several
                resources contribute to the same shift.
            </p>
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
        <app-docsectiontext>
            <p>Compare the Berlin shift across the repeated hour with ordinary shifts. See <a [routerLink]="'/gantt/reference/calendars-quantities'" class="doc-link">Calendars and quantities</a> for working-day and working-week conversions.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesAvailabilityShiftsAndWorkingTimeReadTheQuantitiesDoc {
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
        { name: 'GanttDemoDisclosure.ts', code: { typescript: L_GanttDemoDisclosure_a7b94a } },
        { name: 'GanttDemoPopover.ts', code: { typescript: L_GanttDemoPopover_e7cdcf } },
        { name: 'GanttDemoEditorDialog.ts', code: { typescript: L_GanttDemoEditorDialog_d7d32c } },
        { name: 'GanttDemoStatus.ts', code: { typescript: L_GanttDemoStatus_9bafa8 } },
        { name: 'GanttScenarioLayout.ts', code: { typescript: L_GanttScenarioLayout_1e0d32 } }
    ];
}
