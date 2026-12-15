import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Noise } from '@openng/optimus-ui/effects/noise';

@Component({
    selector: 'noise-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Noise],
    template: `
        <app-docptviewer [docs]="docs">
            <div class="relative rounded-border overflow-hidden" style="height: 12rem; background: var(--p-surface-700)"><p-noise /></div>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('Noise'),
            key: 'Noise'
        }
    ];
}
