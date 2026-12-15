import { Component } from '@angular/core';
import { Galaxy } from '@openng/optimus-ui/effects/galaxy';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'galaxy-basic-doc',
    standalone: true,
    imports: [Galaxy, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Stars fly toward you in four depth layers. Move the pointer over it and the stars are pushed away.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <p-galaxy style="height: 22rem"></p-galaxy>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class GalaxyBasicDoc {
    code = {
        html: `<p-galaxy style="height: 22rem"></p-galaxy>`
    };
}
