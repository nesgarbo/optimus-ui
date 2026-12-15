import { Component } from '@angular/core';
import { FaultyTerminal } from '@openng/optimus-ui/effects/faulty-terminal';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'faulty-terminal-basic-doc',
    standalone: true,
    imports: [FaultyTerminal, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Procedural digits flicker and glitch on a curved screen. Move the pointer over it to light digits up.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <p-faulty-terminal style="height: 22rem"></p-faulty-terminal>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class FaultyTerminalBasicDoc {
    code = {
        html: `<p-faulty-terminal style="height: 22rem"></p-faulty-terminal>`
    };
}
