import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/electric-border/pt/PTComponent';
import { ElectricBorderImportDoc } from '@/doc/effects/electric-border/import-doc';
import { ElectricBorderBasicDoc } from '@/doc/effects/electric-border/basic-doc';
import { ElectricBorderTuningDoc } from '@/doc/effects/electric-border/tuning-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Electric Border Effect - Optimus UI"
        header="Electric Border"
        description="A crackling electric border built with an animated SVG turbulence filter."
        [docs]="docs"
        [apiDocs]="['ElectricBorder']"
        [ptDocs]="ptComponent"
        themeDocs="electricborder"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class ElectricBorderDemo {
    docs = [
        { id: 'import', label: 'Import', component: ElectricBorderImportDoc },
        { id: 'basic', label: 'Basic', component: ElectricBorderBasicDoc },
        { id: 'tuning', label: 'Speed, chaos and thickness', component: ElectricBorderTuningDoc }
    ];

    ptComponent = PTComponent;
}
