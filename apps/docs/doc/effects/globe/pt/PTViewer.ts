import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Globe } from '@openng/optimus-ui/effects/globe';

@Component({
    selector: 'globe-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Globe],
    template: `
        <app-docptviewer [docs]="docs">
            <p-globe style="width: 12rem" />
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('Globe'),
            key: 'Globe'
        }
    ];
}
