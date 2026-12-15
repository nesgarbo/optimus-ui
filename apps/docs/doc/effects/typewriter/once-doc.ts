import { Component } from '@angular/core';
import { Typewriter } from '@openng/optimus-ui/effects/typewriter';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'typewriter-once-doc',
    standalone: true,
    imports: [Typewriter, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Set <i>loop</i> to false to stop on the last word.</p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p-typewriter [words]="['Loading modules...', 'Ready.']" [loop]="false" [typeSpeed]="45" class="text-2xl font-mono" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class TypewriterOnceDoc {
    code = {
        html: `<p-typewriter [words]="['Loading modules...', 'Ready.']" [loop]="false" [typeSpeed]="45" class="text-2xl font-mono" />`
    };
}
