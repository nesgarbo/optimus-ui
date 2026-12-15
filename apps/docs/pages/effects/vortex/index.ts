import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/vortex/pt/PTComponent';
import { VortexImportDoc } from '@/doc/effects/vortex/import-doc';
import { VortexBasicDoc } from '@/doc/effects/vortex/basic-doc';
import { VortexCustomDoc } from '@/doc/effects/vortex/custom-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Vortex Effect - Optimus UI"
        header="Vortex"
        description="Swirling gradient waves, drawn on the GPU, with an SVG fallback."
        [docs]="docs"
        [apiDocs]="['Vortex']"
        [ptDocs]="ptComponent"
        themeDocs="vortex"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class VortexDemo {
    docs = [
        { id: 'import', label: 'Import', component: VortexImportDoc },
        { id: 'basic', label: 'Basic', component: VortexBasicDoc },
        { id: 'custom', label: 'Custom waves', component: VortexCustomDoc }
    ];

    ptComponent = PTComponent;
}
