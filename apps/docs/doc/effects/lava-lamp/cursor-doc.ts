import { Component } from '@angular/core';
import { LavaLamp } from '@openng/optimus-ui/effects/lava-lamp';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'lava-lamp-cursor-doc',
    standalone: true,
    imports: [LavaLamp, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Turn on <i>enableMouseInteraction</i> and an extra ball follows the pointer. <i>hoverSmoothness</i> sets how fast it follows.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <p-lava-lamp color="var(--p-cyan-400)" cursorBallColor="var(--p-pink-400)" [enableMouseInteraction]="true" [ballCount]="20" [cursorBallSize]="4" [hoverSmoothness]="0.08" style="height: 22rem"></p-lava-lamp>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class LavaLampCursorDoc {
    code = {
        html: `<p-lava-lamp color="var(--p-cyan-400)" cursorBallColor="var(--p-pink-400)" [enableMouseInteraction]="true" [ballCount]="20" [cursorBallSize]="4" [hoverSmoothness]="0.08" style="height: 22rem"></p-lava-lamp>`
    };
}
