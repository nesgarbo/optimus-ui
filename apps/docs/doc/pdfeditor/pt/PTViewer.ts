import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { samplePdf } from '../sample';
import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { PdfEditor } from '@openng/optimus-ui/pdfeditor';

@Component({
    selector: 'pdfeditor-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, PdfEditor],
    template: `
        <app-docptviewer [docs]="docs">
            <p-pdfeditor [src]="pdf()" [fitOnLoad]="true" style="height: 28rem" />
        </app-docptviewer>
    `
})
export class PTViewer implements OnInit {
    pdf = signal<Uint8Array | null>(null);

    docs = [
        {
            data: getPTOptions('PdfEditor'),
            key: 'PdfEditor'
        }
    ];

    async ngOnInit() {
        this.pdf.set(await samplePdf());
    }
}
