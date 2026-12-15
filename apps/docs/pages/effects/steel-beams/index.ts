import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/steel-beams/pt/PTComponent';
import { SteelBeamsImportDoc } from '@/doc/effects/steel-beams/import-doc';
import { SteelBeamsBasicDoc } from '@/doc/effects/steel-beams/basic-doc';
import { SteelBeamsVariantDoc } from '@/doc/effects/steel-beams/variant-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Steel Beams Effect - Optimus UI"
        header="Steel Beams"
        description="Dark steel beams with a moving highlight rendered with one WebGL2 shader."
        [docs]="docs"
        [apiDocs]="['SteelBeams']"
        [ptDocs]="ptComponent"
        themeDocs="steelbeams"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class SteelBeamsDemo {
    docs = [
        { id: 'import', label: 'Import', component: SteelBeamsImportDoc },
        { id: 'basic', label: 'Basic', component: SteelBeamsBasicDoc },
        { id: 'variant', label: 'Variant', component: SteelBeamsVariantDoc }
    ];

    ptComponent = PTComponent;
}
