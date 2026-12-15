import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/flickering-grid/pt/PTComponent';
import { FlickeringGridImportDoc } from '@/doc/effects/flickering-grid/import-doc';
import { FlickeringGridBasicDoc } from '@/doc/effects/flickering-grid/basic-doc';
import { FlickeringGridCustomDoc } from '@/doc/effects/flickering-grid/custom-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Flickering Grid Effect - Optimus UI"
        header="Flickering Grid"
        description="A grid of squares that randomly flicker."
        [docs]="docs"
        [apiDocs]="['FlickeringGrid']"
        [ptDocs]="ptComponent"
        themeDocs="flickeringgrid"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class FlickeringGridDemo {
    docs = [
        { id: 'import', label: 'Import', component: FlickeringGridImportDoc },
        { id: 'basic', label: 'Basic', component: FlickeringGridBasicDoc },
        { id: 'custom', label: 'Dense and colorful', component: FlickeringGridCustomDoc }
    ];

    ptComponent = PTComponent;
}
