import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgExamplesProductionLineDoc } from '@/doc/datagrid/sections/examples/production-line-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Assembly Line - Optimus UI"
        header="DataGrid - Assembly Line"
        description="Twelve hundred build orders moving station by station along two assembly lines. Each station logs the defects it finds, and a supervisor puts vehicles on hold and releases them, with validation and undo."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridExamplesProductionLineDemo {
    docs = [{ id: 'production-line', label: 'Assembly Line', component: DgExamplesProductionLineDoc }];
}
