import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesDataExportInterchangePreviewAndApplyAFileDoc } from '@/doc/gantt/sections/features-data-export-interchange/preview-and-apply-a-file-doc';
import { GanttFeaturesDataExportInterchangeMicrosoftProjectXmlFieldProfileDoc } from '@/doc/gantt/sections/features-data-export-interchange/microsoft-project-xml-field-profile-doc';
import { GanttFeaturesDataExportInterchangeXlsxDataWorkbookDoc } from '@/doc/gantt/sections/features-data-export-interchange/xlsx-data-workbook-doc';
import { GanttFeaturesDataExportInterchangeMapACsvTableDoc } from '@/doc/gantt/sections/features-data-export-interchange/map-a-csv-table-doc';
import { GanttFeaturesDataExportInterchangeBoundParsingAndCancelWorkDoc } from '@/doc/gantt/sections/features-data-export-interchange/bound-parsing-and-cancel-work-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Import and export data - Optimus UI" header="Import and export data" description="Preview Microsoft Project XML, CSV tasks, and XLSX data before replacing a plan." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesDataExportInterchangeDemo {
    docs = [
        { id: 'preview-and-apply-a-file', label: 'Preview and apply a file', component: GanttFeaturesDataExportInterchangePreviewAndApplyAFileDoc },
        { id: 'microsoft-project-xml-field-profile', label: 'Microsoft Project XML field profile', component: GanttFeaturesDataExportInterchangeMicrosoftProjectXmlFieldProfileDoc },
        { id: 'xlsx-data-workbook', label: 'XLSX data workbook', component: GanttFeaturesDataExportInterchangeXlsxDataWorkbookDoc },
        { id: 'map-a-csv-table', label: 'Map a CSV table', component: GanttFeaturesDataExportInterchangeMapACsvTableDoc },
        { id: 'bound-parsing-and-cancel-work', label: 'Bound parsing and cancel work', component: GanttFeaturesDataExportInterchangeBoundParsingAndCancelWorkDoc }
    ];
}
