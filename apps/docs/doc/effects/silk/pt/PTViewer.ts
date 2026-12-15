import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Silk } from '@openng/optimus-ui/effects/silk';

@Component({
    selector: 'silk-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Silk],
    template: `
        <app-docptviewer [docs]="docs">
            <p-silk style="height: 12rem" class="rounded-border"><div class="flex items-center justify-center" style="height: 12rem">Silk</div></p-silk>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('Silk'),
            key: 'Silk'
        }
    ];
}
