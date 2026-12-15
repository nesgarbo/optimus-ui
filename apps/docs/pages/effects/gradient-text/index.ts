import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/gradient-text/pt/PTComponent';
import { GradientTextImportDoc } from '@/doc/effects/gradient-text/import-doc';
import { GradientTextBasicDoc } from '@/doc/effects/gradient-text/basic-doc';
import { GradientTextColorsDoc } from '@/doc/effects/gradient-text/colors-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Gradient Text Effect - Optimus UI"
        header="Gradient Text"
        description="Text filled with a flowing gradient."
        [docs]="docs"
        [apiDocs]="['GradientText']"
        [ptDocs]="ptComponent"
        themeDocs="gradienttext"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GradientTextDemo {
    docs = [
        { id: 'import', label: 'Import', component: GradientTextImportDoc },
        { id: 'basic', label: 'Basic', component: GradientTextBasicDoc },
        { id: 'colors', label: 'Custom colors', component: GradientTextColorsDoc }
    ];

    ptComponent = PTComponent;
}
