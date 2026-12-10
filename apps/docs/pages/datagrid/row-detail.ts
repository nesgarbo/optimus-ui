import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgRowDetailOverviewDoc } from '@/doc/datagrid/sections/row-detail/overview-doc';
import { DgRowDetailHeightKeysDoc } from '@/doc/datagrid/sections/row-detail/height-keys-doc';
import { DgRowDetailMasterDetailDoc } from '@/doc/datagrid/sections/row-detail/master-detail-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Row Expansion - Optimus UI"
        header="DataGrid - Row Expansion"
        description="Open a detail panel under a row to show more about it, such as a description, a form or another grid."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridRowDetailDemo {
    docs = [
        { id: 'overview', label: 'Row Expansion', component: DgRowDetailOverviewDoc },
        { id: 'height-keys', label: 'Height and Keys', component: DgRowDetailHeightKeysDoc },
        { id: 'master-detail', label: 'Master and Detail', component: DgRowDetailMasterDetailDoc }
    ];
}
