import { Component } from '@angular/core';
import { Orb } from '@openng/optimus-ui/effects/orb';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'orb-basic-doc',
    standalone: true,
    imports: [Orb, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>The orb fits the smaller side of its box. Hover it to distort and spin it.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <p-orb style="height: 22rem"></p-orb>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class OrbBasicDoc {
    code = {
        html: `<p-orb style="height: 22rem"></p-orb>`
    };
}
