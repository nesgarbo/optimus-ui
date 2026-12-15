import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/halo/pt/PTComponent';
import { HaloImportDoc } from '@/doc/effects/halo/import-doc';
import { HaloBasicDoc } from '@/doc/effects/halo/basic-doc';
import { HaloPositionDoc } from '@/doc/effects/halo/position-doc';

@Component({
    template: `<app-doc docTitle="Angular Halo Effect - Optimus UI" header="Halo" description="A blurred colorful glow that drifts and follows the pointer." [docs]="docs" [apiDocs]="['Halo']" [ptDocs]="ptComponent" themeDocs="halo"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class HaloDemo {
    docs = [
        { id: 'import', label: 'Import', component: HaloImportDoc },
        { id: 'basic', label: 'Basic', component: HaloBasicDoc },
        { id: 'position', label: 'Position and colors', component: HaloPositionDoc }
    ];

    ptComponent = PTComponent;
}
