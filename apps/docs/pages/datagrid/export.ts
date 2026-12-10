import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExportOverviewDoc } from '@/doc/datagrid/sections/export/overview-doc';
import { DgExportCsvDoc } from '@/doc/datagrid/sections/export/csv-doc';
import { DgExportExcelDoc } from '@/doc/datagrid/sections/export/excel-doc';
import { DgExportExportPartDoc } from '@/doc/datagrid/sections/export/export-part-doc';
import { DgExportHtmlPdfDoc } from '@/doc/datagrid/sections/export/html-pdf-doc';
import { DgExportImportDoc } from '@/doc/datagrid/sections/export/import-doc';
import { DgExportOptionsDoc } from '@/doc/datagrid/sections/export/options-doc';
import { DgExportPrintDoc } from '@/doc/datagrid/sections/export/print-doc';

@Component({
    template: `<app-doc docTitle="Angular DataGrid Export - Optimus UI" header="DataGrid - Export" description="The file follows what the user sees: the sort, the filters, the groups and the visible columns." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExportDemo {
    docs = [
        { id: 'overview', label: 'Export', component: DgExportOverviewDoc },
        { id: 'csv', label: 'CSV Export', component: DgExportCsvDoc },
        { id: 'excel', label: 'Excel Export', component: DgExportExcelDoc },
        { id: 'export-part', label: 'The Export Button', component: DgExportExportPartDoc },
        { id: 'html-pdf', label: 'HTML and PDF Export', component: DgExportHtmlPdfDoc },
        { id: 'import', label: 'Excel Import', component: DgExportImportDoc },
        { id: 'options', label: 'Scope and Columns', component: DgExportOptionsDoc },
        { id: 'print', label: 'Print', component: DgExportPrintDoc }
    ];
}
