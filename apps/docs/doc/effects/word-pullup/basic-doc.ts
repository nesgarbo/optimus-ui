import { Component } from '@angular/core';
import { WordPullup } from '@openng/optimus-ui/effects/word-pullup';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'word-pullup-basic-doc',
    standalone: true,
    imports: [WordPullup, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Each word moves inside an overflow mask with a staggered CSS transition. It starts when the element enters the viewport.</p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p-word-pullup words="Build interfaces people remember" class="text-4xl font-bold" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class WordPullupBasicDoc {
    code = {
        html: `<p-word-pullup words="Build interfaces people remember" class="text-4xl font-bold" />`
    };
}
