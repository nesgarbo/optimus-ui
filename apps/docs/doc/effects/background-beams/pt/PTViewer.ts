import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { BackgroundBeams } from '@openng/optimus-ui/effects/background-beams';

@Component({
    selector: 'background-beams-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, BackgroundBeams],
    template: `
        <app-docptviewer [docs]="docs">
            <p-background-beams style="height: 12rem" class="rounded-border">
                <div class="flex items-center justify-center" style="height: 12rem">Background Beams</div>
            </p-background-beams>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('BackgroundBeams'),
            key: 'BackgroundBeams'
        }
    ];
}
