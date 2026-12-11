import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesDataExportVisualOutputReviewTheCompleteReportDoc } from '@/doc/gantt/sections/features-data-export-visual-output/review-the-complete-report-doc';
import { GanttFeaturesDataExportVisualOutputCaptureOneRootAndRevisionDoc } from '@/doc/gantt/sections/features-data-export-visual-output/capture-one-root-and-revision-doc';
import { GanttFeaturesDataExportVisualOutputPortableContentAndPrivateOperationDoc } from '@/doc/gantt/sections/features-data-export-visual-output/portable-content-and-private-operation-doc';
import { GanttFeaturesDataExportVisualOutputFormatProfileAndLimitsDoc } from '@/doc/gantt/sections/features-data-export-visual-output/format-profile-and-limits-doc';
import { GanttFeaturesDataExportVisualOutputPrepareAndClosePrintDoc } from '@/doc/gantt/sections/features-data-export-visual-output/prepare-and-close-print-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Export a visual report - Optimus UI" header="Export a visual report" description="Review and create complete-plan SVG, PNG, JPEG, PDF, and prepared print reports." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesDataExportVisualOutputDemo {
    docs = [
        { id: 'review-the-complete-report', label: 'Review the complete report', component: GanttFeaturesDataExportVisualOutputReviewTheCompleteReportDoc },
        { id: 'capture-one-root-and-revision', label: 'Capture one root and revision', component: GanttFeaturesDataExportVisualOutputCaptureOneRootAndRevisionDoc },
        { id: 'portable-content-and-private-operation', label: 'Portable content and private operation', component: GanttFeaturesDataExportVisualOutputPortableContentAndPrivateOperationDoc },
        { id: 'format-profile-and-limits', label: 'Format profile and limits', component: GanttFeaturesDataExportVisualOutputFormatProfileAndLimitsDoc },
        { id: 'prepare-and-close-print', label: 'Prepare and close print', component: GanttFeaturesDataExportVisualOutputPrepareAndClosePrintDoc }
    ];
}
