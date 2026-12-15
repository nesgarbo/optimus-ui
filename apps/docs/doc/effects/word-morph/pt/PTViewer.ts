import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { WordMorph } from '@openng/optimus-ui/effects/word-morph';

@Component({
    selector: 'word-morph-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, WordMorph],
    template: `
        <app-docptviewer [docs]="docs">
            <div class="flex items-center justify-center" style="min-height: 10rem"><p-word-morph [words]="['Morph', 'Words']" class="text-3xl font-semibold" /></div>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('WordMorph'),
            key: 'WordMorph'
        }
    ];
}
