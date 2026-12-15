import { Component } from '@angular/core';
import { NeonUnderline } from '@openng/optimus-ui/effects/neon-underline';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'neon-underline-colors-doc',
    standalone: true,
    imports: [NeonUnderline, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p></p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p-neon-underline text="Pulsing glow" middleColor="var(--p-pink-400)" sideColor="var(--p-violet-500)" width="80%" [thickness]="3" [pulse]="true" class="text-4xl font-semibold" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class NeonUnderlineColorsDoc {
    code = {
        html: `<p-neon-underline text="Pulsing glow" middleColor="var(--p-pink-400)" sideColor="var(--p-violet-500)" width="80%" [thickness]="3" [pulse]="true" class="text-4xl font-semibold" />`
    };
}
