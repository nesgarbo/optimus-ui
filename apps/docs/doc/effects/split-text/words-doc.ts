import { Component } from '@angular/core';
import { SplitText } from '@openng/optimus-ui/effects/split-text';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'split-text-words-doc',
    standalone: true,
    imports: [SplitText, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p></p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p-split-text
                text="Words that bounce into place"
                splitBy="words"
                [stagger]="90"
                easing="cubic-bezier(0.34, 1.56, 0.64, 1)"
                [from]="{ opacity: 0, transform: 'translateY(40px) scale(0.8)' }"
                [to]="{ opacity: 1, transform: 'none' }"
                class="text-4xl font-bold"
            />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class SplitTextWordsDoc {
    code = {
        html: `<p-split-text text="Words that bounce into place" splitBy="words" [stagger]="90" easing="cubic-bezier(0.34, 1.56, 0.64, 1)" [from]="{ opacity: 0, transform: 'translateY(40px) scale(0.8)' }" [to]="{ opacity: 1, transform: 'none' }" class="text-4xl font-bold" />`
    };
}
