import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { GridScan } from '@openng/optimus-ui/effects/gridscan';

@Component({
    selector: 'gridscan-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, GridScan],
    template: `
        <app-docptviewer [docs]="docs">
            <p-gridscan style="height: 12rem" class="rounded-border"><div class="flex items-center justify-center" style="height: 12rem">Grid Scan</div></p-gridscan>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('GridScan'),
            key: 'GridScan'
        }
    ];
}
