import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/dotted-map/pt/PTComponent';
import { DottedMapImportDoc } from '@/doc/effects/dotted-map/import-doc';
import { DottedMapBasicDoc } from '@/doc/effects/dotted-map/basic-doc';
import { DottedMapHexagonDoc } from '@/doc/effects/dotted-map/hexagon-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Dotted Map Effect - Optimus UI"
        header="Dotted Map"
        description="Dotted world map with animated connection lines rendered on the GPU (WebGPU, with WebGL2 and Canvas2D fallbacks)."
        [docs]="docs"
        [apiDocs]="['DottedMap']"
        [ptDocs]="ptComponent"
        themeDocs="dottedmap"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DottedMapDemo {
    docs = [
        { id: 'import', label: 'Import', component: DottedMapImportDoc },
        { id: 'basic', label: 'Basic', component: DottedMapBasicDoc },
        { id: 'hexagon', label: 'Hexagons', component: DottedMapHexagonDoc }
    ];

    ptComponent = PTComponent;
}
