import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { ConnectionBeam } from '@openng/optimus-ui/effects/connection-beam';

@Component({
    selector: 'connection-beam-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, ConnectionBeam],
    template: `
        <app-docptviewer [docs]="docs">
            <p-connection-beam [from]="a" [to]="b">
                <div class="flex items-center justify-between px-10 py-12">
                    <div #a class="size-10 rounded-full border border-surface"></div>
                    <div #b class="size-10 rounded-full border border-surface"></div>
                </div>
            </p-connection-beam>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('ConnectionBeam'),
            key: 'ConnectionBeam'
        }
    ];
}
