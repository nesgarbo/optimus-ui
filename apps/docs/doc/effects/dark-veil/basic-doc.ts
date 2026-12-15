import { Component } from '@angular/core';
import { DarkVeil } from '@openng/optimus-ui/effects/dark-veil';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dark-veil-basic-doc',
    standalone: true,
    imports: [DarkVeil, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>A small neural pattern network is evaluated per pixel. <i>resolutionScale</i> trades sharpness for GPU time.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <p-dark-veil style="height: 22rem">
                <div class="flex items-center justify-center text-3xl font-semibold" style="height: 22rem">Dark Veil</div>
            </p-dark-veil>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class DarkVeilBasicDoc {
    code = {
        html: `<p-dark-veil style="height: 22rem">
    <div class="flex items-center justify-center text-3xl font-semibold" style="height: 22rem">Dark Veil</div>
</p-dark-veil>`
    };
}
