import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Signature } from '@openng/optimus-ui/signature';

@Component({
    selector: 'signature-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Signature],
    template: `
        <app-docptviewer [docs]="docs">
            <p-signature />
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('Signature'),
            key: 'Signature'
        }
    ];
}
