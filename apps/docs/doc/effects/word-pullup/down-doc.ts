import { Component } from '@angular/core';
import { WordPullup } from '@openng/optimus-ui/effects/word-pullup';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'word-pullup-down-doc',
    standalone: true,
    imports: [WordPullup, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p></p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p-word-pullup [words]="['Drop', 'in', 'from', 'above']" direction="down" [stagger]="180" [duration]="700" class="text-4xl font-bold" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class WordPullupDownDoc {
    code = {
        html: `<p-word-pullup [words]="['Drop', 'in', 'from', 'above']" direction="down" [stagger]="180" [duration]="700" class="text-4xl font-bold" />`
    };
}
