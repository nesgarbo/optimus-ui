import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { WordPullup } from '@openng/optimus-ui/effects/word-pullup';

@Component({
    selector: 'word-pullup-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, WordPullup],
    template: `
        <app-docptviewer [docs]="docs">
            <div class="flex items-center justify-center" style="min-height: 10rem"><p-word-pullup words="Pull up the words" class="text-3xl font-semibold" /></div>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('WordPullup'),
            key: 'WordPullup'
        }
    ];
}
