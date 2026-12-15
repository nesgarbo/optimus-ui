import { Component } from '@angular/core';
import { BackgroundBeams } from '@openng/optimus-ui/effects/background-beams';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'background-beams-colors-doc',
    standalone: true,
    imports: [BackgroundBeams, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Change the pulse colors and the number of lines.</p>
        </app-docsectiontext>
        <div class="card">
            <p-background-beams class="block rounded-lg" style="height:24rem" [pathQuantity]="30" [gradientColors]="['#f97316', '#ef4444', '#eab308']">
                <div class="relative flex items-center justify-center text-3xl font-semibold" style="height:24rem">Warm beams</div>
            </p-background-beams>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class BackgroundBeamsColorsDoc {
    code = {
        html: `<p-background-beams class="block rounded-lg" style="height:24rem" [pathQuantity]="30" [gradientColors]="['#f97316', '#ef4444', '#eab308']">
    <div class="relative flex items-center justify-center text-3xl font-semibold" style="height:24rem">Warm beams</div>
</p-background-beams>`
    };
}
