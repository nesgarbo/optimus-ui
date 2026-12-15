import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/shine-border/pt/PTComponent';
import { ShineBorderImportDoc } from '@/doc/effects/shine-border/import-doc';
import { ShineBorderBasicDoc } from '@/doc/effects/shine-border/basic-doc';
import { ShineBorderColorsDoc } from '@/doc/effects/shine-border/colors-doc';

@Component({
    template: `<app-doc docTitle="Angular Shine Border Effect - Optimus UI" header="Shine Border" description="An animated shining gradient border." [docs]="docs" [apiDocs]="['ShineBorder']" [ptDocs]="ptComponent" themeDocs="shineborder"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class ShineBorderDemo {
    docs = [
        { id: 'import', label: 'Import', component: ShineBorderImportDoc },
        { id: 'basic', label: 'Basic', component: ShineBorderBasicDoc },
        { id: 'colors', label: 'Colors', component: ShineBorderColorsDoc }
    ];

    ptComponent = PTComponent;
}
