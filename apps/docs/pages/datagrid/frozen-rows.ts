import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgFrozenRowsOverviewDoc } from '@/doc/datagrid/sections/frozen-rows/overview-doc';
import { DgFrozenRowsBottomDoc } from '@/doc/datagrid/sections/frozen-rows/bottom-doc';
import { DgFrozenRowsWithFeaturesDoc } from '@/doc/datagrid/sections/frozen-rows/with-features-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Frozen Rows - Optimus UI"
        header="DataGrid - Frozen Rows"
        description="Freeze chosen rows under the header, or above the footer, so they stay in view while the other rows scroll."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridFrozenRowsDemo {
    docs = [
        { id: 'overview', label: 'Frozen Rows', component: DgFrozenRowsOverviewDoc },
        { id: 'bottom', label: 'Rows at the Bottom', component: DgFrozenRowsBottomDoc },
        { id: 'with-features', label: 'Frozen Rows with Other Features', component: DgFrozenRowsWithFeaturesDoc }
    ];
}
