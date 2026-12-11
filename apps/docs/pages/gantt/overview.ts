import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttOverviewGanttDoc } from '@/doc/gantt/sections/overview/gantt-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Gantt Gantt - Optimus UI"
        header="Gantt"
        description="Plan projects with a synchronized task grid and timeline, scheduling dependencies, and resource views."
        [docs]="docs"
        [apiDocs]="['Gantt']"
        themeDocs="gantt"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttOverviewDemo {
    docs = [{ id: 'overview', label: 'Gantt', component: GanttOverviewGanttDoc }];
}
