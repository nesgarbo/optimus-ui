import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesAvailabilityShiftsAndWorkingTimeEnterAShiftDoc } from '@/doc/gantt/sections/features-availability-shifts-and-working-time/enter-a-shift-doc';
import { GanttFeaturesAvailabilityShiftsAndWorkingTimeReadTheQuantitiesDoc } from '@/doc/gantt/sections/features-availability-shifts-and-working-time/read-the-quantities-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Shifts and working time - Optimus UI" header="Shifts and working time" description="Describe overnight shifts and compare working duration, elapsed duration, and effort." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesAvailabilityShiftsAndWorkingTimeDemo {
    docs = [
        { id: 'enter-a-shift', label: 'Enter a shift', component: GanttFeaturesAvailabilityShiftsAndWorkingTimeEnterAShiftDoc },
        { id: 'read-the-quantities', label: 'Read the quantities', component: GanttFeaturesAvailabilityShiftsAndWorkingTimeReadTheQuantitiesDoc }
    ];
}
