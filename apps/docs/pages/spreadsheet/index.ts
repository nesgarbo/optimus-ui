import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { AccessibilityDoc } from '@/doc/spreadsheet/accessibility-doc';
import { ApiDoc } from '@/doc/spreadsheet/api-doc';
import { BasicDoc } from '@/doc/spreadsheet/basic-doc';
import { FeaturesDoc } from '@/doc/spreadsheet/features-doc';
import { FormsDoc } from '@/doc/spreadsheet/forms-doc';
import { ImportDoc } from '@/doc/spreadsheet/import-doc';
import { PTComponent } from '@/doc/spreadsheet/pt/PTComponent';

@Component({
    template: `<app-doc
        docTitle="Angular Spreadsheet Component - Optimus UI"
        header="Spreadsheet"
        description="Spreadsheet is a full spreadsheet with formulas, formats and sheets, drawn natively with no library behind it, that binds to signals and forms."
        [docs]="docs"
        [apiDocs]="['Spreadsheet']"
        [ptDocs]="ptComponent"
        themeDocs="spreadsheet"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class SpreadsheetDemo {
    docs = [
        { id: 'import', label: 'Import', component: ImportDoc },
        { id: 'basic', label: 'Basic', component: BasicDoc },
        { id: 'api', label: 'Cells and CSV', component: ApiDoc },
        { id: 'features', label: 'Merge, filter, sort and charts', component: FeaturesDoc },
        { id: 'forms', label: 'Forms', component: FormsDoc },
        { id: 'accessibility', label: 'Accessibility', component: AccessibilityDoc }
    ];

    ptComponent = PTComponent;
}
