import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Particles } from '@openng/optimus-ui/effects/particles';

@Component({
    selector: 'particles-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Particles],
    template: `
        <app-docptviewer [docs]="docs">
            <p-particles style="height: 12rem" class="rounded-border">
                <div class="flex items-center justify-center" style="height: 12rem">Particles</div>
            </p-particles>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('Particles'),
            key: 'Particles'
        }
    ];
}
