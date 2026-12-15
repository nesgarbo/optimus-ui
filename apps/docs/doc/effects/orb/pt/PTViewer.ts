import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Orb } from '@openng/optimus-ui/effects/orb';

@Component({
    selector: 'orb-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Orb],
    template: `
        <app-docptviewer [docs]="docs">
            <p-orb style="height: 12rem" class="rounded-border"></p-orb>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('Orb'),
            key: 'Orb'
        }
    ];
}
