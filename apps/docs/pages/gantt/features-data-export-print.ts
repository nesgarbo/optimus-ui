import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesDataExportPrintReviewPrintingBeforeOpeningTheDialogDoc } from '@/doc/gantt/sections/features-data-export-print/review-printing-before-opening-the-dialog-doc';
import { GanttFeaturesDataExportPrintPrintAndCloseExplicitlyDoc } from '@/doc/gantt/sections/features-data-export-print/print-and-close-explicitly-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Prepare a printable plan - Optimus UI" header="Prepare a printable plan" description="Review a paginated report, open printing on demand, and close the prepared report." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesDataExportPrintDemo {
    docs = [
        { id: 'review-printing-before-opening-the-dialog', label: 'Review printing before opening the dialog', component: GanttFeaturesDataExportPrintReviewPrintingBeforeOpeningTheDialogDoc },
        { id: 'print-and-close-explicitly', label: 'Print and close explicitly', component: GanttFeaturesDataExportPrintPrintAndCloseExplicitlyDoc }
    ];
}
