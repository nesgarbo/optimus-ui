import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Halo } from '@openng/optimus-ui/effects/halo';

@Component({
    selector: 'halo-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Halo],
    template: `
        <app-docptviewer [docs]="docs">
            <p-halo style="height: 12rem" class="rounded-border">
                <div class="flex items-center justify-center" style="height: 12rem">Halo</div>
            </p-halo>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('Halo'),
            key: 'Halo'
        }
    ];
}
