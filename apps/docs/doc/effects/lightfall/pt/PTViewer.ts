import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Lightfall } from '@openng/optimus-ui/effects/lightfall';

@Component({
    selector: 'lightfall-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Lightfall],
    template: `
        <app-docptviewer [docs]="docs">
            <p-lightfall style="height: 12rem" class="rounded-border"><div class="relative flex items-center justify-center" style="height: 12rem">Lightfall</div></p-lightfall>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('Lightfall'),
            key: 'Lightfall'
        }
    ];
}
