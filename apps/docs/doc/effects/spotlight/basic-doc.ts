import { Component } from '@angular/core';
import { Spotlight } from '@openng/optimus-ui/effects/spotlight';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'spotlight-basic-doc',
    standalone: true,
    imports: [Spotlight, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>A CSS gradient, not an SVG blur filter, so it is cheap to paint. The entrance plays once and is skipped for reduced motion.</p>
        </app-docsectiontext>
        <div class="card">
            <p-spotlight class="block rounded-lg" style="height:22rem">
                <div class="relative flex items-center justify-center text-3xl font-semibold" style="height:22rem">Spotlight</div>
            </p-spotlight>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class SpotlightBasicDoc {
    code = {
        html: `<p-spotlight class="block rounded-lg" style="height:22rem">
    <div class="relative flex items-center justify-center text-3xl font-semibold" style="height:22rem">Spotlight</div>
</p-spotlight>`
    };
}
