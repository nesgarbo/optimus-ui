import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/word-pullup/pt/PTComponent';
import { WordPullupImportDoc } from '@/doc/effects/word-pullup/import-doc';
import { WordPullupBasicDoc } from '@/doc/effects/word-pullup/basic-doc';
import { WordPullupDownDoc } from '@/doc/effects/word-pullup/down-doc';

@Component({
    template: `<app-doc docTitle="Angular Word Pullup Effect - Optimus UI" header="Word Pullup" description="Words slide up out of a mask." [docs]="docs" [apiDocs]="['WordPullup']" [ptDocs]="ptComponent" themeDocs="wordpullup"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class WordPullupDemo {
    docs = [
        { id: 'import', label: 'Import', component: WordPullupImportDoc },
        { id: 'basic', label: 'Basic', component: WordPullupBasicDoc },
        { id: 'down', label: 'Direction and stagger', component: WordPullupDownDoc }
    ];

    ptComponent = PTComponent;
}
