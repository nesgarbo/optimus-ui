import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgCustomizationOverviewDoc } from '@/doc/datagrid/sections/customization/overview-doc';
import { DgCustomizationCustomPartsDoc } from '@/doc/datagrid/sections/customization/custom-parts-doc';
import { DgCustomizationHeadlessDoc } from '@/doc/datagrid/sections/customization/headless-doc';
import { DgCustomizationPassThroughDoc } from '@/doc/datagrid/sections/customization/pass-through-doc';
import { DgCustomizationStylesDoc } from '@/doc/datagrid/sections/customization/styles-doc';
import { DgCustomizationUiPartsDoc } from '@/doc/datagrid/sections/customization/ui-parts-doc';
import { DgCustomizationUnstyledDoc } from '@/doc/datagrid/sections/customization/unstyled-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Customization - Optimus UI"
        header="DataGrid - Customization"
        description="Choose how to change the grid, from CSS rules to custom parts, starting with the smallest level that does the job."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridCustomizationDemo {
    docs = [
        { id: 'overview', label: 'Customization', component: DgCustomizationOverviewDoc },
        { id: 'custom-parts', label: 'Custom Parts', component: DgCustomizationCustomPartsDoc },
        { id: 'headless', label: 'Headless Parts', component: DgCustomizationHeadlessDoc },
        { id: 'pass-through', label: 'Pass Through', component: DgCustomizationPassThroughDoc },
        { id: 'styles', label: 'Custom Styles', component: DgCustomizationStylesDoc },
        { id: 'ui-parts', label: 'UI Parts', component: DgCustomizationUiPartsDoc },
        { id: 'unstyled', label: 'Unstyled', component: DgCustomizationUnstyledDoc }
    ];
}
