import { Component } from '@angular/core';
import { WordMorph } from '@openng/optimus-ui/effects/word-morph';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'word-morph-timing-doc',
    standalone: true,
    imports: [WordMorph, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p><i>morphDuration</i> and <i>holdDuration</i> are in milliseconds.</p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p-word-morph [words]="['Angular', 'Signals', 'Zoneless']" [morphDuration]="1800" [holdDuration]="1200" class="text-5xl font-bold" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class WordMorphTimingDoc {
    code = {
        html: `<p-word-morph [words]="['Angular', 'Signals', 'Zoneless']" [morphDuration]="1800" [holdDuration]="1200" class="text-5xl font-bold" />`
    };
}
