import { Component } from '@angular/core';
import { WordRotation } from '@openng/optimus-ui/effects/word-rotation';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'word-rotation-reverse-doc',
    standalone: true,
    imports: [WordRotation, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p></p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p class="text-4xl font-bold m-0">Ship <p-word-rotation [words]="['faster', 'safer', 'smarter']" [reverse]="true" [interval]="1800" class="text-primary" /></p>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class WordRotationReverseDoc {
    code = {
        html: `<p class="text-4xl font-bold m-0">Ship <p-word-rotation [words]="['faster', 'safer', 'smarter']" [reverse]="true" [interval]="1800" class="text-primary" /></p>`
    };
}
