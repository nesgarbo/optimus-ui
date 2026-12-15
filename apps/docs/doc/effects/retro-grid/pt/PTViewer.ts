import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RetroGrid } from '@openng/optimus-ui/effects/retro-grid';

@Component({
    selector: 'retro-grid-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, RetroGrid],
    template: `
        <app-docptviewer [docs]="docs">
            <p-retro-grid style="height: 12rem" class="rounded-border">
                <div class="flex items-center justify-center" style="height: 12rem">Retro Grid</div>
            </p-retro-grid>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('RetroGrid'),
            key: 'RetroGrid'
        }
    ];
}
