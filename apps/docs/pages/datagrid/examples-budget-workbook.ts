import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesBudgetWorkbookDoc } from '@/doc/datagrid/sections/examples/budget-workbook-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Budget Workbook - Optimus UI"
        header="DataGrid - Budget Workbook"
        description="An Excel workbook of three sheets and 36,000 budget lines read in the browser, checked cell by cell, corrected in the grid and written back as a workbook that lists every edit."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesBudgetWorkbookDemo {
    docs = [{ id: 'budget-workbook', label: 'Budget Workbook', component: DgExamplesBudgetWorkbookDoc }];
}
