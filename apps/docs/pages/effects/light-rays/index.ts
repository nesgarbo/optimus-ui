import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/light-rays/pt/PTComponent';
import { LightRaysImportDoc } from '@/doc/effects/light-rays/import-doc';
import { LightRaysBasicDoc } from '@/doc/effects/light-rays/basic-doc';
import { LightRaysFollowDoc } from '@/doc/effects/light-rays/follow-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Light Rays Effect - Optimus UI"
        header="Light Rays"
        description="Volumetric light rays rendered with one GPU shader (WebGPU, WebGL2 fallback)."
        [docs]="docs"
        [apiDocs]="['LightRays']"
        [ptDocs]="ptComponent"
        themeDocs="lightrays"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class LightRaysDemo {
    docs = [
        { id: 'import', label: 'Import', component: LightRaysImportDoc },
        { id: 'basic', label: 'Basic', component: LightRaysBasicDoc },
        { id: 'follow', label: 'Follow the pointer', component: LightRaysFollowDoc }
    ];

    ptComponent = PTComponent;
}
