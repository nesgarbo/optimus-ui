import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgInternationalizationOverviewDoc } from '@/doc/datagrid/sections/internationalization/overview-doc';
import { DgInternationalizationLocaleDoc } from '@/doc/datagrid/sections/internationalization/locale-doc';
import { DgInternationalizationLocaleTextDoc } from '@/doc/datagrid/sections/internationalization/locale-text-doc';
import { DgInternationalizationRtlDoc } from '@/doc/datagrid/sections/internationalization/rtl-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Internationalization - Optimus UI"
        header="DataGrid - Internationalization"
        description="Show the grid in another language and region: a locale for numbers, dates and sorting, localeText for the texts of the grid, and right-to-left layout."
        [docs]="docs"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridInternationalizationDemo {
    docs = [
        { id: 'overview', label: 'Internationalization', component: DgInternationalizationOverviewDoc },
        { id: 'locale', label: 'Locale', component: DgInternationalizationLocaleDoc },
        { id: 'locale-text', label: 'Texts and Translations', component: DgInternationalizationLocaleTextDoc },
        { id: 'rtl', label: 'Right to Left', component: DgInternationalizationRtlDoc }
    ];
}
