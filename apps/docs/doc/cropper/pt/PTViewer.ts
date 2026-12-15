import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Cropper } from '@openng/optimus-ui/cropper';
import { samplePicture } from '../sample';

@Component({
    selector: 'cropper-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Cropper],
    template: `
        <app-docptviewer [docs]="docs">
            <p-cropper [src]="src" />
        </app-docptviewer>
    `
})
export class PTViewer {
    src = samplePicture();

    docs = [
        {
            data: getPTOptions('Cropper'),
            key: 'Cropper'
        }
    ];
}
