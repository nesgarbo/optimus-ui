import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FlickeringGrid } from '@openng/optimus-ui/effects/flickering-grid';

@Component({
    selector: 'flickering-grid-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, FlickeringGrid],
    template: `
        <app-docptviewer [docs]="docs">
            <p-flickering-grid style="height: 12rem" class="rounded-border">
                <div class="flex items-center justify-center" style="height: 12rem">Flickering Grid</div>
            </p-flickering-grid>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('FlickeringGrid'),
            key: 'FlickeringGrid'
        }
    ];
}
