import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttExamplesPrivateReportingPreserveTheNativeDocumentDoc } from '@/doc/gantt/sections/examples-private-reporting/preserve-the-native-document-doc';
import { GanttExamplesPrivateReportingReviewInterchangeDoc } from '@/doc/gantt/sections/examples-private-reporting/review-interchange-doc';
import { GanttExamplesPrivateReportingProduceTheCompleteReportDoc } from '@/doc/gantt/sections/examples-private-reporting/produce-the-complete-report-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Private reporting - Optimus UI" header="Private reporting" description="Review substantial local interchange and complete-plan output from one accepted graph." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttExamplesPrivateReportingDemo {
    docs = [
        { id: 'preserve-the-native-document', label: 'Preserve the native document', component: GanttExamplesPrivateReportingPreserveTheNativeDocumentDoc },
        { id: 'review-interchange', label: 'Review interchange', component: GanttExamplesPrivateReportingReviewInterchangeDoc },
        { id: 'produce-the-complete-report', label: 'Produce the complete report', component: GanttExamplesPrivateReportingProduceTheCompleteReportDoc }
    ];
}
