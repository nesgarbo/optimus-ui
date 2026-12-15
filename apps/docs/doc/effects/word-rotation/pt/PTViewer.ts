import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { WordRotation } from '@openng/optimus-ui/effects/word-rotation';

@Component({
    selector: 'word-rotation-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, WordRotation],
    template: `
        <app-docptviewer [docs]="docs">
            <div class="flex items-center justify-center" style="min-height: 10rem"><p-word-rotation [words]="['Rotate', 'Words']" class="text-3xl font-semibold" /></div>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('WordRotation'),
            key: 'WordRotation'
        }
    ];
}
