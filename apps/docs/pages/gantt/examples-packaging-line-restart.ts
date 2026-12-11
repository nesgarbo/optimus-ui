import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttExamplesPackagingLineRestartRecoverTheRestartDoc } from '@/doc/gantt/sections/examples-packaging-line-restart/recover-the-restart-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Gantt Packaging line restart - Optimus UI"
        header="Packaging line restart"
        description="Recover a missed restart deadline by shortening the acceptance test and comparing the new finish with two signed plans."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttExamplesPackagingLineRestartDemo {
    docs = [{ id: 'recover-the-restart', label: 'Recover the restart', component: GanttExamplesPackagingLineRestartRecoverTheRestartDoc }];
}
