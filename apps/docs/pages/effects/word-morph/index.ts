import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/word-morph/pt/PTComponent';
import { WordMorphImportDoc } from '@/doc/effects/word-morph/import-doc';
import { WordMorphBasicDoc } from '@/doc/effects/word-morph/basic-doc';
import { WordMorphTimingDoc } from '@/doc/effects/word-morph/timing-doc';

@Component({
    template: `<app-doc docTitle="Angular Word Morph Effect - Optimus UI" header="Word Morph" description="Words melt into each other." [docs]="docs" [apiDocs]="['WordMorph']" [ptDocs]="ptComponent" themeDocs="wordmorph"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class WordMorphDemo {
    docs = [
        { id: 'import', label: 'Import', component: WordMorphImportDoc },
        { id: 'basic', label: 'Basic', component: WordMorphBasicDoc },
        { id: 'timing', label: 'Timing', component: WordMorphTimingDoc }
    ];

    ptComponent = PTComponent;
}
