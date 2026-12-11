import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttExamplesUtilityCrewDispatchDispatchTheDayShiftDoc } from '@/doc/gantt/sections/examples-utility-crew-dispatch/dispatch-the-day-shift-doc';
import { GanttExamplesUtilityCrewDispatchMoveOneWorkOrderDoc } from '@/doc/gantt/sections/examples-utility-crew-dispatch/move-one-work-order-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Utility crew dispatch - Optimus UI" header="Utility crew dispatch" description="Find the orders behind an overloaded crew, move one to an open shift, and compare crew hours." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttExamplesUtilityCrewDispatchDemo {
    docs = [
        { id: 'dispatch-the-day-shift', label: 'Dispatch the day shift', component: GanttExamplesUtilityCrewDispatchDispatchTheDayShiftDoc },
        { id: 'move-one-work-order', label: 'Move one work order', component: GanttExamplesUtilityCrewDispatchMoveOneWorkOrderDoc }
    ];
}
