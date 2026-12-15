import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Galaxy } from '@openng/optimus-ui/effects/galaxy';

@Component({
    selector: 'galaxy-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Galaxy],
    template: `
        <app-docptviewer [docs]="docs">
            <p-galaxy style="height: 12rem" class="rounded-border"></p-galaxy>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('Galaxy'),
            key: 'Galaxy'
        }
    ];
}
