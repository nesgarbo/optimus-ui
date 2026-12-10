import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesTradingDeskDoc } from '@/doc/datagrid/sections/examples/trading-desk-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Trading Desk - Optimus UI"
        header="DataGrid - Trading Desk"
        description="A watchlist of 5,000 live symbols next to an order book: drag a symbol to place an order, and watch it fill when the price reaches the limit."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesTradingDeskDemo {
    docs = [{ id: 'trading-desk', label: 'Trading Desk', component: DgExamplesTradingDeskDoc }];
}
