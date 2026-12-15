import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Highlighter } from '@openng/optimus-ui/effects/highlighter';

@Component({
    selector: 'highlighter-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Highlighter],
    template: `
        <app-docptviewer [docs]="docs">
            <div class="flex items-center justify-center" style="min-height: 10rem">
                <p class="text-2xl m-0">Make the <p-highlighter action="box">important part</p-highlighter> stand out.</p>
            </div>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('Highlighter'),
            key: 'Highlighter'
        }
    ];
}
