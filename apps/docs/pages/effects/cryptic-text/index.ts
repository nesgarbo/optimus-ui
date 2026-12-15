import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/cryptic-text/pt/PTComponent';
import { CrypticTextImportDoc } from '@/doc/effects/cryptic-text/import-doc';
import { CrypticTextBasicDoc } from '@/doc/effects/cryptic-text/basic-doc';
import { CrypticTextCharsetDoc } from '@/doc/effects/cryptic-text/charset-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Cryptic Text Effect - Optimus UI"
        header="Cryptic Text"
        description="Text that decodes from random characters."
        [docs]="docs"
        [apiDocs]="['CrypticText']"
        [ptDocs]="ptComponent"
        themeDocs="cryptictext"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class CrypticTextDemo {
    docs = [
        { id: 'import', label: 'Import', component: CrypticTextImportDoc },
        { id: 'basic', label: 'Basic', component: CrypticTextBasicDoc },
        { id: 'charset', label: 'Custom charset', component: CrypticTextCharsetDoc }
    ];

    ptComponent = PTComponent;
}
