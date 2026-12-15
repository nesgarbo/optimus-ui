import { Component } from '@angular/core';
import { Spotlight } from '@openng/optimus-ui/effects/spotlight';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'spotlight-color-doc',
    standalone: true,
    imports: [Spotlight, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Tint the beam and make it stronger.</p>
        </app-docsectiontext>
        <div class="card">
            <p-spotlight class="block rounded-lg" style="height:22rem" color="#38bdf8" [opacity]="0.35" duration="3s">
                <div class="relative flex items-center justify-center text-3xl font-semibold" style="height:22rem">Blue spotlight</div>
            </p-spotlight>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class SpotlightColorDoc {
    code = {
        html: `<p-spotlight class="block rounded-lg" style="height:22rem" color="#38bdf8" [opacity]="0.35" duration="3s">
    <div class="relative flex items-center justify-center text-3xl font-semibold" style="height:22rem">Blue spotlight</div>
</p-spotlight>`
    };
}
