import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/orb/pt/PTComponent';
import { OrbImportDoc } from '@/doc/effects/orb/import-doc';
import { OrbBasicDoc } from '@/doc/effects/orb/basic-doc';
import { OrbHueDoc } from '@/doc/effects/orb/hue-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Orb Effect - Optimus UI"
        header="Orb"
        description="Glowing animated orb rendered with one GPU shader (WebGPU, WebGL2 fallback)."
        [docs]="docs"
        [apiDocs]="['Orb']"
        [ptDocs]="ptComponent"
        themeDocs="orb"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class OrbDemo {
    docs = [
        { id: 'import', label: 'Import', component: OrbImportDoc },
        { id: 'basic', label: 'Basic', component: OrbBasicDoc },
        { id: 'hue', label: 'Hue and hover', component: OrbHueDoc }
    ];

    ptComponent = PTComponent;
}
