import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Meteors } from '@openng/optimus-ui/effects/meteors';

@Component({
    selector: 'meteors-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Meteors],
    template: `
        <app-docptviewer [docs]="docs">
            <p-meteors style="height: 12rem" class="rounded-border">
                <div class="flex items-center justify-center" style="height: 12rem">Meteors</div>
            </p-meteors>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('Meteors'),
            key: 'Meteors'
        }
    ];
}
