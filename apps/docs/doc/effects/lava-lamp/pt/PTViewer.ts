import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { LavaLamp } from '@openng/optimus-ui/effects/lava-lamp';

@Component({
    selector: 'lava-lamp-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, LavaLamp],
    template: `
        <app-docptviewer [docs]="docs">
            <p-lava-lamp style="height: 12rem" class="rounded-border"></p-lava-lamp>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('LavaLamp'),
            key: 'LavaLamp'
        }
    ];
}
