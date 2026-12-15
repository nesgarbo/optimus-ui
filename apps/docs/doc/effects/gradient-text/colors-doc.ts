import { Component } from '@angular/core';
import { GradientText } from '@openng/optimus-ui/effects/gradient-text';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gradient-text-colors-doc',
    standalone: true,
    imports: [GradientText, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Any number of stops, any angle. Set <i>animated</i> to false for a static gradient.</p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p-gradient-text [colors]="['var(--p-cyan-400)', 'var(--p-lime-400)', 'var(--p-yellow-400)', 'var(--p-rose-400)']" [angle]="120" [duration]="4" class="text-5xl font-bold">Projected content</p-gradient-text>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class GradientTextColorsDoc {
    code = {
        html: `<p-gradient-text [colors]="['var(--p-cyan-400)', 'var(--p-lime-400)', 'var(--p-yellow-400)', 'var(--p-rose-400)']" [angle]="120" [duration]="4" class="text-5xl font-bold">Projected content</p-gradient-text>`
    };
}
