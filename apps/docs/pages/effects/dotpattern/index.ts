import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/dotpattern/pt/PTComponent';
import { DotpatternImportDoc } from '@/doc/effects/dotpattern/import-doc';
import { DotpatternBasicDoc } from '@/doc/effects/dotpattern/basic-doc';
import { DotpatternCustomDoc } from '@/doc/effects/dotpattern/custom-doc';

@Component({
    template: `<app-doc docTitle="Angular Dot Pattern Effect - Optimus UI" header="Dot Pattern" description="A dotted background with a radial fade." [docs]="docs" [apiDocs]="['Dotpattern']" [ptDocs]="ptComponent" themeDocs="dotpattern"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DotpatternDemo {
    docs = [
        { id: 'import', label: 'Import', component: DotpatternImportDoc },
        { id: 'basic', label: 'Basic', component: DotpatternBasicDoc },
        { id: 'custom', label: 'Gap, radius and color', component: DotpatternCustomDoc }
    ];

    ptComponent = PTComponent;
}
