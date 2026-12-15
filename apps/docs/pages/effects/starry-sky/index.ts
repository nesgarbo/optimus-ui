import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/starry-sky/pt/PTComponent';
import { StarrySkyImportDoc } from '@/doc/effects/starry-sky/import-doc';
import { StarrySkyBasicDoc } from '@/doc/effects/starry-sky/basic-doc';
import { StarrySkyCustomDoc } from '@/doc/effects/starry-sky/custom-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Starry Sky Effect - Optimus UI"
        header="Starry Sky"
        description="Twinkling stars with occasional shooting stars."
        [docs]="docs"
        [apiDocs]="['StarrySky']"
        [ptDocs]="ptComponent"
        themeDocs="starrysky"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class StarrySkyDemo {
    docs = [
        { id: 'import', label: 'Import', component: StarrySkyImportDoc },
        { id: 'basic', label: 'Basic', component: StarrySkyBasicDoc },
        { id: 'custom', label: 'Custom sky', component: StarrySkyCustomDoc }
    ];

    ptComponent = PTComponent;
}
