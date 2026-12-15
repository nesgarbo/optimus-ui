import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/meteors/pt/PTComponent';
import { MeteorsImportDoc } from '@/doc/effects/meteors/import-doc';
import { MeteorsBasicDoc } from '@/doc/effects/meteors/basic-doc';
import { MeteorsCustomDoc } from '@/doc/effects/meteors/custom-doc';

@Component({
    template: `<app-doc docTitle="Angular Meteors Effect - Optimus UI" header="Meteors" description="Falling meteors background." [docs]="docs" [apiDocs]="['Meteors']" [ptDocs]="ptComponent" themeDocs="meteors"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class MeteorsDemo {
    docs = [
        { id: 'import', label: 'Import', component: MeteorsImportDoc },
        { id: 'basic', label: 'Basic', component: MeteorsBasicDoc },
        { id: 'custom', label: 'Count, angle and color', component: MeteorsCustomDoc }
    ];

    ptComponent = PTComponent;
}
