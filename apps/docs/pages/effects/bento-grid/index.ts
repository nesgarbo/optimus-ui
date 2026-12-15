import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { BentoGridImportDoc } from '@/doc/effects/bento-grid/import-doc';
import { BentoGridBasicDoc } from '@/doc/effects/bento-grid/basic-doc';
import { BentoGridCustomDoc } from '@/doc/effects/bento-grid/custom-doc';
import { PTComponent } from '@/doc/effects/bento-grid/pt/PTComponent';

@Component({
    template: `<app-doc
        docTitle="Angular Bento Grid Effect - Optimus UI"
        header="Bento Grid"
        description="Responsive bento layout with repeating span patterns."
        [docs]="docs"
        [apiDocs]="['BentoGrid', 'BentoItem']"
        [ptDocs]="ptComponent"
        themeDocs="bentogrid"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class BentoGridDemo {
    docs = [
        { id: 'import', label: 'Import', component: BentoGridImportDoc },
        { id: 'basic', label: 'Basic', component: BentoGridBasicDoc },
        { id: 'custom', label: 'Custom spans', component: BentoGridCustomDoc }
    ];

    ptComponent = PTComponent;
}
