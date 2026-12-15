import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/gridpattern/pt/PTComponent';
import { GridpatternImportDoc } from '@/doc/effects/gridpattern/import-doc';
import { GridpatternBasicDoc } from '@/doc/effects/gridpattern/basic-doc';
import { GridpatternSmallDoc } from '@/doc/effects/gridpattern/small-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Grid Pattern Effect - Optimus UI"
        header="Grid Pattern"
        description="A square grid background with an edge vignette."
        [docs]="docs"
        [apiDocs]="['Gridpattern']"
        [ptDocs]="ptComponent"
        themeDocs="gridpattern"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GridpatternDemo {
    docs = [
        { id: 'import', label: 'Import', component: GridpatternImportDoc },
        { id: 'basic', label: 'Basic', component: GridpatternBasicDoc },
        { id: 'small', label: 'Small cells', component: GridpatternSmallDoc }
    ];

    ptComponent = PTComponent;
}
