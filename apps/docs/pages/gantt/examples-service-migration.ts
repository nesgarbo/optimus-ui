import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttExamplesServiceMigrationServiceMigrationDoc } from '@/doc/gantt/sections/examples-service-migration/service-migration-doc';
import { GanttExamplesServiceMigrationReforecastTheCutoverDoc } from '@/doc/gantt/sections/examples-service-migration/reforecast-the-cutover-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Service migration - Optimus UI" header="Service migration" description="Compare a payments migration forecast with the signed cutover plan." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttExamplesServiceMigrationDemo {
    docs = [
        { id: 'overview', label: 'Service migration', component: GanttExamplesServiceMigrationServiceMigrationDoc },
        { id: 'reforecast-the-cutover', label: 'Reforecast the cutover', component: GanttExamplesServiceMigrationReforecastTheCutoverDoc }
    ];
}
