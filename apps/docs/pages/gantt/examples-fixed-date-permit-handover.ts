import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttExamplesFixedDatePermitHandoverProtectTheHandoverDateDoc } from '@/doc/gantt/sections/examples-fixed-date-permit-handover/protect-the-handover-date-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Gantt Fixed-date permit handover - Optimus UI"
        header="Fixed-date permit handover"
        description="Plan inspections backward from a statutory handover, then resolve a late inspection that violates the notice period."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttExamplesFixedDatePermitHandoverDemo {
    docs = [{ id: 'protect-the-handover-date', label: 'Protect the handover date', component: GanttExamplesFixedDatePermitHandoverProtectTheHandoverDateDoc }];
}
