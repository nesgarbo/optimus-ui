import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { CrypticText } from '@openng/optimus-ui/effects/cryptic-text';

@Component({
    selector: 'cryptic-text-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, CrypticText],
    template: `
        <app-docptviewer [docs]="docs">
            <div class="flex items-center justify-center" style="min-height: 10rem"><p-cryptic-text text="Cryptic text" class="text-3xl font-semibold" /></div>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('CrypticText'),
            key: 'CrypticText'
        }
    ];
}
