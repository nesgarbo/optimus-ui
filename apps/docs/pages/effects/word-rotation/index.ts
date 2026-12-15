import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/word-rotation/pt/PTComponent';
import { WordRotationImportDoc } from '@/doc/effects/word-rotation/import-doc';
import { WordRotationBasicDoc } from '@/doc/effects/word-rotation/basic-doc';
import { WordRotationReverseDoc } from '@/doc/effects/word-rotation/reverse-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Word Rotation Effect - Optimus UI"
        header="Word Rotation"
        description="Swap words in place with a vertical slide."
        [docs]="docs"
        [apiDocs]="['WordRotation']"
        [ptDocs]="ptComponent"
        themeDocs="wordrotation"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class WordRotationDemo {
    docs = [
        { id: 'import', label: 'Import', component: WordRotationImportDoc },
        { id: 'basic', label: 'Basic', component: WordRotationBasicDoc },
        { id: 'reverse', label: 'Reverse', component: WordRotationReverseDoc }
    ];

    ptComponent = PTComponent;
}
