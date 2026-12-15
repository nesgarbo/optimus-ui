import { Component } from '@angular/core';
import { SteelBeams } from '@openng/optimus-ui/effects/steel-beams';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'steel-beams-variant-doc',
    standalone: true,
    imports: [SteelBeams, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Change the highlight with <i>lightColor</i>, the angle with <i>rotation</i>, and the number and width of the beams. Lower <i>quality</i> to cut GPU cost.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <p-steel-beams lightColor="var(--p-sky-400)" [rotation]="20" [beamNumber]="9" [beamWidth]="2" [speed]="1.5" [quality]="0.75" style="height: 22rem"></p-steel-beams>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class SteelBeamsVariantDoc {
    code = {
        html: `<p-steel-beams lightColor="var(--p-sky-400)" [rotation]="20" [beamNumber]="9" [beamWidth]="2" [speed]="1.5" [quality]="0.75" style="height: 22rem" />`
    };
}
