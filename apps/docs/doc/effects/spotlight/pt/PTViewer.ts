import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Spotlight } from '@openng/optimus-ui/effects/spotlight';

@Component({
    selector: 'spotlight-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Spotlight],
    template: `
        <app-docptviewer [docs]="docs">
            <p-spotlight style="height: 12rem" class="rounded-border">
                <div class="flex items-center justify-center" style="height: 12rem">Spotlight</div>
            </p-spotlight>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('Spotlight'),
            key: 'Spotlight'
        }
    ];
}
