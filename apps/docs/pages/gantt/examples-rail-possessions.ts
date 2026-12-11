import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttExamplesRailPossessionsRailPossessionsDoc } from '@/doc/gantt/sections/examples-rail-possessions/rail-possessions-doc';
import { GanttExamplesRailPossessionsAdjustTheEngineeringWindowDoc } from '@/doc/gantt/sections/examples-rail-possessions/adjust-the-engineering-window-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Rail possessions - Optimus UI" header="Rail possessions" description="Plan track work and handback in a compact weekend schedule." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttExamplesRailPossessionsDemo {
    docs = [
        { id: 'overview', label: 'Rail possessions', component: GanttExamplesRailPossessionsRailPossessionsDoc },
        { id: 'adjust-the-engineering-window', label: 'Adjust the engineering window', component: GanttExamplesRailPossessionsAdjustTheEngineeringWindowDoc }
    ];
}
