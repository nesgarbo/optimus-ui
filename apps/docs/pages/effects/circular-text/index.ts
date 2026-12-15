import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/circular-text/pt/PTComponent';
import { CircularTextImportDoc } from '@/doc/effects/circular-text/import-doc';
import { CircularTextBasicDoc } from '@/doc/effects/circular-text/basic-doc';
import { CircularTextReverseDoc } from '@/doc/effects/circular-text/reverse-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Circular Text Effect - Optimus UI"
        header="Circular Text"
        description="Text on a circle that slowly spins."
        [docs]="docs"
        [apiDocs]="['CircularText']"
        [ptDocs]="ptComponent"
        themeDocs="circulartext"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class CircularTextDemo {
    docs = [
        { id: 'import', label: 'Import', component: CircularTextImportDoc },
        { id: 'basic', label: 'Basic', component: CircularTextBasicDoc },
        { id: 'reverse', label: 'Counterclockwise', component: CircularTextReverseDoc }
    ];

    ptComponent = PTComponent;
}
