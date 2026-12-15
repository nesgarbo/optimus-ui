import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/fade/pt/PTComponent';
import { FadeImportDoc } from '@/doc/effects/fade/import-doc';
import { FadeBasicDoc } from '@/doc/effects/fade/basic-doc';
import { FadeOnceDoc } from '@/doc/effects/fade/once-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Fade Effect - Optimus UI"
        header="Fade"
        description="Fades content in, with an optional slide, when it enters the viewport."
        [docs]="docs"
        [apiDocs]="['Fade']"
        [ptDocs]="ptComponent"
        themeDocs="fade"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class FadeDemo {
    docs = [
        { id: 'import', label: 'Import', component: FadeImportDoc },
        { id: 'basic', label: 'Basic', component: FadeBasicDoc },
        { id: 'once', label: 'Once and custom timing', component: FadeOnceDoc }
    ];

    ptComponent = PTComponent;
}
