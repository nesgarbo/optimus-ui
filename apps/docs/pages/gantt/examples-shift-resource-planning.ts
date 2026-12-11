import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttExamplesShiftResourcePlanningShiftResourcePlanningDoc } from '@/doc/gantt/sections/examples-shift-resource-planning/shift-resource-planning-doc';
import { GanttExamplesShiftResourcePlanningInspectTheOverbookedBerlinShiftDoc } from '@/doc/gantt/sections/examples-shift-resource-planning/inspect-the-overbooked-berlin-shift-doc';
import { GanttExamplesShiftResourcePlanningRecoverFromAConflictDoc } from '@/doc/gantt/sections/examples-shift-resource-planning/recover-from-a-conflict-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Gantt Shift resource planning - Optimus UI"
        header="Shift resource planning"
        description="Plan overnight work across DST, exceptions, contours, protected actuals, and resource overload."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttExamplesShiftResourcePlanningDemo {
    docs = [
        { id: 'overview', label: 'Shift resource planning', component: GanttExamplesShiftResourcePlanningShiftResourcePlanningDoc },
        { id: 'inspect-the-overbooked-berlin-shift', label: 'Inspect the overbooked Berlin shift', component: GanttExamplesShiftResourcePlanningInspectTheOverbookedBerlinShiftDoc },
        { id: 'recover-from-a-conflict', label: 'Recover from a conflict', component: GanttExamplesShiftResourcePlanningRecoverFromAConflictDoc }
    ];
}
