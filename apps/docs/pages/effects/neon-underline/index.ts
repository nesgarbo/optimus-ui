import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/neon-underline/pt/PTComponent';
import { NeonUnderlineImportDoc } from '@/doc/effects/neon-underline/import-doc';
import { NeonUnderlineBasicDoc } from '@/doc/effects/neon-underline/basic-doc';
import { NeonUnderlineColorsDoc } from '@/doc/effects/neon-underline/colors-doc';

@Component({
    template: `<app-doc docTitle="Angular Neon Underline Effect - Optimus UI" header="Neon Underline" description="Glowing gradient underline." [docs]="docs" [apiDocs]="['NeonUnderline']" [ptDocs]="ptComponent" themeDocs="neonunderline"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class NeonUnderlineDemo {
    docs = [
        { id: 'import', label: 'Import', component: NeonUnderlineImportDoc },
        { id: 'basic', label: 'Basic', component: NeonUnderlineBasicDoc },
        { id: 'colors', label: 'Colors and pulse', component: NeonUnderlineColorsDoc }
    ];

    ptComponent = PTComponent;
}
