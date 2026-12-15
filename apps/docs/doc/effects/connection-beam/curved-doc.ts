import { Component } from '@angular/core';
import { ConnectionBeam } from '@openng/optimus-ui/effects/connection-beam';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'connection-beam-curved-doc',
    standalone: true,
    imports: [ConnectionBeam, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Bend the path with curvature and run the beam backwards.</p>
        </app-docsectiontext>
        <div class="card">
            <p-connection-beam [from]="a" [to]="b" [curvature]="-60" [reverse]="true" gradientStartColor="var(--p-cyan-400)" gradientStopColor="var(--p-purple-500)" [pathWidth]="3" [duration]="3">
                <div class="flex items-center justify-between px-10 py-16">
                    <div #a class="size-12 rounded-full border border-surface flex items-center justify-center">A</div>
                    <div #b class="size-12 rounded-full border border-surface flex items-center justify-center">B</div>
                </div>
            </p-connection-beam>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class ConnectionBeamCurvedDoc {
    code = {
        html: `<p-connection-beam [from]="a" [to]="b" [curvature]="-60" [reverse]="true" gradientStartColor="var(--p-cyan-400)" gradientStopColor="var(--p-purple-500)" [pathWidth]="3" [duration]="3">
    <div class="flex items-center justify-between px-10 py-16">
        <div #a class="size-12 rounded-full border border-surface flex items-center justify-center">A</div>
        <div #b class="size-12 rounded-full border border-surface flex items-center justify-center">B</div>
    </div>
</p-connection-beam>`
    };
}
