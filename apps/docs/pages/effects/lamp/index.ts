import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/lamp/pt/PTComponent';
import { LampImportDoc } from '@/doc/effects/lamp/import-doc';
import { LampBasicDoc } from '@/doc/effects/lamp/basic-doc';
import { LampColorDoc } from '@/doc/effects/lamp/color-doc';

@Component({
    template: `<app-doc docTitle="Angular Lamp Effect - Optimus UI" header="Lamp" description="A glowing lamp light cone." [docs]="docs" [apiDocs]="['Lamp']" [ptDocs]="ptComponent" themeDocs="lamp"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class LampDemo {
    docs = [
        { id: 'import', label: 'Import', component: LampImportDoc },
        { id: 'basic', label: 'Basic', component: LampBasicDoc },
        { id: 'color', label: 'Color', component: LampColorDoc }
    ];

    ptComponent = PTComponent;
}
