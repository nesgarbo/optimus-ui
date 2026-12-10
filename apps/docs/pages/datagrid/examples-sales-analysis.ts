import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesSalesAnalysisDoc } from '@/doc/datagrid/sections/examples/sales-analysis-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Sales Analysis - Optimus UI"
        header="DataGrid - Sales Analysis"
        description="Two hundred thousand sales in a pivot of revenue by region, country, year and quarter, where any revenue cell, subtotal or total opens the sales behind it in a second grid below."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesSalesAnalysisDemo {
    docs = [{ id: 'sales-analysis', label: 'Sales Analysis', component: DgExamplesSalesAnalysisDoc }];
}
