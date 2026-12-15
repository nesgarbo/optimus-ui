import { Component } from '@angular/core';
import { Lamp } from '@openng/optimus-ui/effects/lamp';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'lamp-color-doc',
    standalone: true,
    imports: [Lamp, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Change the light and the background.</p>
        </app-docsectiontext>
        <div class="card">
            <p-lamp class="rounded-lg" style="height:26rem" color="rgb(244 114 182)">
                <h2 class="text-3xl font-semibold" style="transform:translateY(4rem)">Pink lamp</h2>
            </p-lamp>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class LampColorDoc {
    code = {
        html: `<p-lamp class="rounded-lg" style="height:26rem" color="rgb(244 114 182)">
    <h2 class="text-3xl font-semibold" style="transform:translateY(4rem)">Pink lamp</h2>
</p-lamp>`
    };
}
