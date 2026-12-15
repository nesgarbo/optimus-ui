import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { BorderBeam } from '@openng/optimus-ui/effects/border-beam';

@Component({
    selector: 'border-beam-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, BorderBeam],
    template: `
        <app-docptviewer [docs]="docs">
            <p-border-beam class="block rounded-border"><div class="p-8 text-center">Border Beam</div></p-border-beam>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('BorderBeam'),
            key: 'BorderBeam'
        }
    ];
}
