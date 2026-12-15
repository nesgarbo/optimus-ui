import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/retro-grid/pt/PTComponent';
import { RetroGridImportDoc } from '@/doc/effects/retro-grid/import-doc';
import { RetroGridBasicDoc } from '@/doc/effects/retro-grid/basic-doc';
import { RetroGridNeonDoc } from '@/doc/effects/retro-grid/neon-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Retro Grid Effect - Optimus UI"
        header="Retro Grid"
        description="An infinite perspective grid scrolling toward the viewer."
        [docs]="docs"
        [apiDocs]="['RetroGrid']"
        [ptDocs]="ptComponent"
        themeDocs="retrogrid"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class RetroGridDemo {
    docs = [
        { id: 'import', label: 'Import', component: RetroGridImportDoc },
        { id: 'basic', label: 'Basic', component: RetroGridBasicDoc },
        { id: 'neon', label: 'Neon', component: RetroGridNeonDoc }
    ];

    ptComponent = PTComponent;
}
