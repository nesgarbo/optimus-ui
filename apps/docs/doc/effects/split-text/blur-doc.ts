import { Component } from '@angular/core';
import { SplitText } from '@openng/optimus-ui/effects/split-text';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'split-text-blur-doc',
    standalone: true,
    imports: [SplitText, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p></p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p-split-text text="Out of focus into focus" [stagger]="25" [from]="{ opacity: 0, filter: 'blur(12px)' }" [to]="{ opacity: 1, filter: 'blur(0)' }" class="text-4xl font-bold" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class SplitTextBlurDoc {
    code = {
        html: `<p-split-text text="Out of focus into focus" [stagger]="25" [from]="{ opacity: 0, filter: 'blur(12px)' }" [to]="{ opacity: 1, filter: 'blur(0)' }" class="text-4xl font-bold" />`
    };
}
