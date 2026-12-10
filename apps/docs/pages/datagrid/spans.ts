import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgSpansOverviewDoc } from '@/doc/datagrid/sections/spans/overview-doc';
import { DgSpansBodyDoc } from '@/doc/datagrid/sections/spans/body-doc';
import { DgSpansFooterDoc } from '@/doc/datagrid/sections/spans/footer-doc';
import { DgSpansHeaderDoc } from '@/doc/datagrid/sections/spans/header-doc';
import { DgSpansRowspanDoc } from '@/doc/datagrid/sections/spans/rowspan-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Spans - Optimus UI"
        header="DataGrid - Spans"
        description="Let one cell cover several columns or rows, in the header, the body and the footer, and see which cells can span."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridSpansDemo {
    docs = [
        { id: 'overview', label: 'Spans', component: DgSpansOverviewDoc },
        { id: 'body', label: 'Body Cells', component: DgSpansBodyDoc },
        { id: 'footer', label: 'Footer Cells', component: DgSpansFooterDoc },
        { id: 'header', label: 'Header Cells', component: DgSpansHeaderDoc },
        { id: 'rowspan', label: 'Rowspan by Value', component: DgSpansRowspanDoc }
    ];
}
