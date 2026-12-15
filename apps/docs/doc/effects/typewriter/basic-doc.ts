import { Component } from '@angular/core';
import { Typewriter } from '@openng/optimus-ui/effects/typewriter';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'typewriter-basic-doc',
    standalone: true,
    imports: [Typewriter, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Characters are written by a timer that stops while the element is off screen or the tab is hidden. All words stay available to screen readers, and reduced motion shows the first word.</p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p class="text-3xl font-semibold m-0">We build <p-typewriter [words]="['fast apps', 'accessible UIs', 'zoneless Angular']" /></p>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class TypewriterBasicDoc {
    code = {
        html: `<p class="text-3xl font-semibold m-0">We build <p-typewriter [words]="['fast apps', 'accessible UIs', 'zoneless Angular']" /></p>`
    };
}
