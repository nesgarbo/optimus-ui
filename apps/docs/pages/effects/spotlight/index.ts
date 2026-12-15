import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/spotlight/pt/PTComponent';
import { SpotlightImportDoc } from '@/doc/effects/spotlight/import-doc';
import { SpotlightBasicDoc } from '@/doc/effects/spotlight/basic-doc';
import { SpotlightColorDoc } from '@/doc/effects/spotlight/color-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Spotlight Effect - Optimus UI"
        header="Spotlight"
        description="A soft spotlight that eases in when the host scrolls into view."
        [docs]="docs"
        [apiDocs]="['Spotlight']"
        [ptDocs]="ptComponent"
        themeDocs="spotlight"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class SpotlightDemo {
    docs = [
        { id: 'import', label: 'Import', component: SpotlightImportDoc },
        { id: 'basic', label: 'Basic', component: SpotlightBasicDoc },
        { id: 'color', label: 'Color', component: SpotlightColorDoc }
    ];

    ptComponent = PTComponent;
}
