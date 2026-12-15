import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/silk/pt/PTComponent';
import { SilkImportDoc } from '@/doc/effects/silk/import-doc';
import { SilkBasicDoc } from '@/doc/effects/silk/basic-doc';
import { SilkVariantsDoc } from '@/doc/effects/silk/variants-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Silk Effect - Optimus UI"
        header="Silk"
        description="Flowing silk fabric background rendered with one GPU shader (WebGPU, WebGL2 fallback)."
        [docs]="docs"
        [apiDocs]="['Silk']"
        [ptDocs]="ptComponent"
        themeDocs="silk"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class SilkDemo {
    docs = [
        { id: 'import', label: 'Import', component: SilkImportDoc },
        { id: 'basic', label: 'Basic', component: SilkBasicDoc },
        { id: 'variants', label: 'Colors and motion', component: SilkVariantsDoc }
    ];

    ptComponent = PTComponent;
}
