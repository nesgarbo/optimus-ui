import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesLivePortfolioDoc } from '@/doc/datagrid/sections/examples/live-portfolio-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Live Portfolio - Optimus UI"
        header="DataGrid - Live Portfolio"
        description="Forty-six positions across five asset classes, prices moving about a hundred times a second, a trend line in every row and the day P&L totalled above the grid."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesLivePortfolioDemo {
    docs = [{ id: 'live-portfolio', label: 'Live Portfolio', component: DgExamplesLivePortfolioDoc }];
}
