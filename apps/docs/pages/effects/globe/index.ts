import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/globe/pt/PTComponent';
import { GlobeImportDoc } from '@/doc/effects/globe/import-doc';
import { GlobeBasicDoc } from '@/doc/effects/globe/basic-doc';
import { GlobeDarkDoc } from '@/doc/effects/globe/dark-doc';

@Component({
    template: `<app-doc docTitle="Angular Globe Effect - Optimus UI" header="Globe" description="Dotted globe with markers rendered on a Canvas2D." [docs]="docs" [apiDocs]="['Globe']" [ptDocs]="ptComponent" themeDocs="globe"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GlobeDemo {
    docs = [
        { id: 'import', label: 'Import', component: GlobeImportDoc },
        { id: 'basic', label: 'Basic', component: GlobeBasicDoc },
        { id: 'dark', label: 'Dark', component: GlobeDarkDoc }
    ];

    ptComponent = PTComponent;
}
