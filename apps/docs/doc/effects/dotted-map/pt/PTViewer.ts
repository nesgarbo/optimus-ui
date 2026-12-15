import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { DottedMap } from '@openng/optimus-ui/effects/dotted-map';

@Component({
    selector: 'dotted-map-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, DottedMap],
    template: `
        <app-docptviewer [docs]="docs">
            <p-dotted-map style="width: 100%" />
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('DottedMap'),
            key: 'DottedMap'
        }
    ];
}
