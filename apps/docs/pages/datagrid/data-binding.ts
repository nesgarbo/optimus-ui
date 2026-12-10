import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgDataBindingOverviewDoc } from '@/doc/datagrid/sections/data-binding/overview-doc';
import { DgDataBindingColumnarSourcesDoc } from '@/doc/datagrid/sections/data-binding/columnar-sources-doc';
import { DgDataBindingReadingRowsDoc } from '@/doc/datagrid/sections/data-binding/reading-rows-doc';
import { DgDataBindingUpdatingDataDoc } from '@/doc/datagrid/sections/data-binding/updating-data-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Data Binding - Optimus UI"
        header="DataGrid - Data Binding"
        description="Give the grid an array of row objects and a key that identifies each row; to change the data, set a new array."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridDataBindingDemo {
    docs = [
        { id: 'overview', label: 'Data Binding', component: DgDataBindingOverviewDoc },
        { id: 'columnar-sources', label: 'Columnar Sources', component: DgDataBindingColumnarSourcesDoc },
        { id: 'reading-rows', label: 'Reading Rows', component: DgDataBindingReadingRowsDoc },
        { id: 'updating-data', label: 'Updating Data', component: DgDataBindingUpdatingDataDoc }
    ];
}
