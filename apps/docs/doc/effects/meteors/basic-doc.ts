import { Component } from '@angular/core';
import { Meteors } from '@openng/optimus-ui/effects/meteors';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'meteors-basic-doc',
    standalone: true,
    imports: [Meteors, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>One element per meteor with a CSS animation. Positions and timings are seeded, so server and browser render the same markup. Paused off screen, hidden for reduced motion.</p>
        </app-docsectiontext>
        <div class="card">
            <p-meteors class="block rounded-lg" style="height:20rem">
                <div class="flex h-80 items-center justify-center text-3xl font-semibold" style="height:20rem">Meteors</div>
            </p-meteors>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class MeteorsBasicDoc {
    code = {
        html: `<p-meteors class="block rounded-lg" style="height:20rem">
    <div class="flex h-80 items-center justify-center text-3xl font-semibold" style="height:20rem">Meteors</div>
</p-meteors>`
    };
}
