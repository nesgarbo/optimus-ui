import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesRiskCubeDoc } from '@/doc/datagrid/sections/examples/risk-cube-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Risk Cube - Optimus UI"
        header="DataGrid - Risk Cube"
        description="Two million positions and their daily profit and loss on 16,378 days, in one grid in the browser: nearly 33 billion cells, of which the grid draws the few hundred in view."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesRiskCubeDemo {
    docs = [{ id: 'risk-cube', label: 'Risk Cube', component: DgExamplesRiskCubeDoc }];
}
