import { Component } from '@angular/core';
import { FaultyTerminal } from '@openng/optimus-ui/effects/faulty-terminal';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'faulty-terminal-tint-doc',
    standalone: true,
    imports: [FaultyTerminal, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Change <i>tint</i>, add <i>scanlineIntensity</i>, <i>glitchAmount</i> and a deeper <i>curvature</i>. <i>chromaticAberration</i> splits the color channels but costs extra GPU time.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <p-faulty-terminal tint="var(--p-amber-500)" [scanlineIntensity]="0.6" [glitchAmount]="2" [curvature]="0.4" [chromaticAberration]="1" [digitSize]="1.2" style="height: 18rem"></p-faulty-terminal>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class FaultyTerminalTintDoc {
    code = {
        html: `<p-faulty-terminal tint="var(--p-amber-500)" [scanlineIntensity]="0.6" [glitchAmount]="2" [curvature]="0.4" [chromaticAberration]="1" [digitSize]="1.2" style="height: 18rem"></p-faulty-terminal>`
    };
}
