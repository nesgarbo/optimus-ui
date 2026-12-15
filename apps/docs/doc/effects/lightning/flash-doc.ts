import { Component } from '@angular/core';
import { Lightning } from '@openng/optimus-ui/effects/lightning';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'lightning-flash-doc',
    standalone: true,
    imports: [Lightning, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Set <i>flashTimeOut</i> to strike in a loop: a bright flash that decays, then darkness for that many milliseconds.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <p-lightning [hue]="30" [flashTimeOut]="2000" [size]="1.5" style="height: 18rem"></p-lightning>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class LightningFlashDoc {
    code = {
        html: `<p-lightning [hue]="30" [flashTimeOut]="2000" [size]="1.5" style="height: 18rem"></p-lightning>`
    };
}
