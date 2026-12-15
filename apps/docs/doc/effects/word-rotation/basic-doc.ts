import { Component } from '@angular/core';
import { WordRotation } from '@openng/optimus-ui/effects/word-rotation';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'word-rotation-basic-doc',
    standalone: true,
    imports: [WordRotation, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>All words share one grid cell, so the slot is as wide as the longest word and the sentence never reflows. Only the active word is exposed to screen readers.</p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p class="text-4xl font-bold m-0">Made for <p-word-rotation [words]="['developers', 'designers', 'teams']" class="text-primary" /></p>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class WordRotationBasicDoc {
    code = {
        html: `<p class="text-4xl font-bold m-0">Made for <p-word-rotation [words]="['developers', 'designers', 'teams']" class="text-primary" /></p>`
    };
}
