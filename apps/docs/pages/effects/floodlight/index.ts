import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/floodlight/pt/PTComponent';
import { FloodlightImportDoc } from '@/doc/effects/floodlight/import-doc';
import { FloodlightBasicDoc } from '@/doc/effects/floodlight/basic-doc';
import { FloodlightCustomDoc } from '@/doc/effects/floodlight/custom-doc';
import { FloodlightStaticDoc } from '@/doc/effects/floodlight/static-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Floodlight Effect - Optimus UI"
        header="Floodlight"
        description="Stage-light beams that sweep in from the top corners, in pure CSS."
        [docs]="docs"
        [apiDocs]="['Floodlight']"
        [ptDocs]="ptComponent"
        themeDocs="floodlight"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class FloodlightDemo {
    docs = [
        { id: 'import', label: 'Import', component: FloodlightImportDoc },
        { id: 'basic', label: 'Basic', component: FloodlightBasicDoc },
        { id: 'custom', label: 'Custom gradients', component: FloodlightCustomDoc },
        { id: 'static', label: 'Static', component: FloodlightStaticDoc }
    ];

    ptComponent = PTComponent;
}
