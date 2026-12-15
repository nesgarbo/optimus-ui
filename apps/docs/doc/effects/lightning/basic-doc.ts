import { Component } from '@angular/core';
import { Lightning } from '@openng/optimus-ui/effects/lightning';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'lightning-basic-doc',
    standalone: true,
    imports: [Lightning, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>The bolt wanders with fractal noise. Tune it with <i>hue</i>, <i>xOffset</i>, <i>size</i> and <i>intensity</i>.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <p-lightning [hue]="230" style="height: 22rem"></p-lightning>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class LightningBasicDoc {
    code = {
        html: `<p-lightning [hue]="230" style="height: 22rem"></p-lightning>`
    };
}
