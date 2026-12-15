import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { AuroraImportDoc } from '@/doc/effects/aurora/import-doc';
import { AuroraBasicDoc } from '@/doc/effects/aurora/basic-doc';
import { PTComponent } from '@/doc/effects/aurora/pt/PTComponent';

@Component({
    template: `<app-doc
        docTitle="Angular Aurora Effect - Optimus UI"
        header="Aurora"
        description="Animated aurora background rendered with one WebGPU or WebGL2 shader."
        [docs]="docs"
        [apiDocs]="['Aurora']"
        [ptDocs]="ptComponent"
        themeDocs="aurora"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class AuroraDemo {
    docs = [
        { id: 'import', label: 'Import', component: AuroraImportDoc },
        { id: 'basic', label: 'Basic', component: AuroraBasicDoc }
    ];

    ptComponent = PTComponent;
}
