import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesSalesPipelineDoc } from '@/doc/datagrid/sections/examples/sales-pipeline-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Sales Pipeline - Optimus UI"
        header="DataGrid - Sales Pipeline"
        description="Four hundred and twenty deals from lead to won, grouped by region and owner, with the amount, the weighted amount and the average probability on every group row."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesSalesPipelineDemo {
    docs = [{ id: 'sales-pipeline', label: 'Sales Pipeline', component: DgExamplesSalesPipelineDoc }];
}
