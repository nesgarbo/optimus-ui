import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesDemandForecastDoc } from '@/doc/datagrid/sections/examples/demand-forecast-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Demand Forecast - Optimus UI"
        header="DataGrid - Demand Forecast"
        description="Thirty thousand products by store, twelve weeks of sales against the model's forecast and its confidence band. Error and bias roll up by category and region, planners override with undo, and a retrain streams new forecasts in."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesDemandForecastDemo {
    docs = [{ id: 'demand-forecast', label: 'Demand Forecast', component: DgExamplesDemandForecastDoc }];
}
