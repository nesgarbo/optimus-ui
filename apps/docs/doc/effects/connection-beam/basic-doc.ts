import { Component } from '@angular/core';
import { ConnectionBeam } from '@openng/optimus-ui/effects/connection-beam';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'connection-beam-basic-doc',
    standalone: true,
    imports: [ConnectionBeam, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Pass the two elements as template references to <i>from</i> and <i>to</i>. The path is measured again whenever the host or the elements resize. The gradient is animated with SMIL, so no JavaScript runs per frame.</p>
        </app-docsectiontext>
        <div class="card">
            <p-connection-beam [from]="a" [to]="b" [duration]="4">
                <div class="flex items-center justify-between px-10 py-16">
                    <div #a class="size-12 rounded-full border border-surface flex items-center justify-center">A</div>
                    <div #b class="size-12 rounded-full border border-surface flex items-center justify-center">B</div>
                </div>
            </p-connection-beam>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class ConnectionBeamBasicDoc {
    code = {
        html: `<p-connection-beam [from]="a" [to]="b" [duration]="4">
    <div class="flex items-center justify-between px-10 py-16">
        <div #a class="size-12 rounded-full border border-surface flex items-center justify-center">A</div>
        <div #b class="size-12 rounded-full border border-surface flex items-center justify-center">B</div>
    </div>
</p-connection-beam>`
    };
}
