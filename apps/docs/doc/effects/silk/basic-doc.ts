import { Component } from '@angular/core';
import { Silk } from '@openng/optimus-ui/effects/silk';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'silk-basic-doc',
    standalone: true,
    imports: [Silk, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>One fragment shader (WebGPU, with a WebGL2 fallback) draws the silk. It pauses off screen and in hidden tabs and draws a single frame when the user prefers reduced motion.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <p-silk style="height: 22rem">
                <div class="flex items-center justify-center text-3xl font-semibold" style="height: 22rem">Silk</div>
            </p-silk>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class SilkBasicDoc {
    code = {
        html: `<p-silk style="height: 22rem">
    <div class="flex items-center justify-center text-3xl font-semibold" style="height: 22rem">Silk</div>
</p-silk>`
    };
}
