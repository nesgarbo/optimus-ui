import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { DarkVeil } from '@openng/optimus-ui/effects/dark-veil';

@Component({
    selector: 'dark-veil-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, DarkVeil],
    template: `
        <app-docptviewer [docs]="docs">
            <p-dark-veil style="height: 12rem" class="rounded-border"><div class="flex items-center justify-center" style="height: 12rem">Dark Veil</div></p-dark-veil>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('DarkVeil'),
            key: 'DarkVeil'
        }
    ];
}
