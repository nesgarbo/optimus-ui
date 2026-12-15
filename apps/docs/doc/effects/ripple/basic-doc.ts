import { Component } from '@angular/core';
import { RippleEffect } from '@openng/optimus-ui/effects/ripple';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'ripple-basic-doc',
    standalone: true,
    imports: [RippleEffect, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Pure CSS. The component is exported as <i>RippleEffect</i> so it does not clash with the <i>pRipple</i> directive of the ripple entry point.</p>
        </app-docsectiontext>
        <div class="card">
            <p-ripple class="block rounded-lg border border-surface" style="height:22rem">
                <div class="relative flex items-center justify-center text-3xl font-semibold" style="height:22rem">Ripple</div>
            </p-ripple>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class RippleBasicDoc {
    code = {
        html: `<p-ripple class="block rounded-lg border border-surface" style="height:22rem">
    <div class="relative flex items-center justify-center text-3xl font-semibold" style="height:22rem">Ripple</div>
</p-ripple>`
    };
}
