import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/typewriter/pt/PTComponent';
import { TypewriterImportDoc } from '@/doc/effects/typewriter/import-doc';
import { TypewriterBasicDoc } from '@/doc/effects/typewriter/basic-doc';
import { TypewriterOnceDoc } from '@/doc/effects/typewriter/once-doc';

@Component({
    template: `<app-doc docTitle="Angular Typewriter Effect - Optimus UI" header="Typewriter" description="Types, deletes and cycles through words." [docs]="docs" [apiDocs]="['Typewriter']" [ptDocs]="ptComponent" themeDocs="typewriter"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class TypewriterDemo {
    docs = [
        { id: 'import', label: 'Import', component: TypewriterImportDoc },
        { id: 'basic', label: 'Basic', component: TypewriterBasicDoc },
        { id: 'once', label: 'Single pass', component: TypewriterOnceDoc }
    ];

    ptComponent = PTComponent;
}
