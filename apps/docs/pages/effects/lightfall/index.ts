import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/lightfall/pt/PTComponent';
import { LightfallImportDoc } from '@/doc/effects/lightfall/import-doc';
import { LightfallBasicDoc } from '@/doc/effects/lightfall/basic-doc';
import { LightfallTopDoc } from '@/doc/effects/lightfall/top-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Lightfall Effect - Optimus UI"
        header="Lightfall"
        description="A volumetric light beam with fog and wisps drawn by a WebGL2 shader."
        [docs]="docs"
        [apiDocs]="['Lightfall']"
        [ptDocs]="ptComponent"
        themeDocs="lightfall"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class LightfallDemo {
    docs = [
        { id: 'import', label: 'Import', component: LightfallImportDoc },
        { id: 'basic', label: 'Basic', component: LightfallBasicDoc },
        { id: 'top', label: 'From the top', component: LightfallTopDoc }
    ];

    ptComponent = PTComponent;
}
