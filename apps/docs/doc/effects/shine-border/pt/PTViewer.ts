import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { ShineBorder } from '@openng/optimus-ui/effects/shine-border';

@Component({
    selector: 'shine-border-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, ShineBorder],
    template: `
        <app-docptviewer [docs]="docs">
            <p-shine-border class="block rounded-border"><div class="p-8 text-center">Shine Border</div></p-shine-border>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('ShineBorder'),
            key: 'ShineBorder'
        }
    ];
}
