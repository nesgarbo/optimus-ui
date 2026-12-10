import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesFinanceBlotterDoc } from '@/doc/datagrid/sections/examples/finance-blotter-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Market Watch - Optimus UI"
        header="DataGrid - Market Watch"
        description="Twenty thousand quotes updated two thousand times a second, sorted by change with deferred moves, flashing cells, range statistics and export."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesFinanceBlotterDemo {
    docs = [{ id: 'finance-blotter', label: 'Market Watch', component: DgExamplesFinanceBlotterDoc }];
}
