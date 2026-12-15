import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { SteelBeams } from '@openng/optimus-ui/effects/steel-beams';

@Component({
    selector: 'steel-beams-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, SteelBeams],
    template: `
        <app-docptviewer [docs]="docs">
            <p-steel-beams style="height: 12rem" class="rounded-border"><div class="flex items-center justify-center" style="height: 12rem">Steel Beams</div></p-steel-beams>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('SteelBeams'),
            key: 'SteelBeams'
        }
    ];
}
