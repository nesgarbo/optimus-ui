import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/shiny-text/pt/PTComponent';
import { ShinyTextImportDoc } from '@/doc/effects/shiny-text/import-doc';
import { ShinyTextBasicDoc } from '@/doc/effects/shiny-text/basic-doc';
import { ShinyTextCustomDoc } from '@/doc/effects/shiny-text/custom-doc';

@Component({
    template: `<app-doc docTitle="Angular Shiny Text Effect - Optimus UI" header="Shiny Text" description="A light sweep that passes over text." [docs]="docs" [apiDocs]="['ShinyText']" [ptDocs]="ptComponent" themeDocs="shinytext"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class ShinyTextDemo {
    docs = [
        { id: 'import', label: 'Import', component: ShinyTextImportDoc },
        { id: 'basic', label: 'Basic', component: ShinyTextBasicDoc },
        { id: 'custom', label: 'Colors and speed', component: ShinyTextCustomDoc }
    ];

    ptComponent = PTComponent;
}
