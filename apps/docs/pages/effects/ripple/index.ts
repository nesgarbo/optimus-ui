import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/ripple/pt/PTComponent';
import { RippleImportDoc } from '@/doc/effects/ripple/import-doc';
import { RippleBasicDoc } from '@/doc/effects/ripple/basic-doc';
import { RippleCustomDoc } from '@/doc/effects/ripple/custom-doc';

@Component({
    template: `<app-doc docTitle="Angular Ripple Effect - Optimus UI" header="Ripple" description="Concentric pulsing circles." [docs]="docs" [apiDocs]="['RippleEffect']" [ptDocs]="ptComponent" themeDocs="rippleeffect"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class RippleDemo {
    docs = [
        { id: 'import', label: 'Import', component: RippleImportDoc },
        { id: 'basic', label: 'Basic', component: RippleBasicDoc },
        { id: 'custom', label: 'Colors and size', component: RippleCustomDoc }
    ];

    ptComponent = PTComponent;
}
