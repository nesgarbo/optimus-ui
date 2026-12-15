import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { LightRays } from '@openng/optimus-ui/effects/light-rays';

@Component({
    selector: 'light-rays-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, LightRays],
    template: `
        <app-docptviewer [docs]="docs">
            <p-light-rays style="height: 12rem" class="rounded-border"><div class="flex items-center justify-center" style="height: 12rem">Light Rays</div></p-light-rays>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('LightRays'),
            key: 'LightRays'
        }
    ];
}
