import { Component } from '@angular/core';
import { LightRays } from '@openng/optimus-ui/effects/light-rays';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'light-rays-basic-doc',
    standalone: true,
    imports: [LightRays, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Rays fan out from <i>raysOrigin</i>, which sits just outside the box.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <p-light-rays raysColor="var(--p-sky-200)" style="height: 22rem">
                <div class="flex items-center justify-center text-3xl font-semibold" style="height: 22rem">Light Rays</div>
            </p-light-rays>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class LightRaysBasicDoc {
    code = {
        html: `<p-light-rays raysColor="var(--p-sky-200)" style="height: 22rem">
    <div class="flex items-center justify-center text-3xl font-semibold" style="height: 22rem">Light Rays</div>
</p-light-rays>`
    };
}
