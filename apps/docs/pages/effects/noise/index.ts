import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/noise/pt/PTComponent';
import { NoiseImportDoc } from '@/doc/effects/noise/import-doc';
import { NoiseBasicDoc } from '@/doc/effects/noise/basic-doc';
import { NoiseOptionsDoc } from '@/doc/effects/noise/options-doc';

@Component({
    template: `<app-doc docTitle="Angular Noise Effect - Optimus UI" header="Noise" description="Animated film grain on a 2D canvas." [docs]="docs" [apiDocs]="['Noise']" [ptDocs]="ptComponent" themeDocs="noise"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class NoiseDemo {
    docs = [
        { id: 'import', label: 'Import', component: NoiseImportDoc },
        { id: 'basic', label: 'Basic', component: NoiseBasicDoc },
        { id: 'options', label: 'Coarse and colored', component: NoiseOptionsDoc }
    ];

    ptComponent = PTComponent;
}
