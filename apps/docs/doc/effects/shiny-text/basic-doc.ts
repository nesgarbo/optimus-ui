import { Component } from '@angular/core';
import { ShinyText } from '@openng/optimus-ui/effects/shiny-text';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'shiny-text-basic-doc',
    standalone: true,
    imports: [ShinyText, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Two layered gradients clipped to the text and moved with background-position. No JavaScript.</p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p-shiny-text text="Shiny text" class="text-4xl font-semibold" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class ShinyTextBasicDoc {
    code = {
        html: `<p-shiny-text text="Shiny text" class="text-4xl font-semibold" />`
    };
}
