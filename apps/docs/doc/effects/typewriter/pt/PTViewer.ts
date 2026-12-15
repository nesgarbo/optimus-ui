import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Typewriter } from '@openng/optimus-ui/effects/typewriter';

@Component({
    selector: 'typewriter-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Typewriter],
    template: `
        <app-docptviewer [docs]="docs">
            <div class="flex items-center justify-center" style="min-height: 10rem"><p-typewriter [words]="['Pass through', 'Typewriter']" /></div>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('Typewriter'),
            key: 'Typewriter'
        }
    ];
}
