import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/lightning/pt/PTComponent';
import { LightningImportDoc } from '@/doc/effects/lightning/import-doc';
import { LightningBasicDoc } from '@/doc/effects/lightning/basic-doc';
import { LightningFlashDoc } from '@/doc/effects/lightning/flash-doc';
import { LightningTransparentDoc } from '@/doc/effects/lightning/transparent-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Lightning Effect - Optimus UI"
        header="Lightning"
        description="Animated lightning bolt rendered with one GPU shader (WebGPU, WebGL2 fallback)."
        [docs]="docs"
        [apiDocs]="['Lightning']"
        [ptDocs]="ptComponent"
        themeDocs="lightning"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class LightningDemo {
    docs = [
        { id: 'import', label: 'Import', component: LightningImportDoc },
        { id: 'basic', label: 'Basic', component: LightningBasicDoc },
        { id: 'flash', label: 'Flash', component: LightningFlashDoc },
        { id: 'transparent', label: 'Transparent', component: LightningTransparentDoc }
    ];

    ptComponent = PTComponent;
}
