import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttViewsResourceWorkloadSwitchViewsDoc } from '@/doc/gantt/sections/views-resource-workload/switch-views-doc';
import { GanttViewsResourceWorkloadReadTheWorkloadDoc } from '@/doc/gantt/sections/views-resource-workload/read-the-workload-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Gantt Resource and assignment views - Optimus UI"
        header="Resource and assignment views"
        description="Inspect assignments by resource and compare time-bucketed demand with capacity."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttViewsResourceWorkloadDemo {
    docs = [
        { id: 'switch-views', label: 'Switch views', component: GanttViewsResourceWorkloadSwitchViewsDoc },
        { id: 'read-the-workload', label: 'Read the workload', component: GanttViewsResourceWorkloadReadTheWorkloadDoc }
    ];
}
