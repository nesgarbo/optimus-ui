import { Component } from '@angular/core';
import { GradientText } from '@openng/optimus-ui/effects/gradient-text';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gradient-text-basic-doc',
    standalone: true,
    imports: [GradientText, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Pure CSS: <i>background-clip: text</i> with an optional looping background-position animation. The text stays real text.</p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p-gradient-text text="Gradient text" class="text-5xl font-bold" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class GradientTextBasicDoc {
    code = {
        html: `<p-gradient-text text="Gradient text" class="text-5xl font-bold" />`
    };
}
