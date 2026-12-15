import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/galaxy/pt/PTComponent';
import { GalaxyImportDoc } from '@/doc/effects/galaxy/import-doc';
import { GalaxyBasicDoc } from '@/doc/effects/galaxy/basic-doc';
import { GalaxyOptionsDoc } from '@/doc/effects/galaxy/options-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Galaxy Effect - Optimus UI"
        header="Galaxy"
        description="Procedural starfield rendered with one GPU shader (WebGPU, WebGL2 fallback)."
        [docs]="docs"
        [apiDocs]="['Galaxy']"
        [ptDocs]="ptComponent"
        themeDocs="galaxy"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GalaxyDemo {
    docs = [
        { id: 'import', label: 'Import', component: GalaxyImportDoc },
        { id: 'basic', label: 'Basic', component: GalaxyBasicDoc },
        { id: 'options', label: 'Colors and density', component: GalaxyOptionsDoc }
    ];

    ptComponent = PTComponent;
}
