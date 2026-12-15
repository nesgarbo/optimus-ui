import { Component } from '@angular/core';
import { SplitText } from '@openng/optimus-ui/effects/split-text';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'split-text-basic-doc',
    standalone: true,
    imports: [SplitText, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>No GSAP: every piece is animated with the Web Animations API once the text scrolls into view. <i>from</i> and <i>to</i> are plain keyframes, so any animatable CSS property works, and <i>easing</i> takes any CSS easing.</p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p-split-text text="Split into characters" class="text-5xl font-bold" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class SplitTextBasicDoc {
    code = {
        html: `<p-split-text text="Split into characters" class="text-5xl font-bold" />`
    };
}
