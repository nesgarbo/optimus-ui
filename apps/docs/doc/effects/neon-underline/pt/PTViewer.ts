import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { NeonUnderline } from '@openng/optimus-ui/effects/neon-underline';

@Component({
    selector: 'neon-underline-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, NeonUnderline],
    template: `
        <app-docptviewer [docs]="docs">
            <div class="flex items-center justify-center" style="min-height: 10rem"><p-neon-underline text="Neon underline" class="text-3xl font-semibold" /></div>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('NeonUnderline'),
            key: 'NeonUnderline'
        }
    ];
}
