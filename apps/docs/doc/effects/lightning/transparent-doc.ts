import { Component } from '@angular/core';
import { Lightning } from '@openng/optimus-ui/effects/lightning';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'lightning-transparent-doc',
    standalone: true,
    imports: [Lightning, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>With <i>transparent</i> the glow fades into the background behind it.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <div style="height: 18rem; background: linear-gradient(135deg, var(--p-surface-900), var(--p-purple-900))">
                <p-lightning [hue]="280" [transparent]="true" [xOffset]="0.4" style="height: 18rem"></p-lightning>
            </div>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class LightningTransparentDoc {
    code = {
        html: `<div style="height: 18rem; background: linear-gradient(135deg, var(--p-surface-900), var(--p-purple-900))">
    <p-lightning [hue]="280" [transparent]="true" [xOffset]="0.4" style="height: 18rem"></p-lightning>
</div>`
    };
}
