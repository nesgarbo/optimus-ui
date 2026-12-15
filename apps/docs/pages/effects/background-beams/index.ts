import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/background-beams/pt/PTComponent';
import { BackgroundBeamsImportDoc } from '@/doc/effects/background-beams/import-doc';
import { BackgroundBeamsBasicDoc } from '@/doc/effects/background-beams/basic-doc';
import { BackgroundBeamsColorsDoc } from '@/doc/effects/background-beams/colors-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Background Beams Effect - Optimus UI"
        header="Background Beams"
        description="Thin curved lines with light pulses travelling along them."
        [docs]="docs"
        [apiDocs]="['BackgroundBeams']"
        [ptDocs]="ptComponent"
        themeDocs="backgroundbeams"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class BackgroundBeamsDemo {
    docs = [
        { id: 'import', label: 'Import', component: BackgroundBeamsImportDoc },
        { id: 'basic', label: 'Basic', component: BackgroundBeamsBasicDoc },
        { id: 'colors', label: 'Colors and quantity', component: BackgroundBeamsColorsDoc }
    ];

    ptComponent = PTComponent;
}
