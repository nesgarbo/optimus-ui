import { Component } from '@angular/core';
import { Lightfall } from '@openng/optimus-ui/effects/lightfall';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'lightfall-basic-doc',
    standalone: true,
    imports: [Lightfall, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>One full-screen fragment shader, no three.js. It renders at a reduced scale (see <i>quality</i>), pauses off screen and in hidden tabs, and draws a single frame for reduced motion. The pointer tilts the fog.</p>
        </app-docsectiontext>
        <div class="card">
            <p-lightfall class="block rounded-lg" style="height:26rem">
                <div class="relative flex items-center justify-center text-3xl font-semibold" style="height:26rem">Lightfall</div>
            </p-lightfall>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class LightfallBasicDoc {
    code = {
        html: `<p-lightfall class="block rounded-lg" style="height:26rem">
    <div class="relative flex items-center justify-center text-3xl font-semibold" style="height:26rem">Lightfall</div>
</p-lightfall>`
    };
}
