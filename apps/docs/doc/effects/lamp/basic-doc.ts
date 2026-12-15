import { Component } from '@angular/core';
import { Lamp } from '@openng/optimus-ui/effects/lamp';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'lamp-basic-doc',
    standalone: true,
    imports: [Lamp, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Conic gradients, masks and blurs. It has no animation, so it costs nothing after the first paint. Set <i>backgroundColor</i> to the surface behind it.</p>
        </app-docsectiontext>
        <div class="card">
            <p-lamp class="rounded-lg" style="height:26rem">
                <h2 class="text-3xl font-semibold" style="transform:translateY(4rem)">Lamp</h2>
            </p-lamp>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class LampBasicDoc {
    code = {
        html: `<p-lamp class="rounded-lg" style="height:26rem">
    <h2 class="text-3xl font-semibold" style="transform:translateY(4rem)">Lamp</h2>
</p-lamp>`
    };
}
