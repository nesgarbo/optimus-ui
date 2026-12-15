import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Fade } from '@openng/optimus-ui/effects/fade';

@Component({
    selector: 'fade-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Fade],
    template: `
        <app-docptviewer [docs]="docs">
            <p-fade><div class="p-4 text-center">Fade</div></p-fade>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('Fade'),
            key: 'Fade'
        }
    ];
}
