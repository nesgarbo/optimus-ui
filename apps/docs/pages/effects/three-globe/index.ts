import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/three-globe/pt/PTComponent';
import { ThreeGlobeImportDoc } from '@/doc/effects/three-globe/import-doc';
import { ThreeGlobeBasicDoc } from '@/doc/effects/three-globe/basic-doc';
import { ThreeGlobeCustomDoc } from '@/doc/effects/three-globe/custom-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Three Globe Effect - Optimus UI"
        header="Three Globe"
        description="Globe with animated arcs and pulse rings rendered on the GPU (WebGPU, with WebGL2 and Canvas2D fallbacks)."
        [docs]="docs"
        [apiDocs]="['ThreeGlobe']"
        [ptDocs]="ptComponent"
        themeDocs="threeglobe"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class ThreeGlobeDemo {
    docs = [
        { id: 'import', label: 'Import', component: ThreeGlobeImportDoc },
        { id: 'basic', label: 'Basic', component: ThreeGlobeBasicDoc },
        { id: 'custom', label: 'Custom arcs', component: ThreeGlobeCustomDoc }
    ];

    ptComponent = PTComponent;
}
