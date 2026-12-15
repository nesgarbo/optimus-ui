import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/border-beam/pt/PTComponent';
import { BorderBeamImportDoc } from '@/doc/effects/border-beam/import-doc';
import { BorderBeamBasicDoc } from '@/doc/effects/border-beam/basic-doc';
import { BorderBeamColorsDoc } from '@/doc/effects/border-beam/colors-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Border Beam Effect - Optimus UI"
        header="Border Beam"
        description="A light beam that travels around the border of its content."
        [docs]="docs"
        [apiDocs]="['BorderBeam']"
        [ptDocs]="ptComponent"
        themeDocs="borderbeam"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class BorderBeamDemo {
    docs = [
        { id: 'import', label: 'Import', component: BorderBeamImportDoc },
        { id: 'basic', label: 'Basic', component: BorderBeamBasicDoc },
        { id: 'colors', label: 'Colors', component: BorderBeamColorsDoc }
    ];

    ptComponent = PTComponent;
}
