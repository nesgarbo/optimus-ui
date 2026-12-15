import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/split-text/pt/PTComponent';
import { SplitTextImportDoc } from '@/doc/effects/split-text/import-doc';
import { SplitTextBasicDoc } from '@/doc/effects/split-text/basic-doc';
import { SplitTextWordsDoc } from '@/doc/effects/split-text/words-doc';
import { SplitTextBlurDoc } from '@/doc/effects/split-text/blur-doc';

@Component({
    template: `<app-doc docTitle="Angular Split Text Effect - Optimus UI" header="Split Text" description="Reveal text by character, word or line." [docs]="docs" [apiDocs]="['SplitText']" [ptDocs]="ptComponent" themeDocs="splittext"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class SplitTextDemo {
    docs = [
        { id: 'import', label: 'Import', component: SplitTextImportDoc },
        { id: 'basic', label: 'Basic', component: SplitTextBasicDoc },
        { id: 'words', label: 'Words with a spring', component: SplitTextWordsDoc },
        { id: 'blur', label: 'Blur reveal', component: SplitTextBlurDoc }
    ];

    ptComponent = PTComponent;
}
