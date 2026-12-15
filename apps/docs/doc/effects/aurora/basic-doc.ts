import { Component } from '@angular/core';
import { Aurora } from '@openng/optimus-ui/effects/aurora';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'aurora-basic-doc',
    standalone: true,
    imports: [Aurora, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                One fragment shader draws the aurora (WebGPU, with a WebGL2 fallback). The three colors and the background come from the <i>aurora</i> design tokens, so they follow the theme and its dark mode. It pauses off screen and in hidden tabs,
                and draws a single frame when the user prefers reduced motion. Lower <i>quality</i> to cut GPU cost.
            </p>
        </app-docsectiontext>
        <div class="card p-0">
            <p-aurora style="height: 22rem">
                <div class="flex items-center justify-center text-4xl font-semibold" style="height: 22rem">Aurora</div>
            </p-aurora>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class AuroraBasicDoc {
    code = {
        html: `<p-aurora [quality]="0.75" style="height: 22rem">
    <h1>Aurora</h1>
</p-aurora>`
    };
}
