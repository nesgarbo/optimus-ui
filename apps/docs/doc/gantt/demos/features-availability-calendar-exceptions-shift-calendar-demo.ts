import { GanttDemoPlanToolbar } from '@/doc/gantt/shared/GanttDemoPlanToolbar';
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
export class ShiftCalendarDemo extends ShiftCalendarPlan {}
