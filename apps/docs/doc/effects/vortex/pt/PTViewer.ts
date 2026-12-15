import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Vortex } from '@openng/optimus-ui/effects/vortex';

@Component({
    selector: 'vortex-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Vortex],
    template: `
        <app-docptviewer [docs]="docs">
            <p-vortex style="height: 12rem" class="rounded-border"><div class="flex items-center justify-center" style="height: 12rem">Vortex</div></p-vortex>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('Vortex'),
            key: 'Vortex'
        }
    ];
}
