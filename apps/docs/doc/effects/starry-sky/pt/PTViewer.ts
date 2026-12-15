import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { StarrySky } from '@openng/optimus-ui/effects/starry-sky';

@Component({
    selector: 'starry-sky-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, StarrySky],
    template: `
        <app-docptviewer [docs]="docs">
            <p-starry-sky style="height: 12rem" class="rounded-border">
                <div class="flex items-center justify-center" style="height: 12rem">Starry Sky</div>
            </p-starry-sky>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('StarrySky'),
            key: 'StarrySky'
        }
    ];
}
