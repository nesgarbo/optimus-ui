import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Floodlight } from '@openng/optimus-ui/effects/floodlight';

@Component({
    selector: 'floodlight-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Floodlight],
    template: `
        <app-docptviewer [docs]="docs">
            <p-floodlight style="height: 12rem" class="rounded-border"><div class="flex items-center justify-center" style="height: 12rem">Floodlight</div></p-floodlight>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('Floodlight'),
            key: 'Floodlight'
        }
    ];
}
