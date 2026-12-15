import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/fuzzy-text/pt/PTComponent';
import { FuzzyTextImportDoc } from '@/doc/effects/fuzzy-text/import-doc';
import { FuzzyTextBasicDoc } from '@/doc/effects/fuzzy-text/basic-doc';
import { FuzzyTextHoverDoc } from '@/doc/effects/fuzzy-text/hover-doc';

@Component({
    template: `<app-doc docTitle="Angular Fuzzy Text Effect - Optimus UI" header="Fuzzy Text" description="Canvas text with a static-TV jitter." [docs]="docs" [apiDocs]="['FuzzyText']" [ptDocs]="ptComponent" themeDocs="fuzzytext"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class FuzzyTextDemo {
    docs = [
        { id: 'import', label: 'Import', component: FuzzyTextImportDoc },
        { id: 'basic', label: 'Basic', component: FuzzyTextBasicDoc },
        { id: 'hover', label: 'Stronger on hover', component: FuzzyTextHoverDoc }
    ];

    ptComponent = PTComponent;
}
