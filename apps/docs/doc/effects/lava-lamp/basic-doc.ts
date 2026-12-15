import { Component } from '@angular/core';
import { LavaLamp } from '@openng/optimus-ui/effects/lava-lamp';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'lava-lamp-basic-doc',
    standalone: true,
    imports: [LavaLamp, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Balls drift and merge. The shape is computed per pixel, so the count costs almost nothing.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <p-lava-lamp color="var(--p-red-400)" style="height: 22rem"></p-lava-lamp>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class LavaLampBasicDoc {
    code = {
        html: `<p-lava-lamp color="var(--p-red-400)" style="height: 22rem"></p-lava-lamp>`
    };
}
