import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Lightning } from '@openng/optimus-ui/effects/lightning';

@Component({
    selector: 'lightning-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Lightning],
    template: `
        <app-docptviewer [docs]="docs">
            <p-lightning style="height: 12rem" class="rounded-border"></p-lightning>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('Lightning'),
            key: 'Lightning'
        }
    ];
}
