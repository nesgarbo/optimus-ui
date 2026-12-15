import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Barcode } from '@openng/optimus-ui/barcode';

@Component({
    selector: 'barcode-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Barcode],
    template: `
        <app-docptviewer [docs]="docs">
            <p-barcode type="code128" value="Optimus UI 2026" [width]="260" [height]="90" />
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('Barcode'),
            key: 'Barcode'
        }
    ];
}
